import mongoose from "mongoose";

const announcementSchema = new mongoose.Schema(
  {
    title: { type: String, required: true },
    category: { type: String, enum: ["academic", "exam", "holiday", "general", "emergency"], default: "general" },
    priority: { type: String, enum: ["normal", "high"], default: "normal" },
    author: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    authorName: String,
    body: { type: String, required: true },
    date: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

export const Announcement = mongoose.model("Announcement", announcementSchema);
