package com.enterprise.portal.department;

import org.springframework.data.jpa.repository.JpaRepository;

/**
 * Database access for the departments table. Spring writes the class for us
 * (findAll, findById, save...), exactly like EmployeeRepository.
 */
public interface DepartmentRepository extends JpaRepository<DepartmentEntity, Long> {
}
