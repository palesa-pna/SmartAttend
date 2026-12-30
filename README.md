SMARTATTEND
Digital Student Attendance Management System
1. Project Overview
SmartAttend is a web-based digital student attendance management system designed to improve how universities record, monitor and analyse student attendance.

The system was developed with the University of Venda (UNIVEN) in mind, particularly for large lecture environments where traditional paper-based attendance registers can be time-consuming and difficult to manage.

SmartAttend allows lecturers to generate secure, time-sensitive QR codes that students scan using their mobile phones to register attendance.

Attendance records are stored in a central database, enabling lecturers to monitor participation, generate reports and identify students who may require academic support.

The application also includes AI-assisted reporting to help lecturers interpret attendance trends.

2. Project Objectives
SmartAttend aims to:

Reduce the time required to capture student attendance.
Improve the accuracy of attendance records.
Minimise duplicate and fraudulent attendance submissions.
Provide lecturers with accessible attendance reports.
Identify students with attendance below 75%.
Support early academic intervention.
Demonstrate the use of AI-assisted attendance reporting.
3. Key Features
Lecturer Dashboard
Lecturers can:

Log in securely.
Select registered modules.
Generate time-sensitive attendance QR codes.
Set QR code expiry times.
Monitor student attendance.
View attendance percentages.
Identify students below the 75% threshold.
Download attendance reports in CSV format.
Generate AI-assisted attendance summaries.
Student Dashboard
Students can:

Log in securely.
Scan lecture QR codes using a mobile phone.
Register attendance automatically.
View their recorded attendance history.
Receive confirmation after successful registration.
Attendance Analytics
SmartAttend calculates attendance using:

Attendance Percentage = (Lectures Attended ÷ Completed Lectures) × 100

Students with attendance below 75% are flagged for lecturer review.

The system does not automatically make academic decisions about students.

4. Technology Stack
Component	Technology
Frontend	HTML, CSS, JavaScript
Build tool	Vite
Backend services	Supabase
Database	PostgreSQL
Authentication	Supabase Authentication
QR code generation	qrcode JavaScript library
QR scanning	html5-qrcode
AI reporting	OpenRouter API
Hosting	Vercel
Version control	GitHub
5. Live Application
SmartAttend Live Website:

https://smart-attend-rosy.vercel.app

The application is hosted on Vercel and is accessible through a web browser.

No software installation is required for users.

6. Source Code Repository
GitHub Repository:

https://github.com/palesa-pna/SmartAttend

The repository contains the application's source code, configuration files and documentation.

7. Demonstration Accounts
The following accounts are intended for prototype testing.

User Role	Email	Password
Lecturer	lecturer@demo.test	Lecturer123!
Student 1	student1@demo.test	Student123!
Student 2	student2@demo.test	Student123!
Student 3	student3@demo.test	Student123!
Note: These are demonstration credentials only. Confirm the passwords against the Supabase test accounts before sharing them with judges.

The application uses simulated student information and does not require real university credentials.

8. How to Use SmartAttend
Lecturer
Open the SmartAttend website.
Log in using the lecturer account.
Select a module.
Choose the QR code validity period.
Click Generate QR Code.
Display the QR code during the lecture.
Monitor attendance through the lecturer dashboard.
Download reports or generate AI-assisted summaries.
Student
Open SmartAttend on a mobile phone.
Log in using a student account.
Select Start Camera.
Allow camera access.
Scan the lecturer's QR code.
Wait for the attendance confirmation.
View attendance history.
9. Running the Application Locally
Prerequisites
Developers need:

Node.js
npm
A code editor
A Supabase project
Installation
Step 1: Clone the repository



git clone https://github.com/palesa-pna/SmartAttend.git
Step 2: Open the project directory



cd SmartAttend
Step 3: Install dependencies



npm install
Step 4: Configure environment variables

Create a .env.local file in the project directory.

Add:



env isn’t fully supported. Syntax highlighting is based on Shell.

