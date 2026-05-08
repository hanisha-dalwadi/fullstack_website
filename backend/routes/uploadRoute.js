import express from "express";
import multer from "multer";

const router = express.Router();

// storage
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, "uploads/");
  },

  filename: (req, file, cb) => {
    cb(null, Date.now() + "-" + file.originalname);
  },
});

const upload = multer({ storage });


// ================= IMAGE =================
router.post("/image", upload.single("image"), (req, res) => {
  res.json({
    url: `http://localhost:5000/uploads/${req.file.filename}`,
  });
});


// ================= AUDIO =================
router.post("/audio", upload.single("audio"), (req, res) => {
  res.json({
    url: `http://localhost:5000/uploads/${req.file.filename}`,
  });
});


// ================= FILE =================
router.post("/file", upload.single("file"), (req, res) => {
  res.json({
    url: `http://localhost:5000/uploads/${req.file.filename}`,
    fileName: req.file.originalname,
  });
});

export default router;