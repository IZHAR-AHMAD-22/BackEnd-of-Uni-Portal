import { Announcement } from "../models/Announcement.js";
import { Notification } from "../models/Notification.js";
import { User } from "../models/User.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { ApiError } from "../utils/ApiError.js";
import { logAction } from "../utils/audit.js";

export const listAnnouncements = asyncHandler(async (req, res) => {
  const announcements = await Announcement.find().sort({ date: -1 });
  res.json(announcements);
});

// POST /api/announcements (admin, teacher)
export const createAnnouncement = asyncHandler(async (req, res) => {
  const { title, category, priority, body } = req.body;
  const announcement = await Announcement.create({
    title, category, priority, body,
    author: req.user._id,
    authorName: req.user.name,
    date: new Date(),
  });

  // Fan out a lightweight notification to everyone — fine at this data scale;
  // a production system would queue this instead of writing inline.
  const recipients = await User.find({ _id: { $ne: req.user._id } }).select("_id");
  await Notification.insertMany(
    recipients.map((u) => ({ user: u._id, category: "announcement", title: `New announcement: ${title}` }))
  );

  await logAction({ user: req.user, action: "Published announcement", resource: title });
  res.status(201).json(announcement);
});

export const deleteAnnouncement = asyncHandler(async (req, res) => {
  const announcement = await Announcement.findByIdAndDelete(req.params.id);
  if (!announcement) throw ApiError.notFound("Announcement not found.");
  await logAction({ user: req.user, action: "Deleted announcement", resource: announcement.title });
  res.json({ success: true });
});
