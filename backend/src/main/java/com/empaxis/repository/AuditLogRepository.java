package com.empaxis.repository;

import com.empaxis.entity.AuditLog;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface AuditLogRepository extends JpaRepository<AuditLog, Long> {

    @Query(
            value = "SELECT a FROM AuditLog a LEFT JOIN FETCH a.actorUser ORDER BY a.createdAt DESC",
            countQuery = "SELECT COUNT(a) FROM AuditLog a"
    )
    Page<AuditLog> findAllWithActorOrderByCreatedAtDesc(Pageable pageable);

    @Modifying(flushAutomatically = true, clearAutomatically = true)
    @Query("UPDATE AuditLog a SET a.actorUser = null WHERE a.actorUser.id = :userId")
    void clearActorUser(@Param("userId") Long userId);
}
