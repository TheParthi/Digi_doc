const express = require("express");
const http = require("http");
const { Server } = require("socket.io");
const cors = require("cors");
const path = require("path");

const uploadRoutes = require("./routes/UploadRoutes");
const documentRoutes = require("./routes/DocumentRoutes");
const notificationRoutes = require("./routes/NotificationRoutes");

const app = express();
const server = http.createServer(app);

const io = new Server(server, {
  cors: { origin: "http://localhost:5173", methods: ["GET", "POST", "PATCH"] },
});

app.use(cors({ origin: "http://localhost:5173" }));
app.use(express.json());

// Make io accessible in controllers via req.app.get("io")
app.set("io", io);

app.use("/api", uploadRoutes);
app.use("/api", documentRoutes);
app.use("/api", notificationRoutes);

// Serve uploaded files statically
app.use("/uploads", express.static(path.join(__dirname, "uploads")));

io.on("connection", (socket) => {
  console.log("Client connected:", socket.id);
  socket.on("disconnect", () => console.log("Client disconnected:", socket.id));
});

const PORT = 5000;
server.listen(PORT, () => console.log(`Server running on http://localhost:${PORT}`));
