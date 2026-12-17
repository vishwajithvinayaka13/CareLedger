-- ============================================================================
-- CareLedger: Hospital Patient & Appointment Analytics Database Schema
-- Target DBMS: MySQL 8.0+
-- Normalization: 3NF / BCNF
-- ============================================================================
-- Normalization Notes:
-- 1. 1NF: All attributes are atomic; no repeating groups (e.g., multiple
--    treatments per appointment are moved to `appointment_treatments`, and
--    multiple medications are stored as rows in `prescriptions`).
-- 2. 2NF: Every non-key attribute is fully functionally dependent on the
--    entire primary key (e.g., in `appointment_treatments`, `quantity` and
--    `unit_price_charged` depend on the composite PK (appointment_id, treatment_id),
--    while `treatment_name` and `standard_cost` live in `treatments`).
-- 3. 3NF / BCNF: No transitive dependencies on non-prime attributes and every
--    determinant is a candidate key (e.g., `billing` references `appointment_id`
--    without duplicating `patient_id`, avoiding bill_id -> appointment_id -> patient_id;
--    `doctors` references `department_id` rather than storing `dept_name`).
-- ============================================================================

CREATE DATABASE IF NOT EXISTS careledger_db
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE careledger_db;

-- Drop tables in reverse dependency order for clean re-runs
DROP TABLE IF EXISTS billing;
DROP TABLE IF EXISTS appointment_treatments;
DROP TABLE IF EXISTS treatments;
DROP TABLE IF EXISTS prescriptions;
DROP TABLE IF EXISTS diagnoses;
DROP TABLE IF EXISTS appointments;
DROP TABLE IF EXISTS rooms;
DROP TABLE IF EXISTS patients;
DROP TABLE IF EXISTS doctors;
DROP TABLE IF EXISTS departments;

-- ----------------------------------------------------------------------------
-- 1. DEPARTMENTS
-- ----------------------------------------------------------------------------
CREATE TABLE departments (
    department_id   INT AUTO_INCREMENT PRIMARY KEY,
    dept_code       VARCHAR(10)  NOT NULL,
    dept_name       VARCHAR(100) NOT NULL,
    floor_number    TINYINT      NOT NULL,
    phone_ext       VARCHAR(10)  NOT NULL,
    created_at      TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT uq_departments_code UNIQUE (dept_code),
    CONSTRAINT uq_departments_name UNIQUE (dept_name),
    CONSTRAINT uq_departments_ext  UNIQUE (phone_ext),
    CONSTRAINT chk_departments_floor CHECK (floor_number BETWEEN 1 AND 12)
) ENGINE=InnoDB;

-- ----------------------------------------------------------------------------
-- 2. DOCTORS
-- ----------------------------------------------------------------------------
CREATE TABLE doctors (
    doctor_id        INT AUTO_INCREMENT PRIMARY KEY,
    department_id    INT            NOT NULL,
    full_name        VARCHAR(120)   NOT NULL,
    email            VARCHAR(150)   NOT NULL,
    phone            VARCHAR(20)    NOT NULL,
    specialization   VARCHAR(100)   NOT NULL,
    qualification    VARCHAR(100)   NOT NULL,
    consultation_fee DECIMAL(10, 2) NOT NULL,
    years_experience TINYINT UNSIGNED NOT NULL,
    is_active        BOOLEAN        NOT NULL DEFAULT TRUE,
    joined_date      DATE           NOT NULL,

    CONSTRAINT uq_doctors_email UNIQUE (email),
    CONSTRAINT uq_doctors_phone UNIQUE (phone),
    CONSTRAINT chk_doctors_fee CHECK (consultation_fee >= 0),
    CONSTRAINT chk_doctors_exp CHECK (years_experience <= 60),
    -- ON DELETE RESTRICT prevents deleting a department that still employs doctors
    CONSTRAINT fk_doctors_department
        FOREIGN KEY (department_id) REFERENCES departments(department_id)
        ON DELETE RESTRICT
        ON UPDATE CASCADE
) ENGINE=InnoDB;

-- B-tree index on department_id for department-level doctor & revenue joins
CREATE INDEX idx_doctors_department_id ON doctors(department_id);

-- ----------------------------------------------------------------------------
-- 3. PATIENTS
-- ----------------------------------------------------------------------------
CREATE TABLE patients (
    patient_id        INT AUTO_INCREMENT PRIMARY KEY,
    mrn               VARCHAR(20)  NOT NULL, -- Medical Record Number
    full_name         VARCHAR(120) NOT NULL,
    date_of_birth     DATE         NOT NULL,
    gender            ENUM('Male', 'Female', 'Other') NOT NULL,
    blood_group       ENUM('A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-') NOT NULL,
    phone             VARCHAR(20)  NOT NULL,
    email             VARCHAR(150) NULL,
    city              VARCHAR(80)  NOT NULL,
    emergency_contact VARCHAR(20)  NOT NULL,
    registered_at     TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT uq_patients_mrn   UNIQUE (mrn),
    CONSTRAINT uq_patients_phone UNIQUE (phone),
    CONSTRAINT uq_patients_email UNIQUE (email)
) ENGINE=InnoDB;

