# EMPAXIS – Phase 2: System Architecture

This document defines the technical architecture, layered backend design, frontend structure, security & RBAC model, REST API contract, error handling, and end-to-end data flows for **Empaxis**, built on **React.js (Vite)**, **Java 21 / Spring Boot 3 (Maven)**, **Spring Security**, **Spring Data JPA (Hibernate)**, and **MySQL 8.x**.

---

## 1. High-Level System Architecture

Empaxis follows a decoupled **Client–Server (SPA + REST API)** architecture using **stateful server-side HTTP sessions**:

```mermaid
flowchart LR
    subgraph Client ["Client Tier (Browser)"]
        React["React.js SPA\n(React Router, Fetch API, Plain CSS3)"]
    end

    subgraph Server ["Application Tier (Spring Boot 3 / Java 21)"]
        Security["Spring Security Filter Chain\n(Session Auth, CSRF, CORS, Rate Limit)"]
        Controllers["Controller Layer\n(REST Endpoints & @Valid DTOs)"]
        Services["Service Layer\n(Business Logic, RBAC Ownership, Audit)"]
        Repositories["Repository Layer\n(Spring Data JPA / JPQL)"]
    end

    subgraph Data ["Data Tier"]
        MySQL[("MySQL 8.x\n(Relational Data)")]
    end

    React -- "HTTP/JSON + JSESSIONID + X-XSRF-TOKEN" --> Security
    Security --> Controllers
    Controllers --> Services
    Services --> Repositories
    Repositories -- "Parameterized SQL (JDBC)" --> MySQL
```

### Key Architectural Decisions
1. **Stateful Server-Side Sessions:** Spring Security manages authenticated sessions via `HttpSession` (`JSESSIONID` cookie with `HttpOnly=true`, `SameSite=Lax`, and `Secure=true` in HTTPS environments). No JWTs or session tokens are stored in `localStorage` or `sessionStorage`, eliminating XSS token theft.
2. **SPA CSRF Protection:** Uses `CookieCsrfTokenRepository.withHttpOnlyFalse()` paired with `SpaCsrfTokenRequestHandler` so React reads the `XSRF-TOKEN` cookie and sends `X-XSRF-TOKEN` on all state-changing requests (`POST`, `PUT`, `PATCH`, `DELETE`).
3. **Strict Layer Isolation & DTOs:** `Controller -> Service -> Repository -> Entity`. JPA entities are **never** exposed in controller inputs or outputs; dedicated Request/Response DTOs and Mappers prevent over-posting and sensitive field leaks.
4. **Local Development Proxy:** Vite proxies `/api` requests to `http://localhost:8080` during development so cookies and CSRF headers operate seamlessly on the same origin.

---

## 2. Frontend Architecture (React.js + Vite)

```text
frontend/
├── index.html
├── vite.config.js               # Dev proxy: /api -> http://localhost:8080
└── src/
    ├── main.jsx                 # App entry point, global CSS imports
    ├── App.jsx                  # BrowserRouter & route definitions
    ├── api/
    │   └── apiClient.js         # Fetch wrapper (credentials: 'include', X-XSRF-TOKEN, error normalization)
    ├── auth/
    │   ├── AuthContext.jsx      # Session hydration (/api/auth/me), login, logout, role state
    │   ├── ProtectedRoute.jsx   # Redirects unauthenticated users to /login
    │   └── RoleRoute.jsx        # Enforces ROLE_ADMIN or ROLE_EMPLOYEE route access
    ├── components/              # Reusable UI (Card, DataTable, Modal, Toast, LoadingState, ErrorState, EmptyState)
    ├── layouts/
    │   ├── AdminLayout.jsx      # Fixed/collapsible/mobile sidebar + topbar for ADMIN
    │   └── EmployeeLayout.jsx   # Fixed/collapsible/mobile sidebar + topbar for EMPLOYEE
    ├── pages/
    │   ├── auth/                # LoginPage, ForgotPasswordPage, ResetPasswordPage
    │   ├── admin/               # Dashboard, Employees, Departments, Analytics, Notifications, Profile, Settings
    │   └── employee/            # Dashboard, Profile, Department, Salary, Notifications, Settings
    ├── styles/                  # Plain CSS3 design tokens & layout stylesheets (Inter font)
    └── utils/                   # Currency/date formatters, CSV export trigger, validators
```

