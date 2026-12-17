# Empaxis — Employee Management System

**Empaxis** is a full-stack, role-based Employee Management System (EMS) designed to streamline HR operations, department management, organizational analytics, and employee self-service. Built with **React.js (Vite)**, **Java 17+ / Spring Boot 3.4.4**, **Spring Security**, **Spring Data JPA**, and **MySQL 8.x**, it enforces strict Role-Based Access Control (`ROLE_ADMIN` and `ROLE_EMPLOYEE`), stateful server-side sessions, SPA CSRF protection, and principal-scoped IDOR prevention.

---

## 1. Project Overview

Empaxis provides two dedicated portals behind a unified login experience:
- **Admin Portal (`/admin/*`):** Overview KPIs, Employee Directory (CRUD, search, filter, sort, pagination), Department Management (CRUD, safe delete, employee roster), Analytics & Reports (payroll metrics, department comparisons, CSV export), Broadcast/Targeted Notifications, Audit Logs, Profile, and Settings.
- **Employee Self-Service Portal (`/employee/*`):** Personal Dashboard, My Profile (view HR record + edit permitted contact fields only), My Department, My Salary (strictly principal-scoped), Notifications (read/unread), and Settings (Change Password & Logout).

---

## 2. Technology Stack

| Layer | Technology |
| :--- | :--- |
| **Frontend** | React 19, Vite 6, React Router 7, Fetch API, Plain CSS3 (`Inter` font) |
| **Backend** | Java 17+ (forward-compatible with Java 21), Spring Boot 3.4.4, Maven |
| **Security** | Spring Security (Server-side `HttpSession`, BCrypt, `CookieCsrfTokenRepository` + `SpaCsrfTokenRequestHandler`, CORS, Login Rate Limiting) |
| **ORM & Validation** | Spring Data JPA (Hibernate), Jakarta Bean Validation (`@Valid`) |
| **Database** | MySQL 8.x (runtime), H2 in MySQL mode (automated test suite) |
| **Testing** | JUnit 5, Spring MockMvc, Spring Security Test |

---

## 3. System Architecture

Empaxis follows a decoupled **Client–Server (SPA + REST API)** architecture with stateful server-side HTTP sessions and strict backend layer isolation (`Controller -> Service -> Repository -> Entity`):

```mermaid
flowchart LR
    subgraph Client ["Client Tier (Browser)"]
        React["React.js SPA\n(Vite, React Router, Fetch API, Plain CSS3)"]
    end

    subgraph Server ["Application Tier (Spring Boot 3.4.4 / Java 17+)"]
        Security["Spring Security Filter Chain\n(EMPAXIS_SESSION, CSRF, CORS, Rate Limit)"]
        Controllers["REST Controllers\n(@Valid Request DTOs -> Response DTOs)"]
        Services["Service Layer\n(Business Logic, Principal Ownership, AuditLog)"]
        Repositories["Spring Data JPA Repositories\n(Parameterized JPQL & Aggregations)"]
    end

    subgraph Data ["Data Tier"]
        MySQL[("MySQL 8.x\n(empaxis)")]
    end

    React -- "HTTP/JSON + EMPAXIS_SESSION + X-XSRF-TOKEN" --> Security
    Security --> Controllers
    Controllers --> Services
    Services --> Repositories
    Repositories -- "JDBC" --> MySQL
```

### Repository Structure
```text
d:\EMP MANAGEMENT\
├── backend/                 # Spring Boot 3.4.4 / Java 17+ Maven application
├── frontend/                # React.js + Vite + Plain CSS3 SPA
├── database/
│   ├── schema.sql           # MySQL 8.x DDL (7 normalized tables, FKs, indexes)
│   └── seed.sql             # Demo departments, BCrypt users, employees, notifications, audit logs
├── docs/
│   ├── phase-1-specification.md
│   ├── phase-2-system-architecture.md
│   ├── phase-3-database-design.md
│   └── phase-4-ui-ux-design.md
└── README.md
```

---

## 4. Database & ER Diagram

The MySQL schema ([database/schema.sql](database/schema.sql)) is normalized to 3NF across 7 tables:
- `departments` — Department codes, names, descriptions, and locations (`ON DELETE RESTRICT` from `employees`).
- `users` — Authentication credentials (`email`, BCrypt `password_hash`, `role` `ADMIN | EMPLOYEE`, `is_active`, `last_login_at`).
- `employees` — HR & compensation records linked 1:1 to `users` and N:1 to `departments`.
- `notifications` — Targeted and broadcast notifications with per-recipient `is_read` tracking.
- `audit_logs` — Administrative mutation trail (`actor_user_id`, `action`, `entity_type`, `entity_id`, `details`).
- `password_reset_tokens` — SHA-256 hashed single-use reset tokens with 15-minute expiry.
- `admin_login_otps` — SHA-256 hashed 6-digit Admin login OTPs with expiry, attempt counter, and single-use flag.

