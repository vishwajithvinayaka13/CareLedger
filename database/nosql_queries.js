// ============================================================================
// CareLedger — MongoDB (NoSQL) Commands & Aggregation Pipelines Reference
// Database: careledger_db (MongoDB Atlas)
// Usage: Run individual commands in mongosh or MongoDB Compass
// ============================================================================

// use careledger_db;

// ============================================================================
// 1. INDEX DEFINITIONS (from database/seed_mongo.js)
// ============================================================================

// Unique & lookup indexes
db.departments.createIndex({ department_id: 1 }, { unique: true });
db.departments.createIndex({ dept_code: 1 }, { unique: true });

db.doctors.createIndex({ doctor_id: 1 }, { unique: true });
db.doctors.createIndex({ department_id: 1 });

db.patients.createIndex({ patient_id: 1 }, { unique: true });
db.patients.createIndex({ mrn: 1 }, { unique: true });

db.rooms.createIndex({ room_id: 1 }, { unique: true });
db.treatments.createIndex({ treatment_id: 1 }, { unique: true });

// Compound index for double-booking conflict checks
db.appointments.createIndex({ appointment_id: 1 }, { unique: true });
db.appointments.createIndex({ appointment_date: 1 });
db.appointments.createIndex({ status: 1 });
db.appointments.createIndex({ doctor_id: 1, appointment_date: 1, slot_time: 1 });
db.appointments.createIndex({ patient_id: 1 });

// Clinical & billing uniqueness
db.diagnoses.createIndex({ appointment_id: 1 }, { unique: true });
db.prescriptions.createIndex({ appointment_id: 1 });
db.appointment_treatments.createIndex({ appointment_id: 1, treatment_id: 1 }, { unique: true });
db.billing.createIndex({ appointment_id: 1 }, { unique: true });
db.billing.createIndex({ payment_status: 1 });

// Auth & TTL session auto-expiry
db.users.createIndex({ user_id: 1 }, { unique: true });
db.users.createIndex({ email: 1 }, { unique: true });
db.sessions.createIndex({ token: 1 }, { unique: true });
db.sessions.createIndex({ expires_at: 1 }, { expireAfterSeconds: 0 });


// ============================================================================
// 2. CORE CRUD & ATOMIC SEQUENCE COMMANDS (from server/db.js & routes)
// ============================================================================

// Atomic auto-increment sequence (used for patients, appointments, billing, users)
db.counters.findOneAndUpdate(
  { _id: "appointments" },
  { $inc: { seq: 1 } },
  { upsert: true, returnDocument: "after" }
);

// Basic counts (Overview KPIs)
db.patients.countDocuments();
db.doctors.countDocuments({ is_active: true });
db.appointments.countDocuments({ status: "Completed" });
db.appointments.countDocuments({ status: "Scheduled" });
db.appointments.countDocuments({ status: "No-Show" });

// Sorted find with projection (Doctors & Rooms)
db.departments.find({}, { _id: 0 }).sort({ dept_name: 1 });
db.rooms.find({ is_available: true }, { _id: 0 }).sort({ room_number: 1 });

// Soft-cancel an appointment (preserves audit history)
db.appointments.updateOne(
  { appointment_id: 101 },
  { $set: { status: "Cancelled" } }
);


// ============================================================================
// 3. OPERATIONAL AGGREGATION PIPELINES (Overview, Patients, Doctors)
// ============================================================================

// 3.1 Total & average billing revenue (excluding Waived bills)
db.billing.aggregate([
  { $match: { payment_status: { $ne: "Waived" } } },
  {
    $group: {
      _id: null,
      total_revenue: { $sum: "$total_amount" },
      avg_bill_amount: { $avg: "$total_amount" }
    }
  }
]);

// 3.2 Monthly appointment trend by status
db.appointments.aggregate([
  {
    $group: {
      _id: { $substrBytes: ["$appointment_date", 0, 7] },
      total: { $sum: 1 },
      completed: { $sum: { $cond: [{ $eq: ["$status", "Completed"] }, 1, 0] } },
      cancelled: { $sum: { $cond: [{ $eq: ["$status", "Cancelled"] }, 1, 0] } },
      noshow: { $sum: { $cond: [{ $eq: ["$status", "No-Show"] }, 1, 0] } }
    }
  },
  { $project: { _id: 0, month: "$_id", total: 1, completed: 1, cancelled: 1, noshow: 1 } },
  { $sort: { month: 1 } }
]);

