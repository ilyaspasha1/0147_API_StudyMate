# StudyMate API (`0147_API_StudyMate`)

RESTful backend API for **StudyMate – Student Academic Task Manager**, built with Node.js, Express.js, Sequelize ORM, and a MySQL-compatible relational database (MySQL / MariaDB).

* **Student:** Muhammad Ilyas (`20240140147`)
* **Course:** Mobile Application Development (*Pengembangan Aplikasi Mobile*) — Universitas Muhammadiyah Yogyakarta
* **Companion Android Repository:** [0147-StudyMate](https://github.com/ilyaspasha1/0147-StudyMate)
* **API Repository:** [0147_API_StudyMate](https://github.com/ilyaspasha1/0147_API_StudyMate)
* **Base URL (Local):** `http://localhost:3000/api`
* **Base URL (Android Emulator):** `http://10.0.2.2:3000/api/`

---

## 1. Technologies

| Layer | Package / Tool |
| :--- | :--- |
| Runtime | Node.js (CommonJS, `>=18`) |
| HTTP Framework | Express 4 |
| ORM & Migrations | Sequelize 6 + `sequelize-cli` |
| Database Driver | `mysql2` (MySQL / MariaDB, `utf8mb4`) |
| Authentication | `jsonwebtoken` (JWT Access + Refresh Token Rotation) |
| Password Hashing | `bcryptjs` |
| Validation | `express-validator` |
| Security Middleware | `helmet`, `cors`, `express-rate-limit` |
| Logging | `morgan` (development only; never logs bodies or tokens) |
| Configuration | `dotenv` |
| Testing | Jest + Supertest |

---

## 2. Project Architecture

```text
0147_API_StudyMate/
├── docs/
│   └── postman/
│       ├── StudyMate_API.postman_collection.json
│       └── StudyMate_Local.postman_environment.json
├── src/
│   ├── config/          # env loader & Sequelize database config
│   ├── controllers/     # HTTP request/response orchestration
│   ├── middleware/      # auth/RBAC, validation, error handling
│   ├── migrations/      # 8 versioned Sequelize schema migrations
│   ├── models/          # 8 Sequelize models & associations
│   ├── routes/          # modular Express routers mounted under /api
│   ├── scripts/         # init-db.js & setup-db.js helpers
│   ├── seeders/         # idempotent initial Admin user seeder
│   ├── services/        # business logic, transactions, ActivityLog
│   ├── utils/           # apiResponse, AppError, asyncHandler, ownership, token, password
│   ├── validators/      # express-validator rules per module
│   ├── app.js           # Express app & security middleware wiring
│   └── server.js        # DB bootstrap, HTTP listener & graceful shutdown
├── tests/               # Jest + Supertest integration test suites
├── .env.example         # safe environment variable template
├── .sequelizerc         # Sequelize CLI path configuration
└── jest.config.js       # Jest test runner configuration
```

---

## 3. Prerequisites

* **Node.js** 18+ and **npm**
* **MySQL Server 8.x** or **MariaDB 10.11+** running on port `3306`
* **Postman** (optional, for manual API testing)

---

## 4. Installation & Environment Configuration

1. Clone this repository and install dependencies:
   ```bash
   git clone https://github.com/ilyaspasha1/0147_API_StudyMate.git
   cd 0147_API_StudyMate
   npm install
   ```

2. Copy `.env.example` to `.env` and fill in your local values (**never commit `.env`**):
   ```bash
   cp .env.example .env
   ```

| Variable | Default / Example | Description |
| :--- | :--- | :--- |
| `NODE_ENV` | `development` | `development`, `test`, or `production` |
| `PORT` | `3000` | HTTP server port |
| `TRUST_PROXY` | `false` | Opt-in Express `trust proxy` setting (`false` by default; set to `1`, `true`, or `loopback` only behind a trusted reverse proxy) |
| `DB_HOST` | `127.0.0.1` | MySQL/MariaDB host |
| `DB_PORT` | `3306` | MySQL/MariaDB port |
| `DB_NAME` | `studymate_db` | Primary application database name |
| `DB_TEST_NAME` | `studymate_test` | Isolated database used by Jest tests |
| `DB_USER` | `root` | Database username |
| `DB_PASSWORD` | *(empty)* | Database password |
| `JWT_ACCESS_SECRET` | *(strong random string)* | Signing secret for access tokens |
| `JWT_REFRESH_SECRET` | *(strong random string)* | Signing secret for refresh tokens |
| `JWT_ACCESS_EXPIRES_IN` | `15m` | Access token lifetime |
| `JWT_REFRESH_EXPIRES_IN` | `7d` | Refresh token lifetime |
| `BCRYPT_SALT_ROUNDS` | `10` | Bcrypt work factor |
| `CORS_ORIGIN` | `*` | Comma-separated allowed origins (or `*` for dev) |
| `ADMIN_NAME` | `StudyMate Admin` | Initial seeded Admin display name |
| `ADMIN_EMAIL` | `admin@studymate.local` | Initial seeded Admin email |
| `ADMIN_PASSWORD` | *(strong password)* | Initial seeded Admin password (required by seeder) |

Generate strong secrets quickly with Node:
```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

---

## 5. Database Setup, Migrations & Seeding

The database schema implements all **7 SRS entities** plus **`refresh_tokens`**:

| Table | Purpose | Key Relationships & Notes |
| :--- | :--- | :--- |
| `users` | Student & Admin accounts | `role` (`STUDENT`/`ADMIN`), `accountStatus` (`ACTIVE`/`INACTIVE`), unique `email`, `passwordHash` excluded from API responses |
| `refresh_tokens` | Hashed JWT refresh token storage | FK `userId -> users.id` (`ON DELETE CASCADE`), SHA-256 `tokenHash`, `expiresAt`, `revokedAt` |
| `courses` | Student courses | FK `userId -> users.id`; includes optional `description` reconciled from SRS 3.2.1 |
| `assignments` | Course assignments | FK `userId -> users.id`, FK `courseId -> courses.id` (`ON DELETE RESTRICT` per `SM-FR-019`); `status` (`Planned`, `In Progress`, `Completed`); optional `attachmentRef` from SRS 3.3.1 |
| `notes` | Personal study notes | FK `userId -> users.id`, nullable FK `courseId -> courses.id` (`ON DELETE SET NULL`) |
| `study_schedules` | Planned study sessions | FK `userId -> users.id`, nullable FK `courseId -> courses.id` (`ON DELETE SET NULL`), `duration > 0` |
| `resources` | Local academic file metadata | FK `userId -> users.id`, nullable FK `courseId -> courses.id` (`ON DELETE SET NULL`); includes `description` from `SM-FR-051`; stores `localUri` metadata only (files stay on Android device) |
| `activity_logs` | Immutable Admin audit log | FK `actorUserId -> users.id` (`ON DELETE RESTRICT`), `targetType` (`USER`/`COURSE`/`ASSIGNMENT`), read-only via API |

### Run Full Database Setup
```bash
npm run db:setup
```
Or run steps individually:
```bash
npm run db:init      # Safe CREATE DATABASE IF NOT EXISTS
npm run db:migrate   # Run all Sequelize migrations
npm run db:seed      # Idempotent Admin account seeder
```
To undo the latest migration: `npm run db:migrate:undo`.

---

## 6. Starting the Server & Connecting from Android Emulator

```bash
# Development (auto-reload)
npm run dev

# Production / standard start
npm start
```

Verify the server is live:
```bash
curl http://localhost:3000/api/health
```

### Android Emulator Connection
Configure the Android app (`0147-StudyMate`) base URL as:
```text
http://10.0.2.2:3000/api/
```
For a physical Android device over USB:
```bash
adb reverse tcp:3000 tcp:3000
# Then use http://127.0.0.1:3000/api/
```
*(In deployed environments carrying real user credentials, serve the API over HTTPS as required by SRS Section 4.4 and `SM-NFR-011`.)*

---

## 7. Authentication & Authorization Flow

1. **Register (`POST /api/auth/register`)**: Creates a `STUDENT` account only. Any attempt to pass a non-`STUDENT` role returns `403`. Duplicate emails return `409`.
2. **Login (`POST /api/auth/login`)**: Verifies bcrypt password hash and checks `accountStatus === 'ACTIVE'` (`403` if deactivated). Returns `{ user, accessToken, refreshToken }`.
3. **Protected Requests**: Attach `Authorization: Bearer <accessToken>`. Middleware verifies signature, token type (`access`), user existence, and active status.
4. **Token Refresh (`POST /api/auth/refresh`)**: Sends `{ refreshToken }`. Verifies token signature + DB hash + not revoked + not expired + active account. Atomically revokes the old refresh token and issues a rotated pair (`accessToken`, `refreshToken`). Reusing a revoked token returns `401`.
5. **Logout (`POST /api/auth/logout`)**: Revokes the supplied refresh token (or all active devices when authenticated with `{ "allDevices": true }`).
6. **Role & Ownership Enforcement**:
   * **Students** may only access their own records (`403` for cross-student access or cross-owner `courseId` references).
   * **Admins** manage Student accounts, all Courses, all Assignments, and view read-only Activity Logs (`403` for Students hitting `/api/admin/*`).
   * **Admin Privacy Boundary**: Admins cannot access Student-private `/api/notes`, `/api/schedules`, `/api/resources`, or `/api/dashboard` (`403`).

---

## 8. API Endpoint Reference

All responses use a consistent JSON envelope:
* **Success:** `{ "success": true, "message": "...", "data": ..., "meta": { ... }? }`
* **Error:** `{ "success": false, "message": "...", "errors": [ ... ]? }`

### Health, Auth & Profile
| Method | Endpoint | Auth / Role | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/health` | Public | Server health check |
| `POST` | `/api/auth/register` | Public | Register a new `STUDENT` account |
| `POST` | `/api/auth/login` | Public | Login Student or Admin |
| `POST` | `/api/auth/refresh` | Public | Rotate refresh token & get new access token |
| `POST` | `/api/auth/logout` | Optional Bearer | Revoke refresh token (or all devices) |
| `GET` | `/api/profile` | Student / Admin | Get authenticated user profile |
| `PUT` | `/api/profile` | Student / Admin | Update display name and/or password |

### Student Dashboard & Five CRUDS Modules (`STUDENT` only)
| Method | Endpoint | Query Parameters / Notes |
| :--- | :--- | :--- |
| `GET` | `/api/dashboard` | Summary counts + upcoming assignments & study schedules |
| `GET` | `/api/courses` & `/api/courses/search` | `search`/`q` (name/code/lecturer), `semester`, `page`, `limit` |
| `POST` | `/api/courses` | Create course |
| `GET` | `/api/courses/:id` | Read course + `linkedAssignmentsCount` |
| `PUT` | `/api/courses/:id` | Update course |
| `DELETE` | `/api/courses/:id` | Returns `409` if assignments linked; pass `?force=true` to delete course + linked assignments and unlink notes/schedules/resources |
| `GET` | `/api/assignments` & `/api/assignments/search` | `search`/`q` (title/description), `courseId`, `status`, `dueFrom`, `dueTo`, `sortBy`, `order`, `page`, `limit` |
| `POST` | `/api/assignments` | Create assignment (verifies course ownership) |
| `GET` | `/api/assignments/:id` | Read assignment |
| `PUT` | `/api/assignments/:id` | Update assignment (re-validates course ownership if changed) |
| `DELETE` | `/api/assignments/:id` | Delete assignment |
| `GET` | `/api/notes` & `/api/notes/search` | `search`/`q` (title/content), `courseId`, `page`, `limit` |
| `POST` | `/api/notes` | Create note (optional `courseId`) |
| `GET` | `/api/notes/:id` | Read note |
| `PUT` | `/api/notes/:id` | Update note (`courseId: null` unlinks course) |
| `DELETE` | `/api/notes/:id` | Delete note |
| `GET` | `/api/schedules` & `/api/schedules/search` | Chronological order; `search`/`q` (title/course name/course code), `courseId`, `date`, `dateFrom`, `dateTo`, `status`, `page`, `limit` |
| `POST` | `/api/schedules` | Create study session (`duration > 0`, `YYYY-MM-DD`, `HH:mm`) |
| `GET` | `/api/schedules/:id` | Read study session |
| `PUT` | `/api/schedules/:id` | Update study session |
| `DELETE` | `/api/schedules/:id` | Delete study session |
| `GET` | `/api/resources` & `/api/resources/search` | `search`/`q` (title/fileName/fileType), `courseId`, `fileType`, `page`, `limit` |
| `POST` | `/api/resources` | Create resource metadata + `localUri` |
| `GET` | `/api/resources/:id` | Read resource metadata |
| `PUT` | `/api/resources/:id` | Update resource metadata |
| `DELETE` | `/api/resources/:id` | Delete resource metadata |

### Admin Endpoints (`ADMIN` only)
| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/admin/dashboard` | System statistics + latest 10 `ActivityLog` entries |
| `GET` | `/api/admin/activity-logs` | Read-only paginated/filterable logs (`search`, `actionType`, `targetType`, `actorUserId`) |
| `GET` | `/api/admin/students` & `/search` | List/search students (`search`, `status`, `page`, `limit`) |
| `GET` | `/api/admin/students/:id` | Student detail + course/assignment counts |
| `PUT` | `/api/admin/students/:id` | Update permitted student fields (`name`, `email`, `accountStatus`) |
| `PATCH` | `/api/admin/students/:id/status` | Activate/deactivate student (`ACTIVE` / `INACTIVE`); revokes tokens on deactivation |
| `GET` | `/api/admin/courses` & `/search` | Cross-student course list/search (`userId`, `semester`, `search`) |
| `POST` | `/api/admin/courses` | Create course for specified Student (`userId`) |
| `GET` | `/api/admin/courses/:id` | Read any course with owner details |
| `PUT` | `/api/admin/courses/:id` | Update any course |
| `DELETE` | `/api/admin/courses/:id` | Delete course (`409` if assignments linked unless `?force=true`) |
| `GET` | `/api/admin/assignments` & `/search` | Cross-student assignment list/search (`userId`, `courseId`, `status`, `dueFrom`, `dueTo`) |
| `POST` | `/api/admin/assignments` | Create assignment (enforces `userId === course.userId`) |
| `GET` | `/api/admin/assignments/:id` | Read any assignment |
| `PUT` | `/api/admin/assignments/:id` | Update any assignment |
| `DELETE` | `/api/admin/assignments/:id` | Delete any assignment |

---

## 9. Testing

### Automated Jest + Supertest Integration Tests
Tests initialize and migrate the isolated `studymate_test` database automatically (never touching `studymate_db`):
```bash
npm test
```

### Postman Collection
Import both files from `docs/postman/`:
1. `StudyMate_API.postman_collection.json` (11 folders, 77 requests, ordered for safe sequential Collection Runner execution)
2. `StudyMate_Local.postman_environment.json`

Select **StudyMate Local** as the active environment, set `adminPassword` to match your local `.env` `ADMIN_PASSWORD`, and run Folders 1–11 in order (Negative & Security tests run in Folder 9 while records and tokens are active; destructive deletes and Logout execute last in Folder 11).
