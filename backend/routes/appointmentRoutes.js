const express = require('express');
const Appointment = require('../models/Appointment');
const Doctor = require('../models/Doctor');
const authGuard = require('../middleware/authGuard');
const authorize = require('../middleware/authorize');
const validateAppointment = require('../middleware/validateAppointment');
const appointmentEvents = require('../events/appointmentEvents');

const router = express.Router();
const STATUS_FLOW = ['booked', 'checked-in', 'in-consultation', 'completed'];

router.post('/', authGuard, authorize('patient'), validateAppointment, async (req, res, next) => {
  try {
    const { doctorId, timeSlot, visitType } = req.body;
    const date = req.normalizedDate;

    const doctor = await Doctor.findById(doctorId);
    if (!doctor || !doctor.isAvailable) {
      return res.status(400).json({
        success: false,
        message: !doctor ? 'Doctor not found' : 'Doctor is currently unavailable',
      });
    }

    // ponytail: non-atomic check+insert can race under concurrency; add a unique partial index in prod.
    const clash = await Appointment.findOne({
      doctorId,
      date,
      timeSlot,
      status: { $ne: 'cancelled' },
    });
    if (clash) {
      return res.status(409).json({
        success: false,
        message: 'Slot already taken for this doctor, date, and time',
      });
    }

    const fee =
      visitType === 'video'
        ? Math.round(doctor.consultationFee * 0.8)
        : doctor.consultationFee;

    const appointmentNo = `MS${Date.now()}${Math.floor(100 + Math.random() * 900)}`;

    const appointment = await Appointment.create({
      appointmentNo,
      patientId: req.user.id,
      doctorId,
      date,
      timeSlot,
      visitType,
      fee,
      status: 'booked',
    });

    appointmentEvents.emit('appointment-booked', {
      appointmentNo: appointment.appointmentNo,
      doctorName: doctor.name,
      date: appointment.date,
      timeSlot: appointment.timeSlot,
    });

    res.status(201).json({ success: true, appointment });
  } catch (err) {
    next(err);
  }
});

router.get('/my', authGuard, authorize('patient'), async (req, res, next) => {
  try {
    const appointments = await Appointment.find({ patientId: req.user.id })
      .sort({ date: -1, createdAt: -1 })
      .populate('doctorId', 'name specialization');

    res.status(200).json({ success: true, appointments });
  } catch (err) {
    next(err);
  }
});

router.patch('/:id/cancel', authGuard, async (req, res, next) => {
  try {
    const appointment = await Appointment.findById(req.params.id);
    if (!appointment) {
      return res.status(404).json({ success: false, message: 'Appointment not found' });
    }

    if (appointment.patientId.toString() !== req.user.id) {
      return res
        .status(403)
        .json({ success: false, message: 'Forbidden: you can only cancel your own appointment' });
    }

    if (appointment.status !== 'booked') {
      return res
        .status(400)
        .json({ success: false, message: 'Only booked appointments can be cancelled' });
    }

    appointment.status = 'cancelled';
    await appointment.save();
    await appointment.populate('doctorId', 'name specialization');

    res.status(200).json({ success: true, appointment });
  } catch (err) {
    next(err);
  }
});

router.patch('/:id/status', authGuard, authorize('doctor'), async (req, res, next) => {
  try {
    const appointment = await Appointment.findById(req.params.id);
    if (!appointment) {
      return res.status(404).json({ success: false, message: 'Appointment not found' });
    }

    const currentIdx = STATUS_FLOW.indexOf(appointment.status);
    if (currentIdx === -1 || currentIdx === STATUS_FLOW.length - 1) {
      return res.status(400).json({
        success: false,
        message: `Cannot change status from '${appointment.status}'`,
      });
    }

    const nextStatus = STATUS_FLOW[currentIdx + 1];
    if (req.body && req.body.status !== undefined && req.body.status !== nextStatus) {
      return res.status(400).json({
        success: false,
        message: `Invalid transition: '${appointment.status}' must move to '${nextStatus}'`,
      });
    }

    appointment.status = nextStatus;
    await appointment.save();

    res.status(200).json({ success: true, appointment });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
