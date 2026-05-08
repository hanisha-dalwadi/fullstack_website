import Message from "../models/Message.js";

// ================= GET PRIVATE =================
export const getMessages = async (req, res) => {

  try {

    const messages = await Message.find({
      $or: [
        {
          sender: req.params.user1,
          receiver: req.params.user2,
        },
        {
          sender: req.params.user2,
          receiver: req.params.user1,
        },
      ],
    })
      .populate("sender")
      .populate("receiver")
      .sort({ createdAt: 1 });

    res.json(messages);

  } catch (err) {

    res.status(500).json({
      error: err.message,
    });

  }
};

// ================= SEND =================
export const sendMessage = async (req, res) => {

  try {

    const msg = await Message.create(req.body);

    res.json(msg);

  } catch (err) {

    res.status(500).json({
      error: err.message,
    });

  }
};

// ================= DELETE =================
export const deleteMessage = async (req, res) => {

  try {

    await Message.findByIdAndDelete(
      req.params.id
    );

    res.json({
      success: true,
    });

  } catch (err) {

    res.status(500).json({
      error: err.message,
    });

  }
};

// ================= GROUP =================
export const getGroupMessages = async (req, res) => {

  try {

    const messages = await Message.find({
      groupId: req.params.groupId,
    })
      .populate("sender")
      .sort({ createdAt: 1 });

    res.json(messages);

  } catch (err) {

    res.status(500).json({
      error: err.message,
    });

  }
};