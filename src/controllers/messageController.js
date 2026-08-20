import { Conversation } from "../models/Conversation.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { ApiError } from "../utils/ApiError.js";

export const listConversations = asyncHandler(async (req, res) => {
  const conversations = await Conversation.find({ participants: req.user._id })
    .populate("participants", "name role")
    .sort({ updatedAt: -1 });
  res.json(conversations);
});

export const getConversation = asyncHandler(async (req, res) => {
  const conversation = await Conversation.findOne({ _id: req.params.id, participants: req.user._id })
    .populate("participants", "name role")
    .populate("messages.sender", "name");
  if (!conversation) throw ApiError.notFound("Conversation not found.");
  res.json(conversation);
});

// POST /api/messages/conversations  { participantId }  — start or reuse a 1:1 conversation
export const startConversation = asyncHandler(async (req, res) => {
  const { participantId } = req.body;
  if (!participantId) throw ApiError.badRequest("participantId is required.");

  let conversation = await Conversation.findOne({
    participants: { $all: [req.user._id, participantId], $size: 2 },
  });
  if (!conversation) {
    conversation = await Conversation.create({ participants: [req.user._id, participantId], messages: [] });
  }
  res.status(201).json(conversation);
});

// POST /api/messages/conversations/:id/messages  { text }
export const sendMessage = asyncHandler(async (req, res) => {
  const { text } = req.body;
  if (!text?.trim()) throw ApiError.badRequest("Message text is required.");

  const conversation = await Conversation.findOne({ _id: req.params.id, participants: req.user._id });
  if (!conversation) throw ApiError.notFound("Conversation not found.");

  conversation.messages.push({ sender: req.user._id, text });
  await conversation.save();
  res.status(201).json(conversation);
});
