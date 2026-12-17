package com.empaxis.mapper;

import com.empaxis.dto.response.EmployeeResponse;
import com.empaxis.dto.response.EmployeeSalaryResponse;
import com.empaxis.entity.Employee;
import org.springframework.stereotype.Component;

import java.math.BigDecimal;
import java.math.RoundingMode;

@Component
public class EmployeeMapper {

    public EmployeeResponse toResponse(Employee employee) {
        EmployeeResponse dto = new EmployeeResponse();
        dto.setId(employee.getId());
        dto.setUserId(employee.getUser().getId());
        dto.setEmail(employee.getUser().getEmail());
        dto.setActive(employee.getUser().isActive());
        dto.setEmployeeCode(employee.getEmployeeCode());
        dto.setFirstName(employee.getFirstName());
        dto.setLastName(employee.getLastName());
        dto.setPhone(employee.getPhone());
        dto.setJobTitle(employee.getJobTitle());
        dto.setDepartmentId(employee.getDepartment().getId());
        dto.setDepartmentCode(employee.getDepartment().getCode());
        dto.setDepartmentName(employee.getDepartment().getName());
        dto.setEmploymentStatus(employee.getEmploymentStatus());
        dto.setHireDate(employee.getHireDate());
        dto.setSalary(employee.getSalary());
        dto.setAddress(employee.getAddress());
        dto.setEmergencyContact(employee.getEmergencyContact());
        dto.setCreatedAt(employee.getCreatedAt());
        dto.setUpdatedAt(employee.getUpdatedAt());
        return dto;
    }

    public EmployeeSalaryResponse toSalaryResponse(Employee employee) {
        EmployeeSalaryResponse dto = new EmployeeSalaryResponse();
        dto.setEmployeeCode(employee.getEmployeeCode());
        dto.setFullName(employee.getFirstName() + " " + employee.getLastName());
        dto.setJobTitle(employee.getJobTitle());
        dto.setDepartmentName(employee.getDepartment().getName());
        dto.setAnnualSalary(employee.getSalary());
        dto.setMonthlySalary(employee.getSalary().divide(BigDecimal.valueOf(12), 2, RoundingMode.HALF_UP));
        dto.setHireDate(employee.getHireDate());
        dto.setEmploymentStatus(employee.getEmploymentStatus());
        return dto;
    }
}
