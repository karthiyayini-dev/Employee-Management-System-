# EMPAXIS – Phase 3: Database Design

This document specifies the normalized **MySQL 8.x** relational database design for **Empaxis**, including the Entity–Relationship (ER) diagram, table definitions, constraints, indexes, relationships, and SQL initialization scripts (`database/schema.sql` and `database/seed.sql`).

---

## 1. Entity–Relationship (ER) Diagram

```mermaid
erDiagram
    DEPARTMENTS ||--o{ EMPLOYEES : "contains"
    USERS ||--o| EMPLOYEES : "authenticates"
    USERS ||--o{ NOTIFICATIONS : "receives"
    USERS ||--o{ NOTIFICATIONS : "creates"
    USERS ||--o{ AUDIT_LOGS : "performs"
    USERS ||--o{ PASSWORD_RESET_TOKENS : "requests"
    USERS ||--o{ ADMIN_LOGIN_OTPS : "verifies_otp"

    DEPARTMENTS {
        bigint id PK
        varchar code UK
        varchar name UK
        text description
        varchar location
        timestamp created_at
        timestamp updated_at
    }

    USERS {
        bigint id PK
        varchar email UK
        varchar password_hash
        enum role "ADMIN | EMPLOYEE"
        boolean is_active
        timestamp last_login_at
        timestamp created_at
        timestamp updated_at
    }

    EMPLOYEES {
        bigint id PK
        bigint user_id FK, UK
        bigint department_id FK
        varchar employee_code UK
        varchar first_name
        varchar last_name
        varchar phone
        varchar job_title
        enum employment_status "ACTIVE | ON_LEAVE | TERMINATED"
        date hire_date
        decimal salary
        varchar address
        varchar emergency_contact
        timestamp created_at
        timestamp updated_at
    }

    NOTIFICATIONS {
        bigint id PK
        bigint recipient_user_id FK
        bigint created_by_user_id FK
        varchar title
        text message
        enum type "INFO | ANNOUNCEMENT | SYSTEM | PROFILE_UPDATE"
        boolean is_read
        timestamp created_at
    }

    AUDIT_LOGS {
        bigint id PK
        bigint actor_user_id FK
        varchar action
        varchar entity_type
        bigint entity_id
        text details
        timestamp created_at
    }

    PASSWORD_RESET_TOKENS {
        bigint id PK
        bigint user_id FK
        varchar token_hash UK
        timestamp expires_at
        boolean used
        timestamp created_at
    }

    ADMIN_LOGIN_OTPS {
        bigint id PK
        bigint user_id FK
        varchar otp_hash
        timestamp expires_at
        int attempts
        boolean used
        timestamp created_at
    }
```

---

## 2. Normalization & Integrity Rules

- **3rd Normal Form (3NF):**
  - Authentication credentials and roles (`users`) are separated from HR/payroll details (`employees`).
  - Department metadata (`departments`) is stored once and referenced via `employees.department_id`.
  - Notifications (`notifications`), administrative audit trails (`audit_logs`), and password reset tokens (`password_reset_tokens`) are normalized into dedicated tables referencing `users.id`.
- **Referential Integrity:**
  - `employees.department_id -> departments.id` uses `ON DELETE RESTRICT` so departments with assigned employees cannot be deleted (enforced at both DB and Service levels with `409 Conflict`).
  - `employees.user_id -> users.id` uses `UNIQUE` + `ON DELETE CASCADE` for strict 1:1 user-to-employee binding.
  - `notifications.created_by_user_id` and `audit_logs.actor_user_id` use `ON DELETE SET NULL` to preserve historical logs if an admin account is removed.

---

## 3. Table Specifications

