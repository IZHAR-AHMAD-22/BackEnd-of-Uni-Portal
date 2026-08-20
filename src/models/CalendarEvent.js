import mongoose from "mongoose";

const calendarEventSchema = new mongoose.Schema({
  title: { type: String, required: true },
  date: { type: Date, required: true },
  type: { type: String, enum: ["semester", "deadline", "exam", "holiday", "assignment", "meeting"], required: true },
});

export const CalendarEvent = mongoose.model("CalendarEvent", calendarEventSchema);
