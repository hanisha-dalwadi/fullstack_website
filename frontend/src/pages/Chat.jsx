
import { useEffect, useState, useRef } from "react";
import axios from "axios";
import { socket } from "../socket";
import toast, { Toaster } from "react-hot-toast";
import { FaMicrophone } from "react-icons/fa";
import EmojiPicker from "emoji-picker-react";

export default function Chat() {

  const userId = localStorage.getItem("userId");

  // ================= STATES =================
  const [users, setUsers] = useState([]);
const [selectedUser, setSelectedUser] = useState(null);
const [messages, setMessages] = useState([]);
const [text, setText] = useState("");
const [isRecording, setIsRecording] =useState(false);
  const [showEmoji, setShowEmoji] =useState(false);
  const [onlineUsers, setOnlineUsers] = useState([]);
  const [groups, setGroups] = useState([]);
const [selectedGroup, setSelectedGroup] = useState(null);
const [showGroupModal, setShowGroupModal] = useState(false);
const [groupName, setGroupName] = useState("");
const [selectedMembers, setSelectedMembers] = useState([]);
const [showMembers, setShowMembers] = useState(false);


const removeMember = async (memberId) => {
  try {
    const res = await axios.put(
      `http://localhost:5000/api/groups/remove/${selectedGroup._id}`,
      { memberId }
    );

    setSelectedGroup(res.data);

    setGroups(prev =>
      prev.map(g =>
        g._id === res.data._id ? res.data : g
      )
    );

    toast.success("Member removed");
  } catch {
    toast.error("Failed");
  }
};

// ================= REFS =================
const mediaRecorderRef = useRef();
const chunksRef = useRef([]);

 



  // ================= LOAD USERS =================
  useEffect(() => {

    axios
      .get("http://localhost:5000/api/users")
      .then((res) =>
        setUsers(res.data.filter((u) => u._id !== userId))
      );
}, []);

useEffect(() => {
  axios.get("http://localhost:5000/api/groups")
    .then((res) => {
      const myGroups = res.data.filter((g) =>
        g.members.some((m) =>
          (m._id || m).toString() === userId
        )
      );

      setGroups(myGroups);
    });
},[userId, selectedUser]);

  // ================= LOAD CHAT =================
useEffect(() => {

  if (!selectedUser) return;

  axios
    .get(`http://localhost:5000/api/messages/${userId}/${selectedUser._id}`)
    .then((res) => setMessages(res.data));

}, [selectedUser]);
// ================= LOAD GROUP CHAT =================
// ================= CLEAR CHAT ON SWITCH =================
useEffect(() => {
  setMessages([]);
}, [selectedUser?._id, selectedGroup?._id]);


useEffect(() => {
  if (!groups.length) return;

  groups.forEach((g) => {
    socket.emit("joinGroup", g._id);
  });
}, [groups]);

  // ================= SOCKET =================
useEffect(() => {
  if (!socket.connected) socket.connect();

  socket.emit("join", userId);

 const handleMessage = (msg) => {
  const senderId =
    (msg.sender?._id || msg.sender)?.toString();

  const receiverId =
    (msg.receiver?._id || msg.receiver)?.toString();

  const selectedId =
    selectedUser?._id?.toString();

  if (
    selectedId &&
    (
      senderId === selectedId ||
      receiverId === selectedId
    )
  ) {
    setMessages((prev) => {
      if (prev.some((m) => m._id === msg._id)) return prev;
      return [...prev, msg];
    });
  }
};

const handleGroupMessage = (msg) => {
  if (!msg?._id) return;

  setMessages((prev) => {
    if (prev.some((m) => m._id === msg._id)) return prev;
    return [...prev, msg];
  });
};

  const handleDelete = (id) => {
    setMessages((prev) =>
      prev.filter((m) => m._id !== id)
    );
  };

  const handleSeen = (messageId) => {
    setMessages((prev) =>
      prev.map((m) =>
        m._id === messageId
          ? { ...m, seen: true }
          : m
      )
    );
  };

  socket.off("receiveMessage");
  socket.off("receiveGroupMessage");
  socket.off("messageDeleted");
  socket.off("messageSeen");
  socket.off("getOnlineUsers");

  socket.on("receiveMessage", handleMessage);
  socket.on("receiveGroupMessage", handleGroupMessage);
  socket.on("messageDeleted", handleDelete);
  socket.on("messageSeen", handleSeen);

  socket.on("getOnlineUsers", setOnlineUsers);

  return () => {
    socket.off("receiveMessage", handleMessage);
    socket.off("receiveGroupMessage", handleGroupMessage);
    socket.off("messageDeleted", handleDelete);
    socket.off("messageSeen", handleSeen);
    socket.off("getOnlineUsers", setOnlineUsers);
  };
}, [userId]);
useEffect(() => {

  if (!selectedUser) return;

  messages.forEach((m) => {

    if (
      (m.receiver?._id || m.receiver).toString() === userId &&
      !m.seen
    ) {

      socket.emit(
        "markSeen",
        {
          messageId: m._id,
        }
      );
    }
  });

}, [messages]);


const isUserOnline = (id) => {
  if (!id) return false;
  return onlineUsers.includes(id);
};

const deleteChatUser = (id) => {
  setUsers((prev) =>
    prev.filter((u) => u._id !== id)
  );

  if (selectedUser?._id === id) {
    setSelectedUser(null);
    setMessages([]);
  }

  toast.success("Chat removed");
};

// ================= CREATE GROUP =================
const createGroup = async () => {

  if (!groupName || selectedMembers.length === 0) {
    return toast.error("Enter group details");
  }

  try {

    const res = await axios.post(
      "http://localhost:5000/api/groups/create",
      {
        name: groupName,
        members: [...selectedMembers, userId],
        admin: userId,
      }
    );

    setGroups((prev) => [...prev, res.data]);

    setShowGroupModal(false);

    setGroupName("");
    setSelectedMembers([]);

    toast.success("Group Created");

  } catch (err) {

    console.log(err);

    toast.error("Group create failed");
  }
};

  // ================= SEND TEXT =================
const sendMessage = () => {

  if (!text.trim()) return;

  // GROUP MESSAGE
  if (selectedGroup) {

    socket.emit("sendGroupMessage", {
      groupId: selectedGroup._id,
      sender: userId,
      text,
    });

  }

  // PRIVATE MESSAGE
  else if (selectedUser) {

    socket.emit("sendMessage", {
      sender: userId,
      receiverId: selectedUser._id,
      text,
    });

  }

  setText("");
};

  

  const sendGroupMessage = () => {
  if (!text.trim() || !selectedGroup) return;

  socket.emit("sendGroupMessage", {
    groupId: selectedGroup._id,
    sender: userId,
    text,
  });

  setText("");
};

//send broadcastmsg 
 const sendBroadcast = async () => {
  if (!text.trim()) return;

  for (const user of users) {
    socket.emit("sendMessage", {
      sender: userId,
      receiverId: user._id,
      text,
    });
  }

  toast.success("Broadcast Sent");
  setText("");
};

  // ================= SEND IMAGE =================
const sendImage = async (e) => {
  const file = e.target.files[0];
  if (!file) return;

  const formData = new FormData();
  formData.append("image", file);

  try {
    const res = await axios.post(
      "http://localhost:5000/api/upload/image",
      formData
    );

    const imageUrl = res.data.url;

    if (selectedGroup) {
      socket.emit("sendGroupMessage", {
        groupId: selectedGroup._id,
        sender: userId,
        image: imageUrl,
      });
    } else if (selectedUser) {
      socket.emit("sendMessage", {
        sender: userId,
        receiverId: selectedUser._id,
        image: imageUrl,
      });
    }

    toast.success("Image Sent");

  } catch (err) {
    console.log(err);
    toast.error("Image upload failed");
  }
};

const sendFile = async (e) => {
  const file = e.target.files[0];
  if (!file) return;

  const formData = new FormData();
  formData.append("file", file);

  try {
    const res = await axios.post(
      "http://localhost:5000/api/upload/file",
      formData
    );

    const fileUrl = res.data.url;
    const fileName = res.data.fileName;

    if (selectedGroup) {
      socket.emit("sendGroupMessage", {
        groupId: selectedGroup._id,
        sender: userId,
        file: fileUrl,
        fileName,
      });
    } else if (selectedUser) {
      socket.emit("sendMessage", {
        sender: userId,
        receiverId: selectedUser._id,
        file: fileUrl,
        fileName,
      });
    }

    toast.success("File Sent");

  } catch (err) {
    console.log(err);
    toast.error("File upload failed");
  }
};


  //Call function ADD
  const callUser = (signalData, username) => {
  socket.emit("callUser", {
    userToCall: selectedUser._id,
    from: userId,
    signal: signalData,
    name: username,
  });
};

  // ================= START RECORD =================
 const startRecording = async () => {

  try {

    const stream =
      await navigator.mediaDevices.getUserMedia({
        audio: true,
      });

    const mediaRecorder =
      new MediaRecorder(stream);

    mediaRecorderRef.current =
      mediaRecorder;

    chunksRef.current = [];

    mediaRecorder.start();

    setIsRecording(true);

    mediaRecorder.ondataavailable = (
      e
    ) => {

      if (e.data.size > 0) {
        chunksRef.current.push(e.data);
      }
    };

  } catch (err) {

    console.log(err);

    toast.error("Mic permission denied");
  }
};

  // ================= STOP RECORD =================
const stopRecording = async () => {

  if (!mediaRecorderRef.current)
    return;

  mediaRecorderRef.current.stop();

  mediaRecorderRef.current.onstop =
    async () => {

      const audioBlob = new Blob(
        chunksRef.current,
        {
          type: "audio/webm",
        }
      );

      const formData =
        new FormData();

      formData.append(
        "audio",
        audioBlob,
        "voice.webm"
      );

      try {

        const res =
          await axios.post(
            "http://localhost:5000/api/upload/audio",
            formData
          );

        const audioUrl =
          res.data.url;

      // GROUP AUDIO
if (selectedGroup) {

  socket.emit("sendGroupMessage", {
    groupId: selectedGroup._id,
    sender: userId,
    audio: audioUrl,
  });

}

// PRIVATE AUDIO
else if (selectedUser) {

  socket.emit("sendMessage", {
    sender: userId,
    receiverId: selectedUser._id,
    audio: audioUrl,
  });

}

        toast.success(
          "Voice Sent"
        );

      } catch (err) {

        console.log(err);

        toast.error(
          "Voice upload failed"
        );
      }

      setIsRecording(false);

      mediaRecorderRef.current =
        null;

      chunksRef.current = [];
    };
};

  // ================= DELETE =================
  const deleteMessage = (id) => {

    socket.emit("deleteMessage", id);
  };

  // ================= UI =================
  return (
  <div className="h-screen overflow-hidden flex bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 text-white">

      <Toaster />

      {/* ================= USERS SIDEBAR ================= */}
      <div className="w-[30%] bg-white/10 backdrop-blur-xl border-r border-white/20">

        <div className="p-5 border-b border-white/10">

          <h1 className="text-2xl font-bold">
            Chat<span className="text-pink-400">App</span> 💬
          </h1>

          <p className="text-sm text-white/60 mt-1">
            Welcome back
          </p>

        </div>

        <div className="overflow-y-auto h-[calc(100vh-120px)]">
         

{/* CREATE GROUP BUTTON */}
<button
  type="button"
  onClick={() => {
    setShowGroupModal(true);
    setShowMembers(false);
  }}
  className="bg-pink-500 px-3 py-2 rounded-xl text-sm mt-2 mb-3"
>
  + Create Group
</button>

{/* GROUP LIST */}
{groups.map((g) => (
  <div
    key={g._id}
    onClick={() => {
      setSelectedGroup(g);
      setSelectedUser(null);
    }}
    className="p-2 cursor-pointer hover:bg-white/10 rounded-lg"
  >
    👥 {g.name}
  </div>
))}

{users.map((u) => (

  <div
    key={u._id}
    onClick={() => {
      setSelectedUser(u);
      setSelectedGroup(null);
    }}
    className={`p-4 cursor-pointer border-b border-white/5 hover:bg-white/10 transition ${
      selectedUser?._id === u._id ? "bg-white/10" : ""
    }`}
  >

    <div className="flex items-center gap-3">

      <div className="w-12 h-12 rounded-full bg-pink-500 flex items-center justify-center text-lg font-bold">
        {u.username?.charAt(0).toUpperCase()}
      </div>

      <div className="flex-1">

        <p className="font-semibold">
          {u.username}
        </p>

        {/* ONLINE / OFFLINE TEXT (fixed) */}
      <p className="text-xs">
  {selectedUser && isUserOnline(selectedUser._id)
    ? "Online 🟢"
    : "Offline ⚪"}
</p>

      </div>

      {/* ================= DELETE BUTTON ================= */}
      <button
        onClick={(e) => {
          e.stopPropagation();
          deleteChatUser(u._id);
        }}
        className="text-red-400 text-xs hover:text-red-500"
      >
        Delete
      </button>

    </div>

  </div>

))}

        </div>

      </div>

      {/* ================= CHAT AREA ================= */}
      <div className="flex-1 flex flex-col">

        {/* HEADER */}
      <div className="p-4 border-b border-white/10 bg-white/10 backdrop-blur-xl flex items-center gap-3">

  {selectedGroup ? (
    <>
      <div className="w-10 h-10 rounded-full bg-purple-500 flex items-center justify-center font-bold">
        👥
      </div>

      <div>
        <p className="font-semibold">{selectedGroup.name}</p>

        <button
  onClick={() => {
  setShowMembers(true);
  setShowGroupModal(false);
}}
  className="text-xs text-gray-300 hover:text-pink-400"
>
  {selectedGroup.members.length} participants
</button>
      </div>
    </>
  ) : selectedUser ? (
    <>
      <div className="w-10 h-10 rounded-full bg-pink-500 flex items-center justify-center font-bold">
        {selectedUser.username?.charAt(0).toUpperCase()}
      </div>

      <div>
        <p className="font-semibold">
          {selectedUser.username}
        </p>

        <p className="text-xs">
  {selectedUser
    ? (isUserOnline(selectedUser._id)
        ? "Online 🟢"
        : "Offline ⚪")
    : ""}
</p>
      </div>
    </>
  ) : (
    <p>Select User / Group</p>
  )}
</div>
        {/* ================= MESSAGES ================= */}
        <div className="flex-1 overflow-y-auto p-5 space-y-3">

          {messages.map((m) => (

            <div
              key={m._id}
              className={`flex ${
                (m.sender?._id || m.sender).toString() === userId
                  ? "justify-end"
                  : "justify-start"
              }`}
            >

              <div
                className={`max-w-[300px] px-4 py-3 rounded-2xl shadow-lg ${
                 (m.sender?._id || m.sender).toString() === userId
                    ? "bg-gradient-to-r from-pink-500 to-purple-500"
                    : "bg-white/10 backdrop-blur-lg"
                }`}
              >

                {/* TEXT */}
                {m.text && (
                  <p className="break-words">
                    {m.text}
                  </p>
                )}

                {/* IMAGE */}
                {m.image && (
                  <img
                    src={m.image}
                    alt=""
                    className="rounded-xl mt-2 w-full"
                  />
                )}

                {/* AUDIO */}
                {m.audio && (
                  <audio
                    controls
                    src={m.audio}
                    className="mt-2 w-full"
                  />
                )}
                
                {/* FILE */}
{m.file && (
  <a
    href={m.file}
    target="_blank"
    rel="noreferrer"
    className="block mt-2 bg-white/20 px-3 py-2 rounded-xl"
  >
    📎 {m.fileName}
  </a>
)}

                {/* DELETE */}
                <button
                  onClick={() => deleteMessage(m._id)}
                  className="text-xs text-red-200 mt-2"
                >
                  Delete
                </button>

                {(m.sender?._id || m.sender).toString() === userId && (

  <div className="text-right mt-1 text-xs">

    {m.seen ? (

      <span className="text-blue-300 font-bold">
        ✓✓
      </span>

    ) : (

      <span className="text-gray-300 font-bold">
        ✓
      </span>
    )}

  </div>
)}

              </div>

            </div>
          ))}

        </div>

        {/* ================= INPUT ================= */}
        <div className="p-4 bg-white/10 backdrop-blur-xl border-t border-white/10">

          <div className="flex items-center gap-3">

            <div className="relative flex-1">

  {/* EMOJI PICKER */}
  {showEmoji && (

    <div className="absolute bottom-16 left-0 z-50">

      <EmojiPicker
        theme="dark"
        onEmojiClick={(emojiData) =>
          setText(
            (prev) =>
              prev +
              emojiData.emoji
          )
        }
      />


    </div>
  )}

  <div className="flex items-center gap-2">

    {/* EMOJI BUTTON */}
    <button
      onClick={() =>
        setShowEmoji(
          !showEmoji
        )
      }
      className="bg-white/10 px-4 py-3 rounded-2xl hover:bg-white/20"
    >
      😊
    </button>

    {/* INPUT */}
    <input
      value={text}
      onChange={(e) =>
        setText(e.target.value)
      }
      placeholder="Type message..."
      className="flex-1 p-3 rounded-2xl bg-white/10 border border-white/10 outline-none"
    />

  </div>
</div>

         {/*broadcast button*/}
           <button
  onClick={sendBroadcast}
  className="bg-yellow-500 px-4 py-3 rounded-xl font-bold"
>
   Broadcast
</button>

            {/* IMAGE */}
            <label className="cursor-pointer bg-white/10 px-4 py-3 rounded-2xl hover:bg-white/20">
              📷
             <input
  type="file"
  hidden
  accept="image/*,.pdf,.doc,.docx,.zip,.rar,.txt"
  onChange={sendFile}
/>
            </label>

          {/* MIC */}
<button
  onClick={() => {

    if (isRecording) {

      stopRecording();

    } else {

      startRecording();
    }
  }}
  className={`p-4 rounded-full transition shadow-lg ${
    isRecording
      ? "bg-red-500 animate-pulse"
      : "bg-gradient-to-r from-pink-500 to-purple-500"
  }`}
>
  <FaMicrophone className="text-white text-lg" />
</button>

          <button
  onClick={sendMessage}
  className="
    px-6 py-3
    rounded-2xl
    bg-gradient-to-r
    from-pink-500
    to-purple-500
    hover:scale-105
    hover:shadow-xl
    hover:shadow-pink-500/30
    active:scale-95
    transition-all
    duration-300
    font-semibold
    tracking-wide
    shadow-lg
  "
>
  Send
</button>

          </div>

        </div>

 
{/* ================= CREATE GROUP MODAL ================= */}

{showGroupModal && (
<div className="fixed inset-0 z-[9999] bg-black/80 flex justify-center items-center">

<div className="bg-slate-900 w-[420px] rounded-3xl p-6">

<h2 className="text-xl font-bold mb-5">
Create Group
</h2>

<input
value={groupName}
onChange={(e)=>setGroupName(e.target.value)}
placeholder="Group name"
className="w-full p-4 rounded-xl bg-white/10 mb-5"
/>

<div className="max-h-[350px] overflow-y-auto space-y-3">

{users.map((u)=>(

<div
key={u._id}
onClick={()=>{
if(selectedMembers.includes(u._id)){
setSelectedMembers(
selectedMembers.filter(id=>id!==u._id)
)
}else{
setSelectedMembers([...selectedMembers,u._id])
}
}}
className="flex justify-between p-4 bg-white/10 rounded-xl cursor-pointer"
>

<p>{u.username}</p>

<p>
{selectedMembers.includes(u._id)
?"✅":"⬜"}
</p>

</div>

))}

</div>

<div className="flex gap-3 mt-5">

<button
onClick={createGroup}
className="flex-1 bg-pink-500 py-3 rounded-xl"
>
Create
</button>

<button
onClick={()=>setShowGroupModal(false)}
className="flex-1 bg-gray-700 py-3 rounded-xl"
>
Cancel
</button>

</div>

</div>
</div>
)}

{showMembers && selectedGroup && (
  <div className="fixed inset-0 z-[9999] bg-black/80 flex justify-center items-center">

    <div className="bg-slate-900 w-[430px] rounded-3xl p-6">

      <h2 className="text-xl font-bold mb-1">
        {selectedGroup.name}
      </h2>

      <p className="text-gray-400 mb-5">
        Admin: {selectedGroup.admin?.username} 👑
      </p>

      <div className="space-y-3 max-h-[400px] overflow-y-auto">

        {selectedGroup.members.map((m) => (

          <div
            key={m._id}
            className="flex justify-between items-center bg-white/10 p-4 rounded-xl"
          >

            <div className="flex items-center gap-3">

              <div className="w-11 h-11 rounded-full bg-pink-500 flex items-center justify-center font-bold">
                {m.username?.charAt(0).toUpperCase()}
              </div>

              <div>
                <p>{m.username}</p>

                <p className="text-xs text-gray-400">
                  {selectedGroup.admin?._id === m._id
                    ? "Admin 👑"
                    : "Member"}
                </p>

                <p className="text-xs">
                  {isUserOnline(m._id)
                    ? "Online 🟢"
                    : "Offline ⚪"}
                </p>
              </div>
            </div>

            {/* only admin can remove */}
            {selectedGroup.admin?._id === userId &&
              m._id !== userId && (
                <button
                  onClick={() => removeMember(m._id)}
                  className="bg-red-500 px-3 py-2 rounded-xl"
                >
                  Remove
                </button>
              )}
          </div>
        ))}

      </div>

      <button
        onClick={() => setShowMembers(false)}
        className="w-full mt-5 bg-gray-700 py-3 rounded-xl"
      >
        Close
      </button>

    </div>
  </div>
)}

      </div>

    </div>
  );
 
}














