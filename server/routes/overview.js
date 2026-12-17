const express = require('express');
const router = express.Router();
const { getDB } = require('../db');

// GET /api/overview - KPIs, monthly appointment trend, busiest departments
router.get('/', async (req, res, next) => {
  try {
    const db = await getDB();

    const [
      totalPatients,
      activeDoctors,
      totalAppointments,
      completedAppointments,
      scheduledAppointments,
      noshowAppointments,
      billingStats,
      monthlyTrend,
      busiestDepartments,
      statusBreakdown,
    ] = await Promise.all([
      db.collection('patients').countDocuments(),
      db.collection('doctors').countDocuments({ is_active: true }),
      db.collection('appointments').countDocuments(),
      db.collection('appointments').countDocuments({ status: 'Completed' }),
      db.collection('appointments').countDocuments({ status: 'Scheduled' }),
      db.collection('appointments').countDocuments({ status: 'No-Show' }),
      db
        .collection('billing')
        .aggregate([
          { $match: { payment_status: { $ne: 'Waived' } } },
          {
            $group: {
              _id: null,
              total_revenue: { $sum: '$total_amount' },
              avg_bill_amount: { $avg: '$total_amount' },
            },
          },
        ])
        .toArray(),
      db
        .collection('appointments')
        .aggregate([
          {
            $group: {
              _id: { $substrBytes: ['$appointment_date', 0, 7] },
              total: { $sum: 1 },
              completed: { $sum: { $cond: [{ $eq: ['$status', 'Completed'] }, 1, 0] } },
              cancelled: { $sum: { $cond: [{ $eq: ['$status', 'Cancelled'] }, 1, 0] } },
              noshow: { $sum: { $cond: [{ $eq: ['$status', 'No-Show'] }, 1, 0] } },
            },
          },
          { $project: { _id: 0, month: '$_id', total: 1, completed: 1, cancelled: 1, noshow: 1 } },
          { $sort: { month: 1 } },
        ])
        .toArray(),
      db
        .collection('appointments')
        .aggregate([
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
              _id: '$dept.department_id',
              dept_name: { $first: '$dept.dept_name' },
              dept_code: { $first: '$dept.dept_code' },
              total_appointments: { $sum: 1 },
              completed_appointments: {
                $sum: { $cond: [{ $eq: ['$status', 'Completed'] }, 1, 0] },
              },
              total_revenue: { $sum: { $ifNull: ['$bill.total_amount', 0] } },
            },
          },
          {
            $project: {
              _id: 0,
              dept_id: '$_id',
              dept_name: 1,
              dept_code: 1,
              total_appointments: 1,
              completed_appointments: 1,
              total_revenue: { $round: ['$total_revenue', 2] },
            },
          },
          { $sort: { total_appointments: -1 } },
        ])
        .toArray(),
      db
        .collection('appointments')
        .aggregate([
          { $group: { _id: '$status', count: { $sum: 1 } } },
          { $project: { _id: 0, status: '$_id', count: 1 } },
          { $sort: { count: -1 } },
        ])
        .toArray(),
    ]);

    const billRow = billingStats[0] || { total_revenue: 0, avg_bill_amount: 0 };
    const noshowRatePct =
      totalAppointments > 0 ? Number(((100 * noshowAppointments) / totalAppointments).toFixed(1)) : 0;

    res.json({
      kpis: {
        total_patients: totalPatients,
        active_doctors: activeDoctors,
        total_appointments: totalAppointments,
        completed_appointments: completedAppointments,
        scheduled_appointments: scheduledAppointments,
        noshow_rate_pct: noshowRatePct,
        total_revenue: Number((billRow.total_revenue || 0).toFixed(2)),
        avg_bill_amount: Number((billRow.avg_bill_amount || 0).toFixed(2)),
      },
      monthlyTrend,
      busiestDepartments,
      statusBreakdown,
    });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
