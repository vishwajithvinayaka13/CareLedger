-- ============================================================================
-- CareLedger: Analytical SQL Queries for DBMS Viva & Insights Engine
-- Target DBMS: MySQL 8.0+
-- ============================================================================
USE careledger_db;

-- ----------------------------------------------------------------------------
-- QUERY 1: Monthly Appointment Volume & 3-Month Moving Average
-- DBMS Concepts: CTE, GROUP BY, WINDOW FUNCTION (AVG OVER ROWS BETWEEN)
-- ----------------------------------------------------------------------------
WITH monthly_counts AS (
    SELECT
        DATE_FORMAT(appointment_date, '%Y-%m') AS month,
        COUNT(*) AS total_appointments,
        SUM(CASE WHEN status = 'Completed' THEN 1 ELSE 0 END) AS completed,
        SUM(CASE WHEN status = 'No-Show' THEN 1 ELSE 0 END) AS no_shows
    FROM appointments
    GROUP BY DATE_FORMAT(appointment_date, '%Y-%m')
)
SELECT
    month,
    total_appointments,
    completed,
    no_shows,
    ROUND(AVG(total_appointments) OVER (
        ORDER BY month
        ROWS BETWEEN 2 PRECEDING AND CURRENT ROW
    ), 1) AS moving_avg_3m
FROM monthly_counts
ORDER BY month;

-- ----------------------------------------------------------------------------
-- QUERY 2: Peak Consultation Hours Distribution
-- DBMS Concepts: GROUP BY, WINDOW FUNCTION (SUM OVER for % share, RANK)
-- ----------------------------------------------------------------------------
SELECT
    HOUR(slot_time) AS hour_of_day,
    CONCAT(LPAD(HOUR(slot_time), 2, '0'), ':00') AS time_label,
    COUNT(*) AS appointment_count,
    ROUND(100.0 * COUNT(*) / SUM(COUNT(*)) OVER (), 2) AS share_pct,
    RANK() OVER (ORDER BY COUNT(*) DESC) AS busy_rank
FROM appointments
WHERE status <> 'Cancelled'
GROUP BY HOUR(slot_time)
ORDER BY hour_of_day;

-- ----------------------------------------------------------------------------
-- QUERY 3: No-Show Rate by Department & Patient Age Group
-- DBMS Concepts: INNER JOIN, CASE expression, GROUP BY, HAVING
-- ----------------------------------------------------------------------------
SELECT
    dept.dept_name,
    CASE
        WHEN TIMESTAMPDIFF(YEAR, p.date_of_birth, CURDATE()) < 18 THEN '0-17 (Pediatric)'
        WHEN TIMESTAMPDIFF(YEAR, p.date_of_birth, CURDATE()) BETWEEN 18 AND 35 THEN '18-35 (Young Adult)'
        WHEN TIMESTAMPDIFF(YEAR, p.date_of_birth, CURDATE()) BETWEEN 36 AND 55 THEN '36-55 (Middle Age)'
        ELSE '56+ (Senior)'
    END AS age_group,
    COUNT(*) AS total_visits,
    SUM(CASE WHEN a.status = 'No-Show' THEN 1 ELSE 0 END) AS noshow_count,
    ROUND(
        100.0 * SUM(CASE WHEN a.status = 'No-Show' THEN 1 ELSE 0 END) / COUNT(*),
        2
    ) AS noshow_rate_pct
FROM appointments a
INNER JOIN patients p ON a.patient_id = p.patient_id
INNER JOIN doctors d ON a.doctor_id = d.doctor_id
INNER JOIN departments dept ON d.department_id = dept.department_id
GROUP BY dept.dept_name, age_group
HAVING COUNT(*) >= 10
ORDER BY noshow_rate_pct DESC, total_visits DESC;

-- ----------------------------------------------------------------------------
-- QUERY 4: Top 10 Diagnoses with Average Billed Cost
-- DBMS Concepts: INNER JOIN, LEFT JOIN, GROUP BY, ORDER BY, LIMIT
-- ----------------------------------------------------------------------------
SELECT
    diag.icd10_code,
    diag.diagnosis_name,
    COUNT(*) AS case_count,
    ROUND(AVG(b.total_amount), 2) AS avg_bill_amount,
    SUM(CASE WHEN diag.severity IN ('Severe', 'Critical') THEN 1 ELSE 0 END) AS high_severity_cases
