const appointmentEvents = require('../events/appointmentEvents');

// ponytail: in-process listener loses pending reminders on crash; move to a durable job queue at scale.
appointmentEvents.on('appointment-booked', ({ appointmentNo, doctorName, date, timeSlot }) => {
  try {
    const day = new Date(date).toISOString().slice(0, 10);
    console.log(
      `[REMINDER] start ${new Date().toISOString()} | ${appointmentNo} | ${doctorName} | ${day} ${timeSlot}`
    );

    setTimeout(() => {
      try {
        console.log(
          `[REMINDER] done ${new Date().toISOString()} | SMS sent for ${appointmentNo}`
        );
      } catch (err) {
        console.error('[REMINDER] error in delayed task:', err.message);
      }
    }, 2000);
  } catch (err) {
    console.error('[REMINDER] listener error:', err.message);
  }
});
