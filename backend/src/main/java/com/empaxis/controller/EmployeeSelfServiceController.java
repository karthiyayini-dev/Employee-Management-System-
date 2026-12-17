package com.empaxis.controller;

import com.empaxis.dto.request.ProfileUpdateRequest;
import com.empaxis.dto.response.DepartmentResponse;
import com.empaxis.dto.response.EmployeeResponse;
import com.empaxis.dto.response.EmployeeSalaryResponse;
import com.empaxis.dto.response.NotificationListResponse;
import com.empaxis.service.EmployeeService;
import com.empaxis.service.NotificationService;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/employee/me")
@PreAuthorize("hasRole('EMPLOYEE')")
public class EmployeeSelfServiceController {

    private final EmployeeService employeeService;
    private final NotificationService notificationService;

    public EmployeeSelfServiceController(EmployeeService employeeService, NotificationService notificationService) {
        this.employeeService = employeeService;
        this.notificationService = notificationService;
    }

    @GetMapping
    public ResponseEntity<EmployeeResponse> getMyProfile() {
        return ResponseEntity.ok(employeeService.getMyProfile());
    }

    @PutMapping
    public ResponseEntity<EmployeeResponse> updateMyProfile(@Valid @RequestBody ProfileUpdateRequest request) {
        return ResponseEntity.ok(employeeService.updateMyProfile(request));
    }

    @GetMapping("/salary")
    public ResponseEntity<EmployeeSalaryResponse> getMySalary() {
        return ResponseEntity.ok(employeeService.getMySalary());
    }

    @GetMapping("/department")
    public ResponseEntity<DepartmentResponse> getMyDepartment() {
        return ResponseEntity.ok(employeeService.getMyDepartment());
    }

    @GetMapping("/notifications")
    public ResponseEntity<NotificationListResponse> getMyNotifications() {
        return ResponseEntity.ok(notificationService.getMyNotifications());
    }
}
