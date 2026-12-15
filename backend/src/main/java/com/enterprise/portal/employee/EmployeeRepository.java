package com.enterprise.portal.employee;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.enterprise.portal.employee.Employee.EmploymentType;

/**
 * The Repository = the layer that talks to the database.
 *
 * We only write this interface. Spring creates the real class (a bean) at startup,
 * with ready-made methods that run SQL for us:
 *   findAll()     -> SELECT * FROM employees
 *   findById(3)   -> SELECT * FROM employees WHERE id = 3
 *   save(entity)  -> INSERT INTO employees (...) VALUES (...)
 *   count()       -> SELECT COUNT(*) FROM employees
 *
 * JpaRepository<EmployeeEntity, Long> = "for the EmployeeEntity table, whose id type is Long".
 */
public interface EmployeeRepository extends JpaRepository<EmployeeEntity, Long> {

    /**
     * ONE PAGE of employees. For page 2 with 20 per page, Hibernate runs TWO queries:
     *
     *   1. The rows:   SELECT ... FROM employees e JOIN departments d ON d.id = e.department_id
     *                  ORDER BY e.id  OFFSET 40 ROWS  FETCH FIRST 20 ROWS ONLY
     *                  (= skip the first 40 rows, then give me the next 20)
     *
     *   2. The total:  SELECT COUNT(e.id) FROM employees e
     *                  (needed for "Page 3 of 50")
     *
     * @EntityGraph = load each employee's department in the SAME query (the JOIN above), instead
     * of one extra query per department (the "N+1 problem"). You can see both queries in the
     * backend console, because show-sql=true.
     */
    @Override
    @EntityGraph(attributePaths = "department")
    Page<EmployeeEntity> findAll(Pageable pageable);

    /**
     * SEARCH: one page of the employees whose name, email, department or designation CONTAINS the text.
     *
     * This is JPQL (Java names, not table names). :pattern is a PARAMETER: a placeholder that the
     * database fills in SEPARATELY from the query text. Whatever the person typed, even something like
     *     '; DROP TABLE employees; --
     * is only ever treated as text to look for, never as SQL to run. That is what stops "SQL injection".
     * (NEVER build a query by gluing user text into it: "... LIKE '%" + text + "%'" is exactly the hole.)
     *
     * The service passes pattern already lower-cased and wrapped in % signs, e.g. "%priya%":
     *   LIKE '%priya%'  = "contains priya anywhere"
     *   LOWER(...)      = ignore upper/lower case, so "Priya", "PRIYA" and "priya" all match
     *   ESCAPE '\'      = a backslash in the pattern means "the next % or _ is a real character, not a wildcard"
     *
     * The ORDER BY, OFFSET and row limit come from the Pageable, exactly like findAll(Pageable).
     * Spring also writes the matching COUNT query by itself (same WHERE, SELECT COUNT(e) instead of SELECT e).
     */
    @EntityGraph(attributePaths = "department")
    @Query("""
            SELECT e FROM EmployeeEntity e
            WHERE LOWER(CONCAT(e.firstName, ' ', e.lastName)) LIKE :pattern ESCAPE '\\'
               OR LOWER(e.email)           LIKE :pattern ESCAPE '\\'
               OR LOWER(e.department.name) LIKE :pattern ESCAPE '\\'
               OR LOWER(e.designation)     LIKE :pattern ESCAPE '\\'
            """)
    Page<EmployeeEntity> search(@Param("pattern") String pattern, Pageable pageable);

    /**
     * Spring writes this query from the METHOD NAME alone:
     *   countBy + EmploymentType  ->  SELECT COUNT(*) FROM employees WHERE employment_type = ?
     */
    long countByEmploymentType(EmploymentType employmentType);

    /**
     * A query the method name can't describe, so we write it ourselves with @Query.
     * It is JPQL: like SQL, but it uses the JAVA names (EmployeeEntity, department) instead of
     * the table and column names. Hibernate turns it into:
     *   SELECT COUNT(DISTINCT department_id) FROM employees
     * = how many different departments actually have employees.
     */
    @Query("SELECT COUNT(DISTINCT e.department) FROM EmployeeEntity e")
    long countDepartmentsInUse();
}
