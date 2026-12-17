# EMPAXIS – Phase 1: Requirement Analysis & Project Planning

## 1. Project Overview

| Particular | Description |
| :--- | :--- |
| **Project Name** | Empaxis |
| **Project Type** | Web-based Employee Management System |
| **Project Domain** | Human Resource Management |
| **Application Type** | Full-Stack Web Application |
| **Primary Users** | Admin and Employees |
| **Frontend** | React.js |
| **Backend** | Java 21, Spring Boot (Maven) |
| **ORM** | Spring Data JPA (Hibernate) |
| **Database** | MySQL |
| **Security** | Spring Security (Server-side sessions, BCrypt) |
| **API Architecture** | REST API (JSON over HTTP/HTTPS) |
| **CSRF Protection** | Spring Security (`CookieCsrfTokenRepository` + `X-XSRF-TOKEN`) |
| **Deployment Scope** | Local development setup (no cloud deployment / container orchestration) |
| **Version Control** | Git and GitHub |

### Project Description
Empaxis is a web-based Employee Management System designed to simplify employee information management and HR operations.

The application provides role-based access for administrators and employees. Administrators can manage employee records, departments, and organizational analytics, while employees can access their personal information, salary details, department information, and notifications.

The system uses React for the frontend, Java 21 with Spring Boot for backend operations, Spring Security for authentication and authorization, and MySQL for data storage.

---

## 2. User Roles

Empaxis has two primary user roles.

### Role 1: `ADMIN`
The administrator has access to organization-level management functionalities.

**Responsibilities:**
- Manage employee records.
- Manage departments.
- View organizational statistics.
- Monitor employee information.
- Access analytics and reports.
- Manage employee accounts.
- Manage notifications.

### Role 2: `EMPLOYEE`
Employees have access to their own information and permitted self-service functionalities.

**Responsibilities:**
- View personal dashboard.
- View and update permitted profile information.
- View department information.
- View salary details.
- Receive notifications.
- Change password.

**Authentication Decision:** One common login page with role-based redirection to separate dashboards.

---

## 3. Functional Requirements

Empaxis is divided into six major modules:

### Module 1: Authentication & Authorization
1. Common login page.
2. Admin authentication.
3. Employee authentication.
4. Role-based dashboard redirection.
5. Secure logout.
6. Password hashing (BCrypt).
7. Change password.
8. Forgot password and secure reset workflow.
9. Session management (server-side sessions).
10. Unauthorized access handling.

### Module 2: Admin Dashboard
1. Total employee count.
2. Total department count.
3. Monthly payroll.
4. Average salary.
5. Department-wise employee distribution.
6. Recently added employees.
7. Recent administrative activities.
8. Quick actions.

### Module 3: Employee Management
1. Add employee.
2. View employee details.
3. Edit employee information.
4. Delete employee.
5. Search employees.
6. Filter employees by department.
7. Filter by employment status.
8. Sort employee records.
9. Pagination.

### Module 4: Department Management
1. Create department.
2. View departments.
3. Edit department information.
4. Delete departments when safe.
5. View department employees.
6. View department headcount.
7. Department-wise salary statistics.

### Module 5: Analytics & Reports
1. Total payroll.
2. Average salary.
3. Minimum salary.
4. Maximum salary.
5. Department-wise headcount.
6. Department-wise average salary.
7. Department-wise payroll comparison.
8. CSV report export.

### Module 6: Employee Self-Service
1. Employee dashboard.
2. Personal profile.
3. Employee ID details.
4. Department information.
5. Salary information.
6. Notifications.
7. Change password.
8. Logout.

---

## 4. Non-Functional Requirements

| Requirement | Description |
| :--- | :--- |
| **Security** | Protect employee information and credentials. |
| **Performance** | Provide efficient API responses and database queries. |
| **Scalability** | Support future functionality and additional users. |
| **Usability** | Provide simple and intuitive navigation. |
| **Reliability** | Handle errors without crashing the application. |
| **Maintainability** | Follow layered architecture and reusable components. |
| **Responsiveness** | Support desktop, tablet, and mobile screens. |
| **Data Integrity** | Maintain valid relationships and consistent records. |