---

## 3. Backend Layered Architecture (Java 21 + Spring Boot 3)

```text
backend/src/main/java/com/empaxis/
├── EmpaxisApplication.java
├── config/          # SecurityConfig, CorsConfig, WebConfig, OpenApi/Jackson config
├── controller/      # AuthController, EmployeeController, DepartmentController,
│                    # AnalyticsController, EmployeeSelfServiceController,
│                    # NotificationController, AuditLogController
├── service/         # Service interfaces & *Impl classes (AuthService, EmployeeService,
│                    # DepartmentService, AnalyticsService, NotificationService, AuditLogService)
├── repository/      # Spring Data JPA repositories + custom JPQL & aggregation queries
├── entity/          # User, Employee, Department, Notification, AuditLog, PasswordResetToken, AdminLoginOtp
├── dto/
│   ├── request/     # LoginRequest, EmployeeRequest, DepartmentRequest, ProfileUpdateRequest, etc.
│   └── response/    # UserSummaryResponse, EmployeeResponse, DepartmentResponse, AnalyticsResponse, etc.
├── mapper/          # Pure DTO <-> Entity mappers (no entity leakage)
├── security/        # CustomUserDetailsService, CustomUserDetails, SecurityUtils,
│                    # SpaCsrfTokenRequestHandler, LoginRateLimitFilter
├── validation/      # Custom Jakarta validation annotations & validators
├── exception/       # GlobalExceptionHandler (@RestControllerAdvice), ResourceNotFoundException,
│                    # ConflictException, UnauthorizedException, BadRequestException, ApiError
└── util/            # CsvExportUtil, TokenHashUtil
```

### Layer Responsibilities
- **Controller:** Parses HTTP requests, runs `@Valid` Jakarta Bean Validation, delegates to Service, returns `ResponseEntity<DTO>` with proper HTTP status codes.
- **Service:** Executes business rules, transactional boundaries (`@Transactional`), principal-based ownership checks, and audit logging (`AuditLogService`).
- **Repository:** Executes parameterized Spring Data JPA and JPQL queries (including pagination, dynamic filtering, and analytics aggregations).
- **Entity:** Maps normalized MySQL tables with JPA relationships, constraints, and audit timestamps.
- **DTO & Mapper:** Decouples API contracts from database schema; prevents mass assignment and sensitive column exposure.
- **Security:** Enforces authentication, RBAC (`ROLE_ADMIN`, `ROLE_EMPLOYEE`), CSRF, CORS, session lifecycle, and login rate limiting.
- **Exception:** Centralizes error translation via `@RestControllerAdvice` into a consistent JSON `ApiError` payload.

---

## 4. Authentication & Session Lifecycle

```mermaid
sequenceDiagram
    actor User
    participant React as React SPA
    participant Sec as Spring Security
    participant DB as MySQL

    React->>Sec: GET /api/auth/csrf
    Sec-->>React: 200 OK + Set-Cookie: XSRF-TOKEN
    User->>React: Submit email & password on /login
    React->>Sec: POST /api/auth/login (credentials: 'include', X-XSRF-TOKEN)
    Sec->>Sec: LoginRateLimitFilter check
    Sec->>DB: Load User by email
    DB-->>Sec: User (BCrypt hash, role, is_active)
    Sec->>Sec: Verify BCrypt password & is_active
    alt Invalid credentials or inactive
        Sec-->>React: 401 Unauthorized ("Invalid email or password")
    else Valid credentials
        Sec->>DB: Update last_login_at, create HttpSession
        Sec-->>React: 200 OK + Set-Cookie: JSESSIONID + UserSummaryResponse
        alt role == ROLE_ADMIN
            React-->>User: Navigate to /admin/dashboard
        else role == ROLE_EMPLOYEE
            React-->>User: Navigate to /employee/dashboard
        end
    end
```

