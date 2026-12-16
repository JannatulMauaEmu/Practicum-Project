@echo off
cd /d %~dp0
if not exist .venv python -m venv .venv
call .venv\Scripts\activate
python -m pip install -r backend\requirements.txt
if not exist backend\.env copy backend\.env.example backend\.env
python -m uvicorn backend.main:app --reload
