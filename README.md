# EduSphere University — API

A REST backend for the EduSphere University Portal frontend: Node.js, Express, MongoDB/Mongoose, JWT auth with refresh tokens, and role-based authorization for student/teacher/admin. Endpoint shapes match `src/api/*.js` in the frontend project exactly, so pointing the existing UI at this server requires no component changes — see **Connecting the frontend** below.

## Requirements

- Node.js 18+
- A MongoDB instance — local (`mongod`) or a free [Atlas](https://www.mongodb.com/atlas) cluster

## Setup

```bash
npm install
cp .env.example .env      # edit MONGODB_URI and JWT secrets
npm run seed               # populates the database with demo data
npm run dev                 # starts the API on http://localhost:5000
```

Health check: `GET http://localhost:5000/health`

### Demo accounts (created by the seed script)

| Role    | Email                  | Password    |
|---------|-------------------------|-------------|
| Student | student@edusphere.com  | student123  |
| Teacher | teacher@edusphere.com  | teacher123  |
| Admin   | admin@edusphere.com    | admin123    |

`npm run seed` wipes and rebuilds every collection, so it's safe to re-run any time you want a clean slate.

## Architecture

```
src/
├── config/       env.js, db.js
├── models/        Mongoose schemas — User, Student, Teacher, Class, Subject,
│                   TimetableEntry, Grade, Attendance, Assignment, Submission,
│                   Announcement, Notification, Complaint, Event, CalendarEvent,
│                   Conversation, AuditLog
├── middleware/    requireAuth, requireRole, requireSelfOrRole, error handler, rate limiter
├── controllers/    business logic per resource
├── routes/        route → controller wiring, one file per resource
├── utils/          ApiError, asyncHandler, JWT helpers, email stub, audit logger
└── seed/           seed.js — demo data matching the frontend's mock dataset
```

**Auth model:** `User` holds login credentials and account state (role, `isVerified`, `status`). `Student`/`Teacher` hold the profile data and link back via a `user` ref — mirroring the separation already present in the frontend's mock data and `authApi`/`studentApi`/`teacherApi` split.

**Authorization:** every protected route runs `requireAuth` (verifies the JWT, loads `req.user`, rejects suspended accounts) and, where relevant, `requireRole(...)`. Students additionally get an ownership check (`assertCanAccessStudent`) on their own sub-resources — the frontend's `ProtectedRoute` hides UI, but this is the actual enforcement point, matching the "hiding menu items is not security" principle the frontend was built around.

**Tokens:** short-lived access tokens (15m) are verified statelessly; refresh tokens (7d) are stored per-user in `User.refreshTokens` so they can be individually revoked — this is what powers "log out all sessions" in Settings once wired up, and lets `/api/auth/logout` revoke just the current session.

## API reference

All routes are prefixed with `/api`. Protected routes expect `Authorization: Bearer <accessToken>`.

### Auth (`/auth`)
| Method | Path | Access |
|---|---|---|
| POST | `/register` | public — student/teacher only |
| POST | `/login` | public |
| POST | `/logout` | public (revokes the given refresh token) |
| POST | `/refresh` | public (requires valid refresh token) |
| POST | `/verify-email` | public |
| POST | `/resend-verification` | public |
| POST | `/forgot-password` | public |
| POST | `/reset-password` | public |
| GET | `/me` | any authenticated user |

### Students (`/students`)
`GET /me` (student) · `GET /` (teacher/admin, `?search=&classId=&status=&page=&limit=`) · `POST /` (admin) · `GET /:id`, `PUT /:id`, `DELETE /:id` (admin for write) · `GET /:id/transcript`, `/grades`, `/attendance`, `/assignments?classId=`

### Teachers (`/teachers`)
`GET /me` (teacher) · `GET /` (admin) · `POST /` (admin) · `GET /:id`, `PUT /:id`, `DELETE /:id` · `GET /:id/classes`, `/:id/students` · `POST /attendance`, `/grades` (teacher/admin, bulk submit)

### Classes, Courses, Timetable
`GET/POST /classes`, `GET/PUT/DELETE /classes/:id`, `GET /classes/:id/students`
`GET/POST /courses`, `GET/PUT/DELETE /courses/:id`
`GET /timetable/:classId`, `POST/PUT/DELETE /timetable` (admin writes)

### Assignments (`/assignments`)
`GET /` (role-scoped automatically) · `POST /` (teacher/admin) · `GET/PUT/DELETE /:id` · `GET /:id/submissions` (teacher/admin) · `POST /:id/submit` (student) · `PUT /submissions/:submissionId/grade` (teacher/admin)

### Announcements, Complaints, Notifications, Events, Calendar, Messages
`GET/POST /announcements` (post = teacher/admin) · `DELETE /announcements/:id` (admin)
`GET/POST /complaints`, `PUT /complaints/:id/status` (admin)
`GET /notifications`, `PUT /notifications/:id/read`, `PUT /notifications/read-all`
`GET/POST /events` (post = admin) · `GET/POST /calendar` (post = admin)
`GET /messages/conversations`, `POST /messages/conversations`, `GET /messages/conversations/:id`, `POST /messages/conversations/:id/messages`

### Admin (`/admin`) — all admin-only
`GET /dashboard-stats` · `GET/POST /users` · `PUT /users/:id/status` · `GET /audit-logs`

### Search
`GET /search?q=` — students, teachers, classes, courses, announcements

### Departments
`GET /departments` — public (used by the registration form's department picker)

Errors always return `{ message, status }`, matching the shape the frontend's `errorMessages` map already expects for 400/401/403/404/409/422/429/500.

## Connecting the frontend

Already wired. The frontend's `src/api/*.js` files call this server directly via a real axios instance with JWT + refresh-token interceptors (see `src/api/axiosInstance.js` and `AuthContext` in the frontend project). To run both together:

1. Here: `npm install`, `cp .env.example .env`, `npm run seed`, `npm run dev` (port 5000).
2. In the frontend project: `npm install`, `cp .env.example .env` (defaults to `http://localhost:5000/api`), `npm run dev`.
3. Set `CLIENT_URL` in this project's `.env` to match the frontend's dev URL (defaults to `http://localhost:5173`, Vite's default) so CORS allows it.

Currently live end-to-end: authentication (register/login/logout/refresh/verify/reset), all three dashboards, and admin student/teacher/complaint management. The rest of the frontend's pages still read local mock data — see the frontend README's "What's live vs. mock" section for the exact list and the conversion recipe, which is mechanical since every endpoint below already exists and matches what those pages need.

## Security notes

- Passwords are hashed with bcrypt (cost 10); plaintext is never stored or logged.
- `helmet` sets standard security headers; `express-rate-limit` throttles auth endpoints against brute force.
- CORS is locked to `CLIENT_URL` — update it per environment rather than opening it to `*`.
- Refresh tokens are revocable server-side; a password reset also revokes all of a user's existing sessions.
- This project has no test MongoDB instance available in the environment it was built in, so it's verified by static syntax checks and an in-process smoke test of the full middleware/routing/error-handling chain (see the request/response shapes above) — run it yourself against a real database before treating it as production-ready, and add a proper test suite (e.g. Jest + Supertest + `mongodb-memory-server`) as a next step.
- Email sending is stubbed to console output in `src/utils/email.js` — swap in a real provider (SMTP, SendGrid, etc.) before going live; verification and password-reset flows already call through this one function.
