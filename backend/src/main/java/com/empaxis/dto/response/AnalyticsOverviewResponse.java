package com.empaxis.dto.response;

import java.math.BigDecimal;
import java.util.List;

public class AnalyticsOverviewResponse {

    private long totalEmployees;
    private long totalDepartments;
    private BigDecimal totalPayroll;
    private BigDecimal monthlyPayroll;
    private BigDecimal averageSalary;
    private List<DepartmentStatsResponse> departmentDistribution;
    private List<EmployeeResponse> recentHires;

    public long getTotalEmployees() { return totalEmployees; }
    public void setTotalEmployees(long totalEmployees) { this.totalEmployees = totalEmployees; }

    public long getTotalDepartments() { return totalDepartments; }
    public void setTotalDepartments(long totalDepartments) { this.totalDepartments = totalDepartments; }

    public BigDecimal getTotalPayroll() { return totalPayroll; }
    public void setTotalPayroll(BigDecimal totalPayroll) { this.totalPayroll = totalPayroll; }

    public BigDecimal getMonthlyPayroll() { return monthlyPayroll; }
    public void setMonthlyPayroll(BigDecimal monthlyPayroll) { this.monthlyPayroll = monthlyPayroll; }

    public BigDecimal getAverageSalary() { return averageSalary; }
    public void setAverageSalary(BigDecimal averageSalary) { this.averageSalary = averageSalary; }

    public List<DepartmentStatsResponse> getDepartmentDistribution() { return departmentDistribution; }
    public void setDepartmentDistribution(List<DepartmentStatsResponse> departmentDistribution) { this.departmentDistribution = departmentDistribution; }

    public List<EmployeeResponse> getRecentHires() { return recentHires; }
    public void setRecentHires(List<EmployeeResponse> recentHires) { this.recentHires = recentHires; }
}
