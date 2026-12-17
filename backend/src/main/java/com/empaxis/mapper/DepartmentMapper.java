package com.empaxis.mapper;

import com.empaxis.dto.response.DepartmentDetailResponse;
import com.empaxis.dto.response.DepartmentResponse;
import com.empaxis.dto.response.DepartmentStatsResponse;
import com.empaxis.dto.response.EmployeeResponse;
import com.empaxis.entity.Department;
import com.empaxis.repository.EmployeeRepository;
import org.springframework.stereotype.Component;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.List;

@Component
public class DepartmentMapper {

    public DepartmentResponse toResponse(Department department, EmployeeRepository.DepartmentStatsProjection stats) {
        DepartmentResponse dto = new DepartmentResponse();
        dto.setId(department.getId());
        dto.setCode(department.getCode());
        dto.setName(department.getName());
        dto.setDescription(department.getDescription());
        dto.setLocation(department.getLocation());
        dto.setCreatedAt(department.getCreatedAt());
        dto.setUpdatedAt(department.getUpdatedAt());
        if (stats != null) {
            dto.setHeadcount(stats.getHeadcount() != null ? stats.getHeadcount() : 0L);
            dto.setTotalPayroll(stats.getTotalPayroll() != null ? stats.getTotalPayroll() : BigDecimal.ZERO);
            dto.setAverageSalary(toMoney(stats.getAverageSalary()));
        } else {
            dto.setHeadcount(0L);
            dto.setTotalPayroll(BigDecimal.ZERO);
            dto.setAverageSalary(BigDecimal.ZERO);
        }
        return dto;
    }

    public DepartmentDetailResponse toDetailResponse(
            Department department,
            EmployeeRepository.DepartmentStatsProjection stats,
            List<EmployeeResponse> employees
    ) {
        DepartmentDetailResponse dto = new DepartmentDetailResponse();
        dto.setId(department.getId());
        dto.setCode(department.getCode());
        dto.setName(department.getName());
        dto.setDescription(department.getDescription());
        dto.setLocation(department.getLocation());
        dto.setCreatedAt(department.getCreatedAt());
        dto.setUpdatedAt(department.getUpdatedAt());
        dto.setEmployees(employees);
        if (stats != null) {
            dto.setHeadcount(stats.getHeadcount() != null ? stats.getHeadcount() : 0L);
            dto.setTotalPayroll(stats.getTotalPayroll() != null ? stats.getTotalPayroll() : BigDecimal.ZERO);
            dto.setAverageSalary(toMoney(stats.getAverageSalary()));
            dto.setMinSalary(stats.getMinSalary() != null ? stats.getMinSalary() : BigDecimal.ZERO);
            dto.setMaxSalary(stats.getMaxSalary() != null ? stats.getMaxSalary() : BigDecimal.ZERO);
        } else {
            dto.setHeadcount(0L);
            dto.setTotalPayroll(BigDecimal.ZERO);
            dto.setAverageSalary(BigDecimal.ZERO);
            dto.setMinSalary(BigDecimal.ZERO);
            dto.setMaxSalary(BigDecimal.ZERO);
        }
        return dto;
    }

    public DepartmentStatsResponse toStatsResponse(EmployeeRepository.DepartmentStatsProjection stats) {
        DepartmentStatsResponse dto = new DepartmentStatsResponse();
        dto.setDepartmentId(stats.getDepartmentId());
        dto.setCode(stats.getCode());
        dto.setName(stats.getName());
        dto.setLocation(stats.getLocation());
        dto.setHeadcount(stats.getHeadcount() != null ? stats.getHeadcount() : 0L);
        dto.setTotalPayroll(stats.getTotalPayroll() != null ? stats.getTotalPayroll() : BigDecimal.ZERO);
        dto.setAverageSalary(toMoney(stats.getAverageSalary()));
        dto.setMinSalary(stats.getMinSalary() != null ? stats.getMinSalary() : BigDecimal.ZERO);
        dto.setMaxSalary(stats.getMaxSalary() != null ? stats.getMaxSalary() : BigDecimal.ZERO);
        return dto;
    }

    private BigDecimal toMoney(Double value) {
        if (value == null) {
            return BigDecimal.ZERO;
        }
        return BigDecimal.valueOf(value).setScale(2, RoundingMode.HALF_UP);
    }
}
