const express = require('express');
const router = express.Router();
const { getDB, getNextSequence } = require('../db');

function timeToMinutes(t) {
  const [hh, mm] = String(t).split(':').map(Number);
  return hh * 60 + (mm || 0);
}

// GET /api/appointments - List appointments with status, department, doctor, search filters
router.get('/', async (req, res, next) => {
  try {
    const db = await getDB();
    const status = (req.query.status || '').trim();
    const departmentId = Number(req.query.department_id || 0);
    const doctorId = Number(req.query.doctor_id || 0);
    const search = (req.query.search || '').trim();
    const limit = Math.min(Number(req.query.limit || 60), 200);
    const offset = Math.max(Number(req.query.offset || 0), 0);

    const preMatch = {};
    if (status && status !== 'All') preMatch.status = status;
    if (doctorId > 0) preMatch.doctor_id = doctorId;

    const pipeline = [
      { $match: preMatch },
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
          from: 'billing',
          localField: 'appointment_id',
          foreignField: 'appointment_id',
          as: 'bill',
        },
      },
      { $unwind: { path: '$bill', preserveNullAndEmptyArrays: true } },
    ];

    const postMatch = {};
    if (departmentId > 0) postMatch['dept.department_id'] = departmentId;
    if (search) {
      const regex = new RegExp(search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      postMatch.$or = [
        { 'pat.full_name': regex },
        { 'pat.mrn': regex },
        { 'doc.full_name': regex },
        { chief_complaint: regex },
      ];
    }
    if (Object.keys(postMatch).length > 0) {
      pipeline.push({ $match: postMatch });
    }

    pipeline.push({
      $facet: {
        totalCount: [{ $count: 'count' }],
        rows: [
          { $sort: { appointment_date: -1, slot_time: -1 } },
          { $skip: offset },
          { $limit: limit },
          {
            $project: {
              _id: 0,
              appointment_id: 1,
              patient_id: 1,
              mrn: '$pat.mrn',
              patient_name: '$pat.full_name',
              doctor_id: 1,
              doctor_name: '$doc.full_name',
              department_id: '$dept.department_id',
              dept_name: '$dept.dept_name',
              room_id: 1,
              room_number: '$room.room_number',
              appointment_date: 1,
              slot_time: { $substrBytes: ['$slot_time', 0, 5] },
              duration_minutes: 1,
              status: 1,
              visit_type: 1,
              chief_complaint: 1,
              bill_id: '$bill.bill_id',
              total_amount: '$bill.total_amount',
              payment_status: '$bill.payment_status',
            },
          },
        ],
      },
    });

    const [result] = await db.collection('appointments').aggregate(pipeline).toArray();
    const total = result.totalCount[0]?.count || 0;

    res.json({
      appointments: result.rows,
      total,
    });
  } catch (err) {
    next(err);
  }
});