---

## 5. Application Navigation

### Admin Navigation
```text
             EMPAXIS
                |
           ADMIN LOGIN
                |
          ADMIN DASHBOARD
                |
     -------------------------
     |       |       |       |
  Overview Employees Departments Analytics
     |       |       |       |
     -------------------------
                |
          Notifications
                |
          Admin Profile
                |
             Settings
                |
              Logout
```

### Employee Navigation
```text
             EMPAXIS
                |
         EMPLOYEE LOGIN
                |
        EMPLOYEE DASHBOARD
                |
     -------------------------
     |       |       |       |
  My       My      My      Notifications
Dashboard Profile Salary Department
     |       |       |       |
     -------------------------
                |
             Settings
                |
              Logout
```

---

## 6. Security Requirements

| Security Requirement | Implementation |
| :--- | :--- |
| **Authentication** | Spring Security |
| **Password Storage** | BCrypt |
| **Authorization** | Role-Based Access Control (`ADMIN`, `EMPLOYEE`) |
| **Session Security** | Secure server-side sessions (`HttpOnly`, `SameSite`) |
| **CSRF Protection** | Spring Security CSRF |
| **Input Validation** | Jakarta Bean Validation (`@Valid`) |
| **Rate Limiting** | Login endpoint brute-force protection |
| **Database Security** | Parameterized JPA queries |
| **Unauthorized Access** | Backend authorization checks |
| **Audit Trail** | Administrative activity logs |
| **Communication** | HTTPS in production |

> **Important Access Rule:**
> An employee must never be able to retrieve another employee's salary or personal information simply by changing an employee ID in an API request. The backend must verify ownership of the requested record against the authenticated user principal.

---

## 7. Project Scope

### Included in Initial Version (v1)
- Common Login, Forgot Password, Reset Password, and Change Password flows.
- Role-based dashboards (`ADMIN` and `EMPLOYEE`).
- Employee CRUD with search, department/status filtering, sorting, and pagination.
- Department CRUD with safe delete (`409 Conflict` when employees are assigned).
- Employee self-service profile (view + edit permitted contact fields only).
- Salary information (strictly principal-scoped for employees).
- Notifications (Admin broadcast/targeted send; Employee read/mark-as-read).
- Analytics & Reports (payroll metrics, department comparisons, CSV export).
- Security, RBAC, IDOR prevention, CSRF protection, and Admin audit logging.

### Future Enhancements (Out of Scope for v1)
- Cloud deployment, Docker/Kubernetes, and CI/CD pipelines.
- Attendance management.
- Leave management.
- Payroll processing.
- Payslip generation.
- Performance evaluation.
- Email notifications (SMTP integration).
- Multi-company support.

---

## 8. Project Deliverables
1. Complete UI/UX design specification (Phase 4).
2. React.js frontend (plain CSS3, Inter typography, responsive Desktop/Tablet/Mobile).
3. Spring Boot 3 / Java 21 backend (layered architecture + Spring Security).
4. MySQL 8.x database schema and seed data (`database/schema.sql`, `database/seed.sql`).
5. Secure authentication system (BCrypt, server-side sessions, CSRF, RBAC, IDOR protection).
6. Admin dashboard, Employee management, Department management, Analytics & CSV export, Notifications, Audit logs.
7. Employee dashboard, My Profile, My Department, My Salary, Notifications, Settings.
8. Automated JUnit 5 + MockMvc backend test suite and verified frontend production build.
9. Project documentation (`docs/phase-1..4`, `README.md`).

---

## 9. Phase 1 Completion Checklist

| Task | Status |
| :--- | :--- |
| Project objectives defined | Completed |
| Technology stack finalized | Completed |
| User roles identified | Completed |
| Functional requirements defined | Completed |
| Non-functional requirements defined | Completed |
| Application modules identified | Completed |
| Navigation structure defined | Completed |
| Security requirements identified | Completed |
| Project scope finalized | Completed |
| Deliverables identified | Completed |
