const express = require("express");
const { getDocuments, downloadDocument } = require("../controllers/DocumentController");

const router = express.Router();

router.get("/documents", getDocuments);
router.get("/documents/:id/download", downloadDocument);

module.exports = router;
