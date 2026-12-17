package com.empaxis.service.impl;

import com.empaxis.dto.request.DepartmentRequest;
import com.empaxis.dto.response.DepartmentDetailResponse;
import com.empaxis.dto.response.DepartmentResponse;
import com.empaxis.dto.response.EmployeeResponse;
import com.empaxis.entity.Department;
import com.empaxis.entity.User;
import com.empaxis.exception.ConflictException;
import com.empaxis.exception.ResourceNotFoundException;
import com.empaxis.mapper.DepartmentMapper;
import com.empaxis.mapper.EmployeeMapper;
import com.empaxis.repository.DepartmentRepository;
import com.empaxis.repository.EmployeeRepository;
import com.empaxis.repository.UserRepository;
import com.empaxis.security.SecurityUtils;
import com.empaxis.service.AuditLogService;
import com.empaxis.service.DepartmentService;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Map;
import java.util.function.Function;
import java.util.stream.Collectors;

@Service
public class DepartmentServiceImpl implements DepartmentService {

    private final DepartmentRepository departmentRepository;
    private final EmployeeRepository employeeRepository;
    private final UserRepository userRepository;
    private final DepartmentMapper departmentMapper;
    private final EmployeeMapper employeeMapper;
    private final AuditLogService auditLogService;

    public DepartmentServiceImpl(
            DepartmentRepository departmentRepository,
            EmployeeRepository employeeRepository,
            UserRepository userRepository,
            DepartmentMapper departmentMapper,
            EmployeeMapper employeeMapper,
            AuditLogService auditLogService
    ) {
        this.departmentRepository = departmentRepository;
        this.employeeRepository = employeeRepository;
        this.userRepository = userRepository;
        this.departmentMapper = departmentMapper;
        this.employeeMapper = employeeMapper;
        this.auditLogService = auditLogService;
    }

    @Override
    @Transactional(readOnly = true)
    public List<DepartmentResponse> getAllDepartments() {
        Map<Long, EmployeeRepository.DepartmentStatsProjection> statsMap = employeeRepository.getDepartmentStats()
                .stream()
                .collect(Collectors.toMap(EmployeeRepository.DepartmentStatsProjection::getDepartmentId, Function.identity()));

        return departmentRepository.findAll().stream()
                .map(dept -> departmentMapper.toResponse(dept, statsMap.get(dept.getId())))
                .toList();
    }

    @Override
    @Transactional(readOnly = true)
    public DepartmentDetailResponse getDepartmentById(Long id) {
        Department department = departmentRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Department not found with id: " + id));

        EmployeeRepository.DepartmentStatsProjection stats = employeeRepository.getDepartmentStats().stream()
                .filter(s -> s.getDepartmentId().equals(id))
                .findFirst()
                .orElse(null);

        List<EmployeeResponse> employees = employeeRepository.findByDepartmentIdWithDetails(id).stream()
                .map(employeeMapper::toResponse)
                .toList();

        return departmentMapper.toDetailResponse(department, stats, employees);
    }

    @Override
    @Transactional
    public DepartmentResponse createDepartment(DepartmentRequest request) {
        String code = request.getCode().trim().toUpperCase();
        String name = request.getName().trim();

        if (departmentRepository.existsByCodeIgnoreCase(code)) {
            throw new ConflictException("Department code already exists: " + code);
        }
        if (departmentRepository.existsByNameIgnoreCase(name)) {
            throw new ConflictException("Department name already exists: " + name);
        }

        Department department = new Department();
        department.setCode(code);
        department.setName(name);
        department.setDescription(request.getDescription());
        department.setLocation(request.getLocation());

        Department saved = departmentRepository.save(department);
        auditLogService.record(getActor(), "CREATE_DEPARTMENT", "DEPARTMENT", saved.getId(),
                "Created department " + saved.getCode() + " (" + saved.getName() + ")");

        return departmentMapper.toResponse(saved, null);
    }

    @Override
    @Transactional
    public DepartmentResponse updateDepartment(Long id, DepartmentRequest request) {
        Department department = departmentRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Department not found with id: " + id));

        String code = request.getCode().trim().toUpperCase();
        String name = request.getName().trim();

        if (departmentRepository.existsByCodeIgnoreCaseAndIdNot(code, id)) {
            throw new ConflictException("Department code already exists: " + code);
        }
        if (departmentRepository.existsByNameIgnoreCaseAndIdNot(name, id)) {
            throw new ConflictException("Department name already exists: " + name);
        }

        department.setCode(code);
        department.setName(name);
        department.setDescription(request.getDescription());
        department.setLocation(request.getLocation());

        Department saved = departmentRepository.save(department);
        auditLogService.record(getActor(), "UPDATE_DEPARTMENT", "DEPARTMENT", saved.getId(),
                "Updated department " + saved.getCode() + " (" + saved.getName() + ")");

        EmployeeRepository.DepartmentStatsProjection stats = employeeRepository.getDepartmentStats().stream()
                .filter(s -> s.getDepartmentId().equals(id))
                .findFirst()
                .orElse(null);

        return departmentMapper.toResponse(saved, stats);
    }

    @Override
    @Transactional
    public void deleteDepartment(Long id) {
        Department department = departmentRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Department not found with id: " + id));

        long assignedCount = employeeRepository.countByDepartmentId(id);
        if (assignedCount > 0) {
            throw new ConflictException("Cannot delete department with " + assignedCount + " assigned employee(s)");
        }

        departmentRepository.delete(department);
        auditLogService.record(getActor(), "DELETE_DEPARTMENT", "DEPARTMENT", id,
                "Deleted department " + department.getCode() + " (" + department.getName() + ")");
    }

    private User getActor() {
        return userRepository.findById(SecurityUtils.getCurrentUserId()).orElse(null);
    }
}
