const express = require('express');
const router = express.Router();
const { getDB } = require('../db');

function calcAge(dobStr) {
  const dob = new Date(dobStr);
  const today = new Date();
  let age = today.getFullYear() - dob.getFullYear();
  const m = today.getMonth() - dob.getMonth();
  if (m < 0 || (m === 0 && today.getDate() < dob.getDate())) age--;
  return age;
}

// GET /api/patients - Search & filter patients with visit & billing summary
router.get('/', async (req, res, next) => {
  try {
    const db = await getDB();
    const search = (req.query.search || '').trim();
    const gender = (req.query.gender || '').trim();
    const bloodGroup = (req.query.blood_group || '').trim();
    const city = (req.query.city || '').trim();
    const limit = Math.min(Number(req.query.limit || 50), 200);
    const offset = Math.max(Number(req.query.offset || 0), 0);

    const match = {};
    if (search) {
      const regex = new RegExp(search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      match.$or = [{ full_name: regex }, { mrn: regex }, { phone: regex }, { city: regex }];
    }
    if (gender) match.gender = gender;
    if (bloodGroup) match.blood_group = bloodGroup;
    if (city) match.city = city;

    const [total, rawPatients] = await Promise.all([
      db.collection('patients').countDocuments(match),
      db
        .collection('patients')
        .aggregate([
          { $match: match },
          {
            $lookup: {
              from: 'appointments',
              localField: 'patient_id',
              foreignField: 'patient_id',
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
              patient_id: 1,
              mrn: 1,
              full_name: 1,
              date_of_birth: 1,
              gender: 1,
              blood_group: 1,
              phone: 1,
              email: 1,
              city: 1,
              total_visits: { $size: '$appts' },
              last_visit_date: { $max: '$appts.appointment_date' },
              lifetime_spend: { $round: [{ $sum: '$bills.total_amount' }, 2] },
            },
          },
          { $sort: { total_visits: -1, full_name: 1 } },
          { $skip: offset },
          { $limit: limit },
        ])
        .toArray(),
    ]);

    const patients = rawPatients.map((p) => ({
      ...p,
      age: calcAge(p.date_of_birth),
    }));

    res.json({ patients, total });
  } catch (err) {
    next(err);
  }
});

// GET /api/patients/:id/history - Full clinical & billing history for one patient
router.get('/:id/history', async (req, res, next) => {
  try {
    const db = await getDB();
    const patientId = Number(req.params.id);
    if (!Number.isInteger(patientId) || patientId <= 0) {
      return res.status(400).json({ error: 'Invalid patient ID' });
    }

    const patient = await db.collection('patients').findOne({ patient_id: patientId }, { projection: { _id: 0 } });
    if (!patient) {
      return res.status(404).json({ error: 'Patient not found' });
    }

    const visits = await db
      .collection('appointments')
      .aggregate([
        { $match: { patient_id: patientId } },
        { $sort: { appointment_date: -1, slot_time: -1 } },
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
            from: 'rooms',
            localField: 'room_id',
            foreignField: 'room_id',
            as: 'room',
          },
        },
        { $unwind: { path: '$room', preserveNullAndEmptyArrays: true } },
        {
          $lookup: {
            from: 'diagnoses',
            localField: 'appointment_id',
            foreignField: 'appointment_id',
            as: 'diag',
          },
        },
        { $unwind: { path: '$diag', preserveNullAndEmptyArrays: true } },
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
          $lookup: {
            from: 'prescriptions',
            localField: 'appointment_id',
            foreignField: 'appointment_id',
            as: 'prescriptions',
          },
        },
        {
          $lookup: {
            from: 'appointment_treatments',
            localField: 'appointment_id',
            foreignField: 'appointment_id',
            as: 'appt_trts',
          },
        },
        {
          $project: {
            _id: 0,
            appointment_id: 1,
            appointment_date: 1,
            slot_time: 1,
            status: 1,
            visit_type: 1,
            chief_complaint: 1,
            doctor_id: 1,
            doctor_name: '$doc.full_name',
            dept_name: '$dept.dept_name',
            room_number: '$room.room_number',
            icd10_code: '$diag.icd10_code',
            diagnosis_name: '$diag.diagnosis_name',
            severity: '$diag.severity',
            bill_id: '$bill.bill_id',
            total_amount: '$bill.total_amount',
            payment_status: '$bill.payment_status',
            payment_method: '$bill.payment_method',
            prescriptions: 1,
            appt_trts: 1,
          },
        },
      ])
      .toArray();

    const allTreatments = await db.collection('treatments').find({}, { projection: { _id: 0 } }).toArray();
    const trtMap = Object.fromEntries(allTreatments.map((t) => [t.treatment_id, t]));

    const history = visits.map((v) => ({
      ...v,
      treatments: (v.appt_trts || []).map((at) => {
        const meta = trtMap[at.treatment_id] || {};
        return {
          treatment_code: meta.treatment_code,
          treatment_name: meta.treatment_name,
          category: meta.category,
          quantity: at.quantity,
          unit_price_charged: at.unit_price_charged,
        };
      }),
    }));

    res.json({
      patient: { ...patient, age: calcAge(patient.date_of_birth) },
      history,
    });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
