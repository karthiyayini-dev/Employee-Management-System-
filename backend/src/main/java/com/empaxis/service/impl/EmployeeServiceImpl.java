package com.empaxis.service.impl;

import com.empaxis.dto.request.EmployeeCreateRequest;
import com.empaxis.dto.request.EmployeeUpdateRequest;
import com.empaxis.dto.request.ProfileUpdateRequest;
import com.empaxis.dto.response.DepartmentResponse;
import com.empaxis.dto.response.EmployeeResponse;
import com.empaxis.dto.response.EmployeeSalaryResponse;
import com.empaxis.entity.*;
import com.empaxis.exception.ConflictException;
import com.empaxis.exception.ResourceNotFoundException;
import com.empaxis.mapper.DepartmentMapper;
import com.empaxis.mapper.EmployeeMapper;
import com.empaxis.repository.AuditLogRepository;
import com.empaxis.repository.DepartmentRepository;
import com.empaxis.repository.EmployeeRepository;
import com.empaxis.repository.NotificationRepository;
import com.empaxis.repository.PasswordResetTokenRepository;
import com.empaxis.repository.UserRepository;
import com.empaxis.security.SecurityUtils;
import com.empaxis.service.AuditLogService;
import com.empaxis.service.EmployeeService;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class EmployeeServiceImpl implements EmployeeService {

    private final EmployeeRepository employeeRepository;
    private final UserRepository userRepository;
    private final DepartmentRepository departmentRepository;
    private final NotificationRepository notificationRepository;
    private final PasswordResetTokenRepository passwordResetTokenRepository;
    private final AuditLogRepository auditLogRepository;
    private final EmployeeMapper employeeMapper;
    private final DepartmentMapper departmentMapper;
    private final PasswordEncoder passwordEncoder;
    private final AuditLogService auditLogService;

    public EmployeeServiceImpl(
            EmployeeRepository employeeRepository,
            UserRepository userRepository,
            DepartmentRepository departmentRepository,
            NotificationRepository notificationRepository,
            PasswordResetTokenRepository passwordResetTokenRepository,
            AuditLogRepository auditLogRepository,
            EmployeeMapper employeeMapper,
            DepartmentMapper departmentMapper,
            PasswordEncoder passwordEncoder,
            AuditLogService auditLogService
    ) {
        this.employeeRepository = employeeRepository;
        this.userRepository = userRepository;
        this.departmentRepository = departmentRepository;
        this.notificationRepository = notificationRepository;
        this.passwordResetTokenRepository = passwordResetTokenRepository;
        this.auditLogRepository = auditLogRepository;
        this.employeeMapper = employeeMapper;
        this.departmentMapper = departmentMapper;
        this.passwordEncoder = passwordEncoder;
        this.auditLogService = auditLogService;
    }

    @Override
    @Transactional(readOnly = true)
    public Page<EmployeeResponse> searchEmployees(
            String search,
            Long departmentId,
            EmploymentStatus status,
            Pageable pageable
    ) {
        String normalizedSearch = (search != null && !search.isBlank()) ? search.trim() : null;
        return employeeRepository.searchEmployees(normalizedSearch, departmentId, status, pageable)
                .map(employeeMapper::toResponse);
    }

    @Override
    @Transactional(readOnly = true)
    public EmployeeResponse getEmployeeById(Long id) {
        Employee employee = employeeRepository.findByIdWithDetails(id)
                .orElseThrow(() -> new ResourceNotFoundException("Employee not found with id: " + id));
        return employeeMapper.toResponse(employee);
    }

    @Override
    @Transactional
    public EmployeeResponse createEmployee(EmployeeCreateRequest request) {
        String email = request.getEmail().trim().toLowerCase();
        String code = request.getEmployeeCode().trim().toUpperCase();

        if (userRepository.existsByEmailIgnoreCase(email)) {
            throw new ConflictException("Email already exists: " + email);
        }
        if (employeeRepository.existsByEmployeeCodeIgnoreCase(code)) {
            throw new ConflictException("Employee code already exists: " + code);
        }

        Department department = departmentRepository.findById(request.getDepartmentId())
                .orElseThrow(() -> new ResourceNotFoundException("Department not found with id: " + request.getDepartmentId()));

        User user = new User();
        user.setEmail(email);
        user.setPasswordHash(passwordEncoder.encode(request.getPassword()));
        user.setRole(Role.EMPLOYEE);
        user.setActive(true);
        User savedUser = userRepository.save(user);

        Employee employee = new Employee();
        employee.setUser(savedUser);
        employee.setDepartment(department);
        employee.setEmployeeCode(code);
        employee.setFirstName(request.getFirstName().trim());
        employee.setLastName(request.getLastName().trim());
        employee.setPhone(request.getPhone());
        employee.setJobTitle(request.getJobTitle().trim());
        employee.setEmploymentStatus(request.getEmploymentStatus() != null ? request.getEmploymentStatus() : EmploymentStatus.ACTIVE);
        employee.setHireDate(request.getHireDate());
        employee.setSalary(request.getSalary());
        employee.setAddress(request.getAddress());
        employee.setEmergencyContact(request.getEmergencyContact());

        Employee savedEmployee = employeeRepository.save(employee);

        User actor = getActor();
        auditLogService.record(actor, "CREATE_EMPLOYEE", "EMPLOYEE", savedEmployee.getId(),
                "Created employee " + savedEmployee.getEmployeeCode() + " (" + email + ")");

        Notification welcome = new Notification();
        welcome.setRecipientUser(savedUser);
        welcome.setCreatedByUser(actor);
        welcome.setTitle("Welcome to Empaxis");
        welcome.setMessage("Your employee account (" + code + ") has been created.");
        welcome.setType(NotificationType.SYSTEM);
        notificationRepository.save(welcome);

        return employeeMapper.toResponse(savedEmployee);
    }

    @Override
    @Transactional
    public EmployeeResponse updateEmployee(Long id, EmployeeUpdateRequest request) {
        Employee employee = employeeRepository.findByIdWithDetails(id)
                .orElseThrow(() -> new ResourceNotFoundException("Employee not found with id: " + id));

        String email = request.getEmail().trim().toLowerCase();
        String code = request.getEmployeeCode().trim().toUpperCase();

        User user = employee.getUser();
        if (!user.getEmail().equalsIgnoreCase(email) && userRepository.existsByEmailIgnoreCase(email)) {
            throw new ConflictException("Email already exists: " + email);
        }
        if (employeeRepository.existsByEmployeeCodeIgnoreCaseAndIdNot(code, id)) {
            throw new ConflictException("Employee code already exists: " + code);
        }

        Department department = departmentRepository.findById(request.getDepartmentId())
                .orElseThrow(() -> new ResourceNotFoundException("Department not found with id: " + request.getDepartmentId()));

        user.setEmail(email);
        if (request.getActive() != null) {
            user.setActive(request.getActive());
        }
        userRepository.save(user);

        employee.setDepartment(department);
        employee.setEmployeeCode(code);
        employee.setFirstName(request.getFirstName().trim());
        employee.setLastName(request.getLastName().trim());
        employee.setPhone(request.getPhone());
        employee.setJobTitle(request.getJobTitle().trim());
        employee.setEmploymentStatus(request.getEmploymentStatus());
        employee.setHireDate(request.getHireDate());
        employee.setSalary(request.getSalary());
        employee.setAddress(request.getAddress());
        employee.setEmergencyContact(request.getEmergencyContact());

        Employee saved = employeeRepository.save(employee);
        auditLogService.record(getActor(), "UPDATE_EMPLOYEE", "EMPLOYEE", saved.getId(),
                "Updated employee " + saved.getEmployeeCode() + " (" + email + ")");

        return employeeMapper.toResponse(saved);
    }

    @Override
    @Transactional
    public void deleteEmployee(Long id) {
        Employee employee = employeeRepository.findByIdWithDetails(id)
                .orElseThrow(() -> new ResourceNotFoundException("Employee not found with id: " + id));

        String code = employee.getEmployeeCode();
        String email = employee.getUser().getEmail();
        Long userId = employee.getUser().getId();

        employeeRepository.delete(employee);
        employeeRepository.flush();

        notificationRepository.deleteByRecipientUserId(userId);
        notificationRepository.clearCreatedByUser(userId);
        passwordResetTokenRepository.deleteByUserId(userId);
        auditLogRepository.clearActorUser(userId);
        userRepository.deleteById(userId);

        auditLogService.record(getActor(), "DELETE_EMPLOYEE", "EMPLOYEE", id,
                "Deleted employee " + code + " (" + email + ")");
    }

    @Override
    @Transactional(readOnly = true)
    public EmployeeResponse getMyProfile() {
        return employeeMapper.toResponse(getCurrentEmployee());
    }

    @Override
    @Transactional
    public EmployeeResponse updateMyProfile(ProfileUpdateRequest request) {
        Employee employee = getCurrentEmployee();
        employee.setPhone(request.getPhone());
        employee.setAddress(request.getAddress());
        employee.setEmergencyContact(request.getEmergencyContact());
        Employee saved = employeeRepository.save(employee);

        auditLogService.record(employee.getUser(), "UPDATE_SELF_PROFILE", "EMPLOYEE", saved.getId(),
                "Employee updated personal contact details");

        return employeeMapper.toResponse(saved);
    }

    @Override
    @Transactional(readOnly = true)
    public EmployeeSalaryResponse getMySalary() {
        return employeeMapper.toSalaryResponse(getCurrentEmployee());
    }

    @Override
    @Transactional(readOnly = true)
    public DepartmentResponse getMyDepartment() {
        Employee employee = getCurrentEmployee();
        Department department = employee.getDepartment();
        long headcount = employeeRepository.countByDepartmentId(department.getId());

        DepartmentResponse dto = departmentMapper.toResponse(department, null);
        dto.setHeadcount(headcount);
        // Do not expose aggregate department payroll to regular employees
        dto.setAverageSalary(null);
        dto.setTotalPayroll(null);
        return dto;
    }

    private Employee getCurrentEmployee() {
        Long userId = SecurityUtils.getCurrentUserId();
        return employeeRepository.findByUserId(userId)
                .orElseThrow(() -> new ResourceNotFoundException("Employee profile not found for current user"));
    }

    private User getActor() {
        return userRepository.findById(SecurityUtils.getCurrentUserId()).orElse(null);
    }
}
