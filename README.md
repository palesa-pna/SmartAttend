# SmartAttend | Connected QR Attendance Prototype

A browser-based attendance demonstration with **Supabase Auth and PostgreSQL**, lecturer QR generation, student phone camera scanning, duplicate/expiry checks on the database server, and lecturer CSV reporting. Uses only synthetic demo accounts and modules.

## Setup (no local software installation required)
1. Use the **existing Supabase project** containing `profiles`, `modules`, `lecture_sessions`, `attendance`, and `enrollments`, and the earlier `create_attendance_session` and `register_attendance` functions. Ensure the four Supabase Auth users and nine demo enrolments already exist.
2. In Supabase **SQL Editor**, run `supabase/finish_setup.sql` once. This adds the lecturer report function.
3. Upload `index.html`, `package.json`, `README.md`, `.gitignore`, `src/main.js`, `src/style.css` and `supabase/finish_setup.sql` to the existing GitHub repository. Preserve `src/` directory. Remove obsolete root `main.js` if present.
4. In **Vercel → SmartAttend → Settings → Environment Variables**, set Production variables `VITE_SUPABASE_URL` (Supabase project URL) and `VITE_SUPABASE_ANON_KEY` (Supabase **publishable** key). Do not use secret/service-role keys.
5. In Vercel Build Settings use **Vite**, `npm run build`, output `dist`, and root folder containing `package.json`. Deploy the newest GitHub commit.
6. In Supabase Authentication URL configuration, set the site URL to your Vercel HTTPS address.

## Demo accounts
- Lecturer: `lecturer@demo.test`
- Students: `student1@demo.test`, `student2@demo.test`, `student3@demo.test`
- Sign in with the passwords configured in **Supabase Authentication**. Passwords are **not** hardcoded in the app.

## Test across devices
1. On laptop, sign in as lecturer. Generate a QR for CSC101 (2, 5, or 10 minutes).
2. On phone, open the same live HTTPS website and sign in as student1.
3. Tap **Start camera**, allow access, and scan the QR displayed on the laptop.
4. Confirm success; on laptop click **Refresh attendance**. Try rescanning to test duplicate rejection.
5. Wait for expiry and retry an old QR to test expiration rejection.

## Important limitations
- Prototype only. Do not use real student data or deploy as an official UNIVEN service without institutional approval and a security review.
- The QR token can be shared; authenticated scanning does not prove physical presence.
- Lecturer dashboard uses manual Refresh rather than realtime subscriptions.
- The earlier Supabase schema and policies must exist. This project does not automatically provision them.
- Use Supabase Auth demo users, not one-click bypasses. If your demo account emails have not been confirmed, confirm them in Supabase Auth.
- Run authorization tests for student-to-student isolation, lecturer module restrictions, and API access before any wider use.

## Local development (optional)
`npm install && npm run dev`. Vercel performs this build in the cloud, so local installation is not necessary.

## Visual attribution
No generated imagery is included; QR codes are generated from session data at runtime.
