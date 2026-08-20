import { Department } from "../models/Department.js";
import { asyncHandler } from "../utils/asyncHandler.js";

export const listDepartments = asyncHandler(async (req, res) => {
  const departments = await Department.find().sort({ name: 1 });
  res.json(departments);
});