### Key Auth Flows
- **Employee Password Login (`POST /api/auth/login`):** Authenticates `EMPLOYEE` accounts using email and BCrypt password. If an `ADMIN` account attempts password login on `/api/auth/login`, the backend rejects the request with `403 Forbidden` (`"Administrators must sign in using OTP verification."`).
- **Admin Domain-Restricted OTP Login:**
  - `POST /api/auth/admin/request-otp` (`{ "email" }`): Validates the email domain against `app.security.admin.allowed-email-domains` (default `empaxis.com`; non-matching domains or non-admin accounts are rejected with `403 Forbidden`). Generates a 6-digit `SecureRandom` OTP, invalidates prior unused OTPs, stores its SHA-256 hash in `admin_login_otps` (`app.security.admin.otp-expiry-minutes`, default `5`), and returns `{ message, expiresInMinutes, devOtp }` (`devOtp` included only when `app.security.admin.expose-dev-otp=true`).
  - `POST /api/auth/admin/verify-otp` (`{ "email", "otp" }`): Validates domain, active `ADMIN` user, and unexpired/unused OTP hash (incrementing `attempts` on failure and locking after `app.security.admin.otp-max-attempts`, default `5`). Marks `used = true`, creates the server-side `HttpSession`, updates `last_login_at`, logs `ADMIN_OTP_LOGIN` to `audit_logs`, and returns `UserSummaryResponse`.
- **Session Hydration:** On app startup, React calls `GET /api/auth/me` with `credentials: 'include'`. If `200 OK`, `AuthContext` hydrates the user; if `401`, user is treated as unauthenticated.
- **Logout:** `POST /api/auth/logout` invalidates `HttpSession`, clears `JSESSIONID`, and clears `SecurityContextHolder`.
- **Change Password:** `POST /api/auth/change-password` verifies `currentPassword` against the stored BCrypt hash before encoding and saving `newPassword`.
- **Forgot / Reset Password:** `POST /api/auth/forgot-password` generates a cryptographically random token, stores its SHA-256 hash in `password_reset_tokens` with a 15-minute expiry, and always returns `200 OK` (preventing email enumeration). `POST /api/auth/reset-password` validates the token hash, expiry, and `used = false` before updating the password and marking the token used.
- **Brute-Force Protection:** `LoginRateLimitFilter` throttles repeated failed login attempts per IP/email and returns `429 Too Many Requests` when exceeded.

---

## 5. Role-Based Access Control (RBAC) & IDOR Prevention

Authorization is enforced at **three layers**:

1. **URL-Level (`SecurityFilterChain`):**
   - `GET /api/auth/csrf`, `POST /api/auth/login`, `POST /api/auth/admin/request-otp`, `POST /api/auth/admin/verify-otp`, `POST /api/auth/forgot-password`, `POST /api/auth/reset-password` → `permitAll()`
   - `/api/employees/**`, `/api/departments/**`, `/api/analytics/**`, `/api/admin/**` → `hasRole("ADMIN")`
   - `/api/employee/me/**` → `hasRole("EMPLOYEE")`
   - `/api/auth/me`, `/api/auth/logout`, `/api/auth/change-password`, `/api/notifications/**` → `authenticated()`
   - Any other `/api/**` → `authenticated()` (deny by default)
2. **Method-Level (`@EnableMethodSecurity`):**
   - Controllers/services use `@PreAuthorize("hasRole('ADMIN')")` or `@PreAuthorize("hasRole('EMPLOYEE')")` as defense-in-depth.
