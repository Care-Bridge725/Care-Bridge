// Developer B - real database-backed dashboards (M10).
import Appointment from '../models/Appointment.js';
import DoctorProfile from '../models/DoctorProfile.js';
import MedicalRecord from '../models/MedicalRecord.js';
import Prescription from '../models/Prescription.js';
import { asyncHandler } from '../middleware/asyncHandler.js';
import { AppError } from '../utils/AppError.js';
import { sendSuccess } from '../utils/apiResponse.js';
import { ACTIVE_APPOINTMENT_STATUSES, APPOINTMENT_STATUS } from '../utils/constants.js';
import { datePlusDaysISO, firstOfMonthISOString, todayISOString } from '../utils/timeUtils.js';

export const patient = asyncHandler(async (req, res) => {
  const patientId = req.user._id;
  const today = todayISOString();
  const followUpWindowEnd = datePlusDaysISO(14);

  const [upcoming, completedCount, cancelledCount, recordsCount, prescriptionCount, latestPrescription, followUpReminders] =
    await Promise.all([
      Appointment.find({
        patient: patientId,
        status: { $in: ACTIVE_APPOINTMENT_STATUSES },
        date: { $gte: today },
      })
        .sort({ date: 1, startTime: 1 })
        .limit(3)
        .populate({ path: 'doctor', populate: [{ path: 'user', select: 'name' }] }),
      Appointment.countDocuments({ patient: patientId, status: APPOINTMENT_STATUS.COMPLETED }),
      Appointment.countDocuments({ patient: patientId, status: APPOINTMENT_STATUS.CANCELLED }),
      MedicalRecord.countDocuments({ patient: patientId }),
      Prescription.countDocuments({ patient: patientId }),
      Prescription.findOne({ patient: patientId })
        .sort({ createdAt: -1 })
        .populate({ path: 'doctor', populate: [{ path: 'user', select: 'name' }] }),
      Prescription.find({
        patient: patientId,
        followUpDate: { $gte: today, $lte: followUpWindowEnd },
      })
        .sort({ followUpDate: 1, createdAt: 1 })
        .limit(5)
        .populate({
          path: 'doctor',
          populate: [
            { path: 'user', select: 'name' },
            { path: 'specialization', select: 'name' },
          ],
        })
        .populate('appointment', 'date startTime reason'),
    ]);

  return sendSuccess(res, {
    upcomingAppointments: upcoming,
    completedCount,
    cancelledCount,
    recordsCount,
    prescriptionCount,
    latestPrescription,
    followUpReminders,
  });
});

export const doctor = asyncHandler(async (req, res) => {
  const profile = await DoctorProfile.findOne({ user: req.user._id });

  if (!profile) {
    return sendSuccess(res, {
      todayAppointments: [],
      todayCount: 0,
      upcomingCount: 0,
      completedThisMonth: 0,
      uniquePatients: 0,
      averageRating: 0,
      estimatedEarnings: 0,
      verificationStatus: 'Pending',
      hasProfile: false,
      followUpReminders: [],
    });
  }

  const today = todayISOString();
  const followUpWindowEnd = datePlusDaysISO(14);
  const monthStart = firstOfMonthISOString();
  const allCompletedFilter = {
    doctor: profile._id,
    status: APPOINTMENT_STATUS.COMPLETED,
  };
  const completedThisMonthFilter = {
    ...allCompletedFilter,
    date: { $gte: monthStart },
  };

  const [todayAppointments, upcomingCount, completedThisMonth, patients, earnings, followUpReminders] = await Promise.all([
    Appointment.find({ doctor: profile._id, date: today })
      .sort({ startTime: 1 })
      .populate('patient', 'name phone'),
    Appointment.countDocuments({
      doctor: profile._id,
      status: { $in: ACTIVE_APPOINTMENT_STATUSES },
      date: { $gte: today },
    }),
    Appointment.countDocuments(completedThisMonthFilter),
    Appointment.distinct('patient', allCompletedFilter),
    Appointment.aggregate([
      { $match: completedThisMonthFilter },
      { $group: { _id: null, total: { $sum: '$fee' } } },
    ]),
    Prescription.find({
      doctor: profile._id,
      followUpDate: { $gte: today, $lte: followUpWindowEnd },
    })
      .sort({ followUpDate: 1, createdAt: 1 })
      .limit(5)
      .populate('patient', 'name phone')
      .populate('appointment', 'date startTime reason'),
  ]);

  return sendSuccess(res, {
    todayAppointments,
    todayCount: todayAppointments.length,
    upcomingCount,
    completedThisMonth,
    uniquePatients: patients.length,
    averageRating: profile.ratingAverage,
    estimatedEarnings: earnings[0]?.total || 0,
    verificationStatus: profile.verificationStatus,
    hasProfile: true,
    followUpReminders,
  });
});
