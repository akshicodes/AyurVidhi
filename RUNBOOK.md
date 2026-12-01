# AyurVidhi Development Runbook

This file contains the commands needed to install, configure, run, test, and
build the AyurVidhi frontend and backend on Windows with PowerShell.

The project has two applications:

- **Frontend:** React + Vite, served at <http://localhost:5173>
- **Backend:** FastAPI + Uvicorn, served at <http://127.0.0.1:8000>

Run all commands from the repository root unless a command explicitly changes
directory.

## 1. Prerequisites

Install the following tools and make sure they are available in PowerShell:

- Git
- Node.js and npm
- Python 3.11 or newer

Check the installed versions:

```powershell
git --version
node --version
npm --version
python --version
```

Repository path:

```powershell
Set-Location "C:\Users\sonakshi\Desktop\ayurvidhi\IP-SAKTI-Sahayak"
```

## 2. Backend setup

Create and activate the backend virtual environment:

```powershell
Set-Location "C:\Users\sonakshi\Desktop\ayurvidhi\IP-SAKTI-Sahayak\backend"
python -m venv .venv
.\.venv\Scripts\Activate.ps1
```

If PowerShell blocks activation scripts, run this once for the current user:

```powershell
Set-ExecutionPolicy -ExecutionPolicy RemoteSigned -Scope CurrentUser
```

Install backend dependencies:

```powershell
python -m pip install --upgrade pip
python -m pip install -r requirements.txt
```

Create the backend environment file:

```powershell
Copy-Item .env.example .env
```

Open `backend\.env` and set at least:

```dotenv
GEMINI_API_KEYS=your_gemini_key
GEMINI_MODEL=gemini-3.5-flash-lite
```

Multiple Gemini keys can be supplied as a comma-separated list:

```dotenv
GEMINI_API_KEYS=key_one,key_two,key_three
```

Do not commit `backend\.env` or expose API keys in the frontend.

## 3. Prepare the backend corpus and vector index

The committed processed corpus is already available in
`backend\data\processed\chunks.jsonl`. The vector index is optional for basic
startup and classifier tests, but should be built before testing retrieval.

From `backend` with the virtual environment activated:

```powershell
python -m scripts.ingest_corpus
```

Preview ingestion without writing files:

```powershell
python -m scripts.ingest_corpus --stdout
```

Build or refresh the BM25 and Chroma indexes:

```powershell
python -m scripts.build_index
```

The first index build may download the embedding model and can take several
minutes on CPU.

Optional: warm the demo answer cache if the project contains the cache script:

```powershell
python -m scripts.warm_cache
```

## 4. Start the backend

Open **Terminal 1**:

```powershell
Set-Location "C:\Users\sonakshi\Desktop\ayurvidhi\IP-SAKTI-Sahayak\backend"
.\.venv\Scripts\Activate.ps1
python -m uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```

Backend URLs:

- API base: <http://127.0.0.1:8000>
- Swagger docs: <http://127.0.0.1:8000/docs>
- ReDoc: <http://127.0.0.1:8000/redoc>
- Health check: <http://127.0.0.1:8000/health>

Stop the backend with `Ctrl+C`.

## 5. Check the backend

Run these commands from another PowerShell terminal while the backend is
running:

```powershell
Invoke-RestMethod http://127.0.0.1:8000/health
```

Check the OpenAPI contract:

```powershell
Invoke-WebRequest http://127.0.0.1:8000/openapi.json
```

## 6. Frontend setup

Open **Terminal 2**:

```powershell
Set-Location "C:\Users\sonakshi\Desktop\ayurvidhi\IP-SAKTI-Sahayak\frontend"
npm install
```

Create the frontend environment file:

```powershell
Copy-Item .env.example .env
```

The default `frontend\.env` should contain:

```dotenv
VITE_API_BASE_URL=http://127.0.0.1:8000
```

If the backend is moved to another host or port, update
`VITE_API_BASE_URL` and restart the Vite server.

## 7. Start the frontend

From `frontend`:

```powershell
npm run dev
```

Open the displayed URL, normally:

<http://localhost:5173>

The classification page is available at:

<http://localhost:5173/classify>

Stop the frontend with `Ctrl+C`.

## 8. Frontend commands

Run these commands from `frontend`:

Start the development server:

```powershell
npm run dev
```

Create a production build:

```powershell
npm run build
```

Run ESLint:

```powershell
npm run lint
```

Preview the production build:

```powershell
npm run preview
```

## 9. Backend tests

Run all backend tests from `backend` with the virtual environment activated:

```powershell
python -m pytest
```

Run a specific test file:

```powershell
python -m pytest tests\test_health.py
python -m pytest tests\test_classifier_chat.py
python -m pytest tests\test_facilitator.py
```

Run a specific test by name:

```powershell
python -m pytest -k classifier
```

## 10. Run everything for local development

Use two PowerShell terminals.

### Terminal 1: backend

```powershell
Set-Location "C:\Users\sonakshi\Desktop\ayurvidhi\IP-SAKTI-Sahayak\backend"
.\.venv\Scripts\Activate.ps1
python -m uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```

### Terminal 2: frontend

```powershell
Set-Location "C:\Users\sonakshi\Desktop\ayurvidhi\IP-SAKTI-Sahayak\frontend"
npm run dev
```

Then open:

<http://localhost:5173/classify>

## 11. Clean reinstall

Use this only when dependencies are corrupted or out of sync.

### Frontend

```powershell
Set-Location "C:\Users\sonakshi\Desktop\ayurvidhi\IP-SAKTI-Sahayak\frontend"
Remove-Item -Recurse -Force node_modules
npm install
```

### Backend

```powershell
Set-Location "C:\Users\sonakshi\Desktop\ayurvidhi\IP-SAKTI-Sahayak\backend"
Remove-Item -Recurse -Force .venv
python -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install --upgrade pip
python -m pip install -r requirements.txt
```

Do not delete `backend\data\processed` or the committed corpus files during a
dependency cleanup.

## 12. Common issues

### `npm` cannot find `package.json`

Change to the frontend directory before running npm commands:

```powershell
Set-Location "C:\Users\sonakshi\Desktop\ayurvidhi\IP-SAKTI-Sahayak\frontend"
```

### `ModuleNotFoundError` when starting FastAPI

Activate the backend virtual environment and reinstall dependencies:

```powershell
Set-Location "C:\Users\sonakshi\Desktop\ayurvidhi\IP-SAKTI-Sahayak\backend"
.\.venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt
```

### Frontend API requests fail

Confirm that:

1. The backend is running on port `8000`.
2. `frontend\.env` contains the correct `VITE_API_BASE_URL`.
3. The frontend was restarted after changing `.env`.
4. The backend `CORS_ORIGINS` includes `http://localhost:5173`.

### Backend starts but `/query` escalates

This is expected when retrieval data or the vector index is unavailable.
Rebuild the corpus and index:

```powershell
Set-Location "C:\Users\sonakshi\Desktop\ayurvidhi\IP-SAKTI-Sahayak\backend"
.\.venv\Scripts\Activate.ps1
python -m scripts.ingest_corpus
python -m scripts.build_index
```

### Gemini requests fail

Check `backend\.env`, verify that the Gemini key is valid, and ensure the
`GEMINI_API_KEYS` value is comma-separated with no quotes around the full list.

