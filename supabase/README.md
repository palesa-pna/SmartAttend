# SmartAttend Supabase SQL setup

These five scripts recreate the **prototype** database in a **new, empty Supabase project**. They document the existing SmartAttend architecture; they have **not** been executed against your live database. Do **not** run them against the working production project without a backup and a review of existing policies, functions, and table definitions.

## Browser-only setup
1. Create a new Supabase project (Free tier is adequate for prototype testing).
2. Open **SQL Editor → New query**. Run `01_schema.sql`, then `02_security.sql`, then `03_attendance_functions.sql` in that order.
3. In **Authentication → Users**, create and confirm these demo email/password accounts: `lecturer@demo.test`, `student1@demo.test`, `student2@demo.test`, `student3@demo.test`. Choose passwords securely and share only through an approved judging channel. No passwords are in this repository.
4. Run `04_demo_data.sql`. It should report **4 profiles, 3 modules, 9 enrollments** in a new project.
5. Run `05_reporting.sql`.
6. In the Vercel project, configure `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` (Supabase publishable key) for Production, then deploy the Vite frontend. Keep `OPENROUTER_API_KEY` as a Vercel **Secret**, never in browser code.
7. Test lecturer login, module selection, QR creation, student phone scan, duplicate/expired QR rejection, lecturer reports and 75% analytics.

## Security notes
- All five tables have RLS enabled. Browser table access is SELECT only; inserts occur through server-validated RPC functions.
- The QR token is visible to the assigned lecturer only; students submit it through the attendance RPC.
- Lecturer reporting RPCs filter by authenticated lecturer identity.
- These are demonstration accounts and synthetic names, not university credentials.
- QR sharing still permits potential impersonation; the prototype does not prove physical presence.
- Before any real UNIVEN deployment, obtain institutional approval, review POPIA requirements, audit privileges/functions, and run authorization and performance tests.

## Important compatibility note
The existing live Supabase project was built iteratively. Its actual SQL definitions may differ. These scripts are a **clean-install reconstruction**, not an export or exact backup. Preserve the current live database.
