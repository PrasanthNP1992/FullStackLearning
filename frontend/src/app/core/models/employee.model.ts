export type Gender = 'MALE' | 'FEMALE' | 'OTHER';
export type EmploymentType = 'FULL_TIME' | 'PART_TIME' | 'CONTRACT';

export interface Address {
  street: string;
  city: string;
  state: string;
  zipCode: string;
}

/** One row of the departments table (Java twin: Department.java). */
export interface Department {
  id: number;
  name: string;
}

export interface Employee {
  id: number;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  dateOfBirth: string; // ISO date (yyyy-MM-dd)
  gender: Gender;
  /** The department this employee belongs to: { id: 2, name: 'Finance' }. */
  department: Department;
  designation: string;
  employmentType: EmploymentType;
  joiningDate: string; // ISO date (yyyy-MM-dd)
  salary: number;
  address: Address;
  notes: string;
}

/**
 * Payload sent when creating or editing an employee (the server assigns the id).
 * We send only the department's id (e.g. 2), not the whole department: the employee just POINTS to it.
 */
export type CreateEmployeeRequest = Omit<Employee, 'id' | 'department'> & { departmentId: number };

/**
 * ONE PAGE of results from the server (Java twin: PageResponse.java).
 * `page` counts from 0: the first page is 0, but we SHOW it to people as "Page 1".
 */
export interface PageResponse<T> {
  content: T[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
}

/**
 * The columns the server allows sorting by (its allow-list, SORTABLE_COLUMNS in EmployeeService.java).
 * Keep the two lists the same: a name the server doesn't know is ignored and it sorts by id.
 */
export type SortColumn = 'name' | 'email' | 'department' | 'designation' | 'type' | 'joined' | 'salary';
export type SortDirection = 'asc' | 'desc';

/** Everything the list page asks the server for: which page, how many, in what order, matching what. */
export interface EmployeeQuery {
  pageIndex: number; // counts from 0, like the server
  size: number;
  sort: SortColumn | null; // null = the server's default order (by id)
  direction: SortDirection;
  search: string; // '' = no search, everyone
}

/** The home page numbers, counted by the database (Java twin: EmployeeSummary.java). */
export interface EmployeeSummary {
  totalEmployees: number;
  departments: number;
  fullTime: number;
}

export const EMPLOYMENT_TYPES: { value: EmploymentType; label: string }[] = [
  { value: 'FULL_TIME', label: 'Full-time' },
  { value: 'PART_TIME', label: 'Part-time' },
  { value: 'CONTRACT', label: 'Contract' },
];
