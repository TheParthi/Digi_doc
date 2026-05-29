const express = require("express");
const http = require("http");
const { Server } = require("socket.io");
const cors = require("cors");
const path = require("path");
const fs = require("fs");

const uploadRoutes = require("./routes/UploadRoutes");
const documentRoutes = require("./routes/DocumentRoutes");
const notificationRoutes = require("./routes/NotificationRoutes");
const Document = require("./models/Document");

const app = express();
const server = http.createServer(app);
const allowedOrigins = (process.env.FRONTEND_URL || "http://localhost:5173")
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);
const corsOptions = {
  origin(origin, callback) {
    if (!origin || allowedOrigins.includes(origin)) return callback(null, true);
    return callback(new Error("Not allowed by CORS"));
  },
  methods: ["GET", "POST", "PUT", "PATCH", "DELETE"],
};

const io = new Server(server, {
  cors: {
    origin: allowedOrigins,
    methods: corsOptions.methods,
  },
});

app.use(cors(corsOptions));
app.use(express.json());
app.set("io", io);

app.use("/api", uploadRoutes);
app.use("/api", documentRoutes);
app.use("/api", notificationRoutes);
app.use("/uploads", express.static(path.join(__dirname, "uploads")));

const syncExistingUploads = async () => {
  const uploadsDir = path.join(__dirname, "uploads");
  if (!fs.existsSync(uploadsDir)) fs.mkdirSync(uploadsDir, { recursive: true });

  const files = fs
    .readdirSync(uploadsDir, { withFileTypes: true })
    .filter((entry) => entry.isFile() && path.extname(entry.name).toLowerCase() === ".pdf");

  let synced = 0;
  for (const file of files) {
    const filePath = path.join(uploadsDir, file.name);
    const absolutePath = path.resolve(filePath);
    const existing = await Document.findByPath(absolutePath);
    if (existing) continue;

    const stats = fs.statSync(filePath);
    await Document.create({
      file_name: file.name,
      file_size: stats.size,
      file_type: "application/pdf",
      file_path: absolutePath,
      status: "complete",
    });
    synced += 1;
  }

  if (synced > 0) {
    console.log(`Synced ${synced} existing upload(s) into MySQL.`);
  }
};

io.on("connection", (socket) => {
  console.log("Client connected:", socket.id);
  socket.on("disconnect", () => console.log("Client disconnected:", socket.id));
});

const PORT = process.env.PORT || 5000;
syncExistingUploads()
  .catch((err) => {
    console.error("Upload sync failed:", err.message);
  })
  .finally(() => {
    server.listen(PORT, () => console.log(`Server running on http://localhost:${PORT}`));
  });
