const path = require("path");
const fs = require("fs");
const Document = require("../models/Document");

const getDocuments = async (req, res) => {
  try {
    const docs = await Document.findAll();
    res.json(docs);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to fetch documents." });
  }
};

const downloadDocument = async (req, res) => {
  try {
    const doc = await Document.findById(req.params.id);
    if (!doc) return res.status(404).json({ error: "Document not found." });
    if (!fs.existsSync(doc.file_path)) {
      return res.status(404).json({ error: "File not found on disk." });
    }
    res.download(doc.file_path, doc.file_name);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Download failed." });
  }
};

const deleteDocument = async (req, res) => {
  try {
    const doc = await Document.findById(req.params.id);
    if (!doc) return res.status(404).json({ error: "Document not found." });

    // Delete physical file
    if (fs.existsSync(doc.file_path)) {
      fs.unlinkSync(doc.file_path);
    }

    await Document.deleteById(req.params.id);
    res.json({ success: true, message: "Document deleted." });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Delete failed." });
  }
};

const replaceDocument = async (req, res) => {
  try {
    const doc = await Document.findById(req.params.id);
    if (!doc) return res.status(404).json({ error: "Document not found." });
    if (!req.file) return res.status(400).json({ error: "No replacement file provided." });

    // Delete old physical file
    if (fs.existsSync(doc.file_path)) {
      fs.unlinkSync(doc.file_path);
    }

    const updated = await Document.updateById(req.params.id, {
      file_name: req.file.originalname,
      file_size: req.file.size,
      file_type: req.file.mimetype,
      file_path: path.resolve(req.file.path),
    });

    res.json({ success: true, document: updated });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Replace failed." });
  }
};

module.exports = { getDocuments, downloadDocument, deleteDocument, replaceDocument };
