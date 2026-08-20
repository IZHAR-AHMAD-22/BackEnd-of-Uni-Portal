import { Complaint } from "../models/Complaint.js";

export async function nextComplaintRefId() {
  const count = await Complaint.countDocuments();
  return `CMP-${1000 + count + 1}`;
}
