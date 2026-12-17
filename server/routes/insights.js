const express = require('express');
const router = express.Router();
const { getDB } = require('../db');

const INSIGHT_META = [
  {
    id: 'peak-hours',
    title: 'Peak Consultation Hours',
    description: 'Hourly distribution of non-cancelled appointments ranked by demand.',
    concept: 'Aggregation ($group + $sort + Rank & Share)',
    sql: `db.appointments.aggregate([
  { $match: { status: { $ne: "Cancelled" } } },
  { $group: { _id: { $substrBytes: ["$slot_time", 0, 2] }, appointment_count: { $sum: 1 } } },
  { $sort: { _id: 1 } }
])`,
    run: async (db) => {
      const rows = await db
        .collection('appointments')
        .aggregate([
          { $match: { status: { $ne: 'Cancelled' } } },
          {
            $group: {
              _id: { $toInt: { $substrBytes: ['$slot_time', 0, 2] } },
              appointment_count: { $sum: 1 },
            },
          },
          { $sort: { _id: 1 } },
        ])
        .toArray();
      const total = rows.reduce((s, r) => s + r.appointment_count, 0) || 1;
      const sortedDesc = [...rows].sort((a, b) => b.appointment_count - a.appointment_count);
      return rows.map((r) => ({
        hour_of_day: r._id,
        time_label: `${String(r._id).padStart(2, '0')}:00`,
        appointment_count: r.appointment_count,
        share_pct: Number(((100 * r.appointment_count) / total).toFixed(2)),
        busy_rank: sortedDesc.findIndex((x) => x.appointment_count === r.appointment_count) + 1,
      }));
    },
  },
  {
    id: 'noshow-by-dept-age',
    title: 'No-Show Rate by Department & Age Group',
    description: 'Identifies demographic and departmental segments with highest missed appointments.',
    concept: '$lookup + Age Bucket Projection + $group',
    sql: `db.appointments.aggregate([
  { $lookup: { from: "patients", localField: "patient_id", foreignField: "patient_id", as: "pat" } },
  { $lookup: { from: "doctors", localField: "doctor_id", foreignField: "doctor_id", as: "doc" } },
  { $lookup: { from: "departments", localField: "doc.department_id", foreignField: "department_id", as: "dept" } },
  { $group: { _id: { dept: "$dept.dept_name", age_group: "$age_group" }, total_visits: { $sum: 1 }, noshow_count: ... } },
  { $match: { total_visits: { $gte: 10 } } },
  { $sort: { noshow_rate_pct: -1 } }
])`,
    run: async (db) => {
      const rows = await db
        .collection('appointments')
        .aggregate([
          {
            $lookup: {
              from: 'patients',
              localField: 'patient_id',
              foreignField: 'patient_id',
              as: 'pat',
            },
          },
          { $unwind: '$pat' },
          {
            $lookup: {
              from: 'doctors',
              localField: 'doctor_id',
              foreignField: 'doctor_id',
              as: 'doc',
            },
          },
          { $unwind: '$doc' },
          {
            $lookup: {
              from: 'departments',
              localField: 'doc.department_id',
              foreignField: 'department_id',
              as: 'dept',
            },
          },
          { $unwind: '$dept' },
          {
            $project: {
              dept_name: '$dept.dept_name',
              status: 1,
              birth_year: { $toInt: { $substrBytes: ['$pat.date_of_birth', 0, 4] } },
            },
          },
          {
            $addFields: {
              age: { $subtract: [2026, '$birth_year'] },
            },
          },
          {
            $addFields: {
              age_group: {
                $switch: {
                  branches: [
                    { case: { $lt: ['$age', 18] }, then: '0-17 (Pediatric)' },
                    { case: { $lte: ['$age', 35] }, then: '18-35 (Young Adult)' },
                    { case: { $lte: ['$age', 55] }, then: '36-55 (Middle Age)' },
                  ],
                  default: '56+ (Senior)',
                },
              },
            },
          },
          {
            $group: {
              _id: { dept_name: '$dept_name', age_group: '$age_group' },
              total_visits: { $sum: 1 },
              noshow_count: { $sum: { $cond: [{ $eq: ['$status', 'No-Show'] }, 1, 0] } },
            },
          },
          { $match: { total_visits: { $gte: 10 } } },
          {
            $project: {
              _id: 0,
              dept_name: '$_id.dept_name',
              age_group: '$_id.age_group',
              total_visits: 1,
              noshow_count: 1,
              noshow_rate_pct: {
                $round: [{ $multiply: [{ $divide: ['$noshow_count', '$total_visits'] }, 100] }, 2],
              },
            },
          },
          { $sort: { noshow_rate_pct: -1, total_visits: -1 } },
          { $limit: 12 },
        ])
        .toArray();
      return rows;
    },
  },
  {
    id: 'top-diagnoses',
    title: 'Top 10 Clinical Diagnoses & Avg Cost',
    description: 'Most frequent ICD-10 diagnoses paired with average billed amount.',
    concept: '$lookup (diagnoses + billing) + $group + $limit',
    sql: `db.diagnoses.aggregate([
  { $lookup: { from: "billing", localField: "appointment_id", foreignField: "appointment_id", as: "bill" } },
  { $unwind: { path: "$bill", preserveNullAndEmptyArrays: true } },
  { $group: { _id: { icd10: "$icd10_code", name: "$diagnosis_name" }, case_count: { $sum: 1 }, avg_bill_amount: { $avg: "$bill.total_amount" } } },
  { $sort: { case_count: -1 } },
  { $limit: 10 }
])`,
    run: async (db) => {
      return db
        .collection('diagnoses')
        .aggregate([
          {
            $lookup: {
              from: 'billing',
              localField: 'appointment_id',
              foreignField: 'appointment_id',
              as: 'bill',
            },
          },
          { $unwind: { path: '$bill', preserveNullAndEmptyArrays: true } },
          {
            $group: {
              _id: { icd10_code: '$icd10_code', diagnosis_name: '$diagnosis_name' },
              case_count: { $sum: 1 },
              avg_bill_amount: { $avg: '$bill.total_amount' },
              high_severity_cases: {
                $sum: { $cond: [{ $in: ['$severity', ['Severe', 'Critical']] }, 1, 0] },
              },
            },
          },
          {
            $project: {
              _id: 0,
              icd10_code: '$_id.icd10_code',
              diagnosis_name: '$_id.diagnosis_name',
              case_count: 1,
              avg_bill_amount: { $round: ['$avg_bill_amount', 2] },
              high_severity_cases: 1,
            },
          },
          { $sort: { case_count: -1 } },
          { $limit: 10 },
        ])
        .toArray();
    },
  },
  {
    id: 'dept-revenue',
    title: 'Department Revenue & Cumulative Share',
    description: 'Ranks departments by revenue and computes running cumulative total.',
    concept: 'Multi-Collection $lookup + Running Total & Rank',
    sql: `db.billing.aggregate([
  { $match: { payment_status: { $ne: "Waived" } } },
  { $lookup: { from: "appointments", localField: "appointment_id", foreignField: "appointment_id", as: "appt" } },
  { $lookup: { from: "doctors", localField: "appt.doctor_id", foreignField: "doctor_id", as: "doc" } },
  { $lookup: { from: "departments", localField: "doc.department_id", foreignField: "department_id", as: "dept" } },
  { $group: { _id: "$dept.dept_name", total_revenue: { $sum: "$total_amount" } } },
  { $sort: { total_revenue: -1 } }
])`,
    run: async (db) => {
      const rows = await db
        .collection('billing')
        .aggregate([
          { $match: { payment_status: { $ne: 'Waived' } } },
          {
            $lookup: {
              from: 'appointments',
              localField: 'appointment_id',
              foreignField: 'appointment_id',
              as: 'appt',
            },
          },
          { $unwind: '$appt' },
          {
            $lookup: {
              from: 'doctors',
              localField: 'appt.doctor_id',
              foreignField: 'doctor_id',
              as: 'doc',
            },
          },
          { $unwind: '$doc' },
          {
            $lookup: {
              from: 'departments',
              localField: 'doc.department_id',
              foreignField: 'department_id',
              as: 'dept',
            },
          },
          { $unwind: '$dept' },
          {
            $group: {
              _id: '$dept.dept_name',
              billed_visits: { $sum: 1 },
              consult_revenue: { $sum: '$consultation_fee' },
              treatment_revenue: { $sum: '$treatment_total' },
              total_revenue: { $sum: '$total_amount' },
            },
          },
          { $sort: { total_revenue: -1 } },
        ])
        .toArray();

      const grandTotal = rows.reduce((s, r) => s + r.total_revenue, 0) || 1;
      let cumulative = 0;
      return rows.map((r, idx) => {
        cumulative += r.total_revenue;
        return {
          dept_name: r._id,
          billed_visits: r.billed_visits,
          consult_revenue: Number(r.consult_revenue.toFixed(2)),
          treatment_revenue: Number(r.treatment_revenue.toFixed(2)),
          total_revenue: Number(r.total_revenue.toFixed(2)),
          revenue_rank: idx + 1,
          cumulative_revenue: Number(cumulative.toFixed(2)),
          revenue_share_pct: Number(((100 * r.total_revenue) / grandTotal).toFixed(2)),
        };
      });
    },
  },
  {
    id: 'repeat-patients',
    title: 'High-Frequency Repeat Patients',
    description: 'Patients with 6+ visits, cross-department count, and last completed date.',
    concept: '$lookup + $match (Having >= 6 Visits) + $sort',
    sql: `db.patients.aggregate([
  { $lookup: { from: "appointments", localField: "patient_id", foreignField: "patient_id", as: "appts" } },
  { $match: { "appts.5": { $exists: true } } },
  { $lookup: { from: "billing", localField: "appts.appointment_id", foreignField: "appointment_id", as: "bills" } },
  { $project: { mrn: 1, full_name: 1, city: 1, total_visits: { $size: "$appts" }, lifetime_spend: { $sum: "$bills.total_amount" } } },
  { $sort: { total_visits: -1 } },
  { $limit: 12 }
])`,
    run: async (db) => {
      return db
        .collection('patients')
        .aggregate([
          {
            $lookup: {
              from: 'appointments',
              localField: 'patient_id',
              foreignField: 'patient_id',
              as: 'appts',
            },
          },
          { $match: { 'appts.5': { $exists: true } } },
          {
            $lookup: {
              from: 'doctors',
              localField: 'appts.doctor_id',
              foreignField: 'doctor_id',
              as: 'docs',
            },
          },
          {
            $lookup: {
              from: 'billing',
              localField: 'appts.appointment_id',
              foreignField: 'appointment_id',
              as: 'bills',
            },
          },
          {
            $project: {
              _id: 0,
              patient_id: 1,
              mrn: 1,
              full_name: 1,
              city: 1,
              total_visits: { $size: '$appts' },
              departments_visited: { $size: { $setUnion: ['$docs.department_id', []] } },
              lifetime_spend: { $round: [{ $sum: '$bills.total_amount' }, 2] },
              last_completed_visit: {
                $max: {
                  $map: {
                    input: {
                      $filter: {
                        input: '$appts',
                        as: 'a',
                        cond: { $eq: ['$$a.status', 'Completed'] },
                      },
                    },
                    as: 'ca',
                    in: '$$ca.appointment_date',
                  },
                },
              },
            },
          },
          { $sort: { total_visits: -1, lifetime_spend: -1 } },
          { $limit: 12 },
        ])
        .toArray();
    },
  },
  {
    id: 'above-avg-doctors',
    title: 'Above-Average Performing Doctors',
    description: 'Doctors whose completed visit count exceeds the hospital-wide doctor average.',
    concept: 'Two-Stage Aggregation (Hospital Avg Comparison)',
    sql: `db.appointments.aggregate([
  { $match: { status: "Completed" } },
  { $group: { _id: "$doctor_id", completed_visits: { $sum: 1 } } },
  // Filtered where completed_visits > hospital average
])`,
    run: async (db) => {
      const rows = await db
        .collection('doctors')
        .aggregate([
          {
            $lookup: {
              from: 'departments',
              localField: 'department_id',
              foreignField: 'department_id',
              as: 'dept',
            },
          },
          { $unwind: '$dept' },
          {
            $lookup: {
              from: 'appointments',
              let: { docId: '$doctor_id' },
              pipeline: [
                { $match: { $expr: { $and: [{ $eq: ['$doctor_id', '$$docId'] }, { $eq: ['$status', 'Completed'] }] } } },
              ],
              as: 'appts',
            },
          },
          {
            $lookup: {
              from: 'billing',
              localField: 'appts.appointment_id',
              foreignField: 'appointment_id',
              as: 'bills',
            },
          },
          {
            $project: {
              _id: 0,
              doctor_id: 1,
              doctor_name: '$full_name',
              dept_name: '$dept.dept_name',
              completed_visits: { $size: '$appts' },
              total_revenue: { $round: [{ $sum: '$bills.total_amount' }, 2] },
            },
          },
        ])
        .toArray();

      const avg = rows.reduce((s, r) => s + r.completed_visits, 0) / (rows.length || 1);
      return rows
        .filter((r) => r.completed_visits > avg)
        .sort((a, b) => b.completed_visits - a.completed_visits);
    },
  },
  {
    id: 'mom-growth',
    title: 'Month-over-Month Revenue Growth',
    description: 'Monthly revenue compared to prior month plus running total.',
    concept: 'Monthly $group + MoM Delta & Running Total',
    sql: `db.billing.aggregate([
  { $match: { payment_status: { $ne: "Waived" } } },
  { $lookup: { from: "appointments", localField: "appointment_id", foreignField: "appointment_id", as: "appt" } },
  { $group: { _id: { $substrBytes: ["$appt.appointment_date", 0, 7] }, monthly_revenue: { $sum: "$total_amount" } } },
  { $sort: { _id: 1 } }
])`,
    run: async (db) => {
      const rows = await db
        .collection('billing')
        .aggregate([
          { $match: { payment_status: { $ne: 'Waived' } } },
          {
            $lookup: {
              from: 'appointments',
              localField: 'appointment_id',
              foreignField: 'appointment_id',
              as: 'appt',
            },
          },
          { $unwind: '$appt' },
          {
            $group: {
              _id: { $substrBytes: ['$appt.appointment_date', 0, 7] },
              monthly_revenue: { $sum: '$total_amount' },
            },
          },
          { $sort: { _id: 1 } },
        ])
        .toArray();

      let running = 0;
      return rows.map((r, idx) => {
        const rev = Number(r.monthly_revenue.toFixed(2));
        const prev = idx > 0 ? Number(rows[idx - 1].monthly_revenue.toFixed(2)) : null;
        const mom = prev ? Number((((rev - prev) / prev) * 100).toFixed(2)) : null;
        running += rev;
        return {
          month: r._id,
          monthly_revenue: rev,
          prev_month_revenue: prev,
          mom_growth_pct: mom,
          running_total_revenue: Number(running.toFixed(2)),
        };
      });
    },
  },
  {
    id: 'moving-avg-volume',
    title: 'Appointment Volume & 3-Month Moving Avg',
    description: 'Smooths monthly appointment volume using a 3-month rolling window.',
    concept: 'Monthly $group + 3-Month Rolling Window',
    sql: `db.appointments.aggregate([
  { $group: { _id: { $substrBytes: ["$appointment_date", 0, 7] }, total_appointments: { $sum: 1 }, completed: ... } },
  { $sort: { _id: 1 } }
])`,
    run: async (db) => {
      const rows = await db
        .collection('appointments')
        .aggregate([
          {
            $group: {
              _id: { $substrBytes: ['$appointment_date', 0, 7] },
              total_appointments: { $sum: 1 },
              completed: { $sum: { $cond: [{ $eq: ['$status', 'Completed'] }, 1, 0] } },
            },
          },
          { $sort: { _id: 1 } },
        ])
        .toArray();

      return rows.map((r, idx) => {
        const start = Math.max(0, idx - 2);
        const slice = rows.slice(start, idx + 1);
        const avg = slice.reduce((s, x) => s + x.total_appointments, 0) / slice.length;
        return {
          month: r._id,
          total_appointments: r.total_appointments,
          completed: r.completed,
          moving_avg_3m: Number(avg.toFixed(1)),
        };
      });
    },
  },
  {
    id: 'top-medications',
    title: 'Top Prescribed Medications',
    description: 'Most frequently prescribed drugs ranked by prescription count.',
    concept: '$lookup (appointments + doctors + departments) + $group',
    sql: `db.prescriptions.aggregate([
  { $lookup: { from: "appointments", localField: "appointment_id", foreignField: "appointment_id", as: "appt" } },
  { $lookup: { from: "doctors", localField: "appt.doctor_id", foreignField: "doctor_id", as: "doc" } },
  { $lookup: { from: "departments", localField: "doc.department_id", foreignField: "department_id", as: "dept" } },
  { $group: { _id: { med: "$medication_name", dept: "$dept.dept_name" }, prescription_count: { $sum: 1 } } },
  { $sort: { prescription_count: -1 } },
  { $limit: 10 }
])`,
    run: async (db) => {
      const rows = await db
        .collection('prescriptions')
        .aggregate([
          {
            $lookup: {
              from: 'appointments',
              localField: 'appointment_id',
              foreignField: 'appointment_id',
              as: 'appt',
            },
          },
          { $unwind: '$appt' },
          {
            $lookup: {
              from: 'doctors',
              localField: 'appt.doctor_id',
              foreignField: 'doctor_id',
              as: 'doc',
            },
          },
          { $unwind: '$doc' },
          {
            $lookup: {
              from: 'departments',
              localField: 'doc.department_id',
              foreignField: 'department_id',
              as: 'dept',
            },
          },
          { $unwind: '$dept' },
          {
            $group: {
              _id: { medication_name: '$medication_name', dept_name: '$dept.dept_name' },
              prescription_count: { $sum: 1 },
              avg_duration_days: { $avg: '$duration_days' },
            },
          },
          { $sort: { prescription_count: -1 } },
          { $limit: 10 },
        ])
        .toArray();

      return rows.map((r, idx) => ({
        medication_name: r._id.medication_name,
        dept_name: r._id.dept_name,
        prescription_count: r.prescription_count,
        avg_duration_days: Number(r.avg_duration_days.toFixed(1)),
        popularity_rank: idx + 1,
      }));
    },
  },
];

// GET /api/insights
router.get('/', async (req, res, next) => {
  try {
    const db = await getDB();
    const results = await Promise.all(
      INSIGHT_META.map(async (item) => ({
        id: item.id,
        title: item.title,
        description: item.description,
        concept: item.concept,
        sql: item.sql,
        data: await item.run(db),
      }))
    );
    res.json({ insights: results });
  } catch (err) {
    next(err);
  }
});

// GET /api/insights/:id
router.get('/:id', async (req, res, next) => {
  try {
    const db = await getDB();
    const item = INSIGHT_META.find((i) => i.id === req.params.id);
    if (!item) {
      return res.status(404).json({ error: 'Insight not found' });
    }
    res.json({
      id: item.id,
      title: item.title,
      description: item.description,
      concept: item.concept,
      sql: item.sql,
      data: await item.run(db),
    });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
