package com.empaxis.repository;

import com.empaxis.entity.Employee;
import com.empaxis.entity.EmploymentStatus;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.math.BigDecimal;
import java.util.List;
import java.util.Optional;

public interface EmployeeRepository extends JpaRepository<Employee, Long> {

    @Query("SELECT e FROM Employee e JOIN FETCH e.user JOIN FETCH e.department WHERE e.id = :id")
    Optional<Employee> findByIdWithDetails(@Param("id") Long id);

    @Query("SELECT e FROM Employee e JOIN FETCH e.user JOIN FETCH e.department WHERE e.user.id = :userId")
    Optional<Employee> findByUserId(@Param("userId") Long userId);

    boolean existsByEmployeeCodeIgnoreCase(String employeeCode);

    boolean existsByEmployeeCodeIgnoreCaseAndIdNot(String employeeCode, Long id);

    long countByDepartmentId(Long departmentId);

    @Query("SELECT e FROM Employee e JOIN FETCH e.user JOIN FETCH e.department WHERE e.department.id = :departmentId ORDER BY e.lastName ASC, e.firstName ASC")
    List<Employee> findByDepartmentIdWithDetails(@Param("departmentId") Long departmentId);

    @Query("SELECT e FROM Employee e JOIN FETCH e.user JOIN FETCH e.department ORDER BY e.createdAt DESC")
    List<Employee> findRecentWithDetails(Pageable pageable);

    @Query("SELECT e FROM Employee e JOIN FETCH e.user JOIN FETCH e.department ORDER BY e.employeeCode ASC")
    List<Employee> findAllWithDetailsForExport();

    @Query(
            value = """
                    SELECT e FROM Employee e
                    JOIN FETCH e.user u
                    JOIN FETCH e.department d
                    WHERE (:search IS NULL OR :search = ''
                           OR LOWER(e.firstName) LIKE LOWER(CONCAT('%', :search, '%'))
                           OR LOWER(e.lastName) LIKE LOWER(CONCAT('%', :search, '%'))
                           OR LOWER(e.employeeCode) LIKE LOWER(CONCAT('%', :search, '%'))
                           OR LOWER(u.email) LIKE LOWER(CONCAT('%', :search, '%'))
                           OR LOWER(e.jobTitle) LIKE LOWER(CONCAT('%', :search, '%')))
                      AND (:departmentId IS NULL OR d.id = :departmentId)
                      AND (:status IS NULL OR e.employmentStatus = :status)
                    """,
            countQuery = """
                    SELECT COUNT(e) FROM Employee e
                    JOIN e.user u
                    JOIN e.department d
                    WHERE (:search IS NULL OR :search = ''
                           OR LOWER(e.firstName) LIKE LOWER(CONCAT('%', :search, '%'))
                           OR LOWER(e.lastName) LIKE LOWER(CONCAT('%', :search, '%'))
                           OR LOWER(e.employeeCode) LIKE LOWER(CONCAT('%', :search, '%'))
                           OR LOWER(u.email) LIKE LOWER(CONCAT('%', :search, '%'))
                           OR LOWER(e.jobTitle) LIKE LOWER(CONCAT('%', :search, '%')))
                      AND (:departmentId IS NULL OR d.id = :departmentId)
                      AND (:status IS NULL OR e.employmentStatus = :status)
                    """
    )
    Page<Employee> searchEmployees(
            @Param("search") String search,
            @Param("departmentId") Long departmentId,
            @Param("status") EmploymentStatus status,
            Pageable pageable
    );

    @Query("SELECT COALESCE(SUM(e.salary), 0) FROM Employee e")
    BigDecimal sumTotalSalary();

    @Query("SELECT COALESCE(AVG(e.salary), 0) FROM Employee e")
    Double avgSalary();

    @Query("SELECT COALESCE(MIN(e.salary), 0) FROM Employee e")
    BigDecimal minSalary();

    @Query("SELECT COALESCE(MAX(e.salary), 0) FROM Employee e")
    BigDecimal maxSalary();

    @Query("""
            SELECT d.id AS departmentId,
                   d.code AS code,
                   d.name AS name,
                   d.location AS location,
                   COUNT(e.id) AS headcount,
                   COALESCE(SUM(e.salary), 0) AS totalPayroll,
                   COALESCE(AVG(e.salary), 0) AS averageSalary,
                   COALESCE(MIN(e.salary), 0) AS minSalary,
                   COALESCE(MAX(e.salary), 0) AS maxSalary
            FROM Department d
            LEFT JOIN Employee e ON e.department.id = d.id
            GROUP BY d.id, d.code, d.name, d.location
            ORDER BY d.name ASC
            """)
    List<DepartmentStatsProjection> getDepartmentStats();

    interface DepartmentStatsProjection {
        Long getDepartmentId();
        String getCode();
        String getName();
        String getLocation();
        Long getHeadcount();
        BigDecimal getTotalPayroll();
        Double getAverageSalary();
        BigDecimal getMinSalary();
        BigDecimal getMaxSalary();
    }
}
