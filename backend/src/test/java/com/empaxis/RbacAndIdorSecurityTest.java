package com.empaxis;

import com.empaxis.dto.request.ProfileUpdateRequest;
import com.empaxis.entity.*;
import com.empaxis.repository.DepartmentRepository;
import com.empaxis.repository.EmployeeRepository;
import com.empaxis.repository.NotificationRepository;
import com.empaxis.repository.UserRepository;
import com.empaxis.security.CustomUserDetails;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;

import static org.hamcrest.Matchers.is;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.user;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
@Transactional
class RbacAndIdorSecurityTest {

    @Autowired private MockMvc mockMvc;
    @Autowired private ObjectMapper objectMapper;
    @Autowired private UserRepository userRepository;
    @Autowired private DepartmentRepository departmentRepository;
    @Autowired private EmployeeRepository employeeRepository;
    @Autowired private NotificationRepository notificationRepository;
    @Autowired private PasswordEncoder passwordEncoder;

    private CustomUserDetails adminPrincipal;
    private CustomUserDetails empAPrincipal;
    private CustomUserDetails empBPrincipal;
    private Employee empA;
    private Notification empBNotification;

    @BeforeEach
    void setUp() {
        Department dept = new Department();
        dept.setCode("ENG");
        dept.setName("Engineering");
        dept.setLocation("HQ");
        dept = departmentRepository.save(dept);

        User admin = new User();
        admin.setEmail("admin@empaxis.test");
        admin.setPasswordHash(passwordEncoder.encode("Pass123!"));
        admin.setRole(Role.ADMIN);
        admin.setActive(true);
        admin = userRepository.save(admin);
        adminPrincipal = new CustomUserDetails(admin);

        User userA = new User();
        userA.setEmail("alice@empaxis.test");
        userA.setPasswordHash(passwordEncoder.encode("Pass123!"));
        userA.setRole(Role.EMPLOYEE);
        userA.setActive(true);
        userA = userRepository.save(userA);
        empAPrincipal = new CustomUserDetails(userA);

        empA = new Employee();
        empA.setUser(userA);
        empA.setDepartment(dept);
        empA.setEmployeeCode("EMP-101");
        empA.setFirstName("Alice");
        empA.setLastName("Smith");
        empA.setJobTitle("Software Engineer");
        empA.setEmploymentStatus(EmploymentStatus.ACTIVE);
        empA.setHireDate(LocalDate.of(2024, 1, 15));
        empA.setSalary(new BigDecimal("96000.00"));
        empA = employeeRepository.save(empA);

        User userB = new User();
        userB.setEmail("bob@empaxis.test");
        userB.setPasswordHash(passwordEncoder.encode("Pass123!"));
        userB.setRole(Role.EMPLOYEE);
        userB.setActive(true);
        userB = userRepository.save(userB);
        empBPrincipal = new CustomUserDetails(userB);

        Employee empB = new Employee();
        empB.setUser(userB);
        empB.setDepartment(dept);
        empB.setEmployeeCode("EMP-102");
        empB.setFirstName("Bob");
        empB.setLastName("Jones");
        empB.setJobTitle("QA Engineer");
        empB.setEmploymentStatus(EmploymentStatus.ACTIVE);
        empB.setHireDate(LocalDate.of(2024, 2, 1));
        empB.setSalary(new BigDecimal("72000.00"));
        employeeRepository.save(empB);

        empBNotification = new Notification();
        empBNotification.setRecipientUser(userB);
        empBNotification.setCreatedByUser(admin);
        empBNotification.setTitle("Bob Review");
        empBNotification.setMessage("Private review message");
        empBNotification.setType(NotificationType.INFO);
        empBNotification = notificationRepository.save(empBNotification);
    }

    @Test
    void unauthenticatedRequestsReturn401() throws Exception {
        mockMvc.perform(get("/api/employees")).andExpect(status().isUnauthorized());
        mockMvc.perform(get("/api/departments")).andExpect(status().isUnauthorized());
        mockMvc.perform(get("/api/analytics/overview")).andExpect(status().isUnauthorized());
        mockMvc.perform(get("/api/employee/me")).andExpect(status().isUnauthorized());
        mockMvc.perform(get("/api/notifications")).andExpect(status().isUnauthorized());
        mockMvc.perform(get("/api/admin/audit-logs")).andExpect(status().isUnauthorized());
    }

    @Test
    void employeeCannotAccessAdminEndpoints() throws Exception {
        mockMvc.perform(get("/api/employees").with(user(empAPrincipal)))
                .andExpect(status().isForbidden());
        mockMvc.perform(get("/api/departments").with(user(empAPrincipal)))
                .andExpect(status().isForbidden());
        mockMvc.perform(get("/api/analytics/overview").with(user(empAPrincipal)))
                .andExpect(status().isForbidden());
        mockMvc.perform(get("/api/admin/audit-logs").with(user(empAPrincipal)))
                .andExpect(status().isForbidden());
    }

    @Test
    void adminCannotAccessEmployeeSelfServiceEndpoints() throws Exception {
        mockMvc.perform(get("/api/employee/me").with(user(adminPrincipal)))
                .andExpect(status().isForbidden());
    }

    @Test
    void employeeSelfServiceIsStrictlyPrincipalScoped() throws Exception {
        // Even if someone passes employeeId query param, backend ignores it and returns Alice's own data
        mockMvc.perform(get("/api/employee/me?employeeId=9999").with(user(empAPrincipal)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.employeeCode", is("EMP-101")))
                .andExpect(jsonPath("$.email", is("alice@empaxis.test")));

        mockMvc.perform(get("/api/employee/me/salary").with(user(empAPrincipal)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.employeeCode", is("EMP-101")))
                .andExpect(jsonPath("$.annualSalary", is(96000.00)))
                .andExpect(jsonPath("$.monthlySalary", is(8000.00)));
    }

    @Test
    void employeeCanOnlyUpdatePermittedProfileFields() throws Exception {
        ProfileUpdateRequest req = new ProfileUpdateRequest();
        req.setPhone("+1-555-0199");
        req.setAddress("42 Maple Ave");
        req.setEmergencyContact("Jane Smith +1-555-0100");

        mockMvc.perform(put("/api/employee/me")
                        .with(user(empAPrincipal))
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(req)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.phone", is("+1-555-0199")))
                .andExpect(jsonPath("$.address", is("42 Maple Ave")))
                .andExpect(jsonPath("$.salary", is(96000.00)));

        Employee reloaded = employeeRepository.findById(empA.getId()).orElseThrow();
        assertEquals(0, new BigDecimal("96000.00").compareTo(reloaded.getSalary()));
    }

    @Test
    void employeeCannotMarkAnotherUsersNotificationAsRead() throws Exception {
        mockMvc.perform(put("/api/notifications/" + empBNotification.getId() + "/read")
                        .with(user(empAPrincipal))
                        .with(csrf()))
                .andExpect(status().isForbidden());

        mockMvc.perform(put("/api/notifications/" + empBNotification.getId() + "/read")
                        .with(user(empBPrincipal))
                        .with(csrf()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.read", is(true)));
    }
}
