// Shared seed script - Dev A data (admin, specializations, doctors, availability)
// and Dev B data (patients, appointments, records, prescriptions, reviews).
// Fictional data only. Run: npm run seed -- --fresh
import 'dotenv/config';
import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';
import { connectDB } from './config/db.js';
import User from './models/User.js';
import Specialization from './models/Specialization.js';
import DoctorProfile from './models/DoctorProfile.js';
import Availability from './models/Availability.js';
import Appointment from './models/Appointment.js';
import Prescription from './models/Prescription.js';
import MedicalRecord from './models/MedicalRecord.js';
import Review from './models/Review.js';
import {
  APPOINTMENT_STATUS,
  ROLES,
  VERIFICATION_STATUS,
} from './utils/constants.js';
import { recalculateDoctorRating } from './services/ratingService.js';

const hash = (plain) => bcrypt.hashSync(plain, 10);

const avatar = (seed, style = 'avataaars') =>
  `https://api.dicebear.com/9.x/${style}/svg?seed=${encodeURIComponent(seed)}&backgroundColor=b6e3f4,c0aede,d1d4f9,ffd5dc,ffdfbf`;

const toISODate = (date) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;

const dateAt = (offsetDays) => {
  const date = new Date();
  date.setDate(date.getDate() + offsetDays);
  return toISODate(date);
};

// Keep seeded appointments inside the doctors' Monday-Friday schedules.
const workingDateAt = (offsetDays) => {
  const date = new Date();
  date.setHours(0, 0, 0, 0);
  date.setDate(date.getDate() + offsetDays);
  const step = offsetDays >= 0 ? 1 : -1;
  while (date.getDay() === 0 || date.getDay() === 6) date.setDate(date.getDate() + step);
  return toISODate(date);
};

const weeklySchedule = [1, 2, 3, 4, 5].map((day) => ({
  day,
  isWorking: true,
  startTime: '09:00',
  endTime: '13:00',
}));

