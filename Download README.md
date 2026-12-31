# SmartAttend

**Digital Student Attendance Management System**  
A QR-based attendance prototype designed for university lectures, with the University of Venda (UNIVEN) as the intended use case.

> **Submission note:** This is the SmartAttend attendance project, **not** the separate To-Do List Warm-Up app. It does not implement to-do lists, task completion, or open-item counts. If submitting to the To-Do List Warm-Up Challenge, use a compliant to-do app instead.

## Live app and source code

- **Live application:** [SmartAttend on Vercel](https://smart-attend-rosy.vercel.app) *(verify this is the current production domain and opens the latest deployment before submitting)*
- **GitHub repository:** [palesa-pna/SmartAttend](https://github.com/palesa-pna/SmartAttend)
- **Hosting:** Vercel (HTTPS)

## What was built

SmartAttend replaces manual attendance registers with authenticated, time-limited QR attendance sessions. A lecturer generates a QR code for a module on a laptop; a student logs in on a phone and scans it. Supabase validates the session and records attendance in a shared PostgreSQL database.

### Lecturer features
- Email/password sign-in through Supabase Auth
- Module selection and QR session generation (2, 5 or 10 minutes)
- Attendance register and CSV export
- Attendance percentages based on **completed** lecture sessions
- Alerts for attendance below **75%**, for lecturer review
- Automatic dashboard refresh approximately every 10 seconds while the page is visible
- AI-assisted attendance summaries using OpenRouter, with a clearly labelled rules-based fallback when AI is unavailable

### Student features
- Email/password sign-in
- Camera-based QR scanning on an HTTPS website
- Server-validated attendance recording and duplicate-scan protection
- Personal attendance history

## Technology stack

| Component | Technology |
|---|---|
| Frontend | HTML, CSS, JavaScript |
| Build | Vite |
| Authentication | Supabase Auth |
| Database and server-side attendance functions | Supabase PostgreSQL / SQL RPC |
| QR generation | `qrcode` |
| QR scanning | `html5-qrcode` |
| AI reporting | OpenRouter API through a Vercel server function |
| Hosting | Vercel |
| Version control | GitHub |

## Demo accounts

Create these accounts in **Supabase → Authentication → Users** before testing a fresh installation. Their profiles and enrolments are added using the demo SQL script.

| Role | Email | Suggested demo password |
|---|---|---|
| Lecturer | `lecturer@demo.test` | `Lecturer123!` |
| Student 1 | `student1@demo.test` | `Student123!` |
| Student 2 | `student2@demo.test` | `Student123!` |
| Student 3 | `student3@demo.test` | `Student123!` |

**Before submitting:** Verify the actual passwords configured in Supabase and provide working judge credentials through the approved submission channel. These are publicly documented demo credentials, so use **synthetic data only** and never grant them administrative privileges.

### Example demonstration
1. On a laptop, log in as the lecturer.
2. Select `CSC101` and generate a QR code.
3. On a phone, open the same live website and log in as Student 1.
4. Tap **Start camera**, allow camera access and scan the QR on the laptop.
5. Confirm attendance was recorded; check the lecturer register and analytics.
6. Try scanning the same session again to test duplicate protection. Try an expired QR to test expiry handling.

## Project structure

```text
SmartAttend/
├── api/
│   └── attendance-summary.js
├── src/
│   ├── main.js
│   └── style.css
├── supabase/
│   ├── 01_schema.sql
│   ├── 02_security.sql
│   ├── 03_attendance_functions.sql
│   ├── 04_demo_data.sql
│   ├── 05_reporting.sql
│   └── README.md
├── index.html
├── package.json
└── README.md
```

*The tree above is the intended submission layout. Confirm the files are present in GitHub. The SQL files are a reconstructed clean-install setup, not a verified export of the existing live database.*

## Run locally

### Prerequisites
- Node.js and npm
- A Supabase project
- A modern browser

### Frontend

```bash
git clone https://github.com/palesa-pna/SmartAttend.git
cd SmartAttend
npm install
```

Create `.env.local` at the repository root:

```env
VITE_SUPABASE_URL=https://YOUR_PROJECT.supabase.co
VITE_SUPABASE_ANON_KEY=YOUR_SUPABASE_PUBLISHABLE_KEY
```

Start the frontend:

```bash
npm run dev
```

Open the local address printed by Vite (typically `http://localhost:5173`). **The `/api/attendance-summary` server function requires a compatible server runtime such as Vercel; `npm run dev` alone does not run that function.** QR attendance and database access also require the Supabase setup below.

## Supabase SQL setup (new project)

The database uses these tables:

- `profiles`: lecturer/student identities and roles
- `modules`: module codes, names and lecturer assignments
- `enrollments`: students registered for modules
- `lecture_sessions`: QR tokens, start and expiry times
- `attendance`: timestamped student registrations

**Do not rerun the reconstructed scripts against the existing working production Supabase database.** They are intended for a new, empty project and have not been validated end to end against a fresh deployment. Back up and review any existing database before applying changes.

1. Create a new project in [Supabase](https://supabase.com/dashboard).
2. In **SQL Editor → New query**, run these scripts from `supabase/` in order:
   1. `01_schema.sql` — tables, relationships and indexes
   2. `02_security.sql` — Row Level Security and read permissions
   3. `03_attendance_functions.sql` — server-side QR session creation and attendance registration
3. In **Authentication → Users**, create and confirm the four demo accounts listed above.
4. Run `04_demo_data.sql` — expected in a fresh project: **4 profiles, 3 modules and 9 enrolments**.
5. Run `05_reporting.sql` — lecturer attendance register and 75% analytics functions.
6. Test authentication, module visibility, QR expiry, duplicate prevention, lecturer reporting and student data isolation.

### Security design
- Row Level Security is enabled for all five tables.
- The browser uses a **publishable** Supabase key, never a service-role key.
- Students can read their own attendance; lecturers can view records for assigned modules.
- Server-side SQL functions validate lecturer module ownership, student enrolment, QR validity and expiry, and duplicate registration.
- QR screenshots can still be shared, so the prototype does **not** prove physical presence.

## Deploy with Vercel

1. Push the project files to GitHub.
2. Import the repository into [Vercel](https://vercel.com).
3. Configure **Framework: Vite**, **Build command: `npm run build`**, **Output directory: `dist`**.
4. Add these **Production** environment variables in Vercel project settings:

| Variable | Value / handling |
|---|---|
| `VITE_SUPABASE_URL` | Supabase project URL |
| `VITE_SUPABASE_ANON_KEY` | Supabase publishable key |
| `OPENROUTER_API_KEY` | OpenRouter key, stored as a **Secret** (server-side only) |

5. Deploy the latest GitHub commit and verify the production domain.
6. Configure Supabase Auth's Site URL for the deployed HTTPS address if required by the authentication setup.

Never commit `.env.local`, passwords, service-role keys or AI API keys to GitHub.

## Known issues and limitations

- This is an **MVP prototype**, not an institutionally approved UNIVEN system.
- QR codes can be shared. Authentication and expiry reduce some misuse but do not prove location or physical presence.
- The lecturer dashboard uses **10-second polling**, not instant Supabase push subscriptions.
- OpenRouter free models may be rate-limited, unavailable or return unusable output. A rules-based summary is used as a fallback; it is **not AI-generated**.
- Attendance percentages use completed lecture sessions. Modules with no completed sessions show no percentage.
- Lecturer corrections, audit trails, full university system integration, accessibility audits and large-scale performance tests are not yet complete.
- Do not process real student records without institutional approval, a security review and appropriate **POPIA** compliance measures.
- The reconstructed SQL scripts should be tested in a fresh project before claiming the setup is fully reproducible.

## Submission checklist

- [ ] Live production HTTPS URL opens the latest working deployment
- [ ] GitHub repository link is accessible to judges
- [ ] README includes stack, setup, deployment and known limitations
- [ ] Demo lecturer and student accounts work; credentials shared securely with judges
- [ ] SQL scripts are committed under `supabase/` and tested in a fresh project
- [ ] End-to-end laptop QR → phone scan → lecturer attendance report demonstrated

## Project status

SmartAttend has demonstrated QR attendance across a laptop and phone, centralised Supabase records, lecturer reports, 75% alerts and automated/AI-assisted summaries using synthetic accounts. Future work includes stronger anti-sharing verification, lecturer corrections, improved student analytics and institutional integration.
