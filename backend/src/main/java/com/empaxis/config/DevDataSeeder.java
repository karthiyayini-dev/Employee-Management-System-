package com.empaxis.config;

import com.empaxis.entity.*;
import com.empaxis.repository.*;
import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Profile;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

@Component
@Profile("dev")
public class DevDataSeeder implements CommandLineRunner {

    private final DepartmentRepository departmentRepository;
    private final UserRepository userRepository;
    private final EmployeeRepository employeeRepository;
    private final NotificationRepository notificationRepository;
    private final AuditLogRepository auditLogRepository;
    private final PasswordEncoder passwordEncoder;

    public DevDataSeeder(
            DepartmentRepository departmentRepository,
            UserRepository userRepository,
            EmployeeRepository employeeRepository,
            NotificationRepository notificationRepository,
            AuditLogRepository auditLogRepository,
            PasswordEncoder passwordEncoder
    ) {
        this.departmentRepository = departmentRepository;
        this.userRepository = userRepository;
        this.employeeRepository = employeeRepository;
        this.notificationRepository = notificationRepository;
        this.auditLogRepository = auditLogRepository;
        this.passwordEncoder = passwordEncoder;
    }

    @Override
    @Transactional
    public void run(String... args) {
        if (departmentRepository.count() > 0) {
            return;
        }

        Department eng = saveDept("ENG", "Engineering", "Software architecture, platform engineering, and product delivery", "Floor 4, Building A");
        Department hr = saveDept("HR", "Human Resources", "Talent acquisition, employee relations, and people operations", "Floor 2, Building A");
        Department fin = saveDept("FIN", "Finance", "Corporate accounting, payroll operations, and financial planning", "Floor 3, Building A");
        Department mkt = saveDept("MKT", "Marketing", "Brand strategy, growth marketing, and customer communications", "Floor 2, Building B");
        saveDept("OPS", "Operations", "Workplace operations, IT support, and vendor management", "Floor 1, Building A");

        User admin = new User();
        admin.setEmail("admin@empaxis.com");
        admin.setPasswordHash(passwordEncoder.encode("Admin@123"));
        admin.setRole(Role.ADMIN);
        admin.setActive(true);
        admin = userRepository.save(admin);

        String employeeHash = passwordEncoder.encode("Employee@123");

        Employee alice = saveEmployee("alice@empaxis.com", employeeHash, eng, "EMP-0001", "Alice", "Johnson",
                "+1-555-0101", "Senior Software Engineer", EmploymentStatus.ACTIVE, LocalDate.of(2023, 3, 15),
                new BigDecimal("115000.00"), "142 Oakridge Ave, Austin, TX", "Mark Johnson (+1-555-0191)");
        Employee bob = saveEmployee("bob@empaxis.com", employeeHash, eng, "EMP-0002", "Bob", "Martinez",
                "+1-555-0102", "Backend Developer", EmploymentStatus.ACTIVE, LocalDate.of(2024, 1, 10),
                new BigDecimal("95000.00"), "88 Pine St, Austin, TX", "Elena Martinez (+1-555-0192)");
        Employee carol = saveEmployee("carol@empaxis.com", employeeHash, hr, "EMP-0003", "Carol", "Chen",
                "+1-555-0103", "HR Business Partner", EmploymentStatus.ACTIVE, LocalDate.of(2022, 7, 1),
                new BigDecimal("84000.00"), "510 Cedar Blvd, Austin, TX", "David Chen (+1-555-0193)");
        Employee david = saveEmployee("david@empaxis.com", employeeHash, fin, "EMP-0004", "David", "Patel",
                "+1-555-0104", "Financial Analyst", EmploymentStatus.ON_LEAVE, LocalDate.of(2023, 11, 20),
                new BigDecimal("88000.00"), "27 Maple Ct, Austin, TX", "Priya Patel (+1-555-0194)");
        Employee eva = saveEmployee("eva@empaxis.com", employeeHash, mkt, "EMP-0005", "Eva", "Williams",
                "+1-555-0105", "Product Marketing Lead", EmploymentStatus.ACTIVE, LocalDate.of(2024, 6, 5),
                new BigDecimal("92000.00"), "730 Elm Dr, Austin, TX", "Sam Williams (+1-555-0195)");

        notificationRepository.saveAll(List.of(
                buildNotification(alice.getUser(), admin, "Welcome to Empaxis",
                        "Your employee self-service portal is now active. Please review your profile details.",
                        NotificationType.SYSTEM, false),
                buildNotification(alice.getUser(), admin, "Q4 Town Hall",
                        "Join the company-wide Q4 town hall this Friday at 3:00 PM in Auditorium A.",
                        NotificationType.ANNOUNCEMENT, false),
                buildNotification(bob.getUser(), admin, "Benefits Enrollment Reminder",
                        "Annual benefits enrollment closes at the end of this month.",
                        NotificationType.INFO, true),
                buildNotification(carol.getUser(), admin, "Policy Update",
                        "Updated remote work guidelines are now available in the HR handbook.",
                        NotificationType.ANNOUNCEMENT, false),
                buildNotification(david.getUser(), admin, "Leave Status Confirmed",
                        "Your scheduled leave has been recorded in Empaxis.",
                        NotificationType.INFO, false),
                buildNotification(eva.getUser(), admin, "Welcome to Empaxis",
                        "Your employee self-service portal is now active. Please verify your emergency contact.",
                        NotificationType.SYSTEM, false)
        ));

        auditLogRepository.saveAll(List.of(
                buildAudit(admin, "CREATE_DEPARTMENT", "DEPARTMENT", eng.getId(), "Created Engineering department (ENG)"),
                buildAudit(admin, "CREATE_EMPLOYEE", "EMPLOYEE", alice.getId(), "Onboarded Alice Johnson (EMP-0001) to Engineering"),
                buildAudit(admin, "SEND_NOTIFICATION", "NOTIFICATION", null, "Broadcast Q4 Town Hall announcement")
        ));
    }

