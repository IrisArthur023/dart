"""Grove Windows desktop shell: PyQt6 + QWebEngine + QWebChannel."""
from __future__ import annotations

import os
import sys
from pathlib import Path

from PyQt6.QtCore import QUrl
from PyQt6.QtWebChannel import QWebChannel
from PyQt6.QtWebEngineWidgets import QWebEngineView
from PyQt6.QtWidgets import QApplication, QMainWindow

try:
    from .bridge import SurgeBridge
except ImportError:  # also supports PyInstaller's script entry point
    from bridge import SurgeBridge


def project_root() -> Path:
    if getattr(sys, "frozen", False):
        return Path(getattr(sys, "_MEIPASS", Path(sys.executable).parent))
    return Path(__file__).resolve().parents[1]


class SurgeWindow(QMainWindow):
    def __init__(self):
        super().__init__()
        self.setWindowTitle("Grove - Student study and project workspace")
        self.resize(1440, 940)
        self.setMinimumSize(820, 620)
        self.web = QWebEngineView(self)
        self.setCentralWidget(self.web)
        self.channel = QWebChannel(self.web.page())
        self.bridge = SurgeBridge(self.web.page())
        self.channel.registerObject("surge", self.bridge)
        self.web.page().setWebChannel(self.channel)
        dev_url = os.environ.get("SURGE_DEV_URL")
        if dev_url:
            self.web.setUrl(QUrl(dev_url))
        else:
            index = project_root() / "ui" / "dist" / "index.html"
            if not index.exists():
                raise FileNotFoundError(f"Built Grove UI not found: {index}. Run npm run build in ui/ first.")
            self.web.setUrl(QUrl.fromLocalFile(str(index)))


def main():
    app = QApplication(sys.argv)
    app.setApplicationName("Grove")
    window = SurgeWindow()
    window.show()
    sys.exit(app.exec())


if __name__ == "__main__":
    main()
