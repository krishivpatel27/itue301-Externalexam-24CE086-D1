const STATUS_COLORS = {
  booked: '#2563eb',
  'checked-in': '#0d9488',
  'in-consultation': '#ea580c',
  completed: '#16a34a',
  cancelled: '#6b7280',
};

function formatDate(dateValue) {
  const d = new Date(dateValue);
  if (Number.isNaN(d.getTime())) return String(dateValue);
  const dd = String(d.getUTCDate()).padStart(2, '0');
  const mm = String(d.getUTCMonth() + 1).padStart(2, '0');
  const yyyy = d.getUTCFullYear();
  return `${dd}/${mm}/${yyyy}`;
}

export default function AppointmentCard({
  appointmentNo,
  doctorName,
  date,
  timeSlot,
  visitType,
  status,
  fee,
  onCancel,
}) {
  return (
    <div
      className="card appt-card"
      style={{ borderLeftColor: STATUS_COLORS[status] || '#6b7280' }}
    >
      <div className="appt-header">
        <strong className="appt-no-label">#{appointmentNo}</strong>
        <div className="badges">
          {visitType === 'video' && <span className="video-tag">VIDEO</span>}
          <span
            className="pill"
            style={{ backgroundColor: STATUS_COLORS[status] || '#6b7280' }}
          >
            {status}
          </span>
        </div>
      </div>

      <p className="appt-doctor">
        <strong>Doctor:</strong> {doctorName}
      </p>

      <div className="meta-grid">
        <div className="meta-item">
          <span className="meta-label">Date:</span>
          <span className="meta-value">{formatDate(date)}</span>
        </div>
        <div className="meta-item">
          <span className="meta-label">Slot:</span>
          <span className="meta-value">{timeSlot}</span>
        </div>
        <div className="meta-item">
          <span className="meta-label">Visit Type:</span>
          <span className="meta-value">{visitType}</span>
        </div>
        <div className="meta-item">
          <span className="meta-label">Fee:</span>
          <span className="meta-value appt-fee">₹{fee}</span>
        </div>
      </div>

      {status === 'booked' && (
        <button
          type="button"
          className="btn-cancel"
          onClick={() => onCancel && onCancel(appointmentNo)}
        >
          Cancel
        </button>
      )}
    </div>
  );
}
