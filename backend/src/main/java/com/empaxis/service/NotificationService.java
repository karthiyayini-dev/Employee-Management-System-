package com.empaxis.service;

import com.empaxis.dto.request.AdminNotificationRequest;
import com.empaxis.dto.response.NotificationListResponse;
import com.empaxis.dto.response.NotificationResponse;

import java.util.List;

public interface NotificationService {

    NotificationListResponse getMyNotifications();

    NotificationResponse markAsRead(Long notificationId);

    List<NotificationResponse> sendAdminNotification(AdminNotificationRequest request);
}
