# TODO — Render + Aiven PostgreSQL + Netlify Deployment Fix

## Goal
Make the FastAPI backend (deployed to Render) connect reliably to Aiven PostgreSQL (SSL required),
serve the Netlify frontend at `https://eduminds-vocational.netlify.app`, and bind to `0.0.0.0:$PORT`.

## Steps

- [x] Gather & understand repo structure, DB config, CORS, frontend API origin
- [x] **1. `app/database.py`** — Strengthen SSL/pool settings; disable SQLite fallback when `RENDER`/`RENDER_SERVICE_ID` is present; keep SQLite fallback for local dev only
- [ ] **2. `app/main.py`** — Add `https://eduminds-vocational.netlify.app` to CORS default allow-list
- [ ] **3. `frontend/web/src/api/config.ts`** — Update `API_ORIGIN` to `https://eduminds-vocational-2.onrender.com`
- [ ] **4. `render.yaml`** — Add Render Blueprint with correct root dir + start command `uvicorn app.main:app --host 0.0.0.0 --port $PORT`
- [ ] **5. Verify** — Syntax-check modified Python files; confirm no imports broken
