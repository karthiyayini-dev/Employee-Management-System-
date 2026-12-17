package com.empaxis.mapper;

import com.empaxis.dto.response.NotificationResponse;
import com.empaxis.entity.Notification;
import org.springframework.stereotype.Component;

@Component
public class NotificationMapper {

    public NotificationResponse toResponse(Notification notification) {
        NotificationResponse dto = new NotificationResponse();
        dto.setId(notification.getId());
        dto.setTitle(notification.getTitle());
        dto.setMessage(notification.getMessage());
        dto.setType(notification.getType());
        dto.setRead(notification.isRead());
        dto.setCreatedAt(notification.getCreatedAt());
        if (notification.getCreatedByUser() != null) {
            dto.setCreatedByEmail(notification.getCreatedByUser().getEmail());
        }
        return dto;
    }
}
