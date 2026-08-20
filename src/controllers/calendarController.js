import { CalendarEvent } from "../models/CalendarEvent.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { logAction } from "../utils/audit.js";

export const listCalendar = asyncHandler(async (req, res) => {
  const events = await CalendarEvent.find().sort({ date: 1 });
  res.json(events);
});

export const createCalendarEvent = asyncHandler(async (req, res) => {
  const event = await CalendarEvent.create(req.body);
  await logAction({ user: req.user, action: "Added calendar event", resource: event.title });
  res.status(201).json(event);
});
