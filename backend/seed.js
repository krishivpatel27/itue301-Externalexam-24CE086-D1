require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcrypt');
const Doctor = require('./models/Doctor');
const User = require('./models/User');

async function seed() {
  await mongoose.connect(process.env.MONGO_URI);
  console.log('Connected to MongoDB for seeding...');

  const doctors = [
    { name: 'Dr. Aarti Mehta', specialization: 'General Physician', consultationFee: 500, isAvailable: true },
    { name: 'Dr. Rohan Patel', specialization: 'Cardiologist', consultationFee: 1200, isAvailable: true },
    { name: 'Dr. Neha Shah', specialization: 'Dermatologist', consultationFee: 700, isAvailable: true },
    { name: 'Dr. Vikram Desai', specialization: 'Orthopedic', consultationFee: 900, isAvailable: false },
  ];

  await Doctor.deleteMany({});
  const insertedDoctors = await Doctor.insertMany(doctors);
  console.log(`Seeded ${insertedDoctors.length} doctors (1 unavailable).`);

  // Seed one doctor login directly in MongoDB so role: 'doctor' can be tested immediately
  const doctorEmail = 'doctor@medislot.com';
  const existingDoctorUser = await User.findOne({ email: doctorEmail });
  if (!existingDoctorUser) {
    const hashedPassword = await bcrypt.hash('doctor123', 10);
    await User.create({
      name: 'Dr. Aarti Mehta',
      email: doctorEmail,
      password: hashedPassword,
      phone: '9876543210',
      role: 'doctor',
    });
    console.log('Seeded doctor account: doctor@medislot.com / doctor123');
  }

  await mongoose.disconnect();
  console.log('Seeding complete.');
}

seed().catch((err) => {
  console.error('Seed failed:', err.message);
  process.exit(1);
});