// 3.3 Busiest departments with revenue
db.appointments.aggregate([
  { $lookup: { from: "doctors", localField: "doctor_id", foreignField: "doctor_id", as: "doc" } },
  { $unwind: "$doc" },
  { $lookup: { from: "departments", localField: "doc.department_id", foreignField: "department_id", as: "dept" } },
  { $unwind: "$dept" },
  { $lookup: { from: "billing", localField: "appointment_id", foreignField: "appointment_id", as: "bill" } },
  { $unwind: { path: "$bill", preserveNullAndEmptyArrays: true } },
  {
    $group: {
      _id: "$dept.department_id",
      dept_name: { $first: "$dept.dept_name" },
      dept_code: { $first: "$dept.dept_code" },
      total_appointments: { $sum: 1 },
      completed_appointments: { $sum: { $cond: [{ $eq: ["$status", "Completed"] }, 1, 0] } },
      total_revenue: { $sum: { $ifNull: ["$bill.total_amount", 0] } }
    }
  },
  {
    $project: {
      _id: 0,
      dept_id: "$_id",
      dept_name: 1,
      dept_code: 1,
      total_appointments: 1,
      completed_appointments: 1,
      total_revenue: { $round: ["$total_revenue", 2] }
    }
  },
  { $sort: { total_appointments: -1 } }
]);

// 3.4 Patient directory with visit count & lifetime spend
db.patients.aggregate([
  { $lookup: { from: "appointments", localField: "patient_id", foreignField: "patient_id", as: "appts" } },
  { $lookup: { from: "billing", localField: "appts.appointment_id", foreignField: "appointment_id", as: "bills" } },
  {
    $project: {
      _id: 0,
      patient_id: 1,
      mrn: 1,
      full_name: 1,
      gender: 1,
      blood_group: 1,
      city: 1,
      total_visits: { $size: "$appts" },
      last_visit_date: { $max: "$appts.appointment_date" },
      lifetime_spend: { $round: [{ $sum: "$bills.total_amount" }, 2] }
    }
  },
  { $sort: { total_visits: -1, full_name: 1 } },
  { $limit: 50 }
]);


// ============================================================================
// 4. ANALYTICAL INSIGHTS PIPELINES (from server/routes/insights.js)
// ============================================================================

// Q01: Peak Consultation Hours
db.appointments.aggregate([
  { $match: { status: { $ne: "Cancelled" } } },
  {
    $group: {
      _id: { $toInt: { $substrBytes: ["$slot_time", 0, 2] } },
      appointment_count: { $sum: 1 }
    }
  },
  { $sort: { _id: 1 } }
]);

// Q02: No-Show Rate by Department & Age Group
db.appointments.aggregate([
  { $lookup: { from: "patients", localField: "patient_id", foreignField: "patient_id", as: "pat" } },
  { $unwind: "$pat" },
  { $lookup: { from: "doctors", localField: "doctor_id", foreignField: "doctor_id", as: "doc" } },
  { $unwind: "$doc" },
  { $lookup: { from: "departments", localField: "doc.department_id", foreignField: "department_id", as: "dept" } },
  { $unwind: "$dept" },
  {
    $project: {
      dept_name: "$dept.dept_name",
      status: 1,
      birth_year: { $toInt: { $substrBytes: ["$pat.date_of_birth", 0, 4] } }
    }
  },
  { $addFields: { age: { $subtract: [2026, "$birth_year"] } } },
  {
    $addFields: {
      age_group: {
        $switch: {
          branches: [
            { case: { $lt: ["$age", 18] }, then: "0-17 (Pediatric)" },
            { case: { $lte: ["$age", 35] }, then: "18-35 (Young Adult)" },
            { case: { $lte: ["$age", 55] }, then: "36-55 (Middle Age)" }
          ],
          default: "56+ (Senior)"
        }
      }
    }
  },
  {
    $group: {
      _id: { dept_name: "$dept_name", age_group: "$age_group" },
      total_visits: { $sum: 1 },
      noshow_count: { $sum: { $cond: [{ $eq: ["$status", "No-Show"] }, 1, 0] } }
    }
  },
  { $match: { total_visits: { $gte: 10 } } },
  {
    $project: {
      _id: 0,
      dept_name: "$_id.dept_name",
      age_group: "$_id.age_group",
      total_visits: 1,
      noshow_count: 1,
      noshow_rate_pct: { $round: [{ $multiply: [{ $divide: ["$noshow_count", "$total_visits"] }, 100] }, 2] }
    }
  },
  { $sort: { noshow_rate_pct: -1, total_visits: -1 } },
  { $limit: 12 }
]);

// Q03: Top 10 Clinical Diagnoses & Avg Cost
db.diagnoses.aggregate([
  { $lookup: { from: "billing", localField: "appointment_id", foreignField: "appointment_id", as: "bill" } },
  { $unwind: { path: "$bill", preserveNullAndEmptyArrays: true } },
  {
    $group: {
      _id: { icd10_code: "$icd10_code", diagnosis_name: "$diagnosis_name" },
      case_count: { $sum: 1 },
      avg_bill_amount: { $avg: "$bill.total_amount" },
      high_severity_cases: { $sum: { $cond: [{ $in: ["$severity", ["Severe", "Critical"]] }, 1, 0] } }
    }
  },
  {
    $project: {
      _id: 0,
      icd10_code: "$_id.icd10_code",
      diagnosis_name: "$_id.diagnosis_name",
      case_count: 1,
      avg_bill_amount: { $round: ["$avg_bill_amount", 2] },
      high_severity_cases: 1
    }
  },
  { $sort: { case_count: -1 } },
  { $limit: 10 }
]);

