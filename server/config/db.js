import mongoose from 'mongoose';

// Connect to MongoDB using the MONGO_URI from the .env file.
export const connectDB = async function () {
  const uri = process.env.MONGO_URI;

  if (!uri) {
    throw new Error('MONGO_URI is missing. Copy server/.env.example to server/.env and fill it in.');
  }

  try {
    await mongoose.connect(uri);
    console.log('MongoDB connected');
  } catch (error) {
    console.log('MongoDB connection error:', error.message);
    throw error;
  }
};
