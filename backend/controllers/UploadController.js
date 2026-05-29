const path = require("path");
const Document = require("../models/Document");
const Notification = require("../models/Notification");

const uploadFiles = async (req, res) => {
  try {
    if (!req.files || req.files.length === 0) {
      return res.status(400).json({ error: "No files uploaded." });
    }

    const isBulkUpload = req.files.length > 3;
    const savedDocs = [];
    for (const file of req.files) {
      // Store absolute path to prevent download failures regardless of CWD.
      const id = await Document.create({
        file_name: file.originalname,
        file_size: file.size,
        file_type: file.mimetype,
        file_path: path.resolve(file.path),
        status: "complete",
      });
      const doc = await Document.findById(id);
      savedDocs.push(doc);
    }

    let notification = null;
    if (isBulkUpload) {
      const message = `${savedDocs.length} files uploaded successfully`;
      notification = await Notification.create({ message, type: "success" });
      const io = req.app.get("io");
      if (io) io.emit("notification", notification);
    }

    res.status(200).json({
      message: "Upload successful",
      documents: savedDocs,
      notification,
    });
  } catch (err) {
    console.error("Upload error:", err);
    res.status(500).json({ error: "Upload failed. Please try again." });
  }
};

const notifyBulkComplete = async (req, res) => {
  try {
    const { count } = req.body;
    if (!count || count <= 3) {
      return res.status(400).json({ error: "Bulk notify requires count > 3." });
    }
    const message = `${count} files uploaded successfully`;
    const notification = await Notification.create({ message, type: "success" });
    const io = req.app.get("io");
    if (io) io.emit("notification", notification);
    res.status(200).json({ notification });
  } catch (err) {
    console.error("Notify error:", err);
    res.status(500).json({ error: "Failed to create notification." });
  }
};

module.exports = { uploadFiles, notifyBulkComplete };
