# EMPAXIS – Phase 4: UI/UX Design Specification

This document defines the visual design system, component standards, 13 Admin screens, 7 Employee screens, shared authentication views, and responsive layout specifications for **Empaxis**, implemented in **React.js** using **plain CSS3** (no Tailwind, MUI, or Bootstrap).

---

## 1. Design System & CSS Tokens

### 1.1 Color Palette
| Token | Hex | Usage |
| :--- | :--- | :--- |
| `--color-primary` | `#2563EB` | Primary buttons, active nav highlights, links, focus rings |
| `--color-primary-hover` | `#1D4ED8` | Primary button hover state |
| `--color-navy` | `#14213D` | Sidebar background, dark headers, brand chrome |
| `--color-bg` | `#F4F6F9` | Page canvas background |
| `--color-card` | `#FFFFFF` | Cards, modals, tables, topbar surface |
| `--color-text-primary` | `#111827` | Headings, table data, primary labels |
| `--color-text-secondary` | `#6B7280` | Subtitles, metadata, placeholders, table headers |
| `--color-border` | `#E5E7EB` | Card borders, table dividers, input borders |
| `--color-success` | `#16A34A` | Active status badge, positive deltas, success toasts |
| `--color-warning` | `#F59E0B` | On-leave status badge, caution alerts |
| `--color-danger` | `#DC2626` | Terminated badge, delete actions, validation errors |

### 1.2 Typography & Spacing
- **Font Family:** `'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif`
- **Type Scale:**
  - Page Title (`h1`): `24px`, `font-weight: 700`, `line-height: 1.25`
  - Section Title (`h2`): `18px`, `font-weight: 600`, `line-height: 1.35`
  - Card / Modal Title (`h3`): `16px`, `font-weight: 600`
  - Body / Table Cell: `14px`, `font-weight: 400`, `line-height: 1.5`
  - Caption / Badge / Table Header: `12px`, `font-weight: 600`, uppercase tracking `0.04em`
- **Radii & Elevation:**
  - Cards & Modals: `10px` radius, `1px solid #E5E7EB`, subtle shadow `0 1px 3px rgba(17, 24, 39, 0.06)`
  - Inputs & Buttons: `8px` radius, `40px` standard height
  - Badges: `9999px` pill radius

### 1.3 Reusable UI Components
- `Card` / `StatCard`: Header, KPI value, icon slot, optional trend/subtitle.
- `DataTable`: Sortable column headers, zebra/hover row states, empty/loading/error states, pagination bar.
- `Modal`: Accessible backdrop, header with close button, scrollable body, aligned footer actions.
- `Toast`: Non-blocking top-right notification banner (`success`, `warning`, `danger`, `info`).
- `LoadingState`, `EmptyState`, `ErrorState`: Consistent feedback states across all async views.

---

## 2. Shared Authentication Views

1. **Common Login Page (`/login`):**
   - Centered `#FFFFFF` card on `#F4F6F9` background with Empaxis Dark Navy (`#14213D`) brand header.
   - Email input, password input (with show/hide toggle), "Forgot password?" link, Primary Blue (`#2563EB`) Sign In button.
   - Displays generic inline error on `401` or rate-limit banner on `429`.
   - Automatically redirects to `/admin/dashboard` (`ROLE_ADMIN`) or `/employee/dashboard` (`ROLE_EMPLOYEE`).
2. **Forgot Password Page (`/forgot-password`):**
   - Email input + Submit button; always displays generic confirmation message to prevent email enumeration.
3. **Reset Password Page (`/reset-password`):**
   - Token input (or query param), New Password, Confirm Password with strength/validation feedback.

---

## 3. Admin Screens (13 Screens)

