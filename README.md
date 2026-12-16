# InternMatch AI — Full Internship Matchmaking Platform

A multi-role internship platform converted from the original InternMatch project to **HTML, CSS, Bootstrap 5, vanilla JavaScript, FastAPI, SQLAlchemy and MySQL/SQLite**. The interface uses a consistent dark navy theme with violet/cyan accents.

## Included portals and pages

- Public landing page, student registration, company registration and role-based login.
- Student: dashboard, find internships, ML recommendations, applications, skill-gap guidance, messages area, profile and resume parsing.
- Company: dashboard, internship listings, post internship, applicants, hiring pipeline and company profile.
- Admin: overview/activity, manage students, manage companies, manage internships and matching/security settings.
- Company registrations are created as **Pending**. Pending companies may sign in and view their status, but the API rejects internship creation until an admin approves them. Rejected/suspended accounts cannot sign in.
- Admin registration is not public.

## 1. Run locally on Windows

Open PowerShell in the `InternMatch_ML` folder:

```powershell
python -m venv .venv
.venv\Scripts\Activate.ps1
pip install -r backend\requirements.txt
Copy-Item backend\.env.example backend\.env
python -m uvicorn backend.main:app --reload
```

Open:
- Website: http://127.0.0.1:8000
- API docs: http://127.0.0.1:8000/docs
- Health: http://127.0.0.1:8000/api/health

SQLite is used by default for simple local setup. The database file is created automatically in the project root. To use MySQL, edit `backend/.env` and set:

```env
DATABASE_URL=mysql+pymysql://YOUR_USER:YOUR_PASSWORD@127.0.0.1:3306/internmatch_db?charset=utf8mb4
```

Create the MySQL database first (`CREATE DATABASE internmatch_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;`). SQLAlchemy creates the application tables on startup.

## 2. First administrator account

For local development only, the API seeds one admin account if it does not exist:

- Email: `admin@internmatch.ai`
- Password: `ChangeThisAdminPassword123!` (the value in the copied local `.env.example`)

Set `ADMIN_EMAIL` and a strong unique `ADMIN_PASSWORD` in `backend/.env` before the first startup. **Never deploy with the example password.** If you already initialized the database, changing this environment variable will not reset the existing admin password automatically. Admin accounts cannot be registered through the public website.

## 3. ML recommendation and resume parsing

The recommendation endpoint uses scikit-learn TF-IDF vectorization and cosine similarity, combined with explicit required-skill coverage (70% skill coverage + 30% text similarity). No Gemini or paid generative-AI API is used. Resume parsing supports text-based PDF, DOCX, TXT and MD files. Scanned/image-only PDFs need OCR and are not processed by this version. Always review extracted skills before relying on them.

## 4. Deploy to Render

Create a Render **Web Service** from this project repository:

- Root Directory: `InternMatch_ML` (if the repository root contains the parent folder)
- Runtime: Python
- Build Command: `pip install -r backend/requirements.txt`
- Start Command: `uvicorn backend.main:app --host 0.0.0.0 --port $PORT`

Add a Render PostgreSQL or external MySQL database and set `DATABASE_URL`, `ADMIN_EMAIL`, `ADMIN_PASSWORD`, and `CORS_ORIGINS` as environment variables. For a Render PostgreSQL URL, set `DATABASE_URL` to the supplied PostgreSQL connection string; the app normalizes `postgres://` and `postgresql://` URLs to the psycopg 3 driver. Persistent SQLite on an ephemeral service filesystem is not suitable for production data.

## 5. Important production hardening still required

This is a complete functional project foundation, but before handling real users or personal documents, add a transactional email provider for verification/password reset, stronger rate limiting and audit policies, secure file storage (private object storage rather than local ephemeral disk), CSRF protections if switching to cookies, database migrations (Alembic), backups, logging/monitoring, and automated tests. Configure HTTPS and strong secrets on Render. The current password-reset link is an informational placeholder because no email provider credentials were supplied.
