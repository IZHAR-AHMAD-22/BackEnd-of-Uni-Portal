import { Complaint } from "../models/Complaint.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { ApiError } from "../utils/ApiError.js";
import { nextComplaintRefId } from "../utils/ids.js";
import { logAction } from "../utils/audit.js";

// GET /api/complaints — admins see all, everyone else sees only their own
export const listComplaints = asyncHandler(async (req, res) => {
  const filter = req.user.role === "admin" ? {} : { submittedBy: req.user._id };
  const complaints = await Complaint.find(filter).populate("submittedBy", "name email").sort({ createdAt: -1 });
  res.json(complaints);
});

// POST /api/complaints
export const submitComplaint = asyncHandler(async (req, res) => {
  const { subject, category, priority, description } = req.body;
  if (!subject || !category || !description) throw ApiError.unprocessable("Please fill in all required fields.");

  const refId = await nextComplaintRefId();
  const complaint = await Complaint.create({
    refId, subject, category, priority: priority || "medium", description,
    submittedBy: req.user._id,
    role: req.user.role,
    status: "submitted",
    updates: [{ date: new Date(), note: "Complaint submitted." }],
  });

  await logAction({ user: req.user, action: "Submitted complaint", resource: refId });
  res.status(201).json(complaint);
});

// PUT /api/complaints/:id/status (admin)  { status }
export const updateComplaintStatus = asyncHandler(async (req, res) => {
  const { status } = req.body;
  const valid = ["submitted", "under_review", "in_progress", "resolved", "closed"];
  if (!valid.includes(status)) throw ApiError.badRequest("Invalid status.");

  const complaint = await Complaint.findById(req.params.id);
  if (!complaint) throw ApiError.notFound("Complaint not found.");

  complaint.status = status;
  complaint.updates.push({ date: new Date(), note: `Status changed to ${status.replace("_", " ")}.` });
  await complaint.save();

  await logAction({ user: req.user, action: "Updated complaint status", resource: `${complaint.refId} → ${status}` });
  res.json(complaint);
});
