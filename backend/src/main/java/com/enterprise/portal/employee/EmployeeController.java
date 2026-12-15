package com.enterprise.portal.employee;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import com.enterprise.portal.common.PageResponse;
import com.enterprise.portal.common.error.ResourceNotFoundException;

import jakarta.validation.Valid;

/**
 * The "front desk" of the API: it receives HTTP requests and sends back JSON.
 * It doesn't hold data itself — it asks EmployeeService.
 *
 * Every URL in this class starts with /api/employees.
 */
@RestController
@RequestMapping("/api/employees")
public class EmployeeController {

    private final EmployeeService employeeService;

    // Spring sees this constructor and automatically passes in the EmployeeService
    // ("dependency injection" — same idea as inject() in Angular).
    public EmployeeController(EmployeeService employeeService) {
        this.employeeService = employeeService;
    }

    /**
     * GET http://localhost:8080/api/employees?page=0&size=20&sort=salary&direction=desc&search=priya
     *   ->  ONE PAGE of the employees matching "priya", in that order:
     *   { "content": [ ...20 employees... ], "page": 0, "size": 20, "totalElements": 1000, "totalPages": 50 }
     *
     * @RequestParam = "read this value from the ?name=value part of the URL".
     * defaultValue  = what to use when Angular leaves it out: GET /api/employees -> page 0, size 20.
     * required = false = sort may be missing (then null): the service sorts by id.
     *                    search may be missing too: then everyone is listed.
     */
    @GetMapping
    public PageResponse<Employee> getPage(@RequestParam(defaultValue = "0") int page,
                                          @RequestParam(defaultValue = "20") int size,
                                          @RequestParam(required = false) String sort,
                                          @RequestParam(defaultValue = "asc") String direction,
                                          @RequestParam(required = false) String search) {
        return employeeService.findPage(page, size, sort, direction, search);
    }

    /**
     * GET http://localhost:8080/api/employees/summary  ->  { "totalEmployees": 1000, "departments": 6, "fullTime": 742 }
     * For the home page. (Spring picks this exact path over "/{id}" below, so "summary" is never read as an id.)
     */
    @GetMapping("/summary")
    public EmployeeSummary getSummary() {
        return employeeService.summary();
    }

    /**
     * GET http://localhost:8080/api/employees/3  ->  the employee with id 3.
     * @PathVariable = "take the {id} part of the URL and give it to me as a Long".
     * If no employee has that id, reply 404 Not Found.
     */
    @GetMapping("/{id}")
    public Employee getById(@PathVariable Long id) {
        return employeeService.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Employee", id)); // -> 404 (GlobalExceptionHandler)
    }

    /**
     * POST http://localhost:8080/api/employees  with the new employee as JSON in the body.
     * @RequestBody = "turn the incoming JSON into a CreateEmployeeRequest object".
     * @Valid = "check the rules in CreateEmployeeRequest first". If any rule fails, this method
     * does NOT run — Spring throws MethodArgumentNotValidException -> 400 (GlobalExceptionHandler).
     * Replies with status 201 Created and the saved employee (now with its id).
     */
    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public Employee create(@Valid @RequestBody CreateEmployeeRequest request) {
        return employeeService.create(request);
    }

    /**
     * PUT http://localhost:8080/api/employees/3  with the full, edited employee as JSON in the body.
     * The id comes from the URL; the new values come from the body.
     * Replies 200 OK with the updated employee, or 404 if no employee has that id.
     */
    @PutMapping("/{id}")
    public Employee update(@PathVariable Long id, @Valid @RequestBody CreateEmployeeRequest request) {
        return employeeService.update(id, request)
                .orElseThrow(() -> new ResourceNotFoundException("Employee", id)); // -> 404 (GlobalExceptionHandler)
    }
}
