// Developer B
import mongoose from 'mongoose';

const appointmentSchema = new mongoose.Schema(
  {
    patient: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    doctor: { type: mongoose.Schema.Types.ObjectId, ref: 'DoctorProfile', required: true },
    date: { type: String, required: true },
    startTime: { type: String, required: true },
    endTime: { type: String, required: true },
    reason: String,
    status: {
      type: String,
      enum: ['Booked', 'Confirmed', 'Completed', 'Cancelled', 'NoShow'],
      default: 'Booked',
    },
    fee: { type: Number, required: true },
    cancelledBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    cancelReason: String,
    sharedRecords: [{ type: mongoose.Schema.Types.ObjectId, ref: 'MedicalRecord' }],
  },
  { timestamps: true },
);

// BR1/BR2 race-condition guard: only one active (Booked/Confirmed) appointment per
// doctor slot and per patient slot. Cancelled/Completed/NoShow do not block rebooking.
appointmentSchema.index(
  { doctor: 1, date: 1, startTime: 1 },
  {
    unique: true,
    name: 'uniq_active_doctor_slot',
    partialFilterExpression: { status: { $in: ['Booked', 'Confirmed'] } },
  },
);
appointmentSchema.index(
  { patient: 1, date: 1, startTime: 1 },
  {
    unique: true,
    name: 'uniq_active_patient_slot',
    partialFilterExpression: { status: { $in: ['Booked', 'Confirmed'] } },
  },
);

export default mongoose.model('Appointment', appointmentSchema);