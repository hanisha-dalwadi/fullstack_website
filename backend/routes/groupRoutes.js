import express from "express";
import Group from "../models/Group.js";

const router = express.Router();


// ================= CREATE GROUP =================
router.post("/create", async (req, res) => {
  try {
    const group = await Group.create({
      name: req.body.name,
      members: req.body.members,
      admin: req.body.admin,
    });

    await group.populate("members", "username");
    await group.populate("admin", "username");

    res.json(group);
  } catch (err) {
    res.status(500).json(err);
  }
});


// ================= GET GROUPS =================
router.get("/", async (req, res) => {
  try {
    const groups = await Group.find()
      .populate("members", "username")
      .populate("admin", "username");

    res.json(groups);
  } catch (err) {
    res.status(500).json(err);
  }
});


// ================= REMOVE MEMBER =================
router.put("/remove/:id", async (req, res) => {
  try {
    const group = await Group.findById(req.params.id);

    group.members = group.members.filter(
      (m) => m.toString() !== req.body.memberId
    );

    await group.save();

    await group.populate("members", "username");
    await group.populate("admin", "username");

    res.json(group);

  } catch (err) {
    res.status(500).json(err);
  }
});

export default router;