FROM diagnoses diag
INNER JOIN appointments a ON diag.appointment_id = a.appointment_id
LEFT JOIN billing b ON a.appointment_id = b.appointment_id
GROUP BY diag.icd10_code, diag.diagnosis_name
ORDER BY case_count DESC
LIMIT 10;

-- ----------------------------------------------------------------------------
-- QUERY 5: Department Revenue Ranking & Cumulative Revenue Share
-- DBMS Concepts: INNER JOIN, GROUP BY, WINDOW FUNCTION (RANK, running SUM OVER)
-- ----------------------------------------------------------------------------
WITH dept_rev AS (
    SELECT
        dept.department_id,
        dept.dept_name,
        COUNT(b.bill_id) AS billed_visits,
        SUM(b.consultation_fee) AS consult_revenue,
        SUM(b.treatment_total) AS treatment_revenue,
        SUM(b.total_amount) AS total_revenue
    FROM departments dept
    INNER JOIN doctors d ON dept.department_id = d.department_id
    INNER JOIN appointments a ON d.doctor_id = a.doctor_id
    INNER JOIN billing b ON a.appointment_id = b.appointment_id
    WHERE b.payment_status <> 'Waived'
    GROUP BY dept.department_id, dept.dept_name
)
SELECT
    dept_name,
    billed_visits,
    consult_revenue,
    treatment_revenue,
    total_revenue,
    RANK() OVER (ORDER BY total_revenue DESC) AS revenue_rank,
    SUM(total_revenue) OVER (ORDER BY total_revenue DESC) AS cumulative_revenue,
    ROUND(100.0 * total_revenue / SUM(total_revenue) OVER (), 2) AS revenue_share_pct
FROM dept_rev
ORDER BY revenue_rank;

-- ----------------------------------------------------------------------------
-- QUERY 6: High-Frequency Repeat Patients (Chronic / Multi-Visit Cohort)
-- DBMS Concepts: INNER JOIN, LEFT JOIN, GROUP BY, HAVING, Correlated SUBQUERY
-- ----------------------------------------------------------------------------
SELECT
    p.patient_id,
    p.mrn,
    p.full_name,
    p.city,
    COUNT(DISTINCT a.appointment_id) AS total_visits,
    COUNT(DISTINCT d.department_id) AS departments_visited,
    COALESCE(SUM(b.total_amount), 0.00) AS lifetime_spend,
    (
        SELECT MAX(a2.appointment_date)
        FROM appointments a2
        WHERE a2.patient_id = p.patient_id
          AND a2.status = 'Completed'
    ) AS last_completed_visit
FROM patients p
INNER JOIN appointments a ON p.patient_id = a.patient_id
INNER JOIN doctors d ON a.doctor_id = d.doctor_id
LEFT JOIN billing b ON a.appointment_id = b.appointment_id
GROUP BY p.patient_id, p.mrn, p.full_name, p.city
HAVING COUNT(DISTINCT a.appointment_id) >= 6
ORDER BY total_visits DESC, lifetime_spend DESC
LIMIT 15;

-- ----------------------------------------------------------------------------
-- QUERY 7: Above-Average Performing Doctors (Non-Correlated Subquery)
-- DBMS Concepts: INNER JOIN, GROUP BY, HAVING with Non-Correlated SUBQUERY
-- ----------------------------------------------------------------------------
SELECT
    d.doctor_id,
    d.full_name AS doctor_name,
    dept.dept_name,
    COUNT(a.appointment_id) AS completed_visits,
    ROUND(SUM(b.total_amount), 2) AS total_revenue