    private Department saveDept(String code, String name, String description, String location) {
        Department d = new Department();
        d.setCode(code);
        d.setName(name);
        d.setDescription(description);
        d.setLocation(location);
        return departmentRepository.save(d);
    }

    private Employee saveEmployee(
            String email,
            String passwordHash,
            Department department,
            String code,
            String firstName,
            String lastName,
            String phone,
            String jobTitle,
            EmploymentStatus status,
            LocalDate hireDate,
            BigDecimal salary,
            String address,
            String emergencyContact
    ) {
        User u = new User();
        u.setEmail(email);
        u.setPasswordHash(passwordHash);
        u.setRole(Role.EMPLOYEE);
        u.setActive(true);
        u = userRepository.save(u);

        Employee e = new Employee();
        e.setUser(u);
        e.setDepartment(department);
        e.setEmployeeCode(code);
        e.setFirstName(firstName);
        e.setLastName(lastName);
        e.setPhone(phone);
        e.setJobTitle(jobTitle);
        e.setEmploymentStatus(status);
        e.setHireDate(hireDate);
        e.setSalary(salary);
        e.setAddress(address);
        e.setEmergencyContact(emergencyContact);
        return employeeRepository.save(e);
    }

    private Notification buildNotification(
            User recipient,
            User creator,
            String title,
            String message,
            NotificationType type,
            boolean read
    ) {
        Notification n = new Notification();
        n.setRecipientUser(recipient);
        n.setCreatedByUser(creator);
        n.setTitle(title);
        n.setMessage(message);
        n.setType(type);
        n.setRead(read);
        return n;
    }

    private AuditLog buildAudit(User actor, String action, String entityType, Long entityId, String details) {
        AuditLog log = new AuditLog();
        log.setActorUser(actor);
        log.setAction(action);
        log.setEntityType(entityType);
        log.setEntityId(entityId);
        log.setDetails(details);
        return log;
    }
}
