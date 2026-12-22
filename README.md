# SmartAttend + Task Management

A responsive Flask web app combining private to-do lists with role-based university attendance management. Designed as a prototype for UNIVEN; not an official UNIVEN service.

## Stack
Python / Flask, SQLAlchemy, PostgreSQL in production (SQLite locally), Flask-Login, Flask-WTF CSRF, Werkzeug password hashing, server-generated QR codes, plain HTML/CSS. Suggested hosting: Render web service + managed PostgreSQL.

## Run locally
1. Install Python 3.11+.
2. `python -m venv .venv` and activate it.
3. `pip install -r requirements.txt`
4. Copy `.env.example` to `.env` and set a strong `SECRET_KEY`. Load these environment variables in your shell (Flask does not auto-load `.env` without python-dotenv).
5. `python app.py` then open `http://127.0.0.1:5000`.

For a quick local-only test you can omit the env file, but never use the built-in development secret in production.

## Create the first admin
After creating an account through `/signup`, run this from the project folder:

```bash
python -c "from app import app,db,User; from sqlalchemy import select; app.app_context().push(); u=db.session.scalar(select(User).where(User.email=='YOUR_EMAIL')); u.role='admin'; db.session.commit()"
```

Replace YOUR_EMAIL with your registered email. This command requires the same DATABASE_URL as the running app. In production run it in the service environment securely. Never offer public administrator self-registration.

## Role workflow
1. Sign up users; all new accounts are students.
2. Admin assigns lecturer role, creates modules and enrolls students.
3. Lecturer creates a 1-15 minute session and displays its QR code.
4. Enrolled student scans using their phone's native camera, logs in if needed, and confirms attendance.
5. Lecturer refreshes the session page to see check-ins or downloads CSV from the dashboard.
6. Students see attendance percentages under Attendance. The low-attendance threshold is configurable with `ATTENDANCE_THRESHOLD` (default 75).

Every account can create, rename, and delete private lists; add, edit, complete, reopen, and delete items. The dashboard shows open item counts. List deletion requires confirmation.

## Deploy to Render
1. Push this folder to GitHub (exclude `.env`, SQLite databases, and `instance/`).
2. Create a managed PostgreSQL database on Render and copy its internal connection string.
3. Create a Python web service linked to your repo. Build command: `pip install -r requirements.txt`; start command: `gunicorn app:app`.
4. Set `DATABASE_URL`, a long random `SECRET_KEY`, `COOKIE_SECURE=1`, and optionally `ATTENDANCE_THRESHOLD=75` in Render environment settings.
5. Confirm the HTTPS URL works from another browser, and provision an admin using the secure console.
6. Create a dedicated judge test account and a list with both open and completed items. Provide credentials privately to judges.

## Security and known limitations
- Passwords are hashed; write operations use CSRF protection; user-owned task data is checked server-side; sessions are signed and persistent; QR check-ins require authentication and enrollment.
- The QR remains valid for the whole short session rather than rotating continuously; screenshots can be shared. This is not proof of physical presence.
- No rate limiting, password reset, email verification, account recovery, automated tests, migration system, or automated live updates yet. Add these before institutional deployment.
- Session timestamps are UTC. Lecturer dashboard uses manual refresh.
- Attendance alerts are threshold-based rules, not trained AI. No predictive AI model is claimed.
- Database tables are created on startup for this prototype; production schema changes should use Alembic migrations.
- Student data protection, POPIA compliance review, and institutional approval are required before using real university records.
- This repository does not include a deployed URL, GitHub link, or seeded test account. Those must be created for challenge submission.

## Challenge submission checklist
- [ ] Public HTTPS URL verified
- [ ] GitHub repository URL
- [x] README with stack, setup, hosting guidance, limitations
- [ ] Judge test account with open and done tasks