VITE_SUPABASE_URL=your_supabase_project_url
VITE_SUPABASE_ANON_KEY=your_supabase_publishable_key
Use your own Supabase project credentials.

Never commit database passwords, service-role keys or secret API keys to GitHub.

Step 5: Prepare the database

Configure the Supabase database with the required tables:

profiles
modules
enrollments
lecture_sessions
attendance
Apply the database security policies and SQL functions required for QR attendance registration, lecturer reporting and analytics.

Step 6: Start the application



npm run dev
Open the local URL displayed in the terminal.

For a fully functional local deployment, the AI reporting server function must also be configured in a compatible server environment.

10. Deployment
SmartAttend is deployed using Vercel.

Deployment Process
Upload the source code to GitHub.
Connect the repository to Vercel.
Select the Vite framework.
Configure the build settings.
Add the required environment variables.
Deploy the application.
Vercel Build Settings
Setting	Value
Framework	Vite
Build command	npm run build
Output directory	dist
Required Environment Variables
Variable	Purpose
VITE_SUPABASE_URL	Supabase project connection
VITE_SUPABASE_ANON_KEY	Supabase publishable key
OPENROUTER_API_KEY	Server-side AI reporting
The OpenRouter API key must be stored as a secret in Vercel.

10.1 Supabase Database and SQL Setup
SmartAttend uses Supabase PostgreSQL to store student profiles, lecturer information, university modules, lecture sessions and attendance records.

Supabase Authentication manages user accounts, while Row Level Security (RLS) controls access to database records.

10.2 Create a Supabase Project
Visit Supabase.
Sign in or create an account.
Click New Project.
Enter SmartAttend as the project name.
Choose a database region.
Create a secure database password.
Select the Free plan for prototype testing.
Click Create Project.
10.3 Create the Database Tables
Open Supabase → SQL Editor → New Query.

Create the following tables:

Table	Purpose
profiles	Stores lecturer and student profile information
modules	Stores university modules and lecturer assignments
enrollments	Links students to their registered modules
lecture_sessions	Stores QR attendance sessions and expiry times
attendance	Records student attendance and timestamps
The database uses UUIDs to identify records and relationships between tables.

10.4 Configure Row Level Security
Enable Row Level Security on all five tables.

The security policies must ensure that:

Students can view their own profiles and attendance.
Students cannot modify another student's attendance.
Lecturers can access attendance records for their assigned modules.
Only authorised lecturers can create attendance sessions.
Students can register attendance only for modules in which they are enrolled.
Important: Do not disable RLS to resolve permission errors.

10.5 Configure Attendance Functions
SmartAttend requires the following PostgreSQL functions:

Function	Purpose
create_attendance_session()	Creates time-sensitive QR attendance sessions
register_attendance()	Validates QR tokens and records student attendance
lecturer_attendance_report()	Retrieves attendance records for lecturer reports
lecturer_attendance_analytics()	Calculates attendance percentages and identifies students below 75%
These functions provide the server-side functionality required for attendance registration and reporting.

The attendance registration function validates:

Student authentication.
QR token validity.
QR expiration.
Module enrolment.
Duplicate attendance submissions.
10.6 Run the SQL Scripts
Open Supabase → SQL Editor.

Run the SQL scripts in this order:

Database schema: Create the required tables and relationships.
Security policies: Configure RLS and database permissions.
Attendance functions: Create secure QR registration functions.
Demonstration data: Create modules and student enrolments.
Reporting functions: Configure lecturer reports and attendance analytics.
Run each script separately and confirm that it completes successfully before proceeding.

Repository requirement: Store these SQL scripts in the GitHub supabase/ folder so another developer can reproduce the database. If a script has not yet been committed, it must be added before submission.

10.7 Create Demonstration Accounts
Navigate to Supabase → Authentication → Users.

Create the following test accounts:

Role	Email
Lecturer	lecturer@demo.test
Student 1	student1@demo.test
Student 2	student2@demo.test
Student 3	student3@demo.test
Assign each account the appropriate role in the profiles table.

