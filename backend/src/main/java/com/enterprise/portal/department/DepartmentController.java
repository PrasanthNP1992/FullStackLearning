package com.enterprise.portal.department;

import java.util.List;

import org.springframework.data.domain.Sort;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/**
 * GET http://localhost:8080/api/departments  ->  [ { "id": 1, "name": "Engineering" }, ... ]
 *
 * Angular uses this list to fill the Department dropdown in the employee form,
 * so adding a department in the database makes it appear in the form — no frontend change needed.
 *
 * (This is so small that the controller talks to the repository directly. When departments get
 * real rules — add, rename, "can't delete while it has employees" — they go in a DepartmentService.)
 */
@RestController
@RequestMapping("/api/departments")
public class DepartmentController {

    private final DepartmentRepository departmentRepository;

    public DepartmentController(DepartmentRepository departmentRepository) {
        this.departmentRepository = departmentRepository;
    }

    /** SELECT * FROM departments ORDER BY name */
    @GetMapping
    @Transactional(readOnly = true)
    public List<Department> getAll() {
        return departmentRepository.findAll(Sort.by("name")).stream()
                .map(DepartmentEntity::toDto)
                .toList();
    }
}