```mermaid
erDiagram
    DEPARTMENTS ||--o{ EMPLOYEES : "contains"
    USERS ||--o| EMPLOYEES : "authenticates"
    USERS ||--o{ NOTIFICATIONS : "receives"
    USERS ||--o{ NOTIFICATIONS : "creates"
    USERS ||--o{ AUDIT_LOGS : "performs"
    USERS ||--o{ PASSWORD_RESET_TOKENS : "requests"
    USERS ||--o{ ADMIN_LOGIN_OTPS : "verifies_otp"
```

---

## 5. REST API Documentation

### Authentication (`/api/auth`)
| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/auth/csrf` | Public | Issues `XSRF-TOKEN` cookie for SPA |
| `POST` | `/api/auth/login` | Public | Authenticates `EMPLOYEE` via email + password (`ADMIN` rejected with `403 Forbidden`) |
| `POST` | `/api/auth/admin/request-otp` | Public | Validates allowed admin domain (`empaxis.com`) & issues 6-digit OTP |
| `POST` | `/api/auth/admin/verify-otp` | Public | Verifies Admin OTP, creates `EMPAXIS_SESSION`, logs `ADMIN_OTP_LOGIN` |
| `POST` | `/api/auth/logout` | Authenticated | Invalidates session & clears cookie |
| `GET` | `/api/auth/me` | Authenticated | Returns current authenticated user summary & role |
| `POST` | `/api/auth/change-password` | Authenticated | Verifies current password and updates BCrypt hash |
| `POST` | `/api/auth/forgot-password` | Public | Issues SHA-256 reset token (returns `200 OK` uniformly) |
| `POST` | `/api/auth/reset-password` | Public | Validates token and updates password |

### Admin Endpoints (`ROLE_ADMIN`)
| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` / `POST` | `/api/employees` | Paginated search/filter/sort list; atomic User + Employee creation |
| `GET` / `PUT` / `DELETE` | `/api/employees/{id}` | View, update, or delete employee (writes `audit_logs`) |
| `GET` / `POST` | `/api/departments` | List departments with stats; create department |
| `GET` / `PUT` / `DELETE` | `/api/departments/{id}` | Details + employees; update; safe delete (`409 Conflict` if assigned) |
| `GET` | `/api/analytics/overview` | Total employees, departments, monthly payroll, avg salary, recent hires |
| `GET` | `/api/analytics/departments` | Department-wise headcount, avg salary, and payroll comparison |
| `GET` | `/api/analytics/salary` | Total payroll, average, minimum, and maximum salary |
| `GET` | `/api/analytics/export/csv` | Downloads `text/csv` payroll & employee report |
| `POST` | `/api/admin/notifications` | Sends notification to a specific user or broadcasts to all employees |
| `GET` | `/api/admin/audit-logs` | Paginated administrative audit log feed |