3. **Principal-Based Ownership (IDOR Prevention):**
   - `/api/employee/me/**` endpoints **never** accept an `employeeId` or `userId` parameter. The service derives `currentUserId` directly from `SecurityContextHolder` (`SecurityUtils.getCurrentUserId()`) and queries `EmployeeRepository.findByUserId(currentUserId)`.
   - `PUT /api/employee/me` restricts updates strictly to permitted self-service fields (`phone`, `address`, `emergencyContact`).
   - `PUT /api/notifications/{id}/read` verifies `notification.getRecipientUser().getId().equals(currentUserId)`, throwing `403 Forbidden` otherwise.

---

## 6. REST API Contract

### 6.1 Authentication (`/api/auth`)
| Method | Endpoint | Access | Purpose |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/auth/csrf` | Public | Issues `XSRF-TOKEN` cookie for React SPA |
| `POST` | `/api/auth/login` | Public | Authenticates `EMPLOYEE` via email + password (`ADMIN` rejected with `403 Forbidden`) |
| `POST` | `/api/auth/admin/request-otp` | Public | Validates allowed admin email domain (`empaxis.com`) and issues 6-digit OTP |
| `POST` | `/api/auth/admin/verify-otp` | Public | Verifies Admin OTP, creates `HttpSession`, logs `ADMIN_OTP_LOGIN` |
| `POST` | `/api/auth/logout` | Authenticated | Invalidates server session & clears cookie |
| `GET` | `/api/auth/me` | Authenticated | Returns current authenticated user & role |
| `POST` | `/api/auth/change-password` | Authenticated | Verifies current password and updates BCrypt hash |
| `POST` | `/api/auth/forgot-password` | Public | Generates SHA-256 reset token (15m TTL) |
| `POST` | `/api/auth/reset-password` | Public | Validates token and resets password |

### 6.2 Employee Management — Admin (`/api/employees`)
| Method | Endpoint | Access | Purpose |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/employees` | `ROLE_ADMIN` | Paginated list (`?search=&departmentId=&status=&page=0&size=10&sort=lastName,asc`) |
| `POST` | `/api/employees` | `ROLE_ADMIN` | Creates `User` (`ROLE_EMPLOYEE`) + `Employee` atomically; writes `AUDIT_LOGS` |
| `GET` | `/api/employees/{id}` | `ROLE_ADMIN` | Returns full `EmployeeResponse` |
| `PUT` | `/api/employees/{id}` | `ROLE_ADMIN` | Updates employee details, department, status, or salary; writes `AUDIT_LOGS` |
| `DELETE` | `/api/employees/{id}` | `ROLE_ADMIN` | Deletes/deactivates employee; writes `AUDIT_LOGS` |

### 6.3 Department Management — Admin (`/api/departments`)
| Method | Endpoint | Access | Purpose |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/departments` | `ROLE_ADMIN` | Lists all departments with headcount & salary summary |
| `POST` | `/api/departments` | `ROLE_ADMIN` | Creates department; writes `AUDIT_LOGS` |
| `GET` | `/api/departments/{id}` | `ROLE_ADMIN` | Returns department details, salary stats, and assigned employees |
| `PUT` | `/api/departments/{id}` | `ROLE_ADMIN` | Updates department; writes `AUDIT_LOGS` |
| `DELETE` | `/api/departments/{id}` | `ROLE_ADMIN` | Safe delete: returns `409 Conflict` if employees are assigned |

### 6.4 Analytics & Reports — Admin (`/api/analytics`)
| Method | Endpoint | Access | Purpose |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/analytics/overview` | `ROLE_ADMIN` | Total employees, departments, monthly payroll, avg salary, recent hires |
| `GET` | `/api/analytics/departments` | `ROLE_ADMIN` | Department-wise headcount, avg salary, and payroll comparison |
| `GET` | `/api/analytics/salary` | `ROLE_ADMIN` | Total payroll, average, minimum, and maximum salary metrics |
| `GET` | `/api/analytics/export/csv` | `ROLE_ADMIN` | Streams `text/csv` report (`Content-Disposition: attachment`) |

