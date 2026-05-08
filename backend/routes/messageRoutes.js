import express from "express";

import {
  getMessages,
  sendMessage,
 deleteMessage,
  getGroupMessages,
} from "../controllers/messageController.js";

const router = express.Router();

// ================= PRIVATE MESSAGES =================

// get private chat messages
router.get("/:user1/:user2", getMessages);

// send private message
router.post("/", sendMessage);

// delete message
router.delete("/:id", deleteMessage);

// ================= GROUP MESSAGES =================

// get group messages
router.get("/group/:groupId", getGroupMessages);

export default router;