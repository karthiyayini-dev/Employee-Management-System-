package com.empaxis.controller;

import com.empaxis.dto.request.AdminNotificationRequest;
import com.empaxis.dto.response.NotificationListResponse;
import com.empaxis.dto.response.NotificationResponse;
import com.empaxis.service.NotificationService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api")
public class NotificationController {

    private final NotificationService notificationService;

    public NotificationController(NotificationService notificationService) {
        this.notificationService = notificationService;
    }

    @GetMapping("/notifications")
    public ResponseEntity<NotificationListResponse> getMyNotifications() {
        return ResponseEntity.ok(notificationService.getMyNotifications());
    }

    @PutMapping("/notifications/{id}/read")
    public ResponseEntity<NotificationResponse> markAsRead(@PathVariable Long id) {
        return ResponseEntity.ok(notificationService.markAsRead(id));
    }

    @PostMapping("/admin/notifications")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<List<NotificationResponse>> sendAdminNotification(
            @Valid @RequestBody AdminNotificationRequest request
    ) {
        return ResponseEntity.status(HttpStatus.CREATED).body(notificationService.sendAdminNotification(request));
    }
}