The demonstration accounts use synthetic information and must not contain real university student records.

10.8 Add Demonstration Modules
The prototype includes three university modules:

Module code	Module name
CSC101	Introduction to Computing
INF201	Information Systems
MAT101	Mathematics I
Assign these modules to the demonstration lecturer.

Enrol the three demonstration students in all three modules.

This creates nine student-module enrolment records.

10.9 Connect Supabase to SmartAttend
Open Supabase → Project Settings → API Keys, or use the project's Connect option.

Copy:

Supabase Project URL
Supabase Publishable Key
Configure the following environment variables:



env isn’t fully supported. Syntax highlighting is based on Shell.

VITE_SUPABASE_URL=your_supabase_project_url
VITE_SUPABASE_ANON_KEY=your_supabase_publishable_key
For the deployed application, configure these variables in Vercel → Project Settings → Environment Variables.

Never upload database passwords, service-role keys or private API keys to GitHub.

10.9 Verify the Database Connection
After completing the setup:

Open SmartAttend.
Log in using the lecturer test account.
Confirm that CSC101, INF201 and MAT101 appear.
Generate an attendance QR code.
Open SmartAttend on a mobile phone.
Log in using a student test account.
Scan the QR code.
Confirm that attendance is recorded.
Return to the lecturer dashboard.
Verify that the student's attendance appears in the register.
10.10 Verify Attendance Analytics
The system calculates attendance using:

Attendance Percentage = (Completed Lectures Attended ÷ Completed Lectures Held) × 100

Students with attendance below 75% are flagged for lecturer review.

Modules without completed lectures display No completed lectures rather than an inaccurate attendance percentage.



11. Security and Data Privacy
SmartAttend uses:

Supabase Authentication.
PostgreSQL Row Level Security.
Time-sensitive QR codes.
Server-side QR validation.
Duplicate attendance prevention.
Module enrolment verification.
Restricted lecturer reporting.
The prototype uses synthetic student information.

Before institutional deployment, additional security testing and compliance with South Africa's Protection of Personal Information Act (POPIA) will be required.

12. Known Issues and Limitations
SmartAttend is currently a functional prototype.

Known limitations include:

QR code sharing: Students could share QR codes with absent classmates. Time limits reduce this risk but do not eliminate it.
Institutional integration: The system is not integrated with UNIVEN's official student information system.
Demonstration accounts: Current accounts are intended for testing only.
AI availability: OpenRouter free models may be unavailable or rate-limited. The system can provide automated attendance summaries as a fallback.
Attendance verification: QR scanning does not independently prove physical presence in a lecture venue.
Deployment readiness: Further security, accessibility and performance testing is required before university-wide use.
13. Future Improvements
Planned enhancements include:

Improved student attendance dashboards.
Configurable attendance thresholds.
Lecturer attendance corrections.
Advanced attendance analytics.
Enhanced QR verification.
Integration with university systems.
Improved AI-generated reporting.
Performance testing for large lecture groups.
Accessibility improvements.
14. Project Success Indicators
SmartAttend aims to achieve:

At least 50% reduction in attendance capture time.
At least 95% accuracy in attendance records.
Identification of students falling below configured attendance thresholds.
These are project targets and have not yet been validated through formal institutional testing.

15. Project Status
Current status: Functional MVP prototype.

The prototype has demonstrated:

Lecturer and student authentication.
QR code generation and scanning across devices.
Centralised attendance recording.
Attendance reporting.
Attendance percentage calculations.
Early-warning indicators.
AI-assisted or rules-based reporting.
16. Conclusion
SmartAttend demonstrates how digital attendance management can improve administrative efficiency and support student success.

By combining QR code attendance registration, centralised data storage, attendance analytics and AI-assisted reporting, the system provides a foundation for more accurate and accessible university attendance management.

The project is intended for further testing, refinement and potential institutional piloting.
