-- =====================================================================
-- Loads MANY made-up employees, so you can see how the app behaves with real amounts of data
-- (and watch the SQL in the backend console, because show-sql=true).
--
-- Run it in pgAdmin (Query Tool on the "portal" database) AFTER scripts 01, 02 and 03.
-- You can run it again: each run ADDS another batch.
--
-- How many? Change the 1000 in "generate_series(1, 1000)" below.
--
-- Every row follows the same rules as the employee form (CreateEmployeeRequest.java),
-- so you can open and edit any of them in the UI without errors:
--   names = letters only, phone = 10 digits, PIN = 6 digits, age >= 18,
--   joining date not in the future, salary between 10,000 and 10,000,000.
--
-- To DELETE all sample rows later (your own employees are kept):
--   DELETE FROM employees WHERE notes = 'Sample data';
-- =====================================================================

BEGIN;

WITH
-- 1. The lists we pick from. "dept_ids" reads the REAL department ids from the departments
--    table, so every employee points to a department that exists (the foreign key is happy).
lists AS (
    SELECT
        ARRAY['Aarav','Vihaan','Arjun','Rohan','Karthik','Rahul','Vikram','Siddharth','Aditya','Pranav',
              'Nikhil','Suresh','Manoj','Ganesh','Ravi','Ajay','Deepak','Harish','Imran','Joseph']        AS male_names,
        ARRAY['Ananya','Diya','Priya','Kavya','Meera','Sneha','Divya','Lakshmi','Pooja','Nisha',
              'Aishwarya','Shreya','Revathi','Fatima','Neha','Swathi','Keerthi','Anjali','Sara','Mary'] AS female_names,
        ARRAY['Sharma','Iyer','Reddy','Nair','Patel','Gupta','Kumar','Singh','Menon','Rao',
              'Pillai','Das','Joshi','Mehta','Khan','Fernandes','Shetty','Verma','Naidu','Krishnan']    AS last_names,
        -- city and state at the SAME position belong together (Chennai -> Tamil Nadu).
        ARRAY['Chennai','Bengaluru','Hyderabad','Mumbai','Pune','Delhi','Kochi','Coimbatore','Kolkata','Ahmedabad'] AS cities,
        ARRAY['Tamil Nadu','Karnataka','Telangana','Maharashtra','Maharashtra','Delhi','Kerala','Tamil Nadu','West Bengal','Gujarat'] AS states,
        ARRAY['Main Road','MG Road','Gandhi Street','Park Avenue','Lake View Road','Temple Street','Station Road','Nehru Nagar'] AS streets,
        ARRAY['Software Engineer','Senior Software Engineer','Team Lead','Accountant','HR Executive',
              'Marketing Executive','Sales Executive','Operations Manager','Business Analyst','Project Manager'] AS designations,
        (SELECT array_agg(id ORDER BY id) FROM departments) AS dept_ids
),

-- 2. One row per new employee, each with its own random numbers (random() = 0.0 to 0.999...).
--    We draw the random numbers ONCE here, so a person's email always matches their name.
dice AS (
    SELECT g AS n,
           random() AS r_gender, random() AS r_first,  random() AS r_last,  random() AS r_city,
           random() AS r_street, random() AS r_desig,  random() AS r_dept,  random() AS r_type,
           random() AS r_dob,    random() AS r_join,   random() AS r_sal,   random() AS r_phone,
           random() AS r_pin,    random() AS r_house
    FROM generate_series(1, 1000) AS g          -- <-- HOW MANY employees to create
),

-- 3. Turn the random numbers into real values.
--    pick(list, r) is written out as:  list[1 + floor(r * length)]  -> a random position 1..length
people AS (
    SELECT d.*,
           CASE WHEN d.r_gender < 0.48 THEN 'MALE'
                WHEN d.r_gender < 0.96 THEN 'FEMALE'
                ELSE 'OTHER' END AS gender,
           l.last_names[1 + floor(d.r_last * array_length(l.last_names, 1))::int] AS last_name,
           1 + floor(d.r_city * array_length(l.cities, 1))::int                   AS city_pos,
           -- Born 1965 .. 2004  -> everyone is at least 18 today.
           (DATE '1965-01-01' + floor(d.r_dob * 365 * 40)::int)                    AS date_of_birth
    FROM dice d CROSS JOIN lists l
)

INSERT INTO employees
    (first_name, last_name, email, phone, date_of_birth, gender, department_id,
     designation, employment_type, joining_date, salary,
     street, city, state, zip_code, notes)
SELECT
    p.first_name,
    p.last_name,
    -- The row number "n" makes every email different: priya.nair37@example.com
    lower(p.first_name || '.' || p.last_name || p.n || '@example.com'),
    -- 10 digits starting with 6, 7, 8 or 9 (like an Indian mobile number).
    (6000000000 + floor(p.r_phone * 3999999999))::bigint::text,
    p.date_of_birth,
    p.gender,
    l.dept_ids[1 + floor(p.r_dept * array_length(l.dept_ids, 1))::int],
    l.designations[1 + floor(p.r_desig * array_length(l.designations, 1))::int],
    CASE WHEN p.r_type < 0.75 THEN 'FULL_TIME'
         WHEN p.r_type < 0.90 THEN 'CONTRACT'
         ELSE 'PART_TIME' END,
    -- Joined at age 21 or later, but never in the future (LEAST = the smaller of the two dates).
    LEAST(CURRENT_DATE,
          (p.date_of_birth + INTERVAL '21 years' + floor(p.r_join * 365 * 20)::int * INTERVAL '1 day')::date),
    -- Yearly salary 3,00,000 .. 30,00,000, rounded to the nearest 1,000.
    round((300000 + p.r_sal * 2700000) / 1000) * 1000,
    (1 + floor(p.r_house * 250)::int) || ', ' ||
        l.streets[1 + floor(p.r_street * array_length(l.streets, 1))::int],
    l.cities[p.city_pos],
    l.states[p.city_pos],
    (100000 + floor(p.r_pin * 899999))::int::text,   -- 6-digit PIN code
    'Sample data'                                     -- the tag the DELETE above looks for
FROM (
    -- First name is chosen AFTER gender, from the matching list.
    SELECT pe.*,
           CASE WHEN pe.gender = 'FEMALE'
                THEN l.female_names[1 + floor(pe.r_first * array_length(l.female_names, 1))::int]
                ELSE l.male_names  [1 + floor(pe.r_first * array_length(l.male_names,   1))::int]
           END AS first_name
    FROM people pe CROSS JOIN lists l
) AS p
CROSS JOIN lists l;

COMMIT;

-- Check the result:
--   SELECT COUNT(*) FROM employees;
--   SELECT d.name AS department, COUNT(*) AS employees
--   FROM employees e JOIN departments d ON d.id = e.department_id
--   GROUP BY d.name ORDER BY d.name;
