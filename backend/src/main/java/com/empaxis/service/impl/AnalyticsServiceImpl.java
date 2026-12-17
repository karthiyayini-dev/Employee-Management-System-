package com.empaxis.service.impl;

import com.empaxis.dto.response.AnalyticsOverviewResponse;
import com.empaxis.dto.response.DepartmentStatsResponse;
import com.empaxis.dto.response.EmployeeResponse;
import com.empaxis.dto.response.SalaryAnalyticsResponse;
import com.empaxis.entity.Employee;
import com.empaxis.mapper.DepartmentMapper;
import com.empaxis.mapper.EmployeeMapper;
import com.empaxis.repository.DepartmentRepository;
import com.empaxis.repository.EmployeeRepository;
import com.empaxis.service.AnalyticsService;
import com.empaxis.util.CsvExportUtil;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.List;

@Service
public class AnalyticsServiceImpl implements AnalyticsService {

    private final EmployeeRepository employeeRepository;
    private final DepartmentRepository departmentRepository;
    private final DepartmentMapper departmentMapper;
    private final EmployeeMapper employeeMapper;

    public AnalyticsServiceImpl(
            EmployeeRepository employeeRepository,
            DepartmentRepository departmentRepository,
            DepartmentMapper departmentMapper,
            EmployeeMapper employeeMapper
    ) {
        this.employeeRepository = employeeRepository;
        this.departmentRepository = departmentRepository;
        this.departmentMapper = departmentMapper;
        this.employeeMapper = employeeMapper;
    }

    @Override
    @Transactional(readOnly = true)
    public AnalyticsOverviewResponse getOverview() {
        long totalEmployees = employeeRepository.count();
        long totalDepartments = departmentRepository.count();
        BigDecimal totalPayroll = safeDecimal(employeeRepository.sumTotalSalary());
        BigDecimal monthlyPayroll = totalPayroll.divide(BigDecimal.valueOf(12), 2, RoundingMode.HALF_UP);
        BigDecimal averageSalary = toMoney(employeeRepository.avgSalary());

        List<DepartmentStatsResponse> deptStats = employeeRepository.getDepartmentStats().stream()
                .map(departmentMapper::toStatsResponse)
                .toList();

        List<EmployeeResponse> recentHires = employeeRepository.findRecentWithDetails(PageRequest.of(0, 5)).stream()
                .map(employeeMapper::toResponse)
                .toList();

        AnalyticsOverviewResponse overview = new AnalyticsOverviewResponse();
        overview.setTotalEmployees(totalEmployees);
        overview.setTotalDepartments(totalDepartments);
        overview.setTotalPayroll(totalPayroll);
        overview.setMonthlyPayroll(monthlyPayroll);
        overview.setAverageSalary(averageSalary);
        overview.setDepartmentDistribution(deptStats);
        overview.setRecentHires(recentHires);
        return overview;
    }

    @Override
    @Transactional(readOnly = true)
    public List<DepartmentStatsResponse> getDepartmentAnalytics() {
        return employeeRepository.getDepartmentStats().stream()
                .map(departmentMapper::toStatsResponse)
                .toList();
    }

    @Override
    @Transactional(readOnly = true)
    public SalaryAnalyticsResponse getSalaryAnalytics() {
        long totalEmployees = employeeRepository.count();
        BigDecimal totalPayroll = safeDecimal(employeeRepository.sumTotalSalary());
        BigDecimal monthlyPayroll = totalPayroll.divide(BigDecimal.valueOf(12), 2, RoundingMode.HALF_UP);

        SalaryAnalyticsResponse response = new SalaryAnalyticsResponse();
        response.setTotalEmployees(totalEmployees);
        response.setTotalPayroll(totalPayroll);
        response.setMonthlyPayroll(monthlyPayroll);
        response.setAverageSalary(toMoney(employeeRepository.avgSalary()));
        response.setMinSalary(safeDecimal(employeeRepository.minSalary()));
        response.setMaxSalary(safeDecimal(employeeRepository.maxSalary()));
        return response;
    }

    @Override
    @Transactional(readOnly = true)
    public String exportEmployeesCsv() {
        List<Employee> employees = employeeRepository.findAllWithDetailsForExport();
        StringBuilder sb = new StringBuilder();
        sb.append(CsvExportUtil.toCsvRow(List.of(
                "Employee Code", "First Name", "Last Name", "Email",
                "Department", "Job Title", "Status", "Hire Date", "Salary"
        )));
        for (Employee e : employees) {
            sb.append(CsvExportUtil.toCsvRow(List.of(
                    e.getEmployeeCode(),
                    e.getFirstName(),
                    e.getLastName(),
                    e.getUser().getEmail(),
                    e.getDepartment().getName(),
                    e.getJobTitle(),
                    e.getEmploymentStatus().name(),
                    e.getHireDate(),
                    e.getSalary()
            )));
        }
        return sb.toString();
    }

    private BigDecimal safeDecimal(BigDecimal value) {
        return value != null ? value.setScale(2, RoundingMode.HALF_UP) : BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP);
    }

    private BigDecimal toMoney(Double value) {
        if (value == null) {
            return BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP);
        }
        return BigDecimal.valueOf(value).setScale(2, RoundingMode.HALF_UP);
    }
}
