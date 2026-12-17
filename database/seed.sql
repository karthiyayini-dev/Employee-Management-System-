-- ============================================================================
-- EMPAXIS - Seed Data (Demo Accounts, Departments, Employees, Notifications)
-- ============================================================================
-- Demo Credentials (BCrypt hashes below correspond to Spring Security BCryptPasswordEncoder):
--   Admin:    admin@empaxis.com    / Admin@123
--   Employee: alice@empaxis.com    / Employee@123
--   Employee: bob@empaxis.com      / Employee@123
--   Employee: carol@empaxis.com    / Employee@123
--   Employee: david@empaxis.com    / Employee@123
--   Employee: eva@empaxis.com      / Employee@123
-- Note: The Spring Boot backend DataSeeder also ensures demo BCrypt hashes on startup.
-- ============================================================================

USE empaxis;

-- 1. Departments
INSERT INTO departments (id, code, name, description, location) VALUES
(1, 'ENG', 'Engineering', 'Software architecture, platform engineering, and product delivery', 'Floor 4, Building A'),
(2, 'HR', 'Human Resources', 'Talent acquisition, employee relations, and people operations', 'Floor 2, Building A'),
(3, 'FIN', 'Finance', 'Corporate accounting, payroll operations, and financial planning', 'Floor 3, Building A'),
(4, 'MKT', 'Marketing', 'Brand strategy, growth marketing, and customer communications', 'Floor 2, Building B'),
(5, 'OPS', 'Operations', 'Workplace operations, IT support, and vendor management', 'Floor 1, Building A')
ON DUPLICATE KEY UPDATE
    name = VALUES(name),
    description = VALUES(description),
    location = VALUES(location);

-- 2. Users (BCrypt $2a$10$ hashes)
-- Admin@123   -> $2a$10$7EqJtq98hPqEX7fNZaFWoOhi5E7S8K0bF4l7q6wN8F3r5n2t4v6xW
-- Employee@123 -> $2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy
INSERT INTO users (id, email, password_hash, role, is_active) VALUES
(1, 'admin@empaxis.com', '$2a$10$7EqJtq98hPqEX7fNZaFWoOhi5E7S8K0bF4l7q6wN8F3r5n2t4v6xW', 'ADMIN', TRUE),
(2, 'alice@empaxis.com', '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy', 'EMPLOYEE', TRUE),
(3, 'bob@empaxis.com', '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy', 'EMPLOYEE', TRUE),
(4, 'carol@empaxis.com', '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy', 'EMPLOYEE', TRUE),
(5, 'david@empaxis.com', '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy', 'EMPLOYEE', TRUE),
(6, 'eva@empaxis.com', '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy', 'EMPLOYEE', TRUE)
ON DUPLICATE KEY UPDATE
    role = VALUES(role),
    is_active = VALUES(is_active);

-- 3. Employees
INSERT INTO employees (
    id, user_id, department_id, employee_code, first_name, last_name,
    phone, job_title, employment_status, hire_date, salary, address, emergency_contact
) VALUES
(1, 2, 1, 'EMP-0001', 'Alice', 'Johnson', '+1-555-0101', 'Senior Software Engineer', 'ACTIVE', '2023-03-15', 115000.00, '142 Oakridge Ave, Austin, TX', 'Mark Johnson (+1-555-0191)'),
(2, 3, 1, 'EMP-0002', 'Bob', 'Martinez', '+1-555-0102', 'Backend Developer', 'ACTIVE', '2024-01-10', 95000.00, '88 Pine St, Austin, TX', 'Elena Martinez (+1-555-0192)'),
(3, 4, 2, 'EMP-0003', 'Carol', 'Chen', '+1-555-0103', 'HR Business Partner', 'ACTIVE', '2022-07-01', 84000.00, '510 Cedar Blvd, Austin, TX', 'David Chen (+1-555-0193)'),
(4, 5, 3, 'EMP-0004', 'David', 'Patel', '+1-555-0104', 'Financial Analyst', 'ON_LEAVE', '2023-11-20', 88000.00, '27 Maple Ct, Austin, TX', 'Priya Patel (+1-555-0194)'),
(5, 6, 4, 'EMP-0005', 'Eva', 'Williams', '+1-555-0105', 'Product Marketing Lead', 'ACTIVE', '2024-06-05', 92000.00, '730 Elm Dr, Austin, TX', 'Sam Williams (+1-555-0195)')
ON DUPLICATE KEY UPDATE
    job_title = VALUES(job_title),
    employment_status = VALUES(employment_status),
    salary = VALUES(salary);

-- 4. Notifications
INSERT INTO notifications (id, recipient_user_id, created_by_user_id, title, message, type, is_read) VALUES
(1, 2, 1, 'Welcome to Empaxis', 'Your employee self-service portal is now active. Please review your profile details.', 'SYSTEM', FALSE),
(2, 2, 1, 'Q4 Town Hall', 'Join the company-wide Q4 town hall this Friday at 3:00 PM in Auditorium A.', 'ANNOUNCEMENT', FALSE),
(3, 3, 1, 'Benefits Enrollment Reminder', 'Annual benefits enrollment closes at the end of this month.', 'INFO', TRUE),
(4, 4, 1, 'Policy Update', 'Updated remote work guidelines are now available in the HR handbook.', 'ANNOUNCEMENT', FALSE),
(5, 5, 1, 'Leave Status Confirmed', 'Your scheduled leave has been recorded in Empaxis.', 'INFO', FALSE),
(6, 6, 1, 'Welcome to Empaxis', 'Your employee self-service portal is now active. Please verify your emergency contact.', 'SYSTEM', FALSE)
ON DUPLICATE KEY UPDATE
    title = VALUES(title),
    message = VALUES(message);

-- 5. Initial Audit Logs
INSERT INTO audit_logs (id, actor_user_id, action, entity_type, entity_id, details) VALUES
(1, 1, 'CREATE_DEPARTMENT', 'DEPARTMENT', 1, 'Created Engineering department (ENG)'),
(2, 1, 'CREATE_EMPLOYEE', 'EMPLOYEE', 1, 'Onboarded Alice Johnson (EMP-0001) to Engineering'),
(3, 1, 'SEND_NOTIFICATION', 'NOTIFICATION', 2, 'Broadcast Q4 Town Hall announcement')
ON DUPLICATE KEY UPDATE
    details = VALUES(details);
