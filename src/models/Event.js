import mongoose from "mongoose";

const eventSchema = new mongoose.Schema({
  title: { type: String, required: true },
  type: { type: String, enum: ["seminar", "workshop", "sports", "competition", "orientation", "graduation", "career", "other"], default: "other" },
  date: { type: Date, required: true },
  time: String,
  location: String,
  organizer: String,
  description: String,
});

export const Event = mongoose.model("Event", eventSchema);
