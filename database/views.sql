-- ============================================================================
-- CareLedger: Views, Stored Procedures & Triggers (MySQL 8.0+)
-- ============================================================================
USE careledger_db;

-- ----------------------------------------------------------------------------
-- 1. VIEW: vw_doctor_workload
-- Summarizes each doctor's appointment volume, completion rate, and revenue
-- ----------------------------------------------------------------------------
CREATE OR REPLACE VIEW vw_doctor_workload AS
SELECT
    d.doctor_id,
    d.full_name AS doctor_name,
    d.specialization,
    d.consultation_fee,
    d.years_experience,
    dept.department_id,
    dept.dept_name,
    COUNT(a.appointment_id) AS total_appointments,
    SUM(CASE WHEN a.status = 'Completed' THEN 1 ELSE 0 END) AS completed_count,
    SUM(CASE WHEN a.status = 'Scheduled' THEN 1 ELSE 0 END) AS scheduled_count,
    SUM(CASE WHEN a.status = 'Cancelled' THEN 1 ELSE 0 END) AS cancelled_count,
    SUM(CASE WHEN a.status = 'No-Show' THEN 1 ELSE 0 END) AS noshow_count,
    ROUND(
        100.0 * SUM(CASE WHEN a.status = 'Completed' THEN 1 ELSE 0 END)
        / NULLIF(COUNT(a.appointment_id), 0),
        1
    ) AS completion_rate_pct,
    COALESCE(SUM(b.total_amount), 0.00) AS total_revenue_generated
FROM doctors d
INNER JOIN departments dept ON d.department_id = dept.department_id
LEFT JOIN appointments a ON d.doctor_id = a.doctor_id
LEFT JOIN billing b ON a.appointment_id = b.appointment_id AND b.payment_status <> 'Waived'
GROUP BY
    d.doctor_id, d.full_name, d.specialization, d.consultation_fee,
    d.years_experience, dept.department_id, dept.dept_name;

-- ----------------------------------------------------------------------------
-- 2. VIEW: vw_monthly_revenue
-- Monthly aggregation of consultation, treatment, tax, and total billed revenue
-- ----------------------------------------------------------------------------
CREATE OR REPLACE VIEW vw_monthly_revenue AS
SELECT
    DATE_FORMAT(a.appointment_date, '%Y-%m') AS billing_month,
    COUNT(b.bill_id) AS total_bills,
    SUM(b.consultation_fee) AS consultation_revenue,
    SUM(b.treatment_total) AS treatment_revenue,
    SUM(b.discount_amount) AS total_discounts,
    SUM(b.tax_amount) AS total_tax,
    SUM(b.total_amount) AS gross_revenue,
    SUM(CASE WHEN b.payment_status = 'Paid' THEN b.total_amount ELSE 0 END) AS collected_revenue,
    SUM(CASE WHEN b.payment_status = 'Pending' THEN b.total_amount ELSE 0 END) AS pending_revenue
FROM billing b
INNER JOIN appointments a ON b.appointment_id = a.appointment_id
GROUP BY DATE_FORMAT(a.appointment_date, '%Y-%m');

-- ----------------------------------------------------------------------------
-- 3. VIEW: vw_noshow_rate
-- No-show and cancellation rates broken down by department
-- ----------------------------------------------------------------------------
CREATE OR REPLACE VIEW vw_noshow_rate AS
SELECT
    dept.department_id,
    dept.dept_code,
    dept.dept_name,
    COUNT(a.appointment_id) AS total_appointments,
    SUM(CASE WHEN a.status = 'No-Show' THEN 1 ELSE 0 END) AS noshow_count,
    SUM(CASE WHEN a.status = 'Cancelled' THEN 1 ELSE 0 END) AS cancelled_count,
    ROUND(
        100.0 * SUM(CASE WHEN a.status = 'No-Show' THEN 1 ELSE 0 END)
        / NULLIF(COUNT(a.appointment_id), 0),
        2
    ) AS noshow_rate_pct,
    ROUND(
        100.0 * SUM(CASE WHEN a.status = 'Cancelled' THEN 1 ELSE 0 END)
        / NULLIF(COUNT(a.appointment_id), 0),
        2
    ) AS cancellation_rate_pct
FROM departments dept
LEFT JOIN doctors d ON dept.department_id = d.department_id
LEFT JOIN appointments a ON d.doctor_id = a.doctor_id
GROUP BY dept.department_id, dept.dept_code, dept.dept_name;

-- ----------------------------------------------------------------------------
-- 4. VIEW: vw_department_summary
-- Operational & financial KPIs per department
-- ----------------------------------------------------------------------------
CREATE OR REPLACE VIEW vw_department_summary AS
SELECT
    dept.department_id,
    dept.dept_code,
    dept.dept_name,
    dept.floor_number,
    COUNT(DISTINCT d.doctor_id) AS doctor_count,
    COUNT(DISTINCT a.appointment_id) AS total_appointments,
    COUNT(DISTINCT a.patient_id) AS unique_patients,
    SUM(CASE WHEN a.status = 'Completed' THEN 1 ELSE 0 END) AS completed_appointments,
    COALESCE(SUM(b.total_amount), 0.00) AS total_revenue,
    ROUND(COALESCE(AVG(b.total_amount), 0.00), 2) AS avg_bill_amount