// POST /api/appointments - Book appointment with overlap validation
router.post('/', async (req, res, next) => {
  try {
    const db = await getDB();
    const {
      patient_id,
      patient_name,
      patient_phone,
      patient_gender,
      patient_city,
      doctor_id,
      room_id,
      appointment_date,
      slot_time,
      duration_minutes = 30,
      visit_type = 'New',
      chief_complaint,
    } = req.body;

    if ((!patient_id && !String(patient_name || '').trim()) || !doctor_id || !appointment_date || !slot_time || !chief_complaint) {
      return res.status(400).json({
        error: 'Patient (select existing or enter a new name), doctor, date, slot time, and chief complaint are required.',
      });
    }

    const dId = Number(doctor_id);
    const dur = Number(duration_minutes || 30);
    const normalizedTime = slot_time.length === 5 ? `${slot_time}:00` : slot_time;

    const doctor = await db.collection('doctors').findOne({ doctor_id: dId });
    if (!doctor) {
      return res.status(409).json({ error: 'Invalid doctor_id: Doctor record does not exist.' });
    }
    if (!doctor.is_active) {
      return res.status(409).json({ error: 'Doctor is currently inactive and cannot accept new bookings.' });
    }

    // Check overlapping non-cancelled appointments for same doctor & date BEFORE creating new patient
    const sameDayAppts = await db
      .collection('appointments')
      .find({
        doctor_id: dId,
        appointment_date,
        status: { $ne: 'Cancelled' },
      })
      .toArray();

    const newStart = timeToMinutes(normalizedTime);
    const newEnd = newStart + dur;

    const conflict = sameDayAppts.find((a) => {
      const exStart = timeToMinutes(a.slot_time);
      const exEnd = exStart + (a.duration_minutes || 30);
      return newStart < exEnd && newEnd > exStart;
    });

    if (conflict) {
      return res.status(409).json({
        error: `Double-booking blocked: ${doctor.full_name} already has an overlapping appointment on ${appointment_date} at ${normalizedTime.slice(
          0,
          5
        )}.`,
        source: 'Overlap Guard',
      });
    }

    let patient = null;
    if (String(patient_name || '').trim() && !patient_id) {
      const newPatId = await getNextSequence('patients');
      const mrn = `CL-2026-${String(newPatId).padStart(4, '0')}`;
      const cleanName = String(patient_name).trim();
      patient = {
        patient_id: newPatId,
        mrn,
        full_name: cleanName,
        date_of_birth: '1995-01-01',
        gender: ['Male', 'Female', 'Other'].includes(patient_gender) ? patient_gender : 'Other',
        blood_group: 'O+',
        phone: String(patient_phone || '').trim() || `+91-90${String(10000000 + newPatId).slice(-8)}`,
        email: `${cleanName.toLowerCase().replace(/[^a-z0-9]+/g, '.')}.${newPatId}@mail.in`,
        city: String(patient_city || '').trim() || 'Bengaluru',
        emergency_contact: 'Not provided',
        registered_at: new Date(),
      };
      await db.collection('patients').insertOne(patient);
    } else {
      patient = await db.collection('patients').findOne({ patient_id: Number(patient_id) });
    }

    if (!patient) {
      return res.status(409).json({ error: 'Invalid patient_id: Patient record does not exist.' });
    }
    const pId = patient.patient_id;

    const newId = await getNextSequence('appointments');
    const dept = await db.collection('departments').findOne({ department_id: doctor.department_id });

    const doc = {
      appointment_id: newId,
      patient_id: pId,
      doctor_id: dId,
      room_id: room_id ? Number(room_id) : null,
      appointment_date,
      slot_time: normalizedTime,
      duration_minutes: dur,
      status: 'Scheduled',
      visit_type,
      chief_complaint: chief_complaint.trim(),
      created_at: new Date(),
    };

    await db.collection('appointments').insertOne(doc);

    res.status(201).json({
      message: 'Appointment booked successfully.',
      appointment: {
        ...doc,
        patient_name: patient.full_name,
        doctor_name: doctor.full_name,
        dept_name: dept?.dept_name || '',
      },
    });
  } catch (err) {
    next(err);
  }
});

// PATCH /api/appointments/:id/status - Update status & auto-generate billing on Completed
router.patch('/:id/status', async (req, res, next) => {
  try {
    const db = await getDB();
    const appointmentId = Number(req.params.id);
    const { status } = req.body;
    const allowed = ['Scheduled', 'Completed', 'Cancelled', 'No-Show'];

    if (!Number.isInteger(appointmentId) || appointmentId <= 0) {
      return res.status(400).json({ error: 'Invalid appointment ID' });
    }
    if (!allowed.includes(status)) {
      return res.status(400).json({ error: `Status must be one of: ${allowed.join(', ')}` });
    }

    const existing = await db.collection('appointments').findOne({ appointment_id: appointmentId });
    if (!existing) {
      return res.status(404).json({ error: 'Appointment not found' });
    }

    await db
      .collection('appointments')
      .updateOne({ appointment_id: appointmentId }, { $set: { status, updated_at: new Date() } });

    let bill = await db.collection('billing').findOne({ appointment_id: appointmentId });

    if (status === 'Completed' && existing.status !== 'Completed' && !bill) {
      const doctor = await db.collection('doctors').findOne({ doctor_id: existing.doctor_id });
      const trts = await db.collection('appointment_treatments').find({ appointment_id: appointmentId }).toArray();
      const treatTotal = trts.reduce((acc, t) => acc + t.quantity * t.unit_price_charged, 0);
      const consultFee = doctor?.consultation_fee || 0;
      const taxAmount = Number(((consultFee + treatTotal) * 0.05).toFixed(2));
      const totalAmount = Number((consultFee + treatTotal + taxAmount).toFixed(2));
      const newBillId = await getNextSequence('billing');

      bill = {
        bill_id: newBillId,
        appointment_id: appointmentId,
        consultation_fee: consultFee,
        treatment_total: treatTotal,
        discount_amount: 0,
        tax_amount: taxAmount,
        total_amount: totalAmount,
        payment_status: 'Pending',
        payment_method: 'Pending',
        billed_at: new Date(),
        paid_at: null,
      };
      await db.collection('billing').insertOne(bill);
    }

    res.json({
      message:
        status === 'Completed'
          ? 'Appointment marked Completed (auto-billing executed).'
          : `Appointment status updated to ${status}.`,
      appointment: {
        appointment_id: appointmentId,
        status,
        bill_id: bill?.bill_id || null,
        total_amount: bill?.total_amount ?? null,
        payment_status: bill?.payment_status || null,
      },
    });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
