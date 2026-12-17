package com.empaxis.repository;

import com.empaxis.entity.Notification;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;

public interface NotificationRepository extends JpaRepository<Notification, Long> {

    @Query("SELECT n FROM Notification n LEFT JOIN FETCH n.createdByUser WHERE n.recipientUser.id = :userId ORDER BY n.createdAt DESC")
    List<Notification> findByRecipientUserIdOrderByCreatedAtDesc(@Param("userId") Long userId);

    long countByRecipientUserIdAndReadFalse(Long recipientUserId);

    @Modifying(flushAutomatically = true, clearAutomatically = true)
    @Query("DELETE FROM Notification n WHERE n.recipientUser.id = :userId")
    void deleteByRecipientUserId(@Param("userId") Long userId);

    @Modifying(flushAutomatically = true, clearAutomatically = true)
    @Query("UPDATE Notification n SET n.createdByUser = null WHERE n.createdByUser.id = :userId")
    void clearCreatedByUser(@Param("userId") Long userId);
}
