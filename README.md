# Grove

Grove is a Windows desktop scaffold for student study and AI assisted project management. The desktop shell uses PyQt6 and Qt WebEngine; the interface uses React, Vite, Tailwind, and hash routes. Local workspace data is stored in SQLite through QWebChannel.

## Setup

Requirements: Windows 10 or newer, Python 3.11+, and Node.js 20+.

```powershell
py -3.11 -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt
cd ui
npm install
```

## Run in development

Start the Vite server in one terminal:

```powershell
cd ui
npm run dev
```

Start the desktop shell in another terminal from the project root:

```powershell
$env:SURGE_DEV_URL = 'http://127.0.0.1:5173'
python main.py
```

## Build and run

```powershell
cd ui
npm run build
cd ..
Remove-Item Env:SURGE_DEV_URL -ErrorAction SilentlyContinue
python main.py
```

The built UI is loaded from `ui/dist/index.html`. Hash routing keeps paths compatible with this file based shell.

## Package with PyInstaller

```powershell
cd ui
npm run build
cd ..
python -m PyInstaller --noconfirm --clean --windowed --name Grove `
  --add-data "ui/dist;ui/dist" `
  --add-data "data/seed.json;data" `
  --hidden-import PyQt6.QtWebEngineWidgets `
  --hidden-import PyQt6.QtWebChannel `
  main.py
```

The executable is written under `dist/Grove/`.

## Study tools

The student study hub includes flashcard review, card creation, recall practice, and saved teach-back reflections. Study data is stored in the Student workspace SQLite payload through the existing PyQt bridge. The interaction layout was informed by the study-tool patterns in [Willow.edu](https://github.com/IrisArthur023/Willow.-edu); Grove uses its own implementation and API boundary.
