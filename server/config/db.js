import mongoose from 'mongoose';

// Connect to MongoDB using the MONGO_URI from the .env file.
export const connectDB = async function () {
  const uri = process.env.MONGO_URI;

  if (!uri) {
    throw new Error('MONGO_URI is missing. Copy server/.env.example to server/.env and fill it in.');
  }

  // MongoDB uses a database named "test" when the URI has no database name.
  // Always fall back to "carebridge" so we never write sample data into "test".
  const parsed = new URL(uri);
  const dbName = parsed.pathname.replace(/^\//, '').split('/')[0];
  const options = {};
  if (!dbName) {
    options.dbName = 'carebridge';
  }

  try {
    await mongoose.connect(uri, options);
    console.log('MongoDB connected to:', mongoose.connection.name);
  } catch (error) {
    console.log('MongoDB connection error:', error.message);
    throw error;
  }
};
