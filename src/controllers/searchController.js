import { Student } from "../models/Student.js";
import { Teacher } from "../models/Teacher.js";
import { Class } from "../models/Class.js";
import { Subject } from "../models/Subject.js";
import { Announcement } from "../models/Announcement.js";
import { asyncHandler } from "../utils/asyncHandler.js";

// GET /api/search?q=
export const globalSearch = asyncHandler(async (req, res) => {
  const q = (req.query.q || "").trim();
  if (!q) return res.json({ students: [], teachers: [], classes: [], courses: [], announcements: [] });

  const rx = new RegExp(q, "i");
  const [students, teachers, classes, courses, announcements] = await Promise.all([
    Student.find({ $or: [{ firstName: rx }, { lastName: rx }, { studentId: rx }] }).limit(5),
    Teacher.find({ $or: [{ firstName: rx }, { lastName: rx }] }).limit(5),
    Class.find({ name: rx }).limit(5),
    Subject.find({ $or: [{ code: rx }, { name: rx }] }).limit(5),
    Announcement.find({ title: rx }).limit(5),
  ]);

  res.json({ students, teachers, classes, courses, announcements });
});
