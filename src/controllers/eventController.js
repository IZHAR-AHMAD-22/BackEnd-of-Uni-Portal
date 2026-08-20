import { Event } from "../models/Event.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { logAction } from "../utils/audit.js";

export const listEvents = asyncHandler(async (req, res) => {
  const events = await Event.find().sort({ date: 1 });
  res.json(events);
});

export const createEvent = asyncHandler(async (req, res) => {
  const event = await Event.create(req.body);
  await logAction({ user: req.user, action: "Created event", resource: event.title });
  res.status(201).json(event);
});