### 3.1 `departments`
| Column | Type | Constraints | Description |
| :--- | :--- | :--- | :--- |
| `id` | `BIGINT` | `PK, AUTO_INCREMENT` | Surrogate primary key |
| `code` | `VARCHAR(20)` | `NOT NULL, UNIQUE` | Short department code (e.g., `ENG`) |
| `name` | `VARCHAR(100)` | `NOT NULL, UNIQUE` | Department display name |
| `description` | `TEXT` | `NULL` | Department overview |
| `location` | `VARCHAR(100)` | `NULL` | Office/floor location |
| `created_at` | `TIMESTAMP` | `NOT NULL, DEFAULT CURRENT_TIMESTAMP` | Creation timestamp |
| `updated_at` | `TIMESTAMP` | `NOT NULL, ON UPDATE CURRENT_TIMESTAMP` | Last update timestamp |

### 3.2 `users`
| Column | Type | Constraints | Description |
| :--- | :--- | :--- | :--- |
| `id` | `BIGINT` | `PK, AUTO_INCREMENT` | Surrogate primary key |
| `email` | `VARCHAR(150)` | `NOT NULL, UNIQUE` | Login email address |
| `password_hash` | `VARCHAR(255)` | `NOT NULL` | BCrypt password hash |
| `role` | `ENUM('ADMIN','EMPLOYEE')` | `NOT NULL` | Authorization role |
| `is_active` | `BOOLEAN` | `NOT NULL, DEFAULT TRUE` | Account active status |
| `last_login_at` | `TIMESTAMP` | `NULL` | Last successful login time |
| `created_at` | `TIMESTAMP` | `NOT NULL, DEFAULT CURRENT_TIMESTAMP` | Creation timestamp |
| `updated_at` | `TIMESTAMP` | `NOT NULL, ON UPDATE CURRENT_TIMESTAMP` | Last update timestamp |

**Indexes:** `idx_users_role (role)`.

### 3.3 `employees`
| Column | Type | Constraints | Description |
| :--- | :--- | :--- | :--- |
| `id` | `BIGINT` | `PK, AUTO_INCREMENT` | Surrogate primary key |
| `user_id` | `BIGINT` | `NOT NULL, UNIQUE, FK -> users.id` | Linked authentication user |
| `department_id` | `BIGINT` | `NOT NULL, FK -> departments.id` | Assigned department |
| `employee_code` | `VARCHAR(30)` | `NOT NULL, UNIQUE` | Business ID (e.g., `EMP-0001`) |
| `first_name` | `VARCHAR(80)` | `NOT NULL` | Employee first name |
| `last_name` | `VARCHAR(80)` | `NOT NULL` | Employee last name |
| `phone` | `VARCHAR(30)` | `NULL` | Contact phone (employee-editable) |
| `job_title` | `VARCHAR(100)` | `NOT NULL` | Role/designation |
| `employment_status` | `ENUM('ACTIVE','ON_LEAVE','TERMINATED')` | `NOT NULL, DEFAULT 'ACTIVE'` | Current employment status |
| `hire_date` | `DATE` | `NOT NULL` | Date of joining |
| `salary` | `DECIMAL(12,2)` | `NOT NULL, CHECK (salary > 0)` | Annual/monthly compensation |
| `address` | `VARCHAR(255)` | `NULL` | Residential address (employee-editable) |
| `emergency_contact` | `VARCHAR(150)` | `NULL` | Emergency contact (employee-editable) |
| `created_at` | `TIMESTAMP` | `NOT NULL, DEFAULT CURRENT_TIMESTAMP` | Creation timestamp |
| `updated_at` | `TIMESTAMP` | `NOT NULL, ON UPDATE CURRENT_TIMESTAMP` | Last update timestamp |

**Indexes:** `idx_emp_department (department_id)`, `idx_emp_status (employment_status)`, `idx_emp_name (last_name, first_name)`.

### 3.4 `notifications`
| Column | Type | Constraints | Description |
| :--- | :--- | :--- | :--- |
| `id` | `BIGINT` | `PK, AUTO_INCREMENT` | Surrogate primary key |
| `recipient_user_id` | `BIGINT` | `NOT NULL, FK -> users.id` | Target user |
| `created_by_user_id` | `BIGINT` | `NULL, FK -> users.id` | Sender (Admin/System) |
| `title` | `VARCHAR(150)` | `NOT NULL` | Notification heading |
| `message` | `TEXT` | `NOT NULL` | Notification body |
| `type` | `ENUM('INFO','ANNOUNCEMENT','SYSTEM','PROFILE_UPDATE')` | `NOT NULL, DEFAULT 'INFO'` | Category badge |
| `is_read` | `BOOLEAN` | `NOT NULL, DEFAULT FALSE` | Read state |
| `created_at` | `TIMESTAMP` | `NOT NULL, DEFAULT CURRENT_TIMESTAMP` | Sent timestamp |

