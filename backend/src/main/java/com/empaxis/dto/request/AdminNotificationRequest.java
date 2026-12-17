package com.empaxis.dto.request;

import com.empaxis.entity.NotificationType;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public class AdminNotificationRequest {

    private Long recipientUserId;

    private boolean broadcastAll;

    @NotBlank(message = "Title is required")
    @Size(max = 150, message = "Title must not exceed 150 characters")
    private String title;

    @NotBlank(message = "Message is required")
    @Size(max = 4000, message = "Message must not exceed 4000 characters")
    private String message;

    private NotificationType type = NotificationType.ANNOUNCEMENT;

    public Long getRecipientUserId() { return recipientUserId; }
    public void setRecipientUserId(Long recipientUserId) { this.recipientUserId = recipientUserId; }

    public boolean isBroadcastAll() { return broadcastAll; }
    public void setBroadcastAll(boolean broadcastAll) { this.broadcastAll = broadcastAll; }

    public String getTitle() { return title; }
    public void setTitle(String title) { this.title = title; }

    public String getMessage() { return message; }
    public void setMessage(String message) { this.message = message; }

    public NotificationType getType() { return type; }
    public void setType(NotificationType type) { this.type = type; }
}
