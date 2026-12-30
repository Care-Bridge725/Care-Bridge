// Developer A - User Profile & Avatar Uploads (Module 2)
import bcrypt from 'bcryptjs';
import User from '../models/User.js';
import DoctorProfile from '../models/DoctorProfile.js';
import Availability from '../models/Availability.js';
import MedicalRecord from '../models/MedicalRecord.js';
import Review from '../models/Review.js';
import Appointment from '../models/Appointment.js';
import { asyncHandler } from '../middleware/asyncHandler.js';
import { AppError } from '../utils/AppError.js';
import { sendSuccess } from '../utils/apiResponse.js';
import { ACTIVE_APPOINTMENT_STATUSES, APPOINTMENT_STATUS, ROLES } from '../utils/constants.js';
import { deleteFile, uploadFile } from '../services/cloudinaryService.js';
import { recalculateDoctorRating } from '../services/ratingService.js';

export const updateProfile = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id);
  if (!user) throw new AppError('User not found', 404);

  const { name, phone, dateOfBirth, gender, bloodGroup, allergies, emergencyContact } = req.body;

  if (name !== undefined) user.name = name.trim();
  if (phone !== undefined) user.phone = phone.trim();

  if (user.role === ROLES.PATIENT) {
    if (dateOfBirth !== undefined) user.dateOfBirth = dateOfBirth || undefined;
    if (gender !== undefined) user.gender = gender;
    if (bloodGroup !== undefined) user.bloodGroup = bloodGroup;
    if (allergies !== undefined) user.allergies = allergies.trim();
    if (emergencyContact !== undefined) {
      user.emergencyContact = {
        name: emergencyContact?.name?.trim() || '',
        phone: emergencyContact?.phone?.trim() || '',
      };
    }
  }

  await user.save();
  const safeUser = await User.findById(user._id).select('-password');
  return sendSuccess(res, { user: safeUser }, 'Profile updated');
});

export const updateAvatar = asyncHandler(async (req, res) => {
  if (!req.file) throw new AppError('Please attach an image file', 400);

  const user = await User.findById(req.user._id);
  if (!user) throw new AppError('User not found', 404);

  const previousPublicId = user.avatar?.publicId;
  const uploaded = await uploadFile(req.file.buffer, {
    folder: 'carebridge/avatars',
    resourceType: 'image',
  });

  user.avatar = { url: uploaded.url, publicId: uploaded.publicId };
  await user.save();

  if (previousPublicId) {
    await deleteFile(previousPublicId, 'image');
  }

  const safeUser = await User.findById(user._id).select('-password');
  return sendSuccess(res, { user: safeUser }, 'Profile photo updated');
});

export const deleteAvatar = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id);
  if (!user) throw new AppError('User not found', 404);

  if (user.avatar?.publicId) {
    await deleteFile(user.avatar.publicId, 'image');
  }

  user.avatar = { url: '', publicId: '' };
  await user.save();

  const safeUser = await User.findById(user._id).select('-password');
  return sendSuccess(res, { user: safeUser }, 'Profile photo removed');
});

export const deleteMe = asyncHandler(async (req, res) => {
  const { password } = req.body || {};
  if (!password) {
    throw new AppError('Password is required to delete your account', 400);
  }

  const user = await User.findById(req.user._id).select('+password');
  if (!user) throw new AppError('User not found', 404);

  if ([ROLES.ADMIN, ROLES.SUPERADMIN].includes(user.role)) {
    throw new AppError('Admin accounts cannot be deleted from this page. Contact a super admin.', 403);
  }

  const isMatch = await bcrypt.compare(password, user.password);
  if (!isMatch) {
    throw new AppError('Password is incorrect', 401);
  }

  // Clean up avatar
  if (user.avatar?.publicId) {
    await deleteFile(user.avatar.publicId, 'image');
  }

  if (user.role === ROLES.DOCTOR) {
    const doctorProfile = await DoctorProfile.findOne({ user: user._id });
    if (doctorProfile) {
      // Cancel still-active bookings so patients and shared-record locks are not left dangling.
      await Appointment.updateMany(
        { doctor: doctorProfile._id, status: { $in: ACTIVE_APPOINTMENT_STATUSES } },
        {
          $set: {
            status: APPOINTMENT_STATUS.CANCELLED,
            cancelledBy: user._id,
            cancelReason: 'Doctor account deleted',
          },
        },
      );
      if (doctorProfile.license?.publicId) {
        await deleteFile(doctorProfile.license.publicId, doctorProfile.license.resourceType || 'raw');
      }
      await Availability.deleteMany({ doctor: doctorProfile._id });
      await DoctorProfile.deleteOne({ _id: doctorProfile._id });
    }
  }

  if (user.role === ROLES.PATIENT) {
    await Appointment.updateMany(
      { patient: user._id, status: { $in: ACTIVE_APPOINTMENT_STATUSES } },
      {
        $set: {
          status: APPOINTMENT_STATUS.CANCELLED,
          cancelledBy: user._id,
          cancelReason: 'Patient account deleted',
        },
      },
    );
    const records = await MedicalRecord.find({ patient: user._id }).select('file');
    for (const record of records) {
      if (record.file?.publicId) {
        await deleteFile(record.file.publicId, record.file.resourceType || 'image');
      }
    }
    await MedicalRecord.deleteMany({ patient: user._id });
    const reviewedDoctorIds = await Review.distinct('doctor', { patient: user._id });
    await Review.deleteMany({ patient: user._id });
    await Promise.all(reviewedDoctorIds.map((doctorId) => recalculateDoctorRating(doctorId)));
  }

  await User.deleteOne({ _id: user._id });

  return sendSuccess(res, null, 'Your account has been deleted');
});