FROM departments dept
LEFT JOIN doctors d ON dept.department_id = d.department_id
LEFT JOIN appointments a ON d.doctor_id = a.doctor_id
LEFT JOIN billing b ON a.appointment_id = b.appointment_id
GROUP BY dept.department_id, dept.dept_code, dept.dept_name, dept.floor_number;

-- ----------------------------------------------------------------------------
-- 5. VIEW: vw_patient_history
-- Unified longitudinal clinical & billing timeline per patient
-- ----------------------------------------------------------------------------
CREATE OR REPLACE VIEW vw_patient_history AS
SELECT
    p.patient_id,
    p.mrn,
    p.full_name AS patient_name,
    a.appointment_id,
    a.appointment_date,
    a.slot_time,
    a.status,
    a.visit_type,
    a.chief_complaint,
    d.doctor_id,
    d.full_name AS doctor_name,
    dept.dept_name,
    r.room_number,
    diag.icd10_code,
    diag.diagnosis_name,
    diag.severity,
    b.bill_id,
    b.total_amount,
    b.payment_status,
    b.payment_method
FROM patients p
INNER JOIN appointments a ON p.patient_id = a.patient_id
INNER JOIN doctors d ON a.doctor_id = d.doctor_id
INNER JOIN departments dept ON d.department_id = dept.department_id
LEFT JOIN rooms r ON a.room_id = r.room_id
LEFT JOIN diagnoses diag ON a.appointment_id = diag.appointment_id
LEFT JOIN billing b ON a.appointment_id = b.appointment_id;

-- ============================================================================
-- TRIGGERS
-- ============================================================================

DROP TRIGGER IF EXISTS trg_prevent_double_booking;
DROP TRIGGER IF EXISTS trg_prevent_double_booking_update;
DROP TRIGGER IF EXISTS trg_auto_billing;

DELIMITER $$

-- ----------------------------------------------------------------------------
-- TRIGGER 1: trg_prevent_double_booking (BEFORE INSERT)
-- Blocks overlapping active appointments for the same doctor on the same date.
-- Cancelled appointments do not block a time slot.
-- ----------------------------------------------------------------------------
CREATE TRIGGER trg_prevent_double_booking
BEFORE INSERT ON appointments
FOR EACH ROW
BEGIN
    DECLARE v_conflict_count INT DEFAULT 0;
    DECLARE v_doc_name VARCHAR(120);

    IF NEW.status <> 'Cancelled' THEN
        SELECT COUNT(*)
        INTO v_conflict_count
        FROM appointments a
        WHERE a.doctor_id = NEW.doctor_id
          AND a.appointment_date = NEW.appointment_date
          AND a.status <> 'Cancelled'
          AND NEW.slot_time < ADDTIME(a.slot_time, SEC_TO_TIME(a.duration_minutes * 60))
          AND ADDTIME(NEW.slot_time, SEC_TO_TIME(NEW.duration_minutes * 60)) > a.slot_time;

        IF v_conflict_count > 0 THEN
            SELECT full_name INTO v_doc_name FROM doctors WHERE doctor_id = NEW.doctor_id;
            SET @err_msg = CONCAT(
                'Double-booking blocked: ',
                COALESCE(v_doc_name, 'Doctor'),
                ' already has an overlapping appointment on ',
                DATE_FORMAT(NEW.appointment_date, '%Y-%m-%d'),
                ' at ',
                TIME_FORMAT(NEW.slot_time, '%H:%i'),
                '.'
            );
            SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = @err_msg;
        END IF;
    END IF;
END$$

-- ----------------------------------------------------------------------------
-- TRIGGER 1b: trg_prevent_double_booking_update (BEFORE UPDATE)
-- Prevents rescheduling or reactivating into an overlapping doctor slot.
-- ----------------------------------------------------------------------------
CREATE TRIGGER trg_prevent_double_booking_update
BEFORE UPDATE ON appointments
FOR EACH ROW
BEGIN
    DECLARE v_conflict_count INT DEFAULT 0;

    IF NEW.status <> 'Cancelled' THEN
        SELECT COUNT(*)
        INTO v_conflict_count
        FROM appointments a
        WHERE a.appointment_id <> NEW.appointment_id
          AND a.doctor_id = NEW.doctor_id
          AND a.appointment_date = NEW.appointment_date
          AND a.status <> 'Cancelled'
          AND NEW.slot_time < ADDTIME(a.slot_time, SEC_TO_TIME(a.duration_minutes * 60))
          AND ADDTIME(NEW.slot_time, SEC_TO_TIME(NEW.duration_minutes * 60)) > a.slot_time;

        IF v_conflict_count > 0 THEN
            SIGNAL SQLSTATE '45000'
                SET MESSAGE_TEXT = 'Double-booking blocked: Doctor already has an overlapping appointment in this time window.';
        END IF;
    END IF;
