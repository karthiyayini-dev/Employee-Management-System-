package com.empaxis;

import com.empaxis.dto.request.DepartmentRequest;
import com.empaxis.dto.request.EmployeeCreateRequest;
import com.empaxis.dto.request.EmployeeUpdateRequest;
import com.empaxis.entity.EmploymentStatus;
import com.empaxis.entity.Role;
import com.empaxis.entity.User;
import com.empaxis.repository.UserRepository;
import com.empaxis.security.CustomUserDetails;
import com.fasterxml.jackson.databind.JsonNode;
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
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;

import static org.hamcrest.Matchers.*;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.user;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
@Transactional
class EmployeeAndDepartmentCrudTest {

    @Autowired private MockMvc mockMvc;
    @Autowired private ObjectMapper objectMapper;
    @Autowired private UserRepository userRepository;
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
    }

    @Test
    void departmentAndEmployeeCrudWithSafeDeleteAndSearch() throws Exception {
        // 1. Create department
        DepartmentRequest deptReq = new DepartmentRequest();
        deptReq.setCode("HR");
        deptReq.setName("Human Resources");
        deptReq.setDescription("People operations");
        deptReq.setLocation("Building A");

        MvcResult deptRes = mockMvc.perform(post("/api/departments")
                        .with(user(adminPrincipal))
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(deptReq)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.code", is("HR")))
                .andReturn();

        Long deptId = objectMapper.readTree(deptRes.getResponse().getContentAsString()).get("id").asLong();

        // Duplicate department code -> 409 Conflict
        mockMvc.perform(post("/api/departments")
                        .with(user(adminPrincipal))
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(deptReq)))
                .andExpect(status().isConflict());

        // 2. Create employee in HR
        EmployeeCreateRequest empReq = new EmployeeCreateRequest();
        empReq.setEmail("claire@empaxis.test");
        empReq.setPassword("ClairePass123!");
        empReq.setEmployeeCode("EMP-201");
        empReq.setFirstName("Claire");
        empReq.setLastName("Bennett");
        empReq.setJobTitle("HR Specialist");
        empReq.setDepartmentId(deptId);
        empReq.setEmploymentStatus(EmploymentStatus.ACTIVE);
        empReq.setHireDate(LocalDate.of(2025, 1, 10));
        empReq.setSalary(new BigDecimal("65000.00"));

        MvcResult empRes = mockMvc.perform(post("/api/employees")
                        .with(user(adminPrincipal))
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(empReq)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.employeeCode", is("EMP-201")))
                .andExpect(jsonPath("$.departmentName", is("Human Resources")))
                .andReturn();

        Long empId = objectMapper.readTree(empRes.getResponse().getContentAsString()).get("id").asLong();

        // 3. Safe delete department with assigned employee -> 409 Conflict
        mockMvc.perform(delete("/api/departments/" + deptId)
                        .with(user(adminPrincipal))
                        .with(csrf()))
                .andExpect(status().isConflict());

        // 4. Search & filter employees
        mockMvc.perform(get("/api/employees?search=Claire&departmentId=" + deptId + "&status=ACTIVE")
                        .with(user(adminPrincipal)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content", hasSize(1)))
                .andExpect(jsonPath("$.content[0].email", is("claire@empaxis.test")));

        // 5. Update employee
        EmployeeUpdateRequest updateReq = new EmployeeUpdateRequest();
        updateReq.setEmail("claire@empaxis.test");
        updateReq.setEmployeeCode("EMP-201");
        updateReq.setFirstName("Claire");
        updateReq.setLastName("Bennett");
        updateReq.setJobTitle("Senior HR Specialist");
        updateReq.setDepartmentId(deptId);
        updateReq.setEmploymentStatus(EmploymentStatus.ACTIVE);
        updateReq.setHireDate(LocalDate.of(2025, 1, 10));
        updateReq.setSalary(new BigDecimal("72000.00"));

        mockMvc.perform(put("/api/employees/" + empId)
                        .with(user(adminPrincipal))
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(updateReq)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.jobTitle", is("Senior HR Specialist")))
                .andExpect(jsonPath("$.salary", is(72000.00)));

        // 6. Delete employee, then safely delete department
        mockMvc.perform(delete("/api/employees/" + empId)
                        .with(user(adminPrincipal))
                        .with(csrf()))
                .andExpect(status().isNoContent());

        mockMvc.perform(delete("/api/departments/" + deptId)
                        .with(user(adminPrincipal))
                        .with(csrf()))
                .andExpect(status().isNoContent());
    }

    @Test
    void validationAndNotFoundReturnStructuredApiError() throws Exception {
        EmployeeCreateRequest invalid = new EmployeeCreateRequest();
        invalid.setEmail("not-an-email");
        invalid.setPassword("short");

        mockMvc.perform(post("/api/employees")
                        .with(user(adminPrincipal))
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(invalid)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.status").value(400))
                .andExpect(jsonPath("$.fieldErrors.email").exists());

        mockMvc.perform(get("/api/employees/999999").with(user(adminPrincipal)))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.status").value(404));
    }
}
