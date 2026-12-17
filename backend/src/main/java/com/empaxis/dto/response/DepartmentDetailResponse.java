package com.empaxis.dto.response;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;

public class DepartmentDetailResponse {

    private Long id;
    private String code;
    private String name;
    private String description;
    private String location;
    private long headcount;
    private BigDecimal averageSalary;
    private BigDecimal totalPayroll;
    private BigDecimal minSalary;
    private BigDecimal maxSalary;
    private Instant createdAt;
    private Instant updatedAt;
    private List<EmployeeResponse> employees;

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public String getCode() { return code; }
    public void setCode(String code) { this.code = code; }

    public String getName() { return name; }
    public void setName(String name) { this.name = name; }

    public String getDescription() { return description; }
    public void setDescription(String description) { this.description = description; }

    public String getLocation() { return location; }
    public void setLocation(String location) { this.location = location; }

    public long getHeadcount() { return headcount; }
    public void setHeadcount(long headcount) { this.headcount = headcount; }

    public BigDecimal getAverageSalary() { return averageSalary; }
    public void setAverageSalary(BigDecimal averageSalary) { this.averageSalary = averageSalary; }

    public BigDecimal getTotalPayroll() { return totalPayroll; }
    public void setTotalPayroll(BigDecimal totalPayroll) { this.totalPayroll = totalPayroll; }

    public BigDecimal getMinSalary() { return minSalary; }
    public void setMinSalary(BigDecimal minSalary) { this.minSalary = minSalary; }

    public BigDecimal getMaxSalary() { return maxSalary; }
    public void setMaxSalary(BigDecimal maxSalary) { this.maxSalary = maxSalary; }

    public Instant getCreatedAt() { return createdAt; }
    public void setCreatedAt(Instant createdAt) { this.createdAt = createdAt; }

    public Instant getUpdatedAt() { return updatedAt; }
    public void setUpdatedAt(Instant updatedAt) { this.updatedAt = updatedAt; }

    public List<EmployeeResponse> getEmployees() { return employees; }
    public void setEmployees(List<EmployeeResponse> employees) { this.employees = employees; }
}
