import mongoose from "mongoose";

async function connectDB()
{
    try {
        const result = await mongoose.connect(process.env.DB_URI,
        {
            dbName: "SarahaApp",
            serverSelectionTimeoutMS: 3000
        });
        console.log("Database connected");
    } catch (error) {
        console.log("Failed to connect to Database:",error);
    }
}

export default connectDB;