const mongoose = require('mongoose');
const Booking = require('../models/Booking');

module.exports = async function connectDB() {
  if (!process.env.MONGO_URI || !(process.env.JWT_SECRET?.length >= 32)) throw new Error('Missing configuration');
  await mongoose.connect(process.env.MONGO_URI,{dbName:process.env.DB_NAME || 'bizflow'});
  await Booking.init();
};