FROM doctors d
INNER JOIN departments dept ON d.department_id = dept.department_id
INNER JOIN appointments a ON d.doctor_id = a.doctor_id AND a.status = 'Completed'
INNER JOIN billing b ON a.appointment_id = b.appointment_id
GROUP BY d.doctor_id, d.full_name, dept.dept_name
HAVING COUNT(a.appointment_id) > (
    SELECT AVG(doc_visits)
    FROM (
        SELECT COUNT(*) AS doc_visits
        FROM appointments
        WHERE status = 'Completed'
        GROUP BY doctor_id
    ) AS doc_counts
)
ORDER BY completed_visits DESC;

-- ----------------------------------------------------------------------------
-- QUERY 8: Month-over-Month (MoM) Revenue Growth & Running Total
-- DBMS Concepts: CTE, WINDOW FUNCTION (LAG, running SUM OVER)
-- ----------------------------------------------------------------------------
WITH monthly_rev AS (
    SELECT
        DATE_FORMAT(a.appointment_date, '%Y-%m') AS month,
        ROUND(SUM(b.total_amount), 2) AS monthly_revenue
    FROM billing b
    INNER JOIN appointments a ON b.appointment_id = a.appointment_id
    WHERE b.payment_status <> 'Waived'
    GROUP BY DATE_FORMAT(a.appointment_date, '%Y-%m')
)
SELECT
    month,
    monthly_revenue,
    LAG(monthly_revenue) OVER (ORDER BY month) AS prev_month_revenue,
    ROUND(
        100.0 * (monthly_revenue - LAG(monthly_revenue) OVER (ORDER BY month))
        / NULLIF(LAG(monthly_revenue) OVER (ORDER BY month), 0),
        2
    ) AS mom_growth_pct,
    ROUND(SUM(monthly_revenue) OVER (ORDER BY month), 2) AS running_total_revenue
FROM monthly_rev
ORDER BY month;

-- ----------------------------------------------------------------------------
-- QUERY 9: Top Prescribed Medications & Associated Departments
-- DBMS Concepts: INNER JOIN, GROUP BY, WINDOW FUNCTION (DENSE_RANK)
-- ----------------------------------------------------------------------------
SELECT
    pr.medication_name,
    dept.dept_name,
    COUNT(*) AS prescription_count,
    ROUND(AVG(pr.duration_days), 1) AS avg_duration_days,
    DENSE_RANK() OVER (ORDER BY COUNT(*) DESC) AS popularity_rank
FROM prescriptions pr
INNER JOIN appointments a ON pr.appointment_id = a.appointment_id
INNER JOIN doctors d ON a.doctor_id = d.doctor_id
INNER JOIN departments dept ON d.department_id = dept.department_id
GROUP BY pr.medication_name, dept.dept_name
ORDER BY prescription_count DESC
LIMIT 12;

-- ----------------------------------------------------------------------------
-- QUERY 10: Doctors Earning Above Their Own Department Average (Correlated Subquery)
-- DBMS Concepts: Correlated SUBQUERY, CTE, INNER JOIN
-- ----------------------------------------------------------------------------
WITH doctor_rev AS (
    SELECT
        d.doctor_id,
        d.full_name AS doctor_name,
        d.department_id,
        dept.dept_name,
        COALESCE(SUM(b.total_amount), 0) AS revenue
    FROM doctors d
    INNER JOIN departments dept ON d.department_id = dept.department_id
    LEFT JOIN appointments a ON d.doctor_id = a.doctor_id AND a.status = 'Completed'
    LEFT JOIN billing b ON a.appointment_id = b.appointment_id
    GROUP BY d.doctor_id, d.full_name, d.department_id, dept.dept_name
)
SELECT
    dr.doctor_name,
    dr.dept_name,
    ROUND(dr.revenue, 2) AS doctor_revenue,
    ROUND((
        SELECT AVG(dr2.revenue)
        FROM doctor_rev dr2
        WHERE dr2.department_id = dr.department_id
    ), 2) AS dept_avg_revenue
FROM doctor_rev dr
WHERE dr.revenue > (
    SELECT AVG(dr2.revenue)
    FROM doctor_rev dr2
    WHERE dr2.department_id = dr.department_id
)
ORDER BY dr.dept_name, dr.revenue DESC;
