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
  RECORD_TYPES,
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

// Deterministic random numbers so the same sample data is generated every time.
function makeRng(initialSeed) {
  let state = initialSeed;
  return function next() {
    state = (state * 1664525 + 1013904223) % 4294967296;
    return state / 4294967296;
  };
}

function randomInt(rng, min, max) {
  return min + Math.floor(rng() * (max - min + 1));
}

function pickFrom(list, rng) {
  return list[Math.floor(rng() * list.length)];
}

function minutesToTime(total) {
  const h = Math.floor(total / 60) % 24;
  const m = total % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

function timeToMinutes(value) {
  const parts = value.split(':');
  return Number(parts[0]) * 60 + Number(parts[1]);
}

// Choose one slot inside the doctor's working hours, aligned to the slot duration.
function randomSlot(startTime, endTime, slotDuration, rng) {
  const first = timeToMinutes(startTime);
  const last = timeToMinutes(endTime) - slotDuration;
  const count = Math.floor((last - first) / slotDuration) + 1;
  if (count <= 0) return null;
  const start = first + randomInt(rng, 0, count - 1) * slotDuration;
  return { startTime: minutesToTime(start), endTime: minutesToTime(start + slotDuration) };
}

function makeWeeklySchedule(index, rng) {
  const startTime = pickFrom(['08:00', '08:30', '09:00', '09:30', '10:00'], rng);
  const endTime = pickFrom(['13:00', '14:00', '16:00', '17:00', '18:00'], rng);
  const schedule = [1, 2, 3, 4, 5].map((day) => ({
    day,
    isWorking: true,
    startTime,
    endTime,
  }));
  if (index % 4 === 0) {
    schedule.push({ day: 6, isWorking: true, startTime: '09:00', endTime: '13:00' });
  }
  return { schedule, startTime, endTime };
}

const seed = async () => {
  await connectDB();

  const fresh = process.argv.includes('--fresh');
  if (fresh) await mongoose.connection.dropDatabase();

  const alreadySeeded = await User.findOne({ email: 'superadmin@carebridge.com' });
  if (alreadySeeded && !fresh) {
    console.log('Seed data already exists. Use `npm run seed -- --fresh` to recreate it.');
    await mongoose.disconnect();
    return;
  }

  const rng = makeRng(20261226);

  // ---------- Developers A & B: super admin, 2 admins and specializations ----------
  const superAdmin = await User.create({
    name: 'Super Admin',
    email: 'superadmin@carebridge.com',
    password: hash('SuperAdmin@123'),
    role: ROLES.SUPERADMIN,
    phone: '9000000099',
    avatar: { url: avatar('Super Admin', 'initials'), publicId: '' },
  });

  await User.insertMany([
    {
      name: 'Platform Admin',
      email: 'admin1@carebridge.com',
      password: hash('Admin@123'),
      role: ROLES.ADMIN,
      phone: '9000000091',
      avatar: { url: avatar('Platform Admin', 'initials'), publicId: '' },
    },
    {
      name: 'Care Coordinator Admin',
      email: 'admin2@carebridge.com',
      password: hash('Admin@123'),
      role: ROLES.ADMIN,
      phone: '9000000092',
      avatar: { url: avatar('Care Coordinator Admin', 'initials'), publicId: '' },
    },
  ]);

  const specializationNames = [
    'General Physician',
    'Cardiologist',
    'Dentist',
    'Dermatologist',
    'Pediatrician',
    'Orthopedist',
    'Neurologist',
    'Ophthalmologist',
    'ENT Specialist',
    'Gynecologist',
    'Psychiatrist',
    'Physiotherapist',
  ];
  const specializations = await Specialization.insertMany(
    specializationNames.map((name) => ({
      name,
      description: `${name} specialty - sample department for the CareBridge demo`,
    })),
  );

  // ---------- Developer A: doctors and availability ----------
  // The first six doctors keep the original demo emails and details.
  const coreDoctorSeeds = [
    { name: 'Dr. Arjun Mehta', email: 'doctor1@carebridge.com', spec: 0, fee: 500, exp: 8, city: 'Delhi', gender: 'Male', qualification: 'MBBS, MD' },
    { name: 'Dr. Neha Sharma', email: 'doctor2@carebridge.com', spec: 1, fee: 800, exp: 12, city: 'Mumbai', gender: 'Female', qualification: 'MBBS, MD' },
    { name: 'Dr. Rohan Verma', email: 'doctor3@carebridge.com', spec: 2, fee: 350, exp: 6, city: 'Pune', gender: 'Male', qualification: 'MBBS, MD' },
    { name: 'Dr. Kavita Iyer', email: 'doctor4@carebridge.com', spec: 3, fee: 600, exp: 9, city: 'Bengaluru', gender: 'Female', qualification: 'MBBS, MD' },
    { name: 'Dr. Sameer Khan', email: 'doctor5@carebridge.com', spec: 4, fee: 450, exp: 7, city: 'Chennai', gender: 'Male', qualification: 'MBBS, MD' },
    { name: 'Dr. Priya Nair', email: 'doctor6@carebridge.com', spec: 5, fee: 550, exp: 10, city: 'Kochi', gender: 'Female', qualification: 'MBBS, MD' },
  ];

  const extraDoctorNames = [
    'Dr. Aisha Siddiqui', 'Dr. Vikram Deshmukh', 'Dr. Ananya Bose', 'Dr. Kabir Malhotra',
    'Dr. Sneha Reddy', 'Dr. Harshvardhan Gupta', 'Dr. Meenakshi Sundaram', 'Dr. Aditya Chatterjee',
    'Dr. Fatima Sheikh', 'Dr. Nikhil Bansal', 'Dr. Divya Menon', 'Dr. Karan Kapoor',
    'Dr. Lakshmi Narayanan', 'Dr. Sidharth Rao', 'Dr. Pooja Agarwal', 'Dr. Farhan Ali',
    'Dr. Ritu Saxena', 'Dr. Devika Pillai', 'Dr. Gaurav Mishra', 'Dr. Shreya Kulkarni',
    'Dr. Imran Qureshi', 'Dr. Nandini Joshi', 'Dr. Arvind Krishnan', 'Dr. Tanvi Bhatia',
    'Dr. Zoya Ahmed', 'Dr. Prashant Tiwari', 'Dr. Kavya Nair', 'Dr. Mohit Chaudhary',
    'Dr. Sonali Mukherjee', 'Dr. Jayant Patil',
  ];
  const cities = [
    'Delhi', 'Mumbai', 'Pune', 'Bengaluru', 'Chennai', 'Kochi', 'Hyderabad',
    'Kolkata', 'Ahmedabad', 'Jaipur', 'Lucknow', 'Chandigarh', 'Indore',
    'Nagpur', 'Coimbatore', 'Bhopal', 'Patna', 'Surat',
  ];
  const qualificationBySpec = [
    'MBBS, MD', 'MBBS, MD, DM', 'BDS, MDS', 'MBBS, MD, DDVL',
    'MBBS, DCH', 'MBBS, MS (Ortho)', 'MBBS, MD (Neurology)',
    'MBBS, MS (Ophthalmology)', 'MBBS, MS (ENT)', 'MBBS, MS (Obs & Gyn)',
    'MBBS, MD (Psychiatry)', 'BPT, MPT',
  ];
  const languagesList = [
    ['English', 'Hindi'], ['English', 'Hindi', 'Tamil'], ['English', 'Hindi', 'Marathi'],
    ['English', 'Bengali'], ['English', 'Hindi', 'Kannada'], ['English', 'Malayalam'],
    ['English', 'Telugu'], ['English', 'Gujarati'],
  ];
  const femaleNames = new Set(extraDoctorNames.filter((n) => !['Dr. Vikram Deshmukh', 'Dr. Kabir Malhotra', 'Dr. Harshvardhan Gupta', 'Dr. Aditya Chatterjee', 'Dr. Nikhil Bansal', 'Dr. Karan Kapoor', 'Dr. Sidharth Rao', 'Dr. Farhan Ali', 'Dr. Gaurav Mishra', 'Dr. Imran Qureshi', 'Dr. Arvind Krishnan', 'Dr. Prashant Tiwari', 'Dr. Mohit Chaudhary', 'Dr. Jayant Patil'].includes(n)).map((n) => n));

  const doctorSeeds = coreDoctorSeeds.concat(
    extraDoctorNames.map((name, index) => ({
      name,
      email: `doctor${index + 7}@carebridge.com`,
      spec: (index + 1) % specializationNames.length,
      fee: pickFrom([300, 350, 400, 450, 500, 550, 600, 650, 700, 800, 900, 1000, 1200], rng),
      exp: randomInt(rng, 2, 25),
      city: cities[index % cities.length],
      gender: femaleNames.has(name) ? 'Female' : 'Male',
      qualification: qualificationBySpec[(index + 1) % specializationNames.length],
    })),
  );

  const doctors = [];
  const doctorSchedules = {};
  const leaveKeys = new Set();

  for (const [index, item] of doctorSeeds.entries()) {
    const user = await User.create({
      name: item.name,
      email: item.email,
      password: hash('Doctor@123'),
      role: ROLES.DOCTOR,
      phone: `90000000${String(index + 1).padStart(2, '0')}`,
      gender: item.gender,
      avatar: { url: avatar(item.email, 'lorelei'), publicId: '' },
    });
    const profile = await DoctorProfile.create({
      user: user._id,
      specialization: specializations[item.spec]._id,
      qualification: item.qualification,
      experienceYears: item.exp,
      fee: item.fee,
      clinicName: `${item.name.replace('Dr. ', '')} ${pickFrom(['Clinic', 'Care Centre', 'Medical Center', 'Consultation Room'], rng)}`,
      city: item.city,
      bio: `${item.name} is a fictional ${specializationNames[item.spec].toLowerCase()} with ${item.exp} years of experience, created for this educational project.`,
      languages: languagesList[index % languagesList.length],
      license: {
        url: 'https://pdfobject.com/pdf/sample.pdf',
        resourceType: 'raw',
        publicId: `seed/licenses/${index + 1}`,
      },
      verificationStatus: VERIFICATION_STATUS.APPROVED,
      verifiedBy: superAdmin._id,
      verifiedAt: new Date(),
    });
    doctors.push(profile);

    if (index < 6) {
      await Availability.create({
        doctor: profile._id,
        slotDuration: 30,
        weeklySchedule,
        leaves: [],
      });
      doctorSchedules[String(profile._id)] = {
        startTime: '09:00',
        endTime: '13:00',
        slotDuration: 30,
      };
    } else {
      const { schedule, startTime, endTime } = makeWeeklySchedule(index, rng);
      const slotDuration = pickFrom([15, 20, 30], rng);
      const leaves = index % 6 === 0
        ? [{ date: workingDateAt(7 + (index % 14)), reason: 'Personal leave (sample)' }]
        : [];
      for (const leave of leaves) {
        leaveKeys.add(`${String(profile._id)}|${leave.date}`);
      }
      await Availability.create({
        doctor: profile._id,
        slotDuration,
        weeklySchedule: schedule,
        leaves,
      });
      doctorSchedules[String(profile._id)] = { startTime, endTime, slotDuration };
    }
  }

  // Pending and rejected doctor profiles give the admin verification queue plenty to review.
  const pendingSeeds = [
    { name: 'Dr. Pending One', email: 'pending1@carebridge.com', spec: 5, gender: 'Male', city: 'Hyderabad' },
    { name: 'Dr. Pending Two', email: 'pending2@carebridge.com', spec: 0, gender: 'Female', city: 'Hyderabad' },
    { name: 'Dr. Aarav Malik', email: 'pending3@carebridge.com', spec: 1, gender: 'Male', city: 'Jaipur' },
    { name: 'Dr. Ishita Sen', email: 'pending4@carebridge.com', spec: 3, gender: 'Female', city: 'Kolkata' },
    { name: 'Dr. Rahul Bhat', email: 'pending5@carebridge.com', spec: 6, gender: 'Male', city: 'Mumbai' },
    { name: 'Dr. Nisha Patel', email: 'pending6@carebridge.com', spec: 9, gender: 'Female', city: 'Ahmedabad' },
    { name: 'Dr. Yashwant Rao', email: 'pending7@carebridge.com', spec: 11, gender: 'Male', city: 'Nagpur' },
    { name: 'Dr. Simran Gill', email: 'pending8@carebridge.com', spec: 2, gender: 'Female', city: 'Chandigarh' },
  ];
  for (const [index, item] of pendingSeeds.entries()) {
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
      qualification: qualificationBySpec[item.spec],
      experienceYears: randomInt(rng, 1, 6),
      fee: randomInt(rng, 250, 600),
      clinicName: `${item.name.replace('Dr. ', '')} Clinic`,
      city: item.city,
      bio: 'Fictional pending doctor awaiting admin verification.',
      languages: ['English', 'Hindi'],
      license: {
        url: 'https://pdfobject.com/pdf/sample.pdf',
        resourceType: 'raw',
        publicId: `seed/licenses/pending-${index + 1}`,
      },
      verificationStatus: VERIFICATION_STATUS.PENDING,
    });
  }

  const rejectedSeeds = [
    { name: 'Dr. Incomplete One', email: 'rejected1@carebridge.com', spec: 7, reason: 'Sample: license document was not readable.' },
    { name: 'Dr. Incomplete Two', email: 'rejected2@carebridge.com', spec: 8, reason: 'Sample: clinic address needs confirmation.' },
    { name: 'Dr. Incomplete Three', email: 'rejected3@carebridge.com', spec: 10, reason: 'Sample: qualification details did not match the license.' },
  ];
  for (const [index, item] of rejectedSeeds.entries()) {
    const user = await User.create({
      name: item.name,
      email: item.email,
      password: hash('Doctor@123'),
      role: ROLES.DOCTOR,
      phone: `920000000${index + 1}`,
      gender: index % 2 === 0 ? 'Male' : 'Female',
      avatar: { url: avatar(item.email, 'lorelei'), publicId: '' },
    });
    await DoctorProfile.create({
      user: user._id,
      specialization: specializations[item.spec]._id,
      qualification: qualificationBySpec[item.spec],
      experienceYears: 2,
      fee: 300,
      clinicName: `${item.name.replace('Dr. ', '')} Clinic`,
      city: 'Hyderabad',
      bio: 'Fictional rejected doctor profile for admin review testing.',
      languages: ['English'],
      license: {
        url: 'https://pdfobject.com/pdf/sample.pdf',
        resourceType: 'raw',
        publicId: `seed/licenses/rejected-${index + 1}`,
      },
      verificationStatus: VERIFICATION_STATUS.REJECTED,
      rejectionReason: item.reason,
      verifiedBy: superAdmin._id,
      verifiedAt: new Date(),
    });
  }

  // ---------- Developer B: patients, records, appointments, outcomes ----------
  // The first five patients keep the original demo emails and details.
  const corePatientSeeds = [
    { name: 'Meera Patel', email: 'patient1@carebridge.com', bloodGroup: 'O+', allergies: 'None', gender: 'Female', dob: '1995-05-12' },
    { name: 'Rahul Singh', email: 'patient2@carebridge.com', bloodGroup: 'B+', allergies: 'Penicillin', gender: 'Male', dob: '1992-11-03' },
    { name: 'Anita Rao', email: 'patient3@carebridge.com', bloodGroup: 'A+', allergies: 'None', gender: 'Female', dob: '1998-02-20' },
    { name: 'Vikram Joshi', email: 'patient4@carebridge.com', bloodGroup: 'AB+', allergies: 'Peanuts', gender: 'Male', dob: '1990-08-14' },
    { name: 'Sara Khan', email: 'patient5@carebridge.com', bloodGroup: 'O-', allergies: 'Dust', gender: 'Female', dob: '1997-01-30' },
  ];

  const extraPatientNames = [
    'Aditi Verma', 'Arjun Reddy', 'Kavya Menon', 'Rohan Gupta', 'Nisha Sharma',
    'Kabir Sethi', 'Pooja Nair', 'Manish Tiwari', 'Radhika Iyer', 'Sahil Bansal',
    'Sanya Kapoor', 'Deepak Kumar', 'Meghana Rao', 'Faizan Ali', 'Tanya Bose',
    'Ankit Mishra', 'Riya Chatterjee', 'Vivek Patil', 'Shruti Deshmukh', 'Nikhil Jain',
    'Ayesha Begum', 'Gaurav Vyas', 'Neha Kulkarni', 'Pranav Nair', 'Divya Shetty',
    'Harsh Sinha', 'Ishita Garg', 'Yashaswini Prasad', 'Omkar Joshi', 'Zainab Khan',
    'Siddharth Bose', 'Kritika Agarwal', 'Mayank Chauhan', 'Ananya Das', 'Rehan Qureshi',
  ];
  const bloodGroups = ['O+', 'O-', 'A+', 'A-', 'B+', 'B-', 'AB+', 'AB-'];
  const allergyOptions = ['None', 'None', 'None', 'Penicillin', 'Peanuts', 'Dust', 'Pollen', 'Latex', 'Sulfa drugs', 'Shellfish'];

  const patientSeeds = corePatientSeeds.concat(
    extraPatientNames.map((name, index) => ({
      name,
      email: `patient${index + 6}@carebridge.com`,
      bloodGroup: bloodGroups[index % bloodGroups.length],
      allergies: allergyOptions[index % allergyOptions.length],
      gender: index % 2 === 0 ? 'Female' : 'Male',
      dob: `${randomInt(rng, 1975, 2005)}-${String(randomInt(rng, 1, 12)).padStart(2, '0')}-${String(randomInt(rng, 1, 28)).padStart(2, '0')}`,
    })),
  );

  const patients = [];
  for (const [index, item] of patientSeeds.entries()) {
    patients.push(
      await User.create({
        name: item.name,
        email: item.email,
        password: hash('Patient@123'),
        role: ROLES.PATIENT,
        phone: `98000000${String(index + 1).padStart(2, '0')}`,
        dateOfBirth: new Date(item.dob),
        gender: item.gender,
        bloodGroup: item.bloodGroup,
        allergies: item.allergies,
        emergencyContact: { name: `${item.name.split(' ')[0]}'s Family Contact`, phone: `97000000${String(index + 1).padStart(2, '0')}` },
        avatar: { url: avatar(item.email, 'adventurer'), publicId: '' },
      }),
    );
  }

  // ---------- Medical records ----------
  const recordCatalog = {
    'Lab Report': ['Complete Blood Count', 'Lipid Profile', 'Thyroid Panel', 'HbA1c Report', 'Liver Function Test', 'Kidney Function Test', 'Vitamin D Assay', 'Urine Routine', 'Iron Studies', 'Fasting Blood Glucose'],
    'X-Ray': ['Chest X-Ray', 'Dental X-Ray', 'Knee X-Ray', 'Cervical Spine X-Ray', 'Wrist X-Ray', 'Sinus X-Ray'],
    'Scan': ['Knee MRI Scan', 'Abdominal Ultrasound', 'Brain MRI Scan', 'CT Chest', 'Echocardiogram', 'Doppler Ultrasound'],
    'Prescription': ['Consultation Prescription', 'Follow-up Prescription', 'Dental Prescription', 'Skin Care Prescription'],
    'Other': ['Blood Pressure Log', 'Vaccination Record', 'Allergy Card', 'ECG Strip', 'Weight Tracker', 'Discharge Summary'],
  };
  const recordColors = [
    'e8f5e9/1b5e20', 'e3f2fd/0d47a1', 'fff3e0/e65100', 'fce4ec/880e4f',
    'ede7f6/4527a0', 'e0f2f1/00695c', 'f1f8e9/33691e', 'fff8e1/f57f00',
  ];
  const sampleFile = (title, index) => ({
    url: `https://placehold.co/800x600/${recordColors[index % recordColors.length]}?text=${encodeURIComponent(title)}`,
    publicId: `seed/records/${index + 1}`,
    resourceType: 'image',
  });

  const recordDocs = [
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
  ];

  // Three records for every patient, spread over the last two months.
  for (const patient of patients) {
    for (let n = 0; n < 3; n++) {
      const type = pickFrom(RECORD_TYPES, rng);
      const title = pickFrom(recordCatalog[type], rng);
      recordDocs.push({
        patient: patient._id,
        title,
        type,
        recordDate: dateAt(-randomInt(rng, 1, 60)),
        file: sampleFile(title, recordDocs.length + 1),
      });
    }
  }
  const records = await MedicalRecord.insertMany(recordDocs);

  const recordsByPatient = {};
  for (const record of records) {
    const key = String(record.patient);
    if (!recordsByPatient[key]) recordsByPatient[key] = [];
    recordsByPatient[key].push(record._id);
  }

  // ---------- Appointments ----------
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

  const appointmentDocs = [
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
    // Past Confirmed appointments so lifecycle demos (complete / no-show) and API collections
    // can exercise BR6 at any wall-clock time without waiting for a slot to pass.
    {
      patient: patients[0]._id,
      doctor: doctors[0]._id,
      date: workingDateAt(-1),
      startTime: '11:00',
      endTime: '11:30',
      reason: 'Past confirmed visit (no-show demo)',
      status: APPOINTMENT_STATUS.CONFIRMED,
      fee: doctors[0].fee,
    },
    {
      patient: patients[1]._id,
      doctor: doctors[0]._id,
      date: workingDateAt(-1),
      startTime: '11:30',
      endTime: '12:00',
      reason: 'Past confirmed visit (complete demo)',
      status: APPOINTMENT_STATUS.CONFIRMED,
      fee: doctors[0].fee,
    },
    {
      patient: patients[0]._id,
      doctor: doctors[0]._id,
      date: workingDateAt(-1),
      startTime: '12:00',
      endTime: '12:30',
      reason: 'Past confirmed visit (prescription and review demo)',
      status: APPOINTMENT_STATUS.CONFIRMED,
      fee: doctors[0].fee,
    },
  ];

  const usedAppointmentKeys = new Set();
  for (const item of appointmentDocs) {
    usedAppointmentKeys.add(`${String(item.doctor)}|${item.date}|${item.startTime}`);
    usedAppointmentKeys.add(`${String(item.patient)}|${item.date}|${item.startTime}`);
  }

  const appointmentReasons = [
    'Fever and body ache', 'Routine health check-up', 'Blood pressure follow-up',
    'Chest discomfort', 'Toothache and cleaning', 'Skin rash and itching',
    'Child fever and cough', 'Knee pain after running', 'Headache and dizziness',
    'Eye redness and blurred vision', 'Sore throat and congestion', 'Back pain',
    'Stomach pain and nausea', 'Allergy flare-up', 'Diabetes review',
    'Sleep trouble and stress', 'Post-surgery dressing', 'Vaccination consultation',
    'Ear pain', 'Joint stiffness', 'Monthly check-up', 'Lab report discussion',
  ];
  const cancelReasons = ['Schedule conflict', 'Feeling better now', 'Travel plans changed', 'Family emergency (sample)'];

  // Add 160 more appointments across the past 45 days and the next 25 days.
  let createdExtraAppointments = 0;
  for (let attempt = 0; attempt < 900 && createdExtraAppointments < 160; attempt++) {
    const patient = pickFrom(patients, rng);
    const doctor = pickFrom(doctors, rng);
    const offset = randomInt(rng, -45, 25);
    const date = offset === 0 ? toISODate(today) : workingDateAt(offset);
    const schedule = doctorSchedules[String(doctor._id)];
    const slot = randomSlot(schedule.startTime, schedule.endTime, schedule.slotDuration, rng);
    if (!slot) continue;

    const doctorKey = `${String(doctor._id)}|${date}|${slot.startTime}`;
    const patientKey = `${String(patient._id)}|${date}|${slot.startTime}`;
    if (leaveKeys.has(`${String(doctor._id)}|${date}`)) continue;
    if (usedAppointmentKeys.has(doctorKey) || usedAppointmentKeys.has(patientKey)) continue;

    let status;
    if (offset < 0) {
      const roll = rng();
      if (roll < 0.80) status = APPOINTMENT_STATUS.COMPLETED;
      else if (roll < 0.90) status = APPOINTMENT_STATUS.CANCELLED;
      else status = APPOINTMENT_STATUS.NOSHOW;
    } else if (offset === 0) {
      status = APPOINTMENT_STATUS.CONFIRMED;
    } else {
      const roll = rng();
      if (roll < 0.55) status = APPOINTMENT_STATUS.BOOKED;
      else if (roll < 0.92) status = APPOINTMENT_STATUS.CONFIRMED;
      else status = APPOINTMENT_STATUS.CANCELLED;
    }

    const item = {
      patient: patient._id,
      doctor: doctor._id,
      date,
      startTime: slot.startTime,
      endTime: slot.endTime,
      reason: pickFrom(appointmentReasons, rng),
      status,
      fee: doctor.fee,
    };
    if (status === APPOINTMENT_STATUS.CANCELLED) {
      item.cancelledBy = rng() < 0.7 ? patient._id : doctor.user;
      item.cancelReason = pickFrom(cancelReasons, rng);
    }
    if (rng() < 0.25) {
      const patientRecords = recordsByPatient[String(patient._id)] || [];
      if (patientRecords.length > 0) {
        item.sharedRecords = [pickFrom(patientRecords, rng)];
      }
    }

    usedAppointmentKeys.add(doctorKey);
    usedAppointmentKeys.add(patientKey);
    appointmentDocs.push(item);
    createdExtraAppointments++;
  }

  const appointments = await Appointment.insertMany(appointmentDocs);

  // ---------- Prescriptions and reviews for past completed appointments ----------
  const careBySpec = [
    { diagnosis: 'Viral fever (sample)', medicines: [{ name: 'Paracetamol', dosage: '500 mg', frequency: 'Twice daily', duration: '3 days' }, { name: 'Vitamin C', dosage: '500 mg', frequency: 'Once daily', duration: '5 days' }], advice: 'Drink plenty of fluids and rest. Sample educational data.' },
    { diagnosis: 'Mild hypertension (sample)', medicines: [{ name: 'Amlodipine', dosage: '5 mg', frequency: 'Once daily', duration: '30 days' }], advice: 'Monitor blood pressure daily and reduce salt. Sample educational data.' },
    { diagnosis: 'Mild gum inflammation (sample)', medicines: [{ name: 'Paracetamol', dosage: '500 mg', frequency: 'Twice daily', duration: '3 days' }, { name: 'Chlorhexidine mouthwash', dosage: '10 ml', frequency: 'Twice daily', duration: '5 days' }], advice: 'Rinse after meals and avoid very cold drinks. Sample educational data.' },
    { diagnosis: 'Contact dermatitis (sample)', medicines: [{ name: 'Cetirizine', dosage: '10 mg', frequency: 'Once daily', duration: '5 days' }], advice: 'Avoid scented products and keep skin moisturized. Sample educational data.' },
    { diagnosis: 'Seasonal cough and cold (sample)', medicines: [{ name: 'Cetirizine', dosage: '5 ml', frequency: 'Twice daily', duration: '4 days' }], advice: 'Keep the child hydrated and watch for fever. Sample educational data.' },
    { diagnosis: 'Minor knee strain (sample)', medicines: [{ name: 'Ibuprofen', dosage: '400 mg', frequency: 'After meals, twice daily', duration: '5 days' }], advice: 'Rest, ice, and light stretching. Sample educational data.' },
    { diagnosis: 'Tension headache (sample)', medicines: [{ name: 'Paracetamol', dosage: '500 mg', frequency: 'As needed', duration: '3 days' }], advice: 'Take regular screen breaks and sleep well. Sample educational data.' },
    { diagnosis: 'Dry eye irritation (sample)', medicines: [{ name: 'Lubricating eye drops', dosage: '1 drop', frequency: 'Twice daily', duration: '7 days' }], advice: 'Avoid dust and rub eyes less. Sample educational data.' },
    { diagnosis: 'Allergic rhinitis (sample)', medicines: [{ name: 'Montelukast', dosage: '10 mg', frequency: 'Once daily at night', duration: '7 days' }], advice: 'Keep away from dust and pollen. Sample educational data.' },
    { diagnosis: 'Iron deficiency (sample)', medicines: [{ name: 'Ferrous sulphate', dosage: '200 mg', frequency: 'Once daily', duration: '30 days' }], advice: 'Take with vitamin C rich food. Sample educational data.' },
    { diagnosis: 'Mild anxiety (sample)', medicines: [{ name: 'Vitamin B Complex', dosage: '1 tablet', frequency: 'Once daily', duration: '14 days' }], advice: 'Follow a regular sleep routine and breathing exercises. Sample educational data.' },
    { diagnosis: 'Lower back stiffness (sample)', medicines: [{ name: 'Diclofenac gel', dosage: 'Thin layer', frequency: 'Twice daily', duration: '7 days' }], advice: 'Gentle stretching and avoid heavy lifting. Sample educational data.' },
  ];
  const reviewComments = [
    'Very friendly and explained everything clearly. (Sample review)',
    'Helpful consultation and quick diagnosis. (Sample review)',
    'Great advice for recovery and follow-up. (Sample review)',
    'The doctor listened patiently and answered all my questions. (Sample review)',
    'Appointment ran on time and the clinic was clean. (Sample review)',
    'Clear prescription and easy to follow instructions. (Sample review)',
    'Good experience overall, would visit again. (Sample review)',
    'Very polite and thorough check-up. (Sample review)',
    'Explained the test results in simple words. (Sample review)',
    'Nice clinic and supportive staff. (Sample review)',
    'Follow-up plan was very useful. (Sample review)',
    'I felt comfortable asking about my symptoms. (Sample review)',
  ];

  const completedAppointments = appointments.filter(
    (item) => item.status === APPOINTMENT_STATUS.COMPLETED,
  );
  const prescriptionDocs = [];
  const reviewDocs = [];
  const reviewedDoctors = new Set();

  for (const appointment of completedAppointments) {
    if (rng() < 0.25) {
      continue;
    }
    const doctor = doctors.find((d) => String(d._id) === String(appointment.doctor));
    const specIndex = specializations.findIndex((s) => String(s._id) === String(doctor.specialization));
    const care = careBySpec[specIndex] || careBySpec[0];

    prescriptionDocs.push({
      appointment: appointment._id,
      patient: appointment.patient,
      doctor: appointment.doctor,
      diagnosis: care.diagnosis,
      medicines: care.medicines,
      advice: care.advice,
      followUpDate: dateAt(randomInt(rng, 5, 21)),
    });

    if (rng() < 0.65) {
      reviewDocs.push({
        appointment: appointment._id,
        patient: appointment.patient,
        doctor: appointment.doctor,
        rating: randomInt(rng, 3, 5),
        comment: pickFrom(reviewComments, rng),
      });
      reviewedDoctors.add(String(appointment.doctor));
    }
  }

  await Prescription.insertMany(prescriptionDocs);
  await Review.insertMany(reviewDocs);
  for (const doctorId of reviewedDoctors) {
    await recalculateDoctorRating(doctorId);
  }

  console.log(
    `Seed complete: ${await User.countDocuments()} users, ${specializations.length} specializations, ` +
      `${doctors.length} approved doctors, ${pendingSeeds.length} pending doctors, ${rejectedSeeds.length} rejected doctors, ` +
      `${patients.length} patients, ${records.length} medical records, ${appointments.length} appointments, ` +
      `${prescriptionDocs.length} prescriptions, ${reviewDocs.length} reviews.`,
  );
  await mongoose.disconnect();
};

seed().catch(async (error) => {
  console.error('Seed failed:', error.message);
  await mongoose.disconnect();
  process.exit(1);
});
