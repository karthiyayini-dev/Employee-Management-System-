package com.empaxis;

import com.empaxis.dto.request.AdminNotificationRequest;
import com.empaxis.entity.*;
import com.empaxis.repository.DepartmentRepository;
import com.empaxis.repository.EmployeeRepository;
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

import static org.hamcrest.Matchers.*;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.user;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
@Transactional
class AnalyticsAndAuditLogTest {

    @Autowired private MockMvc mockMvc;
    @Autowired private ObjectMapper objectMapper;
    @Autowired private UserRepository userRepository;
    @Autowired private DepartmentRepository departmentRepository;
    @Autowired private EmployeeRepository employeeRepository;
    @Autowired private PasswordEncoder passwordEncoder;

    private CustomUserDetails adminPrincipal;

    @BeforeEach
    void setUp() {
        User admin = new User();
        admin.setEmail("admin@empaxis.test");
        admin.setPasswordHash(passwordEncoder.encode("Pass123!"));
        admin.setRole(Role.ADMIN);
        admin.setActive(true);
        admin = userRepository.save(admin);
        adminPrincipal = new CustomUserDetails(admin);

        Department eng = new Department();
        eng.setCode("ENG");
        eng.setName("Engineering");
        eng = departmentRepository.save(eng);

        User u1 = new User();
        u1.setEmail("dev1@empaxis.test");
        u1.setPasswordHash(passwordEncoder.encode("Pass123!"));
        u1.setRole(Role.EMPLOYEE);
        u1.setActive(true);
        u1 = userRepository.save(u1);

        Employee e1 = new Employee();
        e1.setUser(u1);
        e1.setDepartment(eng);
        e1.setEmployeeCode("EMP-301");
        e1.setFirstName("Dev");
        e1.setLastName("One");
        e1.setJobTitle("Engineer");
        e1.setEmploymentStatus(EmploymentStatus.ACTIVE);
        e1.setHireDate(LocalDate.of(2024, 5, 1));
        e1.setSalary(new BigDecimal("120000.00"));
        employeeRepository.save(e1);
    }

    @Test
    void analyticsOverviewDepartmentSalaryAndCsvExport() throws Exception {
        mockMvc.perform(get("/api/analytics/overview").with(user(adminPrincipal)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalEmployees", is(1)))
                .andExpect(jsonPath("$.totalDepartments", is(1)))
                .andExpect(jsonPath("$.totalPayroll", is(120000.00)))
                .andExpect(jsonPath("$.monthlyPayroll", is(10000.00)))
                .andExpect(jsonPath("$.departmentDistribution", hasSize(1)));

        mockMvc.perform(get("/api/analytics/departments").with(user(adminPrincipal)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].code", is("ENG")))
                .andExpect(jsonPath("$[0].headcount", is(1)));

        mockMvc.perform(get("/api/analytics/salary").with(user(adminPrincipal)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.minSalary", is(120000.00)))
                .andExpect(jsonPath("$.maxSalary", is(120000.00)));

        mockMvc.perform(get("/api/analytics/export/csv").with(user(adminPrincipal)))
                .andExpect(status().isOk())
                .andExpect(header().string("Content-Disposition", containsString("empaxis-employees.csv")))
                .andExpect(content().string(containsString("EMP-301")))
                .andExpect(content().string(containsString("dev1@empaxis.test")));
    }

    @Test
    void adminBroadcastNotificationAndAuditLogs() throws Exception {
        AdminNotificationRequest notifReq = new AdminNotificationRequest();
        notifReq.setBroadcastAll(true);
        notifReq.setTitle("All Hands");
        notifReq.setMessage("Monthly townhall on Friday");
        notifReq.setType(NotificationType.ANNOUNCEMENT);

        mockMvc.perform(post("/api/admin/notifications")
                        .with(user(adminPrincipal))
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(notifReq)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$", hasSize(1)))
                .andExpect(jsonPath("$[0].title", is("All Hands")));

        mockMvc.perform(get("/api/admin/audit-logs").with(user(adminPrincipal)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content", hasSize(greaterThanOrEqualTo(1))))
                .andExpect(jsonPath("$.content[0].action", is("SEND_NOTIFICATION")));
    }
}
