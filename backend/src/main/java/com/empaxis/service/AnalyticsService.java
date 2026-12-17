package com.empaxis.service;

import com.empaxis.dto.response.AnalyticsOverviewResponse;
import com.empaxis.dto.response.DepartmentStatsResponse;
import com.empaxis.dto.response.SalaryAnalyticsResponse;

import java.util.List;

public interface AnalyticsService {

    AnalyticsOverviewResponse getOverview();

    List<DepartmentStatsResponse> getDepartmentAnalytics();

    SalaryAnalyticsResponse getSalaryAnalytics();

    String exportEmployeesCsv();
}
