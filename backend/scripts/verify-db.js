const mongoose = require('mongoose');
require('dotenv').config({ path: '../.env' });
const connectDB = require('../config/db');

const User = require('../models/User');
const Department = require('../models/Department');
const Laboratory = require('../models/Laboratory');
const Equipment = require('../models/Equipment');
const Booking = require('../models/Booking');
const Maintenance = require('../models/Maintenance');

const countAll = async () => {
  await connectDB();
  
  console.log('Users:', await User.countDocuments());
  console.log('Departments:', await Department.countDocuments());
  console.log('Laboratories:', await Laboratory.countDocuments());
  console.log('Equipment:', await Equipment.countDocuments());
  console.log('Bookings:', await Booking.countDocuments());
  console.log('Maintenance:', await Maintenance.countDocuments());
  
  const users = await User.find({ role: { $in: ['admin', 'faculty', 'student', 'technician'] } }, 'email name role');
  console.log('\nDemo users:');
  users.forEach(u => console.log('  -', u.email, u.role, u.name));
  
  await mongoose.disconnect();
};

countAll().catch(console.error);