-- ----------------------------------------------------------------------------
-- 4. ROOMS
-- ----------------------------------------------------------------------------
CREATE TABLE rooms (
    room_id       INT AUTO_INCREMENT PRIMARY KEY,
    room_number   VARCHAR(15)    NOT NULL,
    department_id INT            NOT NULL,
    room_type     ENUM('Consultation', 'OPD', 'ICU', 'Procedure', 'Emergency') NOT NULL,
    floor_number  TINYINT        NOT NULL,
    daily_rate    DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
    is_available  BOOLEAN        NOT NULL DEFAULT TRUE,

    CONSTRAINT uq_rooms_number UNIQUE (room_number),
    CONSTRAINT chk_rooms_floor CHECK (floor_number BETWEEN 1 AND 12),
    CONSTRAINT chk_rooms_rate  CHECK (daily_rate >= 0),
    -- ON DELETE RESTRICT preserves department integrity while rooms exist
    CONSTRAINT fk_rooms_department
        FOREIGN KEY (department_id) REFERENCES departments(department_id)
        ON DELETE RESTRICT
        ON UPDATE CASCADE
) ENGINE=InnoDB;

CREATE INDEX idx_rooms_department_id ON rooms(department_id);

-- ----------------------------------------------------------------------------
-- 5. APPOINTMENTS
-- ----------------------------------------------------------------------------
CREATE TABLE appointments (
    appointment_id   INT AUTO_INCREMENT PRIMARY KEY,
    patient_id       INT NOT NULL,
    doctor_id        INT NOT NULL,
    room_id          INT NULL,
    appointment_date DATE NOT NULL,
    slot_time        TIME NOT NULL,
    duration_minutes SMALLINT UNSIGNED NOT NULL DEFAULT 30,
    status           ENUM('Scheduled', 'Completed', 'Cancelled', 'No-Show') NOT NULL DEFAULT 'Scheduled',
    visit_type       ENUM('New', 'Follow-Up', 'Emergency') NOT NULL DEFAULT 'New',
    chief_complaint  VARCHAR(255) NOT NULL,
    created_at       TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at       TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

    CONSTRAINT chk_appointments_duration CHECK (duration_minutes IN (15, 30, 45, 60)),
    -- ON DELETE RESTRICT preserves historical clinical/billing audit trail
    CONSTRAINT fk_appointments_patient
        FOREIGN KEY (patient_id) REFERENCES patients(patient_id)
        ON DELETE RESTRICT
        ON UPDATE CASCADE,
    CONSTRAINT fk_appointments_doctor
        FOREIGN KEY (doctor_id) REFERENCES doctors(doctor_id)
        ON DELETE RESTRICT
        ON UPDATE CASCADE,
    -- ON DELETE SET NULL allows decommissioning a room without losing visit history
    CONSTRAINT fk_appointments_room
        FOREIGN KEY (room_id) REFERENCES rooms(room_id)
        ON DELETE SET NULL
        ON UPDATE CASCADE
) ENGINE=InnoDB;

-- B-tree indexes on high-traffic filter and join columns
CREATE INDEX idx_appointments_date   ON appointments(appointment_date);
CREATE INDEX idx_appointments_status ON appointments(status);
CREATE INDEX idx_appointments_doctor ON appointments(doctor_id);
CREATE INDEX idx_appointments_patient ON appointments(patient_id);
-- Composite index for fast overlap/double-booking detection in triggers & procedures
CREATE INDEX idx_appointments_doc_date_slot ON appointments(doctor_id, appointment_date, slot_time);

-- ----------------------------------------------------------------------------
-- 6. DIAGNOSES (1:1 primary clinical diagnosis per appointment)
-- ----------------------------------------------------------------------------
CREATE TABLE diagnoses (
    diagnosis_id   INT AUTO_INCREMENT PRIMARY KEY,
    appointment_id INT          NOT NULL,
    icd10_code     VARCHAR(10)  NOT NULL,
    diagnosis_name VARCHAR(150) NOT NULL,
    severity       ENUM('Mild', 'Moderate', 'Severe', 'Critical') NOT NULL,
    clinical_notes TEXT         NULL,
    diagnosed_at   TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT uq_diagnoses_appointment UNIQUE (appointment_id),
    -- ON DELETE CASCADE removes dependent clinical diagnosis if an appointment is purged
    CONSTRAINT fk_diagnoses_appointment
        FOREIGN KEY (appointment_id) REFERENCES appointments(appointment_id)
        ON DELETE CASCADE
        ON UPDATE CASCADE
) ENGINE=InnoDB;

CREATE INDEX idx_diagnoses_icd10 ON diagnoses(icd10_code);

