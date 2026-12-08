const mongoose = require('mongoose');
const { ALLOWED_SLOTS } = require('../models/Appointment');

const ALLOWED_VISIT_TYPES = ['in-person', 'video'];

module.exports = function validateAppointment(req, res, next) {
  const { doctorId, date, timeSlot, visitType } = req.body || {};

  if (!doctorId || !mongoose.isValidObjectId(doctorId)) {
    return res.status(400).json({ success: false, message: 'Valid doctorId is required' });
  }

  const parsedDate = new Date(date);
  if (!date || Number.isNaN(parsedDate.getTime())) {
    return res.status(400).json({ success: false, message: 'Valid date is required' });
  }

  const inputDayUtc = Date.UTC(
    parsedDate.getUTCFullYear(),
    parsedDate.getUTCMonth(),
    parsedDate.getUTCDate()
  );
  const now = new Date();
  const todayUtc = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
  if (inputDayUtc < todayUtc) {
    return res.status(400).json({ success: false, message: 'Appointment date cannot be in the past' });
  }

  if (!ALLOWED_SLOTS.includes(timeSlot)) {
    return res.status(400).json({
      success: false,
      message: `timeSlot must be one of: ${ALLOWED_SLOTS.join(', ')}`,
    });
  }

  if (!ALLOWED_VISIT_TYPES.includes(visitType)) {
    return res.status(400).json({
      success: false,
      message: "visitType must be 'in-person' or 'video'",
    });
  }

  req.normalizedDate = new Date(inputDayUtc);
  next();
};
