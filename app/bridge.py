"""Async JavaScript bridge and local SQLite persistence for Surge."""
from __future__ import annotations

import json
import os
import sqlite3
from pathlib import Path
from typing import Any

from PyQt6.QtCore import QObject, QRunnable, QThreadPool, pyqtSignal, pyqtSlot
from PyQt6.QtWidgets import QFileDialog


ROOT = Path(__file__).resolve().parents[1]
SEED_PATH = ROOT / "data" / "seed.json"


class WorkerSignals(QObject):
    finished = pyqtSignal(str, str)


class Worker(QRunnable):
    def __init__(self, request_id: str, operation):
        super().__init__()
        self.request_id = request_id
        self.operation = operation
        self.signals = WorkerSignals()

    def run(self):
        try:
            payload = {"ok": True, "data": self.operation()}
        except Exception as exc:  # surfaced to the UI as a recoverable bridge error
            payload = {"ok": False, "error": str(exc)}
        self.signals.finished.emit(self.request_id, json.dumps(payload, ensure_ascii=False))


class SurgeBridge(QObject):
    """All exposed calls return through a QWebChannel callback with JSON text."""

    def __init__(self, parent=None):
        super().__init__(parent)
        appdata = Path(os.environ.get("APPDATA", Path.home())) / "Surge"
        appdata.mkdir(parents=True, exist_ok=True)
        self.db_path = appdata / "surge.sqlite3"
        self.pool = QThreadPool.globalInstance()
        self._init_db()

    def _connect(self):
        db = sqlite3.connect(self.db_path, timeout=10)
        db.row_factory = sqlite3.Row
        return db

    def _load_seeds(self) -> dict[str, Any]:
        if not SEED_PATH.exists():
            return {"Student": {}, "Workplace": {}}
        return json.loads(SEED_PATH.read_text(encoding="utf-8"))

    def _init_db(self):
        with self._connect() as db:
            db.execute("CREATE TABLE IF NOT EXISTS workspace (name TEXT PRIMARY KEY, payload TEXT NOT NULL)")
            for name, payload in self._load_seeds().items():
                db.execute("INSERT OR IGNORE INTO workspace(name,payload) VALUES(?,?)", (name, json.dumps(payload)))

    def _load(self, workspace: str) -> dict[str, Any]:
        if workspace not in ("Student", "Workplace"):
            raise ValueError("Unknown workspace")
        with self._connect() as db:
            row = db.execute("SELECT payload FROM workspace WHERE name=?", (workspace,)).fetchone()
        return json.loads(row["payload"]) if row else {}

    def _save(self, workspace: str, payload: dict[str, Any]):
        if workspace not in ("Student", "Workplace"):
            raise ValueError("Unknown workspace")
        with self._connect() as db:
            db.execute("INSERT INTO workspace(name,payload) VALUES(?,?) ON CONFLICT(name) DO UPDATE SET payload=excluded.payload", (workspace, json.dumps(payload, ensure_ascii=False)))
        return {"saved": True}

    def _dispatch(self, request_id: str, operation):
        worker = Worker(request_id, operation)
        worker.signals.finished.connect(self._deliver)
        self.pool.start(worker)

    @pyqtSlot(str, str)
    def loadData(self, request_id: str, workspace: str):
        self._dispatch(request_id, lambda: self._load(workspace))

    @pyqtSlot(str, str, str)
    def saveData(self, request_id: str, workspace: str, payload_json: str):
        def save():
            payload = json.loads(payload_json)
            if not isinstance(payload, dict):
                raise ValueError("Workspace data must be a JSON object")
            return self._save(workspace, payload)
        self._dispatch(request_id, save)

    @pyqtSlot(str)
    def resetDemo(self, request_id: str):
        def reset():
            seeds = self._load_seeds()
            with self._connect() as db:
                for name, payload in seeds.items():
                    db.execute("INSERT INTO workspace(name,payload) VALUES(?,?) ON CONFLICT(name) DO UPDATE SET payload=excluded.payload", (name, json.dumps(payload)))
            return {"reset": True}
        self._dispatch(request_id, reset)

    @pyqtSlot(str)
    def openFile(self, request_id: str):
        path, _ = QFileDialog.getOpenFileName(None, "Choose a file for this demo", "", "All files (*.*)")
        result = {"path": path, "opened": bool(path), "note": "File selection is a local UI demonstration; no upload occurs."}
        self._deliver(request_id, json.dumps({"ok": True, "data": result}))

    @pyqtSlot(str, str)
    def _deliver(self, request_id: str, result_json: str):
        # Resolve the matching Promise registered by ui/src/api/bridge.js.
        if self.parent() and hasattr(self.parent(), "runJavaScript"):
            script = (
                "window.__surgePending && window.__surgePending["
                f"{json.dumps(request_id)}] && window.__surgePending["
                f"{json.dumps(request_id)}]({json.dumps(result_json)})"
            )
            self.parent().runJavaScript(script)