const seed = async () => {
  await connectDB();

  const fresh = process.argv.includes('--fresh');
  if (fresh) await mongoose.connection.dropDatabase();

  const alreadySeeded = await User.findOne({ email: 'admin@carebridge.com' });
  if (alreadySeeded && !fresh) {
    console.log('Seed data already exists. Use `npm run seed -- --fresh` to recreate it.');
    await mongoose.disconnect();
    return;
  }

  // ---------- Developer A part: admin, specializations, doctors, availability ----------
  await User.create({
    name: 'Platform Admin',
    email: 'admin@carebridge.com',
    password: hash('Admin@123'),
    role: ROLES.ADMIN,
    phone: '9000000099',
    avatar: { url: avatar('Platform Admin', 'initials'), publicId: '' },
  });

  const specializationNames = [
    'General Physician',
    'Cardiologist',
    'Dentist',
    'Dermatologist',
    'Pediatrician',
    'Orthopedist',
  ];
  const specializations = await Specialization.insertMany(
    specializationNames.map((name) => ({ name, description: `${name} specialty` })),
  );

  const doctorSeeds = [
    { name: 'Dr. Arjun Mehta', email: 'doctor1@carebridge.com', spec: 0, fee: 500, exp: 8, city: 'Delhi', gender: 'Male' },
    { name: 'Dr. Neha Sharma', email: 'doctor2@carebridge.com', spec: 1, fee: 800, exp: 12, city: 'Mumbai', gender: 'Female' },
    { name: 'Dr. Rohan Verma', email: 'doctor3@carebridge.com', spec: 2, fee: 350, exp: 6, city: 'Pune', gender: 'Male' },
    { name: 'Dr. Kavita Iyer', email: 'doctor4@carebridge.com', spec: 3, fee: 600, exp: 9, city: 'Bengaluru', gender: 'Female' },
    { name: 'Dr. Sameer Khan', email: 'doctor5@carebridge.com', spec: 4, fee: 450, exp: 7, city: 'Chennai', gender: 'Male' },
    { name: 'Dr. Priya Nair', email: 'doctor6@carebridge.com', spec: 5, fee: 550, exp: 10, city: 'Kochi', gender: 'Female' },
  ];

  const doctors = [];
  for (const [index, item] of doctorSeeds.entries()) {
    const user = await User.create({
      name: item.name,
      email: item.email,
      password: hash('Doctor@123'),
      role: ROLES.DOCTOR,
      phone: `900000000${index + 1}`,
      gender: item.gender,
      avatar: { url: avatar(item.email, 'lorelei'), publicId: '' },
    });
    const profile = await DoctorProfile.create({
      user: user._id,
      specialization: specializations[item.spec]._id,
      qualification: 'MBBS, MD',
      experienceYears: item.exp,
      fee: item.fee,
      clinicName: `${item.name.replace('Dr. ', '')} Clinic`,
      city: item.city,
      bio: `${item.name} is a fictional doctor created for this educational project.`,
      languages: ['English', 'Hindi'],
      license: {
        url: `https://example.com/licenses/${index + 1}`,
        publicId: `seed/licenses/${index + 1}`,
      },
      verificationStatus: VERIFICATION_STATUS.APPROVED,
    });
    await Availability.create({
      doctor: profile._id,
      slotDuration: 30,
      weeklySchedule,
      leaves: [],
    });
    doctors.push(profile);
  }

  for (const [index, item] of [
    { name: 'Dr. Pending One', email: 'pending1@carebridge.com', spec: 5, gender: 'Male' },
    { name: 'Dr. Pending Two', email: 'pending2@carebridge.com', spec: 0, gender: 'Female' },
  ].entries()) {
    const user = await User.create({
      name: item.name,
      email: item.email,
      password: hash('Doctor@123'),
      role: ROLES.DOCTOR,
      phone: `910000000${index + 1}`,
      gender: item.gender,
      avatar: { url: avatar(item.email, 'lorelei'), publicId: '' },
    });
    await DoctorProfile.create({
      user: user._id,
      specialization: specializations[item.spec]._id,
      qualification: 'MBBS',
      experienceYears: 3,
      fee: 300,
      clinicName: `${item.name.replace('Dr. ', '')} Clinic`,
      city: 'Hyderabad',
      bio: 'Fictional pending doctor awaiting admin verification.',
      languages: ['English'],
      license: {
        url: `https://example.com/licenses/pending-${index + 1}`,
        publicId: `seed/licenses/pending-${index + 1}`,
      },
      verificationStatus: VERIFICATION_STATUS.PENDING,
    });
  }

  // ---------- Developer B part: patients, records, appointments, outcomes ----------
  const patientSeeds = [
    { name: 'Meera Patel', email: 'patient1@carebridge.com', bloodGroup: 'O+', allergies: 'None', gender: 'Female', dob: '1995-05-12' },
    { name: 'Rahul Singh', email: 'patient2@carebridge.com', bloodGroup: 'B+', allergies: 'Penicillin', gender: 'Male', dob: '1992-11-03' },
    { name: 'Anita Rao', email: 'patient3@carebridge.com', bloodGroup: 'A+', allergies: 'None', gender: 'Female', dob: '1998-02-20' },
    { name: 'Vikram Joshi', email: 'patient4@carebridge.com', bloodGroup: 'AB+', allergies: 'Peanuts', gender: 'Male', dob: '1990-08-14' },
    { name: 'Sara Khan', email: 'patient5@carebridge.com', bloodGroup: 'O-', allergies: 'Dust', gender: 'Female', dob: '1997-01-30' },
  ];
  const patients = [];
  for (const [index, item] of patientSeeds.entries()) {
    patients.push(
      await User.create({
        name: item.name,
        email: item.email,
        password: hash('Patient@123'),
        role: ROLES.PATIENT,
        phone: `980000000${index + 1}`,
        dateOfBirth: new Date(item.dob),
        gender: item.gender,
        bloodGroup: item.bloodGroup,
        allergies: item.allergies,
        emergencyContact: { name: 'Family Contact', phone: `970000000${index + 1}` },
        avatar: { url: avatar(item.email, 'adventurer'), publicId: '' },
      }),
    );
  }

  const records = await MedicalRecord.insertMany([
    {
      patient: patients[0]._id,
      title: 'Complete Blood Count',
      type: 'Lab Report',
      recordDate: dateAt(-10),
      file: { url: 'https://placehold.co/800x600/e8f5e9/1b5e20?text=CBC+Report', publicId: 'seed/records/cbc', resourceType: 'image' },
    },
    {
      patient: patients[0]._id,
      title: 'Chest X-Ray',
      type: 'X-Ray',
      recordDate: dateAt(-5),
      file: { url: 'https://placehold.co/800x600/e3f2fd/0d47a1?text=Chest+X-Ray', publicId: 'seed/records/xray', resourceType: 'image' },
    },
    {
      patient: patients[1]._id,
      title: 'Blood Pressure Log',
      type: 'Other',
      recordDate: dateAt(-2),
      file: { url: 'https://placehold.co/800x600/fff3e0/e65100?text=BP+Log', publicId: 'seed/records/bp', resourceType: 'image' },
    },
    {
      patient: patients[2]._id,
      title: 'Skin Allergy Test',
      type: 'Lab Report',
      recordDate: dateAt(-7),
      file: { url: 'https://placehold.co/800x600/fce4ec/880e4f?text=Allergy+Test', publicId: 'seed/records/allergy', resourceType: 'image' },
    },
    {
      patient: patients[3]._id,
      title: 'Knee MRI Scan',
      type: 'Scan',
      recordDate: dateAt(-14),
      file: { url: 'https://placehold.co/800x600/ede7f6/4527a0?text=Knee+MRI', publicId: 'seed/records/mri', resourceType: 'image' },
    },
  ]);

  const today = new Date();
  const todayAppointment =
    today.getDay() === 0 || today.getDay() === 6
      ? []
      : [
          {
            patient: patients[1]._id,
            doctor: doctors[0]._id,
            date: toISODate(today),
            startTime: '09:00',
            endTime: '09:30',
            reason: 'Today demo appointment',
            status: APPOINTMENT_STATUS.CONFIRMED,
            fee: doctors[0].fee,
          },
        ];

  const appointments = await Appointment.insertMany([
    {
      patient: patients[0]._id,
      doctor: doctors[0]._id,
      date: workingDateAt(1),
      startTime: '10:00',
      endTime: '10:30',
      reason: 'High fever and fatigue',
      status: APPOINTMENT_STATUS.BOOKED,
      fee: doctors[0].fee,
      sharedRecords: [records[0]._id],
    },
    {
      patient: patients[1]._id,
      doctor: doctors[1]._id,
      date: workingDateAt(1),
      startTime: '11:00',
      endTime: '11:30',
      reason: 'Chest discomfort',
      status: APPOINTMENT_STATUS.CONFIRMED,
      fee: doctors[1].fee,
    },
    {
      patient: patients[0]._id,
      doctor: doctors[2]._id,
      date: workingDateAt(-1),
      startTime: '09:30',
      endTime: '10:00',
      reason: 'Routine dental check-up',
      status: APPOINTMENT_STATUS.COMPLETED,
      fee: doctors[2].fee,
    },
    {
      patient: patients[2]._id,
      doctor: doctors[3]._id,
      date: workingDateAt(-2),
      startTime: '10:00',
      endTime: '10:30',
      reason: 'Skin rash consultation',
      status: APPOINTMENT_STATUS.COMPLETED,
      fee: doctors[3].fee,
      sharedRecords: [records[3]._id],
    },
    {
      patient: patients[3]._id,
      doctor: doctors[4]._id,
      date: workingDateAt(2),
      startTime: '09:00',
      endTime: '09:30',
      reason: 'Child vaccination follow-up',
      status: APPOINTMENT_STATUS.BOOKED,
      fee: doctors[4].fee,
    },
    {
      patient: patients[4]._id,
      doctor: doctors[5]._id,
      date: workingDateAt(-3),
      startTime: '11:30',
      endTime: '12:00',
      reason: 'Knee pain after exercise',
      status: APPOINTMENT_STATUS.COMPLETED,
      fee: doctors[5].fee,
      sharedRecords: [records[4]._id],
    },
    {
      patient: patients[1]._id,
      doctor: doctors[0]._id,
      date: workingDateAt(-4),
      startTime: '10:30',
      endTime: '11:00',
      reason: 'Follow-up for blood pressure',
      status: APPOINTMENT_STATUS.CANCELLED,
      fee: doctors[0].fee,
      cancelledBy: patients[1]._id,
      cancelReason: 'Schedule conflict',
    },
    ...todayAppointment,
  ]);

  await Prescription.insertMany([
    {
      appointment: appointments[2]._id,
      patient: patients[0]._id,
      doctor: doctors[2]._id,
      diagnosis: 'Mild gum inflammation (sample)',
      medicines: [
        { name: 'Paracetamol', dosage: '500 mg', frequency: 'Twice daily', duration: '3 days' },
        { name: 'Chlorhexidine mouthwash', dosage: '10 ml', frequency: 'Twice daily', duration: '5 days' },
      ],
      advice: 'Rinse after meals and avoid very cold drinks. Sample educational data.',
      followUpDate: dateAt(7),
    },
    {
      appointment: appointments[3]._id,
      patient: patients[2]._id,
      doctor: doctors[3]._id,
      diagnosis: 'Contact dermatitis (sample)',
      medicines: [
        { name: 'Cetirizine', dosage: '10 mg', frequency: 'Once daily', duration: '5 days' },
      ],
      advice: 'Avoid scented products and keep skin moisturized. Sample educational data.',
      followUpDate: dateAt(10),
    },
    {
      appointment: appointments[5]._id,
      patient: patients[4]._id,
      doctor: doctors[5]._id,
      diagnosis: 'Minor knee strain (sample)',
      medicines: [
        { name: 'Ibuprofen', dosage: '400 mg', frequency: 'After meals, twice daily', duration: '5 days' },
      ],
      advice: 'Rest, ice, and light stretching. Sample educational data.',
      followUpDate: dateAt(14),
    },
  ]);

  await Review.insertMany([
    {
      appointment: appointments[2]._id,
      patient: patients[0]._id,
      doctor: doctors[2]._id,
      rating: 5,
      comment: 'Very friendly and explained everything clearly. (Sample review)',
    },
    {
      appointment: appointments[3]._id,
      patient: patients[2]._id,
      doctor: doctors[3]._id,
      rating: 4,
      comment: 'Helpful consultation and quick diagnosis. (Sample review)',
    },
    {
      appointment: appointments[5]._id,
      patient: patients[4]._id,
      doctor: doctors[5]._id,
      rating: 5,
      comment: 'Great advice for recovery and follow-up. (Sample review)',
    },
  ]);
  await recalculateDoctorRating(doctors[2]._id);
  await recalculateDoctorRating(doctors[3]._id);
  await recalculateDoctorRating(doctors[5]._id);

  console.log('Seed complete: 1 admin, 6 specializations, 6 approved doctors, 2 pending doctors, 5 patients, sample care data (with avatars).');
  await mongoose.disconnect();
};

seed().catch(async (error) => {
  console.error('Seed failed:', error.message);
  await mongoose.disconnect();
  process.exit(1);
});
