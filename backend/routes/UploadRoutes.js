const express = require("express");
const multer = require("multer");
const path = require("path");
const fs = require("fs");
const { uploadFiles, notifyBulkComplete } = require("../controllers/UploadController");

const router = express.Router();

// Absolute path prevents CWD-relative failures on Windows with nodemon
const uploadsDir = path.join(__dirname, "../uploads");
if (!fs.existsSync(uploadsDir)) fs.mkdirSync(uploadsDir, { recursive: true });

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, uploadsDir),
  filename: (req, file, cb) => cb(null, Date.now() + "-" + file.originalname),
});

const fileFilter = (req, file, cb) => {
  const isPdf =
    file.mimetype === "application/pdf" ||
    path.extname(file.originalname).toLowerCase() === ".pdf";
  isPdf ? cb(null, true) : cb(new Error("Only PDF files are allowed."), false);
};

const upload = multer({ storage, fileFilter });

router.post("/upload", upload.array("files"), uploadFiles);
router.post("/upload/notify-bulk", notifyBulkComplete);

router.use((err, req, res, next) => {
  if (err) return res.status(400).json({ error: err.message });
  next();
});

module.exports = router;