### 6.5 Employee Self-Service (`/api/employee/me`)
| Method | Endpoint | Access | Purpose |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/employee/me` | `ROLE_EMPLOYEE` | Personal dashboard & profile details (principal-derived) |
| `PUT` | `/api/employee/me` | `ROLE_EMPLOYEE` | Updates permitted fields only (`phone`, `address`, `emergencyContact`) |
| `GET` | `/api/employee/me/salary` | `ROLE_EMPLOYEE` | Own salary & compensation summary (principal-derived) |
| `GET` | `/api/employee/me/department` | `ROLE_EMPLOYEE` | Own department details & headcount (principal-derived) |
| `GET` | `/api/employee/me/notifications` | `ROLE_EMPLOYEE` | Own notifications list & unread count |

### 6.6 Notifications & Audit Logs
| Method | Endpoint | Access | Purpose |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/notifications` | Authenticated | Lists notifications for the current authenticated user |
| `PUT` | `/api/notifications/{id}/read` | Authenticated | Marks own notification as read (ownership verified) |
| `POST` | `/api/admin/notifications` | `ROLE_ADMIN` | Sends notification to a specific user or broadcasts to all employees |
| `GET` | `/api/admin/audit-logs` | `ROLE_ADMIN` | Paginated list of recent administrative audit log entries |

---

## 7. Error Handling Strategy

`GlobalExceptionHandler` (`@RestControllerAdvice`) intercepts all exceptions and returns a standardized JSON `ApiError` object without leaking stack traces or SQL details:

```json
{
  "timestamp": "2026-12-17T18:00:00Z",
  "status": 400,
  "error": "Bad Request",
  "message": "Validation failed",
  "path": "/api/employees",
  "fieldErrors": {
    "email": "must be a well-formed email address",
    "salary": "must be greater than 0"
  }
}
```

| Exception / Condition | HTTP Status | Meaning |
| :--- | :--- | :--- |
| `MethodArgumentNotValidException` / `BadRequestException` | `400 Bad Request` | Invalid input or validation constraint violation |
| `AuthenticationException` / `UnauthorizedException` | `401 Unauthorized` | Missing, expired, or invalid session/credentials |
| `AccessDeniedException` | `403 Forbidden` | Insufficient role or failed ownership check |
| `ResourceNotFoundException` | `404 Not Found` | Requested record does not exist |
| `ConflictException` / `DataIntegrityViolationException` | `409 Conflict` | Duplicate email/code or deleting non-empty department |
| Rate limit exceeded | `429 Too Many Requests` | Too many failed login attempts |
| Unhandled `Exception` | `500 Internal Server Error` | Generic safe message logged server-side |

---

## 8. End-to-End Data Flow (Admin Employee Creation & Audit)

```mermaid
sequenceDiagram
    actor Admin
    participant React as React SPA
    participant Ctrl as EmployeeController
    participant Svc as EmployeeService
    participant Repo as User/Employee/Audit Repos
    participant DB as MySQL

    Admin->>React: Fill Add Employee form & submit
    React->>Ctrl: POST /api/employees (JSON + X-XSRF-TOKEN)
    Ctrl->>Ctrl: @Valid DTO check
    Ctrl->>Svc: createEmployee(request)
    Svc->>Repo: Verify department exists & email/code unique
    Svc->>Svc: BCrypt hash initial password
    Svc->>Repo: Save User (ROLE_EMPLOYEE) & Employee
    Svc->>Repo: Save AuditLog (CREATE_EMPLOYEE)
    Repo->>DB: Transactional INSERTs
    DB-->>Repo: Committed
    Svc-->>Ctrl: EmployeeResponse DTO
    Ctrl-->>React: 201 Created + EmployeeResponse
```