-- ----------------------------------------------------------------------------
-- 7. PRESCRIPTIONS (1:N medications prescribed during an appointment)
-- ----------------------------------------------------------------------------
CREATE TABLE prescriptions (
    prescription_id INT AUTO_INCREMENT PRIMARY KEY,
    appointment_id  INT               NOT NULL,
    medication_name VARCHAR(120)      NOT NULL,
    dosage          VARCHAR(60)       NOT NULL,
    frequency       VARCHAR(60)       NOT NULL,
    duration_days   SMALLINT UNSIGNED NOT NULL,
    instructions    VARCHAR(255)      NULL,

    CONSTRAINT chk_prescriptions_duration CHECK (duration_days BETWEEN 1 AND 365),
    CONSTRAINT fk_prescriptions_appointment
        FOREIGN KEY (appointment_id) REFERENCES appointments(appointment_id)
        ON DELETE CASCADE
        ON UPDATE CASCADE
) ENGINE=InnoDB;

CREATE INDEX idx_prescriptions_appointment ON prescriptions(appointment_id);

-- ----------------------------------------------------------------------------
-- 8. TREATMENTS (Master procedure/service catalog)
-- ----------------------------------------------------------------------------
CREATE TABLE treatments (
    treatment_id   INT AUTO_INCREMENT PRIMARY KEY,
    treatment_code VARCHAR(15)    NOT NULL,
    treatment_name VARCHAR(120)   NOT NULL,
    department_id  INT            NOT NULL,
    standard_cost  DECIMAL(10, 2) NOT NULL,
    category       ENUM('Diagnostic', 'Therapeutic', 'Surgical', 'Preventive') NOT NULL,

    CONSTRAINT uq_treatments_code UNIQUE (treatment_code),
    CONSTRAINT uq_treatments_name UNIQUE (treatment_name),
    CONSTRAINT chk_treatments_cost CHECK (standard_cost >= 0),
    CONSTRAINT fk_treatments_department
        FOREIGN KEY (department_id) REFERENCES departments(department_id)
        ON DELETE RESTRICT
        ON UPDATE CASCADE
) ENGINE=InnoDB;

CREATE INDEX idx_treatments_department_id ON treatments(department_id);

-- ----------------------------------------------------------------------------
-- 9. APPOINTMENT_TREATMENTS (M:N junction between appointments & treatments)
-- ----------------------------------------------------------------------------
CREATE TABLE appointment_treatments (
    appointment_id     INT              NOT NULL,
    treatment_id       INT              NOT NULL,
    quantity           TINYINT UNSIGNED NOT NULL DEFAULT 1,
    unit_price_charged DECIMAL(10, 2)   NOT NULL, -- Historical price snapshot
    notes              VARCHAR(200)     NULL,

    PRIMARY KEY (appointment_id, treatment_id),
    CONSTRAINT chk_appt_treatments_qty   CHECK (quantity >= 1),
    CONSTRAINT chk_appt_treatments_price CHECK (unit_price_charged >= 0),
    -- ON DELETE CASCADE cleans up line items if appointment is deleted
    CONSTRAINT fk_appt_treatments_appointment
        FOREIGN KEY (appointment_id) REFERENCES appointments(appointment_id)
        ON DELETE CASCADE
        ON UPDATE CASCADE,
    -- ON DELETE RESTRICT prevents deleting a catalog treatment already billed
    CONSTRAINT fk_appt_treatments_treatment
        FOREIGN KEY (treatment_id) REFERENCES treatments(treatment_id)
        ON DELETE RESTRICT
        ON UPDATE CASCADE
) ENGINE=InnoDB;

-- ----------------------------------------------------------------------------
-- 10. BILLING (1:1 invoice per completed appointment; strictly 3NF/BCNF)
-- ----------------------------------------------------------------------------
CREATE TABLE billing (
    bill_id          INT AUTO_INCREMENT PRIMARY KEY,
    appointment_id   INT            NOT NULL,
    consultation_fee DECIMAL(10, 2) NOT NULL,
    treatment_total  DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
    discount_amount  DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
    tax_amount       DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
    total_amount     DECIMAL(10, 2) GENERATED ALWAYS AS (
                         consultation_fee + treatment_total - discount_amount + tax_amount
                     ) STORED,
    payment_status   ENUM('Pending', 'Paid', 'Partially Paid', 'Waived') NOT NULL DEFAULT 'Pending',
    payment_method   ENUM('Cash', 'Card', 'UPI', 'Insurance', 'Pending') NOT NULL DEFAULT 'Pending',
    billed_at        TIMESTAMP      NOT NULL DEFAULT CURRENT_TIMESTAMP,
    paid_at          TIMESTAMP      NULL,

    CONSTRAINT uq_billing_appointment UNIQUE (appointment_id),
    CONSTRAINT chk_billing_consult  CHECK (consultation_fee >= 0),
    CONSTRAINT chk_billing_treat    CHECK (treatment_total >= 0),
    CONSTRAINT chk_billing_discount CHECK (discount_amount >= 0 AND discount_amount <= (consultation_fee + treatment_total)),
    CONSTRAINT chk_billing_tax      CHECK (tax_amount >= 0),
    CONSTRAINT fk_billing_appointment
        FOREIGN KEY (appointment_id) REFERENCES appointments(appointment_id)
        ON DELETE CASCADE
        ON UPDATE CASCADE
) ENGINE=InnoDB;

CREATE INDEX idx_billing_payment_status ON billing(payment_status);