// Q04: Department Revenue & Cumulative Share
db.billing.aggregate([
  { $match: { payment_status: { $ne: "Waived" } } },
  { $lookup: { from: "appointments", localField: "appointment_id", foreignField: "appointment_id", as: "appt" } },
  { $unwind: "$appt" },
  { $lookup: { from: "doctors", localField: "appt.doctor_id", foreignField: "doctor_id", as: "doc" } },
  { $unwind: "$doc" },
  { $lookup: { from: "departments", localField: "doc.department_id", foreignField: "department_id", as: "dept" } },
  { $unwind: "$dept" },
  {
    $group: {
      _id: "$dept.dept_name",
      billed_visits: { $sum: 1 },
      consult_revenue: { $sum: "$consultation_fee" },
      treatment_revenue: { $sum: "$treatment_total" },
      total_revenue: { $sum: "$total_amount" }
    }
  },
  { $sort: { total_revenue: -1 } }
]);

// Q05: High-Frequency Repeat Patients (6+ Visits)
db.patients.aggregate([
  { $lookup: { from: "appointments", localField: "patient_id", foreignField: "patient_id", as: "appts" } },
  { $match: { "appts.5": { $exists: true } } },
  { $lookup: { from: "doctors", localField: "appts.doctor_id", foreignField: "doctor_id", as: "docs" } },
  { $lookup: { from: "billing", localField: "appts.appointment_id", foreignField: "appointment_id", as: "bills" } },
  {
    $project: {
      _id: 0,
      patient_id: 1,
      mrn: 1,
      full_name: 1,
      city: 1,
      total_visits: { $size: "$appts" },
      departments_visited: { $size: { $setUnion: ["$docs.department_id", []] } },
      lifetime_spend: { $round: [{ $sum: "$bills.total_amount" }, 2] }
    }
  },
  { $sort: { total_visits: -1, lifetime_spend: -1 } },
  { $limit: 12 }
]);

// Q06: Above-Average Performing Doctors
db.doctors.aggregate([
  { $lookup: { from: "departments", localField: "department_id", foreignField: "department_id", as: "dept" } },
  { $unwind: "$dept" },
  {
    $lookup: {
      from: "appointments",
      let: { docId: "$doctor_id" },
      pipeline: [
        { $match: { $expr: { $and: [{ $eq: ["$doctor_id", "$$docId"] }, { $eq: ["$status", "Completed"] }] } } }
      ],
      as: "appts"
    }
  },
  { $lookup: { from: "billing", localField: "appts.appointment_id", foreignField: "appointment_id", as: "bills" } },
  {
    $project: {
      _id: 0,
      doctor_id: 1,
      doctor_name: "$full_name",
      dept_name: "$dept.dept_name",
      completed_visits: { $size: "$appts" },
      total_revenue: { $round: [{ $sum: "$bills.total_amount" }, 2] }
    }
  }
]);

// Q07: Month-over-Month Revenue Growth
db.billing.aggregate([
  { $match: { payment_status: { $ne: "Waived" } } },
  { $lookup: { from: "appointments", localField: "appointment_id", foreignField: "appointment_id", as: "appt" } },
  { $unwind: "$appt" },
  {
    $group: {
      _id: { $substrBytes: ["$appt.appointment_date", 0, 7] },
      monthly_revenue: { $sum: "$total_amount" }
    }
  },
  { $sort: { _id: 1 } }
]);

// Q08: Appointment Volume & 3-Month Moving Avg
db.appointments.aggregate([
  {
    $group: {
      _id: { $substrBytes: ["$appointment_date", 0, 7] },
      total_appointments: { $sum: 1 },
      completed: { $sum: { $cond: [{ $eq: ["$status", "Completed"] }, 1, 0] } }
    }
  },
  { $sort: { _id: 1 } }
]);

// Q09: Top Prescribed Medications
db.prescriptions.aggregate([
  { $lookup: { from: "appointments", localField: "appointment_id", foreignField: "appointment_id", as: "appt" } },
  { $unwind: "$appt" },
  { $lookup: { from: "doctors", localField: "appt.doctor_id", foreignField: "doctor_id", as: "doc" } },
  { $unwind: "$doc" },
  { $lookup: { from: "departments", localField: "doc.department_id", foreignField: "department_id", as: "dept" } },
  { $unwind: "$dept" },
  {
    $group: {
      _id: { medication_name: "$medication_name", dept_name: "$dept.dept_name" },
      prescription_count: { $sum: 1 },
      avg_duration_days: { $avg: "$duration_days" }
    }
  },
  { $sort: { prescription_count: -1 } },
  { $limit: 10 }
]);
