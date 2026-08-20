import mongoose from "mongoose";

const studentSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, unique: true },
    studentId: { type: String, required: true, unique: true },
    rollNo: { type: String, required: true },
    firstName: { type: String, required: true },
    lastName: { type: String, required: true },
    phone: String,
    gender: { type: String, enum: ["Male", "Female", "Other"] },
    dob: Date,
    department: { type: mongoose.Schema.Types.ObjectId, ref: "Department" },
    class: { type: mongoose.Schema.Types.ObjectId, ref: "Class" },
    section: { type: String, default: "A" },
    program: String,
    semester: { type: Number, default: 1 },
    enrollmentDate: { type: Date, default: Date.now },
    gpa: { type: Number, default: 0 },
    cgpa: { type: Number, default: 0 },
    attendance: { type: Number, default: 100 },
    completedCredits: { type: Number, default: 0 },
    status: { type: String, enum: ["active", "inactive"], default: "active" },
    address: String,
    guardian: {
      name: String, relationship: String, phone: String, email: String, address: String,
    },
    emergencyContact: { name: String, relationship: String, phone: String },
  },
  { timestamps: true }
);

export const Student = mongoose.model("Student", studentSchema);
