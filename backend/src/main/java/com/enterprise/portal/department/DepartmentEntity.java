package com.enterprise.portal.department;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

/**
 * One row of the "departments" table (made by database/03_create_departments_and_link_employees.sql).
 *
 * This is the "ONE" side of the relationship: one department has many employees.
 * The link itself lives on the employee side (EmployeeEntity.department -> column department_id),
 * because that is where the foreign key column is.
 */
@Entity
@Table(name = "departments")
public class DepartmentEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true, length = 50)
    private String name;

    /** JPA needs an empty constructor to build objects from database rows. */
    protected DepartmentEntity() {
    }

    public Long getId() {
        return id;
    }

    public String getName() {
        return name;
    }

    /** Converts this row into the small JSON object sent to Angular: { "id": 2, "name": "Finance" }. */
    public Department toDto() {
        return new Department(id, name);
    }
}
