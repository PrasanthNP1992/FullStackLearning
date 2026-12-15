package com.enterprise.portal.employee;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Map;
import java.util.Optional;

import com.enterprise.portal.common.PageResponse;
import com.enterprise.portal.common.error.FieldValidationException;
import com.enterprise.portal.department.DepartmentEntity;
import com.enterprise.portal.department.DepartmentRepository;

/**
 * The "business logic" layer.
 *
 * All data now lives in PostgreSQL (table: employees). This class no longer stores anything itself —
 * it asks the EmployeeRepository, which runs the SQL. The controller and Angular did not change.
 */
@Service
public class EmployeeService {

    private final EmployeeRepository employeeRepository;
    private final DepartmentRepository departmentRepository;

    // Spring injects both Repository beans (it created those classes for us from the interfaces).
    public EmployeeService(EmployeeRepository employeeRepository, DepartmentRepository departmentRepository) {
        this.employeeRepository = employeeRepository;
        this.departmentRepository = departmentRepository;
    }

    /** Largest page Angular may ask for, so nobody can request ?size=1000000 and load the whole table. */
    static final int MAX_PAGE_SIZE = 100;

    /**
     * THE ALLOW-LIST: the only columns Angular may sort by.
     *
     *   left  = the name Angular sends in the URL     (?sort=department)
     *   right = the EmployeeEntity field(s) to sort by (department.name -> the name in the departments table)
     *
     * Why not just sort by whatever name Angular sends? Because the URL can be typed by anyone:
     * ?sort=notes would sort by a column we never show, and ?sort=xyz would crash with a 500 error.
     * Anything NOT in this list is ignored and we sort by id instead.
     *
     * "name" sorts by first name, then last name (the list shows "Priya Sharma").
     */
    private static final Map<String, List<String>> SORTABLE_COLUMNS = Map.of(
            "name",        List.of("firstName", "lastName"),
            "email",       List.of("email"),
            "department",  List.of("department.name"),
            "designation", List.of("designation"),
            "type",        List.of("employmentType"),
            "joined",      List.of("joiningDate"),
            "salary",      List.of("salary"));

    /**
     * ONE PAGE of employees, in the order Angular asked for.
     *
     * PageRequest.of(page, size, sort) = "which slice do you want, and in what order?"
     *   page 0, size 20 -> rows 1..20     page 1, size 20 -> rows 21..40     ...
     * The repository turns it into SQL: ORDER BY ... OFFSET (page * size) ... and a row limit.
     *
     * Bad values are corrected instead of failing: page -1 becomes 0, size 500 becomes 100,
     * an unknown sort column becomes id, and any direction other than "desc" means ascending.
     */
    @Transactional(readOnly = true)
    public PageResponse<Employee> findPage(int page, int size, String sort, String direction, String search) {
        int safePage = Math.max(page, 0);
        int safeSize = Math.clamp(size, 1, MAX_PAGE_SIZE);
        Pageable pageable = PageRequest.of(safePage, safeSize, buildSort(sort, direction));

        // No search text (missing, empty or only spaces) -> everyone, exactly as before.
        // Otherwise -> only the matches. Paging and sorting work the same way in both cases.
        String text = (search == null) ? "" : search.trim();
        Page<EmployeeEntity> result = text.isEmpty()
                ? employeeRepository.findAll(pageable)
                : employeeRepository.search(toLikePattern(text), pageable);

        return PageResponse.from(result, EmployeeEntity::toDto);
    }

    /** Longest search text we accept; anything longer is cut (nobody types 100+ characters to find a name). */
    static final int MAX_SEARCH_LENGTH = 100;

    /**
     * "Priya" -> "%priya%"   (lower case, and % on both sides = "contains, anywhere").
     *
     * In LIKE, % means "any characters" and _ means "any ONE character". If someone searches for
     * "50%" or "a_b", those must be looked for as REAL characters, so we put a backslash in front of
     * them (the query says ESCAPE '\'). The backslash itself is escaped first, for the same reason.
     */
    private static String toLikePattern(String text) {
        String cut = text.length() > MAX_SEARCH_LENGTH ? text.substring(0, MAX_SEARCH_LENGTH) : text;
        String escaped = cut.toLowerCase()
                .replace("\\", "\\\\")
                .replace("%", "\\%")
                .replace("_", "\\_");
        return "%" + escaped + "%";
    }

    /**
     * Turns ?sort=salary&direction=desc into   ORDER BY salary DESC, id ASC
     *
     * The ", id" at the end is the TIE-BREAKER. Many employees have the same department or salary;
     * for rows that tie, the database may return them in a different order on every query, so the
     * same person could show up on page 1 AND page 2, and someone else on neither.
     * Ids are never the same twice, so adding id makes the order fixed and the pages stable.
     */
    private Sort buildSort(String sort, String direction) {
        Sort.Direction dir = "desc".equalsIgnoreCase(direction) ? Sort.Direction.DESC : Sort.Direction.ASC;
        // No sort in the URL -> sort is null. Check that FIRST: a Map.of(...) map throws an error
        // when asked .get(null), instead of simply answering "not found".
        List<String> fields = (sort == null) ? null : SORTABLE_COLUMNS.get(sort);

        Sort tieBreaker = Sort.by(Sort.Direction.ASC, "id");
        if (fields == null) {
            return tieBreaker;                           // no sort or unknown column -> by id (the old order)
        }
        return Sort.by(dir, fields.toArray(String[]::new)).and(tieBreaker);
    }

    /** The home page numbers, counted by the database: 3 small COUNT queries, no employee rows loaded. */
    @Transactional(readOnly = true)
    public EmployeeSummary summary() {
        return new EmployeeSummary(
                employeeRepository.count(),
                employeeRepository.countDepartmentsInUse(),
                employeeRepository.countByEmploymentType(Employee.EmploymentType.FULL_TIME));
    }

    /** SELECT * FROM employees WHERE id = ?   (empty Optional if no such row). */
    @Transactional(readOnly = true)
    public Optional<Employee> findById(Long id) {
        return employeeRepository.findById(id).map(EmployeeEntity::toDto);
    }

    /**
     * INSERT INTO employees (...) VALUES (...)
     * PostgreSQL generates the id; save() returns the row with that id filled in.
     */
    @Transactional
    public Employee create(CreateEmployeeRequest request) {
        DepartmentEntity department = findDepartment(request.departmentId());
        EmployeeEntity saved = employeeRepository.save(EmployeeEntity.from(request, department));
        return saved.toDto();
    }

    /**
     * Edit an existing employee.
     *   1. SELECT the row by id            (empty Optional -> controller replies 404)
     *   2. copy the new values onto it
     *   3. save() -> id is NOT null, so Hibernate runs UPDATE employees SET ... WHERE id = ?
     * (The request body reuses CreateEmployeeRequest: the same fields, no id.)
     */
    @Transactional
    public Optional<Employee> update(Long id, CreateEmployeeRequest request) {
        return employeeRepository.findById(id)
                .map(entity -> {
                    entity.updateFrom(request, findDepartment(request.departmentId()));
                    return employeeRepository.save(entity).toDto();
                });
    }

    /**
     * SELECT * FROM departments WHERE id = ?
     * If Angular (or Postman) sends a department id that doesn't exist, reply 400 with a message
     * under the "departmentId" field — instead of letting the database's foreign key fail with a 500.
     */
    private DepartmentEntity findDepartment(Long departmentId) {
        return departmentRepository.findById(departmentId)
                .orElseThrow(() -> new FieldValidationException("departmentId", "Selected department does not exist"));
    }
}
