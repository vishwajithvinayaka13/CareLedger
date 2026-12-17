const express = require('express');
const router = express.Router();
const { getDB } = require('../db');

// GET /api/doctors - Workload distribution, average patient load, top performers, departments & rooms
router.get('/', async (req, res, next) => {
  try {
    const db = await getDB();
    const departmentId = Number(req.query.department_id || 0);
    const match = departmentId > 0 ? { department_id: departmentId } : {};

    const [doctors, departments, rooms] = await Promise.all([
      db
        .collection('doctors')
        .aggregate([
          { $match: match },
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
              localField: 'doctor_id',
              foreignField: 'doctor_id',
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
              specialization: 1,
              consultation_fee: 1,
              years_experience: 1,
              department_id: 1,
              dept_name: '$dept.dept_name',
              total_appointments: { $size: '$appts' },
              completed_count: {
                $size: {
                  $filter: { input: '$appts', as: 'a', cond: { $eq: ['$$a.status', 'Completed'] } },
                },
              },
              scheduled_count: {
                $size: {
                  $filter: { input: '$appts', as: 'a', cond: { $eq: ['$$a.status', 'Scheduled'] } },
                },
              },
              cancelled_count: {
                $size: {
                  $filter: { input: '$appts', as: 'a', cond: { $eq: ['$$a.status', 'Cancelled'] } },
                },
              },
              noshow_count: {
                $size: {
                  $filter: { input: '$appts', as: 'a', cond: { $eq: ['$$a.status', 'No-Show'] } },
                },
              },
              total_revenue_generated: {
                $round: [
                  {
                    $sum: {
                      $map: {
                        input: {
                          $filter: {
                            input: '$bills',
                            as: 'b',
                            cond: { $ne: ['$$b.payment_status', 'Waived'] },
                          },
                        },
                        as: 'wb',
                        in: '$$wb.total_amount',
                      },
                    },
                  },
                  2,
                ],
              },
            },
          },
          { $sort: { completed_count: -1, total_revenue_generated: -1 } },
        ])
        .toArray(),
      db.collection('departments').find({}, { projection: { _id: 0 } }).sort({ dept_name: 1 }).toArray(),
      db
        .collection('rooms')
        .find({ is_available: true }, { projection: { _id: 0 } })
        .sort({ room_number: 1 })
        .toArray(),
    ]);

    const enriched = doctors.map((d) => ({
      ...d,
      completion_rate_pct:
        d.total_appointments > 0
          ? Number(((100 * d.completed_count) / d.total_appointments).toFixed(1))
          : 0,
    }));

    const totalDocs = enriched.length || 1;
    const summary = {
      total_doctors: enriched.length,
      avg_appointments_per_doctor: Number(
        (enriched.reduce((s, d) => s + d.total_appointments, 0) / totalDocs).toFixed(1)
      ),
      avg_completed_per_doctor: Number(
        (enriched.reduce((s, d) => s + d.completed_count, 0) / totalDocs).toFixed(1)
      ),
      avg_completion_rate: Number(
        (enriched.reduce((s, d) => s + d.completion_rate_pct, 0) / totalDocs).toFixed(1)
      ),
      avg_revenue_per_doctor: Number(
        (enriched.reduce((s, d) => s + d.total_revenue_generated, 0) / totalDocs).toFixed(2)
      ),
    };

    res.json({
      doctors: enriched,
      summary,
      departments,
      rooms,
    });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
