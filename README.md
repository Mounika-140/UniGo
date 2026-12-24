# UniGo – Smart Inter-Collegiate Event Management Platform

**Your campus. Beyond boundaries.** Discover college events, register, check in with a QR pass and verify participation certificates. Organizers manage their own events and payments. Platform administrators review applications and monitor activity across colleges.

## Run on Windows

Install a JDK (17 or 21), Apache Maven 3.9 and Node.js 22 with npm. Check `java -version`, `javac -version`, `mvn -version` and `node -v`. Unzip the project and open PowerShell in the directory containing this README. The default profile needs no database installation.

For a single URL, run the following commands in order, stopping if a build fails.

```powershell
Set-Location frontend
npm ci
npm run build
Set-Location ../backend
mvn clean test
New-Item -ItemType Directory -Force target/classes/static
Copy-Item -Recurse -Force ../frontend/dist/* target/classes/static/
mvn package -DskipTests
java -jar target/unigo-1.0.0.jar
```

Open http://localhost:8080/ and check http://localhost:8080/api/health. Wait for the initial demo data to load before signing in. Run the JAR from the same backend directory each time. Stop the running JAR with Ctrl+C before rebuilding so Maven never replaces a live archive. A clean build removes target, so repeat the copy before packaging.

For live development, use two PowerShell terminals starting at the project root.

```powershell
Set-Location backend
mvn spring-boot:run
```

```powershell
Set-Location frontend
npm ci
npm run dev
```

Visit http://127.0.0.1:5173/ for the Vite server. It proxies /api to Spring on port 8080. Use one origin throughout a session. React Router uses fragment URLs such as /#/explore, /#/event/1 and /#/verify/ID so refreshes work on the same host. Use the single URL build when sharing verification links.

## Demo accounts

The initial H2 demonstration password is **UniGo123!** for every row. Use these credentials only on a local machine. The demo PhonePe number is illustrative. Never transfer money to it.

| Role | Email | Example use |
|---|---|---|
| STUDENT | student@unigo.demo | Mira's rejected CodeSprint reference, Robotics Lab pass and Forum certificate |
| STUDENT | kabir@unigo.demo | Pending payment and an existing check-in |
| STUDENT | priya@unigo.demo | Verified payment |
| COLLEGE_ADMIN | college@unigo.demo | Riverdale events, attendance and certificates |
| COLLEGE_ADMIN | arts@unigo.demo | Lakeside events |
| COLLEGE_ADMIN | pending@unigo.demo | Refresh approval status |
| SUPER_ADMIN | admin@unigo.demo | Applications, users, colleges and platform events |

1. Browse without signing in. Search by title, college or venue. Filter by category, college, fee or date status. Register from an event to keep it selected through authentication.
2. Register for a free event or submit a unique 6–40 character payment reference. Organizers receive payments directly through PhonePe. UniGo never handles funds. In Registrations, the owner checks the external receipt and verifies or rejects it. A rejection permits a different reference while registration is open.
3. Download the complete PDF from My Passes. In another browser profile, sign in as the owning administrator. Select Robotics Lab under Attendance and scan Mira's code on the first demo day. A camera needs HTTPS or localhost and permission. Alternatively upload a QR screenshot or type the pass ID. The scanner stops after a result. Restart it for each participant.
4. Check the completed Future Cities Forum under Certificates. The scheduler checks every minute for completed, attended and confirmed registrations. Regeneration refreshes the issue time and preserves the verification ID. A public lookup shows the participant, host, event, dates and ID. A local QR URL points at the local machine. Use the deployed domain to scan from other devices.
5. In Reports, select the Forum. The initial two verified entries at ₹200 each total ₹400. The full demo starts at ₹550 including CodeSprint. Date filters include both endpoints and apply to registration dates. User and college totals are platform counts. Event totals and categories follow the event selector. Attendance divides checked-in by confirmed participants. CSV exports use the same authorized rows as the charts.
6. For college onboarding, apply using a new college and email. An approved or pending application reserves the normalized college name. Review under Super Admin → Admin Requests, then refresh the applicant's status. Rejection releases the college name. The Super Admin login is also available at /#/super.

