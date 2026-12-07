import mongoose from "mongoose";
import { ensureUserEmailIndex } from "../utils/userEmailIndex.js";
import { ensureStudentAssignmentIndex } from "../utils/studentAssignmentIndex.js";
import StudentCard from "../models/StudentCard.js";
import Attendance from "../models/Attendance.js";
import TeacherAttendance from "../models/TeacherAttendance.js";
import TeacherCard from "../models/TeacherCard.js";

export async function connectDB() {
  let uri = process.env.MONGO_URI;
  // Encode reserved characters only when the original URI is invalid. Already
  // encoded passwords remain untouched, avoiding accidental double encoding.
  if (uri) {
    const match = uri.match(/^(mongodb(?:\+srv)?:\/\/[^:]+:)(.*)(@[^@/]+\/.*)$/);
    if (match && /[:/?#@\[\]]/.test(match[2])) {
      let password = match[2];
      try { password = decodeURIComponent(password); } catch { /* raw percent */ }
      uri = match[1] + encodeURIComponent(password) + match[3];
    }
  }
  if (!uri) throw new Error("MONGO_URI is not set in the environment");

  mongoose.set("strictQuery", true);
  const toPositiveInt = (name, fallback) => {
    const value = Number.parseInt(process.env[name] ?? "", 10);
    return Number.isFinite(value) && value > 0 ? value : fallback;
  };

  await mongoose.connect(uri, {
    autoIndex: process.env.MONGO_AUTO_INDEX !== "false",
    maxPoolSize: toPositiveInt("MONGO_MAX_POOL_SIZE", 50),
    minPoolSize: toPositiveInt("MONGO_MIN_POOL_SIZE", 5),
    maxIdleTimeMS: toPositiveInt("MONGO_MAX_IDLE_TIME_MS", 300000),
    waitQueueTimeoutMS: toPositiveInt("MONGO_WAIT_QUEUE_TIMEOUT_MS", 5000),
    connectTimeoutMS: toPositiveInt("MONGO_CONNECT_TIMEOUT_MS", 10000),
    socketTimeoutMS: toPositiveInt("MONGO_SOCKET_TIMEOUT_MS", 30000),
    serverSelectionTimeoutMS: toPositiveInt("MONGO_SERVER_SELECTION_TIMEOUT_MS", 5000),
  });
  await ensureUserEmailIndex(mongoose.connection.collection("users"));
  await ensureStudentAssignmentIndex(mongoose.connection.collection("studentclassassignments"));
  await StudentCard.createIndexes();
  await Attendance.createIndexes();
  await TeacherAttendance.createIndexes();
  await TeacherCard.createIndexes();
  await mongoose.connection.collection("users").createIndex({ phone: 1 }, {
    unique: true, name: "guardian_phone_unique", partialFilterExpression: { role: "guardian", phone: { $type: "string" } },
  });
  console.log(`[db] connected to MongoDB (${mongoose.connection.name})`);
  mongoose.connection.on("error", (error) => console.error("[db] connection error:", error.message));
}