**Indexes:** `idx_notif_recipient_read (recipient_user_id, is_read, created_at)`.

### 3.5 `audit_logs`
| Column | Type | Constraints | Description |
| :--- | :--- | :--- | :--- |
| `id` | `BIGINT` | `PK, AUTO_INCREMENT` | Surrogate primary key |
| `actor_user_id` | `BIGINT` | `NULL, FK -> users.id` | Admin user who performed action |
| `action` | `VARCHAR(60)` | `NOT NULL` | Action code (e.g., `CREATE_EMPLOYEE`) |
| `entity_type` | `VARCHAR(50)` | `NOT NULL` | Target entity (`EMPLOYEE`, `DEPARTMENT`, etc.) |
| `entity_id` | `BIGINT` | `NULL` | Target record ID |
| `details` | `TEXT` | `NULL` | Human-readable summary |
| `created_at` | `TIMESTAMP` | `NOT NULL, DEFAULT CURRENT_TIMESTAMP` | Action timestamp |

**Indexes:** `idx_audit_actor (actor_user_id)`, `idx_audit_created (created_at)`.

### 3.6 `password_reset_tokens`
| Column | Type | Constraints | Description |
| :--- | :--- | :--- | :--- |
| `id` | `BIGINT` | `PK, AUTO_INCREMENT` | Surrogate primary key |
| `user_id` | `BIGINT` | `NOT NULL, FK -> users.id` | Requesting user |
| `token_hash` | `VARCHAR(255)` | `NOT NULL, UNIQUE` | SHA-256 hash of reset token |
| `expires_at` | `TIMESTAMP` | `NOT NULL` | Expiration timestamp (15 min TTL) |
| `used` | `BOOLEAN` | `NOT NULL, DEFAULT FALSE` | Single-use flag |
| `created_at` | `TIMESTAMP` | `NOT NULL, DEFAULT CURRENT_TIMESTAMP` | Request timestamp |

**Indexes:** `idx_prt_user_used (user_id, used)`.

### 3.7 `admin_login_otps`
| Column | Type | Constraints | Description |
| :--- | :--- | :--- | :--- |
| `id` | `BIGINT` | `PK, AUTO_INCREMENT` | Surrogate primary key |
| `user_id` | `BIGINT` | `NOT NULL, FK -> users.id` | Target `ADMIN` user |
| `otp_hash` | `VARCHAR(255)` | `NOT NULL` | SHA-256 hash of 6-digit OTP |
| `expires_at` | `TIMESTAMP` | `NOT NULL` | Expiration timestamp (default 5 min TTL) |
| `attempts` | `INT` | `NOT NULL, DEFAULT 0` | Failed verification attempt counter |
| `used` | `BOOLEAN` | `NOT NULL, DEFAULT FALSE` | Single-use / invalidated flag |
| `created_at` | `TIMESTAMP` | `NOT NULL, DEFAULT CURRENT_TIMESTAMP` | Generation timestamp |

**Indexes:** `idx_alo_user_used (user_id, used, expires_at)`.

---

## 4. SQL Initialization Scripts

- **Schema DDL:** [database/schema.sql](../database/schema.sql) — creates the `empaxis` database and all 7 normalized tables with constraints and indexes.
- **Seed Data:** [database/seed.sql](../database/seed.sql) — populates 5 departments, 1 `ADMIN` + 5 `EMPLOYEE` accounts (BCrypt-hashed passwords), sample notifications, and initial audit logs.

### Local Execution
```bash
mysql -u root -p < database/schema.sql
mysql -u root -p < database/seed.sql
```
