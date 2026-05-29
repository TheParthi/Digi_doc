const path = require("path");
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

    const absolutePath = path.resolve(doc.file_path);
    res.download(absolutePath, doc.file_name);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Download failed." });
  }
};

module.exports = { getDocuments, downloadDocument };