END$$

-- ----------------------------------------------------------------------------
-- TRIGGER 2: trg_auto_billing (AFTER UPDATE)
-- Automatically generates a billing invoice when an appointment transitions
-- to 'Completed' status, summing doctor consultation_fee + treatment_total + 5% tax.
-- ----------------------------------------------------------------------------
CREATE TRIGGER trg_auto_billing
AFTER UPDATE ON appointments
FOR EACH ROW
BEGIN
    DECLARE v_consult_fee DECIMAL(10, 2) DEFAULT 0.00;
    DECLARE v_treat_total DECIMAL(10, 2) DEFAULT 0.00;
    DECLARE v_tax_amount DECIMAL(10, 2) DEFAULT 0.00;
    DECLARE v_exists INT DEFAULT 0;

    IF NEW.status = 'Completed' AND OLD.status <> 'Completed' THEN
        SELECT COUNT(*) INTO v_exists
        FROM billing
        WHERE appointment_id = NEW.appointment_id;

        IF v_exists = 0 THEN
            SELECT consultation_fee INTO v_consult_fee
            FROM doctors
            WHERE doctor_id = NEW.doctor_id;

            SELECT COALESCE(SUM(quantity * unit_price_charged), 0.00)
            INTO v_treat_total
            FROM appointment_treatments
            WHERE appointment_id = NEW.appointment_id;

            SET v_tax_amount = ROUND((v_consult_fee + v_treat_total) * 0.05, 2);

            INSERT INTO billing (
                appointment_id, consultation_fee, treatment_total,
                discount_amount, tax_amount, payment_status, payment_method
            ) VALUES (
                NEW.appointment_id, v_consult_fee, v_treat_total,
                0.00, v_tax_amount, 'Pending', 'Pending'
            );
        END IF;
    END IF;
END$$

-- ============================================================================
-- STORED PROCEDURE: book_appointment
-- Transactional booking with input validation, lock check, and clean rollback.
-- ============================================================================
DROP PROCEDURE IF EXISTS book_appointment$$

CREATE PROCEDURE book_appointment(
    IN p_patient_id INT,
    IN p_doctor_id INT,
    IN p_room_id INT,
    IN p_appointment_date DATE,
    IN p_slot_time TIME,
    IN p_duration_minutes SMALLINT UNSIGNED,
    IN p_visit_type VARCHAR(20),
    IN p_chief_complaint VARCHAR(255)
)
BEGIN
    DECLARE v_patient_exists INT DEFAULT 0;
    DECLARE v_doctor_active BOOLEAN DEFAULT NULL;
    DECLARE v_new_appt_id INT;

    DECLARE EXIT HANDLER FOR SQLEXCEPTION
    BEGIN
        ROLLBACK;
        RESIGNAL;
    END;

    START TRANSACTION;

    -- Validate patient
    SELECT COUNT(*) INTO v_patient_exists
    FROM patients
    WHERE patient_id = p_patient_id;

    IF v_patient_exists = 0 THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'Invalid patient_id: Patient record does not exist.';
    END IF;

    -- Validate doctor and active status (with row lock to serialize concurrent bookings)
    SELECT is_active INTO v_doctor_active
    FROM doctors
    WHERE doctor_id = p_doctor_id
    FOR UPDATE;

    IF v_doctor_active IS NULL THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'Invalid doctor_id: Doctor record does not exist.';
    END IF;

    IF v_doctor_active = FALSE THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'Doctor is currently inactive and cannot accept new bookings.';
    END IF;

    -- Insert appointment (trg_prevent_double_booking enforces slot non-overlap)
    INSERT INTO appointments (
        patient_id, doctor_id, room_id, appointment_date,
        slot_time, duration_minutes, status, visit_type, chief_complaint
    ) VALUES (
        p_patient_id, p_doctor_id, p_room_id, p_appointment_date,
        p_slot_time, COALESCE(p_duration_minutes, 30), 'Scheduled',
        COALESCE(p_visit_type, 'New'), p_chief_complaint
    );

    SET v_new_appt_id = LAST_INSERT_ID();

    COMMIT;

    -- Return newly created appointment details
    SELECT
        a.*,
        p.full_name AS patient_name,
        d.full_name AS doctor_name,
        dept.dept_name
    FROM appointments a
    INNER JOIN patients p ON a.patient_id = p.patient_id
    INNER JOIN doctors d ON a.doctor_id = d.doctor_id
    INNER JOIN departments dept ON d.department_id = dept.department_id
    WHERE a.appointment_id = v_new_appt_id;
END$$

DELIMITER ;
