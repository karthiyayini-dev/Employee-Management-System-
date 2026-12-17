package com.empaxis.dto.response;

import java.math.BigDecimal;

public class SalaryAnalyticsResponse {

    private long totalEmployees;
    private BigDecimal totalPayroll;
    private BigDecimal monthlyPayroll;
    private BigDecimal averageSalary;
    private BigDecimal minSalary;
    private BigDecimal maxSalary;

    public long getTotalEmployees() { return totalEmployees; }
    public void setTotalEmployees(long totalEmployees) { this.totalEmployees = totalEmployees; }

    public BigDecimal getTotalPayroll() { return totalPayroll; }
    public void setTotalPayroll(BigDecimal totalPayroll) { this.totalPayroll = totalPayroll; }

    public BigDecimal getMonthlyPayroll() { return monthlyPayroll; }
    public void setMonthlyPayroll(BigDecimal monthlyPayroll) { this.monthlyPayroll = monthlyPayroll; }

    public BigDecimal getAverageSalary() { return averageSalary; }
    public void setAverageSalary(BigDecimal averageSalary) { this.averageSalary = averageSalary; }

    public BigDecimal getMinSalary() { return minSalary; }
    public void setMinSalary(BigDecimal minSalary) { this.minSalary = minSalary; }

    public BigDecimal getMaxSalary() { return maxSalary; }
    public void setMaxSalary(BigDecimal maxSalary) { this.maxSalary = maxSalary; }
}
