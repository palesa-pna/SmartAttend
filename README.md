# SmartAttend QR Attendance Register (prototype)

SmartAttend is a demonstration attendance register for UNIVEN-style lectures. Lecturers generate **time-limited QR codes** and students scan them using a phone camera. The app includes dummy lecturer/student access, attendance history, a lecturer dashboard, a 75% attendance threshold indicator, and CSV reports.

> **Important:** This is a local-browser prototype, **not a production attendance system**. Demo credentials are embedded in the source, and records are stored in `localStorage`. It is not secure against impersonation or tampering and does **not sync between devices**. Do not use real student data.

## Technology
- Vite + vanilla JavaScript
- [`qrcode`](https://www.npmjs.com/package/qrcode) for QR generation
- [`html5-qrcode`](https://www.npmjs.com/package/html5-qrcode) for camera scanning
- Browser `localStorage` for simulated attendance records

## Requirements
- Node.js 20+ and npm
- Chrome or Edge, with camera permission for scanning
- HTTPS deployment or `localhost` for camera access

## Run locally
```bash
npm install
npm run dev
```
Open the URL shown in the terminal (normally `http://localhost:5173`).

## Dummy accounts
| Role | Email | Password |
| --- | --- | --- |
| Lecturer | lecturer@demo.test | Lecturer123! |
| Student 1 | student1@demo.test | Student123! |
| Student 2 | student2@demo.test | Student123! |
| Student 3 | student3@demo.test | Student123! |

One-click demo login buttons are also provided. **These are demonstration identities, not secure authentication.**

## Test the QR workflow
1. Log in as Lecturer, select a module and choose a 2, 5 or 10 minute expiry.
2. Click **Generate attendance code**. A QR image appears.
3. Log out and sign in as Student 1 **in the same browser profile**.
4. Click **Start camera**, grant camera permission and scan the QR image displayed on a second screen or printed sheet.
5. View the confirmation and attendance history. Log in as Lecturer to view reports and export CSV.
6. Repeat the scan to confirm duplicate rejection; scan an expired QR to confirm rejection.

**Single-device limitation:** Since the data is stored only in one browser profile, a QR displayed on a lecturer's computer will **not** register on a student's separate phone. To demonstrate scanning with the same stored data, use a second screen or a printed QR and scan it using the original device's camera. This is a deliberate prototype limitation, not a complete university deployment.

## Build and deploy
```bash
npm run build
npm run preview
```
Push this folder to GitHub, then import the repository into [Vercel](https://vercel.com/new). Set framework to **Vite**, build command `npm run build`, output folder `dist`. Vercel supplies HTTPS for camera permissions. Deployment **does not** remove the single-browser data limitation.

## File structure
- `index.html`: app shell and styling
- `src/main.js`: role-based screens, QR generation/scanning, local attendance, analytics and CSV
- `package.json`: dependencies and scripts

## Known limitations and next steps
- Replace dummy passwords and one-click access with **Supabase Auth** or another real authentication provider.
- Store sessions and attendance in a shared PostgreSQL database with role-based authorization and row-level security. Server must validate QR tokens, expiration and one attendance per student per session; never trust browser timestamps.
- Require module enrollment and restrict lecturers to their own sessions.
- Add real-time updates, lecturer corrections, audit logs, student consent/privacy controls, and anti-sharing verification.
- Use POPIA-compliant processes before processing real UNIVEN student records.
- Current threshold flag is rules-based; no AI integration yet.

## Challenge submission
- [ ] GitHub repository link
- [ ] Live HTTPS URL
- [x] README
- [x] Dummy accounts (prototype only)
