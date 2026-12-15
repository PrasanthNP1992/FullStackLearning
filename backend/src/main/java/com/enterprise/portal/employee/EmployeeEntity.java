package com.enterprise.portal.employee;

import java.math.BigDecimal;
import java.time.LocalDate;

import com.enterprise.portal.department.DepartmentEntity;
import com.enterprise.portal.employee.Employee.Address;
import com.enterprise.portal.employee.Employee.EmploymentType;
import com.enterprise.portal.employee.Employee.Gender;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;

/**
 * @Entity = "this class is a database TABLE". One object = one ROW, one field = one COLUMN.
 *
 * Table: employees   (column names become snake_case: firstName -> first_name)
 *
 * We keep this separate from the Employee record (what we send to Angular), so the
 * database shape can change without breaking the API.
 */
@Entity
@Table(name = "employees")
public class EmployeeEntity {

    /** Primary key. IDENTITY = PostgreSQL gives the next id (1, 2, 3...) automatically. */
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, length = 50)
    private String firstName;

    @Column(nullable = false, length = 50)
    private String lastName;

    @Column(nullable = false, length = 100)
    private String email;

    @Column(length = 20)
    private String phone;

    private LocalDate dateOfBirth;

    /** STRING = store "FEMALE" in the column (not 0/1/2, which breaks if the enum order changes). */
    @Enumerated(EnumType.STRING)
    @Column(length = 10)
    private Gender gender;

    /**
     * THE RELATIONSHIP: many employees -> one department.
     *
     * @ManyToOne   = "many rows of THIS table point to one row of departments".
     * @JoinColumn  = the column in employees that holds the link: department_id (the foreign key).
     *               Java sees a whole DepartmentEntity object; the database stores only its id.
     * LAZY        = don't load the department until someone actually uses it (saves queries when
     *               we don't need it). EmployeeRepository.findAll() asks for it up front on purpose.
     * optional = false = every employee must have a department (matches NOT NULL in the SQL).
     */
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "department_id", nullable = false)
    private DepartmentEntity department;

    @Column(length = 100)
    private String designation;

    @Enumerated(EnumType.STRING)
    @Column(length = 20)
    private EmploymentType employmentType;

    private LocalDate joiningDate;

    /** Money: up to 12 digits, 2 after the decimal point. */
    @Column(precision = 12, scale = 2)
    private BigDecimal salary;

    // The address is stored as 4 plain columns in the same table.
    @Column(length = 120)
    private String street;

    @Column(length = 50)
    private String city;

    @Column(length = 50)
    private String state;

    @Column(length = 10)
    private String zipCode;

    @Column(length = 500)
    private String notes;

    /** JPA needs an empty constructor to build objects from database rows. */
    protected EmployeeEntity() {
    }

    /** Builds a new (not yet saved) row from what Angular sent. The id stays empty until saved. */
    public static EmployeeEntity from(CreateEmployeeRequest request, DepartmentEntity department) {
        EmployeeEntity e = new EmployeeEntity();
        e.updateFrom(request, department);
        return e;
    }

    /**
     * Copies the new values onto THIS row (used by both create and edit).
     * The id is never touched — it identifies which row we are changing.
     * The department is passed in already loaded from the database (EmployeeService looks it up by id).
     */
    public void updateFrom(CreateEmployeeRequest request, DepartmentEntity department) {
        this.firstName = request.firstName();
        this.lastName = request.lastName();
        this.email = request.email();
        this.phone = request.phone();
        this.dateOfBirth = request.dateOfBirth();
        this.gender = request.gender();
        this.department = department; // on save, Hibernate writes department.getId() into department_id
        this.designation = request.designation();
        this.employmentType = request.employmentType();
        this.joiningDate = request.joiningDate();
        this.salary = request.salary();
        if (request.address() != null) {
            this.street = request.address().street();
            this.city = request.address().city();
            this.state = request.address().state();
            this.zipCode = request.address().zipCode();
        }
        this.notes = request.notes();
    }

    /** Converts this database row into the Employee record that is sent to Angular as JSON. */
    public Employee toDto() {
        return new Employee(id, firstName, lastName, email, phone, dateOfBirth, gender,
                department.toDto(), designation, employmentType, joiningDate, salary,
                new Address(street, city, state, zipCode), notes);
    }
}
