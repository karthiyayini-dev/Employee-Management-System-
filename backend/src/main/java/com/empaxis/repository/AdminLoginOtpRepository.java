package com.empaxis.repository;

import com.empaxis.entity.AdminLoginOtp;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Optional;

public interface AdminLoginOtpRepository extends JpaRepository<AdminLoginOtp, Long> {

    Optional<AdminLoginOtp> findTopByUserIdAndUsedFalseOrderByCreatedAtDesc(Long userId);

    @Modifying(flushAutomatically = true, clearAutomatically = true)
    @Query("UPDATE AdminLoginOtp o SET o.used = true WHERE o.user.id = :userId AND o.used = false")
    void invalidateActiveOtpsForUser(@Param("userId") Long userId);

    @Modifying(flushAutomatically = true, clearAutomatically = true)
    @Query("DELETE FROM AdminLoginOtp o WHERE o.user.id = :userId")
    void deleteByUserId(@Param("userId") Long userId);
}
