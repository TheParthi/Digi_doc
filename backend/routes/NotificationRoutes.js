const express = require("express");
const { getNotifications, markRead, markAllRead } = require("../controllers/NotificationController");

const router = express.Router();

router.get("/notifications", getNotifications);
// read-all MUST be before /:id/read to avoid Express treating "read-all" as an id
router.patch("/notifications/read-all", markAllRead);
router.patch("/notifications/:id/read", markRead);

module.exports = router;