## Architecture and data

React 18, Vite, React Router, Lucide, Recharts and html5-qrcode provide the UI. Spring Boot 3, Spring Security, BCrypt, Spring Data JPA and Hibernate provide the API and storage. ZXing renders QR images. OpenPDF produces both PDFs, with Liberation Serif fonts and license bundled in backend resources. See IMAGE_CREDITS.md for local photographs.

Controllers validate request DTOs and map responses. CampusService handles account and event rules. AdvancedController handles transactional check-in and issuance, with CertificatePdf drawing the documents. Repositories enforce unique keys and acquire database locks. Each college is represented by its administrator's reserved normalized college key. Attendance and certificate fields live on the unique student/event registration. Each has at most one current value. Payments and registration history survive restarts. The profile changes the display name only.

Events use Asia/Kolkata calendar dates. Registration includes the first event day, closes the following day and stays closed for the rest of a multi-day event. Check-in includes both event dates. Completed events are archived. Events with registrations cannot be deleted and their price and payment number are locked.

Demo data is seeded once, with dates relative to first launch. Persistent H2 uses backend/data/unigo-v2.mv.db when launched from backend. To try a fresh demo, stop the server and move the data folder to a backup location. Never commit this folder.

## REST reference

Paths below have the /api prefix. GET /session returns user, demo, csrfHeader and csrfToken. Keep the session cookie and send the token under that header for every mutation, including login and logout. Refresh the token after authentication changes. Use JSON except for form-encoded login. Validation errors normally contain a message. Expect 401 for missing login, 403 for authorization or CSRF, 400 for invalid values, 404 for missing records and 409 for conflicts.

| Access | Method and path | Body or response |
|---|---|---|
| Public | GET /health, /stats, /events, /events/{id}, /events/{id}/cover | Health, counts, catalog, details, custom image |
| Public | GET /verify/{verificationId} | Public certificate record |
| Public | POST /register | name, email, password, college, role (student or college admin) |
| Public | POST /login | email, password, role in uppercase |
| Session | POST /logout, PATCH /profile | Logout or JSON name update |
| Student | POST /student/events/{id}/register | Optional paymentReference for free events, required for paid events |
| Student | GET /student/registrations | Own registration history |
| Student | GET /student/pass/{registrationId}, append /qr or /ticket | Pass metadata, PNG or PDF |
| Student | GET /student/certificate/{registrationId} | Participation PDF |
| Owner | GET or POST /admin/events, PUT or DELETE /admin/events/{id} | Owned events and management |
| Owner | GET /admin/events/{id}/participants | Participants for one event |
| Owner | PATCH /admin/events/{id}/participants/{registrationId}/payment | decision VERIFIED or REJECTED |
| Owner | POST /admin/checkin/{eventId} | passId |
| Owner | POST /admin/issue/{registrationId} | Generate or regenerate |
| Admin | GET /admin/certificate/{registrationId} | Authorized PDF |
| Admin | GET /admin/records, /admin/analytics, /admin/report | Scoped rows, summary, basic CSV. The five filtered CSVs are generated in the browser from records |
| Super Admin | GET /review/admins, /review/users | Applications and account directory |
| Super Admin | PATCH /review/colleges/{id} | Correct the registered host name using JSON name. Changes the displayed host on events and certificates |
| Super Admin | PATCH /review/admins/{id} | decision APPROVED or REJECTED |

Example event body (choose future local dates).

```json
{"title":"Campus Cup","category":"Sports","description":"Basketball finals","venue":"North Court","eventDate":"2030-03-01","endDate":"2030-03-02","entryType":"FREE","fee":0,"paymentPhone":null,"cover":"Sports"}
```

