const express = require("express");
const multer = require("multer");
const path = require("path");
const { uploadFiles } = require("../controllers/UploadController");

const router = express.Router();

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, "uploads/"),
  filename: (req, file, cb) => cb(null, Date.now() + "-" + file.originalname),
});

const fileFilter = (req, file, cb) => {
  const isPdf =
    file.mimetype === "application/pdf" ||
    path.extname(file.originalname).toLowerCase() === ".pdf";
  if (isPdf) cb(null, true);
  else cb(new Error("Only PDF files are allowed."), false);
};

const upload = multer({ storage, fileFilter });

router.post("/upload", upload.array("files"), uploadFiles);

// Multer error handler
router.use((err, req, res, next) => {
  if (err instanceof multer.MulterError || err.message) {
    return res.status(400).json({ error: err.message });
  }
  next(err);
});

module.exports = router;
