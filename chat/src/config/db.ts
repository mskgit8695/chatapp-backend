import mongoose from "mongoose";

const connectDb = async () => {
  const url = process.env.MONGO_URI;
  if (!url)
    throw new Error("MONGO_URI is not defined in the system environment");

  try {
    await mongoose.connect(url, {
      dbName: process.env.MONGO_DATABASE_NAME,
    });
    console.log("Database connected successfully!");
  } catch (error) {
    console.error("Failed to connect database", error);
    process.exit(1);
  }
};

export default connectDb;