Paid entry uses PAID, a positive fee and a 10-digit Indian PhonePe number. Covers accept a gallery key, null for category default or a JPEG/PNG data URL up to 2 MiB decoded and 16 megapixels. The server checks format, dimensions and decodability. Custom covers are stored with the event in the database, so no writable web disk is needed. Back up the database including image data. Large catalogs may need separate object storage and pagination.

## Database and production setup

Use actual environment variables. Spring does not automatically load .env. The example file documents keys for shell, host or Docker injection. Use private, unique credentials. Both external profiles disable demo seeding.

- **MySQL** — Create an empty utf8mb4 database and a dedicated user with schema and data privileges. Set SPRING_PROFILES_ACTIVE=mysql, DB_URL=jdbc:mysql://localhost:3306/unigo_v2?serverTimezone=Asia/Kolkata, DB_USERNAME, DB_PASSWORD and all three ADMIN variables before running Spring.
- **PostgreSQL** — Set SPRING_PROFILES_ACTIVE=postgres, DB_URL to a JDBC URL such as jdbc:postgresql://host:5432/unigo?sslmode=require, DB_USERNAME and DB_PASSWORD. Docker also accepts Render's DATABASE_URL with separate credentials and builds the JDBC URL. COOKIE_SECURE defaults to true for HTTPS. Set it to false only for local HTTP testing.
- **Bootstrap** — ADMIN_EMAIL, ADMIN_PASSWORD (at least eight characters, at most 72 UTF-8 bytes) and ADMIN_COLLEGE configure the first platform account. Changing them later does not reset an existing account. PORT sets the listening port. Hibernate uses schema update. Back up production data and review schema changes before upgrades.
- **Docker** — Run `docker build -t unigo .` from the project root, then `docker run --rm --env-file .env -p 10000:10000 unigo` with a configured PostgreSQL service accessible from the container. The default image profile is postgres. Never publish the demo profile.
- **Render** — Push the extracted project to a private GitHub repository with render.yaml at the root. Choose New → Blueprint in Render, connect the repository, review region, plan and database retention, then enter private ADMIN_EMAIL and ADMIN_PASSWORD. Set ADMIN_COLLEGE to the platform host. The blueprint connects PostgreSQL by internal credentials. Confirm /api/health returns UP over HTTPS, sign in at /#/super and approve the first college. Check deployed verification URLs. Free web instances can sleep, delaying automated issuance. Free databases can expire. Choose a durable plan and scheduled backups for ongoing use. Web filesystem changes do not persist across redeploys. Session cookies must be renewed after a restart.

## Troubleshooting

- Use a JDK with javac available to Maven. Check JAVA_HOME if release 17 is unsupported.
- A backend-only development process serves APIs. Run Vite or package the frontend for the homepage.
- If H2 reports a file lock, stop other instances using the same working directory. For a 403 after timeout, reload and sign in to renew CSRF and session cookies.
- For missing camera access, check browser permissions and HTTPS. Crop QR images to one clear code. The upload accepts images, so take a screenshot of a PDF pass.
- For missing certificates, check the event end date, payment status, attendance and scheduler, then refresh. Registration IDs, pass IDs and public verification IDs serve different purposes.
- Run `mvn test` from backend for isolated in-memory tests. They exercise role restrictions, approvals, registration, payment, CSRF, attendance and certificate rules.

## Verification record

The delivery build used npm install, Vite production build and Maven compilation, tests and packaging. Four JUnit tests passed. A combined frontend and backend JAR ran with persistent H2. Chromium checks covered the public catalog, mobile and desktop layouts, registration return after sign-in, student passes, public verification, organizer reporting and platform monitoring. Automated API checks covered image validation, payment review, concurrent check-in and authorization. Both PDF QR codes were decoded from rendered pages. The camera test used a virtual video device.

Docker configuration validation passed. A runtime-only container using the locally built application JAR on Eclipse Temurin 17 returned UP. Full multi-stage Docker layer extraction exceeded the test workspace disk capacity. Windows, a physical webcam, MySQL, PostgreSQL and a live Render deployment were not exercised. The written visual specification guided the design because the referenced screenshot was unavailable.
