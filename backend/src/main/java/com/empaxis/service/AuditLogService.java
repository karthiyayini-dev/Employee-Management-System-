package com.empaxis.service;

import com.empaxis.dto.response.AuditLogResponse;
import com.empaxis.entity.User;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

public interface AuditLogService {

    void record(User actor, String action, String entityType, Long entityId, String details);

    Page<AuditLogResponse> getAuditLogs(Pageable pageable);
}
