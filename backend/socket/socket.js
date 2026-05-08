import { Server } from "socket.io";
import Message from "../models/Message.js";

const onlineUsers = new Map();

export const initSocket = (server) => {
  const io = new Server(server, {
    cors: {
      origin: "http://localhost:5173",
      methods: ["GET", "POST"],
    },
  });

  io.on("connection", (socket) => {
    console.log("⚡ User Connected:", socket.id);

    // JOIN USER
    socket.on("join", (userId) => {
      socket.userId = userId;
      onlineUsers.set(userId, socket.id);

      io.emit("getOnlineUsers", Array.from(onlineUsers.keys()));
    });

    // JOIN GROUP
    socket.on("joinGroup", (groupId) => {
  socket.join(groupId);
});


socket.on("leaveGroup", (groupId) => {
  socket.leave(groupId);
});

    // ================= PRIVATE MESSAGE =================
  socket.on("sendGroupMessage", async (data) => {
  try {
    const msg = await Message.create({
      sender: data.sender,
      group: data.groupId,
      text: data.text || "",
      image: data.image || "",
      audio: data.audio || "",
      file: data.file || "",
      fileName: data.fileName || "",
    });

    const populated = await Message.findById(msg._id)
      .populate("sender");

    // 👇 THIS IS THE KEY LINE (BROADCAST TO WHOLE GROUP)
    io.to(data.groupId).emit("receiveGroupMessage", populated);

  } catch (err) {
    console.log(err);
  }
});

    // ================= GROUP MESSAGE =================
    socket.on("sendGroupMessage", async (data) => {
      try {
        const msg = await Message.create({
          sender: data.sender,
          group: data.groupId,

          text: data.text || "",
          image: data.image || "",
          audio: data.audio || "",

          file: data.file || "",
          fileName: data.fileName || "",
        });

        const populated = await Message.findById(msg._id)
          .populate("sender");

        io.to(data.groupId).emit(
          "receiveGroupMessage",
          populated
        );
      } catch (err) {
        console.log(err);
      }
    });

// ================= BROADCAST =================
socket.on("broadcastMessage", async (data) => {
  try {
    const users = Array.from(onlineUsers.keys());

    for (const userId of users) {
      const msg = await Message.create({
        sender: data.from,
        receiver: userId,
        text: data.text,
        seen: false,
      });

      const populated = await Message.findById(msg._id)
        .populate("sender")
        .populate("receiver");

      io.to(onlineUsers.get(userId)).emit(
        "receiveMessage",
        populated
      );
    }

  } catch (err) {
    console.log("Broadcast Error:", err);
  }
});

    // DELETE
    socket.on("deleteMessage", async (id) => {
      await Message.findByIdAndDelete(id);
      io.emit("messageDeleted", id);
    });

    // SEEN
    socket.on("markSeen", async ({ messageId }) => {
      await Message.findByIdAndUpdate(messageId, {
        seen: true,
      });

      io.emit("messageSeen", messageId);
    });

    // DISCONNECT
    socket.on("disconnect", () => {
      if (socket.userId) {
        onlineUsers.delete(socket.userId);

        io.emit(
          "getOnlineUsers",
          Array.from(onlineUsers.keys())
        );
      }

      console.log("❌ User Disconnected");
    });
  });
};