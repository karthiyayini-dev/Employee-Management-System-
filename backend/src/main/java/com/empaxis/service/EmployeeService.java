package com.empaxis.service;

import com.empaxis.dto.request.EmployeeCreateRequest;
import com.empaxis.dto.request.EmployeeUpdateRequest;
import com.empaxis.dto.request.ProfileUpdateRequest;
import com.empaxis.dto.response.DepartmentResponse;
import com.empaxis.dto.response.EmployeeResponse;
import com.empaxis.dto.response.EmployeeSalaryResponse;
import com.empaxis.entity.EmploymentStatus;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

public interface EmployeeService {

    Page<EmployeeResponse> searchEmployees(String search, Long departmentId, EmploymentStatus status, Pageable pageable);

    EmployeeResponse getEmployeeById(Long id);

    EmployeeResponse createEmployee(EmployeeCreateRequest request);

    EmployeeResponse updateEmployee(Long id, EmployeeUpdateRequest request);

    void deleteEmployee(Long id);

    EmployeeResponse getMyProfile();

    EmployeeResponse updateMyProfile(ProfileUpdateRequest request);

    EmployeeSalaryResponse getMySalary();

    DepartmentResponse getMyDepartment();
}