| # | Screen / View | Route / Trigger | Key Elements & Interactions |
| :--- | :--- | :--- | :--- |
| 1 | **Admin Overview Dashboard** | `/admin/dashboard` | 4 KPI cards (Total Employees, Total Departments, Monthly Payroll, Average Salary); Department-wise employee distribution bars; Recently Added Employees table; Recent Administrative Audit Logs feed; Quick Actions (+ Add Employee, + Create Department, Export CSV). |
| 2 | **Employee Directory** | `/admin/employees` | Search bar (name/email/code), Department dropdown filter, Employment Status filter (`ACTIVE`, `ON_LEAVE`, `TERMINATED`), sortable columns, pagination controls, `+ Add Employee` button, row actions (View, Edit, Delete). |
| 3 | **Add Employee Modal** | Triggered from Directory / Dashboard | Form: First Name, Last Name, Email, Initial Password, Employee Code, Department, Job Title, Status, Hire Date, Salary, Phone, Address, Emergency Contact. Inline validation errors. |
| 4 | **View Employee Details** | `/admin/employees/:id` or Modal | Read-only profile card showing Employee Code, Full Name, Email, Status badge, Department, Job Title, Hire Date, Salary, Phone, Address, Emergency Contact, and Edit button. |
| 5 | **Edit Employee Modal** | Triggered from Directory / Details | Pre-populated form for updating HR, department, job title, status, salary, and contact fields. |
| 6 | **Delete Employee Confirmation** | Triggered from Directory | Danger-styled confirmation modal naming the employee and warning that the linked user account will be removed. |
| 7 | **Department Management List** | `/admin/departments` | Grid/table of departments showing Code, Name, Location, Headcount, Total Payroll, Avg Salary, and View/Edit/Delete actions. |
| 8 | **Create / Edit Department Modal** | Triggered from Departments List | Form: Department Code, Name, Location, Description. Safe Delete confirmation modal displays `409 Conflict` explanation if employees are still assigned. |
| 9 | **Department Details & Employees** | `/admin/departments/:id` | Department header card, headcount & salary summary stats, and filtered table of employees belonging to that department. |
| 10 | **Analytics & Reports** | `/admin/analytics` | Summary KPIs (Total Payroll, Average Salary, Min Salary, Max Salary), Department-wise Headcount & Payroll Comparison table/visual bars, and `Export CSV` button. |
| 11 | **Admin Notifications** | `/admin/notifications` | Compose & Send Notification form (Target: All Employees or Specific Employee; Type: `INFO`, `ANNOUNCEMENT`, `SYSTEM`; Title & Message) + Admin's own inbox list with Mark as Read. |
| 12 | **Admin Profile** | `/admin/profile` | Displays authenticated Admin's email, role (`ROLE_ADMIN`), account status, and last login timestamp. |
| 13 | **Admin Settings** | `/admin/settings` | Change Password form (`currentPassword`, `newPassword`, `confirmPassword`) and Session Logout action. |

---

## 4. Employee Screens (7 Screens)

| # | Screen / View | Route / Trigger | Key Elements & Interactions |
| :--- | :--- | :--- | :--- |
| 1 | **Employee Login & Redirect** | `/login` | Shared login entry point; authenticates `ROLE_EMPLOYEE` and routes to `/employee/dashboard`. |
| 2 | **Employee Dashboard** | `/employee/dashboard` | Welcome banner with Employee Code & Job Title, 3 summary cards (Department, Employment Status, Unread Notifications), recent notifications preview, and quick links to My Profile & My Salary. |
| 3 | **My Profile** | `/employee/profile` | Displays read-only HR fields (Employee Code, Name, Email, Job Title, Department, Hire Date, Status) and an editable form strictly for permitted fields (`phone`, `address`, `emergencyContact`). |
| 4 | **My Department** | `/employee/department` | Displays the employee's assigned department code, name, description, office location, and department headcount (derived from principal). |
| 5 | **My Salary** | `/employee/salary` | Displays personal compensation summary (Annual/Monthly Salary, Job Title, Employment Status, Hire Date) strictly scoped to the authenticated principal. |
| 6 | **Notifications** | `/employee/notifications` | Chronological list of personal & broadcast notifications with unread badge/dot, type pill (`INFO`, `ANNOUNCEMENT`, `SYSTEM`), and `Mark as Read` button. |
| 7 | **Employee Settings** | `/employee/settings` | Change Password form (`currentPassword`, `newPassword`, `confirmPassword`) and Logout button. |

---

## 5. Responsive Layout Specifications

| Breakpoint | Viewport Width | Navigation & Layout Behavior |
| :--- | :--- | :--- |
| **Desktop** | `>= 1024px` | Fixed left Dark Navy sidebar (`240px` width) + sticky topbar (`64px` height) + multi-column KPI grid (4 cols on Admin, 3 cols on Employee) + full DataTables. |
| **Tablet** | `768px – 1023px` | Collapsible sidebar (toggled via topbar icon, defaults to compact/overlay) + 2-column KPI grid + horizontally scrollable DataTables. |
| **Mobile** | `< 768px` | Hidden sidebar replaced by topbar hamburger menu opening a slide-over drawer; 1-column stacked KPI cards; full-width form inputs and modals; horizontal scroll wrapper for tables. |
