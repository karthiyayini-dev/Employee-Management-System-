package com.empaxis.service;

import com.empaxis.dto.request.DepartmentRequest;
import com.empaxis.dto.response.DepartmentDetailResponse;
import com.empaxis.dto.response.DepartmentResponse;

import java.util.List;

public interface DepartmentService {

    List<DepartmentResponse> getAllDepartments();

    DepartmentDetailResponse getDepartmentById(Long id);

    DepartmentResponse createDepartment(DepartmentRequest request);

    DepartmentResponse updateDepartment(Long id, DepartmentRequest request);

    void deleteDepartment(Long id);
}
