package com.empaxis.service.impl;

import com.empaxis.dto.request.AdminNotificationRequest;
import com.empaxis.dto.response.NotificationListResponse;
import com.empaxis.dto.response.NotificationResponse;
import com.empaxis.entity.Notification;
import com.empaxis.entity.NotificationType;
import com.empaxis.entity.Role;
import com.empaxis.entity.User;
import com.empaxis.exception.BadRequestException;
import com.empaxis.exception.ForbiddenException;
import com.empaxis.exception.ResourceNotFoundException;
import com.empaxis.mapper.NotificationMapper;
import com.empaxis.repository.NotificationRepository;
import com.empaxis.repository.UserRepository;
import com.empaxis.security.SecurityUtils;
import com.empaxis.service.AuditLogService;
import com.empaxis.service.NotificationService;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.List;

@Service
public class NotificationServiceImpl implements NotificationService {

    private final NotificationRepository notificationRepository;
    private final UserRepository userRepository;
    private final NotificationMapper notificationMapper;
    private final AuditLogService auditLogService;

    public NotificationServiceImpl(
            NotificationRepository notificationRepository,
            UserRepository userRepository,
            NotificationMapper notificationMapper,
            AuditLogService auditLogService
    ) {
        this.notificationRepository = notificationRepository;
        this.userRepository = userRepository;
        this.notificationMapper = notificationMapper;
        this.auditLogService = auditLogService;
    }

    @Override
    @Transactional(readOnly = true)
    public NotificationListResponse getMyNotifications() {
        Long userId = SecurityUtils.getCurrentUserId();
        List<NotificationResponse> items = notificationRepository.findByRecipientUserIdOrderByCreatedAtDesc(userId)
                .stream()
                .map(notificationMapper::toResponse)
                .toList();
        long unreadCount = notificationRepository.countByRecipientUserIdAndReadFalse(userId);
        return new NotificationListResponse(items, unreadCount);
    }

    @Override
    @Transactional
    public NotificationResponse markAsRead(Long notificationId) {
        Long currentUserId = SecurityUtils.getCurrentUserId();
        Notification notification = notificationRepository.findById(notificationId)
                .orElseThrow(() -> new ResourceNotFoundException("Notification not found with id: " + notificationId));

        if (!notification.getRecipientUser().getId().equals(currentUserId)) {
            throw new ForbiddenException("You do not have permission to modify this notification");
        }

        notification.setRead(true);
        Notification saved = notificationRepository.save(notification);
        return notificationMapper.toResponse(saved);
    }

    @Override
    @Transactional
    public List<NotificationResponse> sendAdminNotification(AdminNotificationRequest request) {
        User actor = userRepository.findById(SecurityUtils.getCurrentUserId()).orElse(null);
        NotificationType type = request.getType() != null ? request.getType() : NotificationType.ANNOUNCEMENT;

        List<User> recipients;
        if (request.isBroadcastAll()) {
            recipients = userRepository.findByRoleAndActiveTrue(Role.EMPLOYEE);
        } else {
            if (request.getRecipientUserId() == null) {
                throw new BadRequestException("Recipient user ID is required when broadcastAll is false");
            }
            User target = userRepository.findById(request.getRecipientUserId())
                    .orElseThrow(() -> new ResourceNotFoundException("Recipient user not found with id: " + request.getRecipientUserId()));
            recipients = List.of(target);
        }

        List<Notification> created = new ArrayList<>();
        for (User recipient : recipients) {
            Notification n = new Notification();
            n.setRecipientUser(recipient);
            n.setCreatedByUser(actor);
            n.setTitle(request.getTitle().trim());
            n.setMessage(request.getMessage().trim());
            n.setType(type);
            n.setRead(false);
            created.add(n);
        }

        List<Notification> saved = notificationRepository.saveAll(created);
        auditLogService.record(actor, "SEND_NOTIFICATION", "NOTIFICATION", null,
                "Sent notification '" + request.getTitle().trim() + "' to " + saved.size() + " recipient(s)");

        return saved.stream().map(notificationMapper::toResponse).toList();
    }
}
