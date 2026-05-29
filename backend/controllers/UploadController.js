const path = require("path");
const Document = require("../models/Document");
const Notification = require("../models/Notification");

const uploadFiles = async (req, res) => {
  try {
    if (!req.files || req.files.length === 0) {
      return res.status(400).json({ error: "No files uploaded." });
    }

    const savedDocs = [];

    for (const file of req.files) {
      const id = await Document.create({
        file_name: file.originalname,
        file_size: file.size,
        file_type: file.mimetype,
        file_path: file.path,
        status: "complete",
      });

      const doc = await Document.findById(id);
      savedDocs.push(doc);
    }

    // Emit Socket.IO notification for bulk uploads (> 3 files)
    if (req.files.length > 3) {
      const message = `${req.files.length} files uploaded successfully`;
      const notification = await Notification.create({ message, type: "success" });
      const io = req.app.get("io");
      if (io) io.emit("notification", notification);
    }

    res.status(200).json({ message: "Upload successful", documents: savedDocs });
  } catch (err) {
    console.error("Upload error:", err);
    res.status(500).json({ error: "Upload failed. Please try again." });
  }
};

module.exports = { uploadFiles };