### Employee Self-Service (`ROLE_EMPLOYEE`) & Shared Notifications
| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/employee/me` | `ROLE_EMPLOYEE` | Personal profile & dashboard summary (principal-derived) |
| `PUT` | `/api/employee/me` | `ROLE_EMPLOYEE` | Updates permitted fields only (`phone`, `address`, `emergencyContact`) |
| `GET` | `/api/employee/me/salary` | `ROLE_EMPLOYEE` | Own salary details (principal-derived) |
| `GET` | `/api/employee/me/department` | `ROLE_EMPLOYEE` | Own department details & headcount (principal-derived) |
| `GET` | `/api/employee/me/notifications` | `ROLE_EMPLOYEE` | Own notifications list |
| `GET` | `/api/notifications` | Authenticated | Current user's notifications |
| `PUT` | `/api/notifications/{id}/read` | Authenticated | Marks own notification as read (ownership verified) |

---

## 6. Authentication & CSRF Flow

1. On load, the React SPA calls `GET /api/auth/csrf` and `GET /api/auth/me` with `credentials: 'include'`.
2. Spring Security sets `XSRF-TOKEN` (`HttpOnly=false`) via `CookieCsrfTokenRepository.withHttpOnlyFalse()` and validates `X-XSRF-TOKEN` on all state-changing requests via `SpaCsrfTokenRequestHandler`.
3. **Employee Sign In (`POST /api/auth/login`):** `LoginRateLimitFilter` enforces brute-force protection (default: max 5 attempts per 15 minutes), BCrypt validates the password, and Spring Security issues the `EMPAXIS_SESSION` cookie (`HttpOnly=true`, `SameSite=Lax`). Admin accounts attempting password login on `/api/auth/login` are rejected with `403 Forbidden` (`"Administrators must sign in using OTP verification."`).
4. **Admin Domain-Restricted OTP Sign In:**
   - `POST /api/auth/admin/request-otp` validates that the email belongs to an allowed domain configured in `app.security.admin.allowed-email-domains` (default `empaxis.com`; non-matching domains or non-admin accounts receive `403 Forbidden`), generates a 6-digit `SecureRandom` OTP, stores its SHA-256 hash in `admin_login_otps`, and returns `{ message, expiresInMinutes, devOtp }` (`devOtp` only when `expose-dev-otp=true`).
   - `POST /api/auth/admin/verify-otp` validates the OTP hash, expiry, and max attempts, creates `EMPAXIS_SESSION`, logs `ADMIN_OTP_LOGIN` to `audit_logs`, and returns `UserSummaryResponse`.
5. No session tokens or JWTs are ever stored in `localStorage` or `sessionStorage`.

---

## 7. Authorization & Ownership Rules

- **Dual-Layer RBAC:** Enforced via `SecurityFilterChain` URL matchers and `@EnableMethodSecurity` (`@PreAuthorize`) annotations.
- **IDOR Prevention:** `/api/employee/me/**` endpoints never accept an `employeeId` or `userId` parameter. The backend resolves the authenticated user exclusively from `SecurityContextHolder` and queries `findByUserId(currentUserId)`.
- **Notification Ownership:** `PUT /api/notifications/{id}/read` verifies `notification.recipientUserId == currentUserId`, returning `403 Forbidden` otherwise.
- **DTO Isolation:** Controllers never accept or return JPA entities; all payloads pass through validated DTOs and mappers.

---

## 8. Local Installation & Environment Configuration

### Prerequisites
- **Java:** JDK 17 or higher (`java -version`)
- **Maven:** 3.9+ (`mvn -version`)
- **Node.js & npm:** Node 18+ / 20+ (`node -v`, `npm -v`)
- **MySQL:** MySQL 8.x running locally

### 1. Initialize the MySQL Database
```bash
mysql -u root -p < database/schema.sql
mysql -u root -p < database/seed.sql
```

### 2. Configure Backend Environment Variables
`backend/src/main/resources/application.properties` reads standard environment variables with local defaults:

| Variable | Default Value |
| :--- | :--- |
| `DB_URL` | `jdbc:mysql://localhost:3306/empaxis?useSSL=false&allowPublicKeyRetrieval=true&serverTimezone=UTC` |
| `DB_USERNAME` | `root` |
| `DB_PASSWORD` | `root` |
| `SERVER_PORT` | `8080` |
| `CORS_ALLOWED_ORIGINS` | `http://localhost:5173,http://127.0.0.1:5173` |
| `ADMIN_ALLOWED_DOMAINS` (`app.security.admin.allowed-email-domains`) | `empaxis.com` |
| `ADMIN_OTP_EXPIRY_MINUTES` | `5` |
| `ADMIN_OTP_MAX_ATTEMPTS` | `5` |
| `ADMIN_EXPOSE_DEV_OTP` | `true` |

Example PowerShell setup:
```powershell
$env:DB_URL="jdbc:mysql://localhost:3306/empaxis?useSSL=false&allowPublicKeyRetrieval=true&serverTimezone=UTC"
$env:DB_USERNAME="root"
$env:DB_PASSWORD="your_mysql_password"
```

---

## 9. Running & Testing Instructions

### Option A: Quick Start (`dev` Profile — No MySQL Setup Required)
Empaxis includes a `dev` Spring profile backed by an in-memory H2 database (MySQL compatibility mode) and `DevDataSeeder` so you can run the full application immediately:

1. **Start the Backend (`http://localhost:8080`):**
   ```powershell
   cd backend
   mvn spring-boot:run "-Dspring-boot.run.profiles=dev"
   ```
2. **Start the Frontend (`http://localhost:5173`):**
   ```powershell
   cd frontend
   npm install
   npm run dev
   ```
3. **Open the App:** Visit **`http://localhost:5173`** in your browser.

### Option B: Full MySQL 8.x Mode
1. Load `database/schema.sql` and `database/seed.sql` into MySQL (see Section 8).
2. Set `DB_URL`, `DB_USERNAME`, and `DB_PASSWORD` in your environment.
3. Start the backend (`cd backend; mvn spring-boot:run`) and frontend (`cd frontend; npm run dev`), then open **`http://localhost:5173`**.

### Automated Tests & Production Build
- **Backend tests (20 JUnit 5 + MockMvc tests, H2 MySQL mode):**
  ```powershell
  cd backend
  mvn test
  ```
- **Frontend production build check:**
  ```powershell
  cd frontend
  npm run build
  ```

### Demo Accounts & How to Sign In
- **Admin Sign In (Domain-Restricted OTP):**
  1. On the login page, switch to the **Admin Sign In (OTP)** tab.
  2. Enter `admin@empaxis.com` (must match `app.security.admin.allowed-email-domains`, default `empaxis.com`) and click **Send OTP**.
  3. Enter the 6-digit `devOtp` shown in the local dev banner (or backend console) to sign in.
- **Employee Sign In (Email + Password):**
  - `alice@empaxis.com`, `bob@empaxis.com`, `carol@empaxis.com`, `david@empaxis.com`, or `eva@empaxis.com` with password **`Employee@123`**.

---

## 10. Documentation Index
- [Phase 1: Requirement Analysis & Project Planning](docs/phase-1-specification.md)
- [Phase 2: System Architecture](docs/phase-2-system-architecture.md)
- [Phase 3: Database Design](docs/phase-3-database-design.md)
- [Phase 4: UI/UX Design Specification](docs/phase-4-ui-ux-design.md)
