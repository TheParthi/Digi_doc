# DocVault — Document Management Dashboard

A production-ready Document Management Dashboard built with React (Vite), Node.js/Express, MySQL, and Socket.IO.

---

## Tech Stack

| Layer     | Technology                          |
|-----------|-------------------------------------|
| Frontend  | React 19, Vite, Axios, Socket.IO Client |
| Backend   | Node.js, Express 5, Multer, Socket.IO |
| Database  | MySQL 8+                            |
| Font      | Livvic (Google Fonts)               |

---

## Features

- **Single & Bulk PDF Upload** — drag-and-drop or file picker
- **Per-file Progress Tracking** — individual progress bars, status badges (Pending / Uploading / Complete / Failed)
- **Smart Bulk Notifications** — banner for >3 files; Socket.IO notification emitted on completion
- **Document Table** — file name, size, upload date, status, download button
- **Notification Center** — bell icon with unread badge, mark single/all as read, persisted in DB
- **Real-time Updates** — Socket.IO pushes notifications globally
- **PDF-only Validation** — enforced on both frontend and backend

---

## Project Structure

```
SWS/
├── backend/
│   ├── controllers/
│   │   ├── DocumentController.js
│   │   ├── NotificationController.js
│   │   └── UploadController.js
│   ├── db/
│   │   ├── Connection.js
│   │   └── schema.sql
│   ├── models/
│   │   ├── Document.js
│   │   └── Notification.js
│   ├── routes/
│   │   ├── DocumentRoutes.js
│   │   ├── NotificationRoutes.js
│   │   └── UploadRoutes.js
│   ├── uploads/          ← uploaded PDFs stored here
│   ├── package.json
│   └── server.js
└── frontend/
    ├── src/
    │   ├── components/
    │   │   ├── FileCard.jsx / .css
    │   │   ├── NotificationBell.jsx / .css
    │   │   ├── NotificationPanel.jsx / .css
    │   │   ├── Progressbar.jsx / .css
    │   │   └── UploadSection.jsx / .css
    │   ├── pages/
    │   │   ├── Dashboard.jsx
    │   │   └── Dashboard.css
    │   ├── services/
    │   │   ├── api.js
    │   │   └── socket.js
    │   ├── App.jsx
    │   ├── index.css
    │   └── main.jsx
    ├── index.html
    └── package.json
```

---

## Database Setup

1. Open MySQL and run:

```sql
CREATE DATABASE IF NOT EXISTS document_management;
USE document_management;

CREATE TABLE IF NOT EXISTS documents (
  id INT AUTO_INCREMENT PRIMARY KEY,
  file_name VARCHAR(255) NOT NULL,
  file_size BIGINT NOT NULL,
  file_type VARCHAR(100) NOT NULL,
  upload_date DATETIME DEFAULT CURRENT_TIMESTAMP,
  status ENUM('pending', 'uploading', 'complete', 'failed') DEFAULT 'complete',
  file_path VARCHAR(500) NOT NULL
);

CREATE TABLE IF NOT EXISTS notifications (
  id INT AUTO_INCREMENT PRIMARY KEY,
  message VARCHAR(500) NOT NULL,
  type VARCHAR(50) DEFAULT 'info',
  is_read TINYINT(1) DEFAULT 0,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);
```

2. Update `backend/db/Connection.js` with your MySQL credentials:

```js
const pool = mysql.createPool({
  host: "localhost",
  user: "root",
  password: "YOUR_PASSWORD",   // ← update this
  database: "document_management",
});
```

---

## Installation & Running

### Backend

```bash
cd backend
npm install
npm run dev        # uses nodemon for hot-reload
# or
npm start          # production
```

Backend runs on: `http://localhost:5000`

### Frontend

```bash
cd frontend
npm install
npm run dev
```

Frontend runs on: `http://localhost:5173`

---

## API Reference

### Upload
| Method | Endpoint       | Description              |
|--------|----------------|--------------------------|
| POST   | /api/upload    | Upload one or more PDFs  |

### Documents
| Method | Endpoint                      | Description         |
|--------|-------------------------------|---------------------|
| GET    | /api/documents                | List all documents  |
| GET    | /api/documents/:id/download   | Download a PDF      |

### Notifications
| Method | Endpoint                          | Description              |
|--------|-----------------------------------|--------------------------|
| GET    | /api/notifications                | Get all notifications    |
| PATCH  | /api/notifications/read-all       | Mark all as read         |
| PATCH  | /api/notifications/:id/read       | Mark one as read         |

---

## Socket.IO Events

| Event          | Direction         | Payload                          |
|----------------|-------------------|----------------------------------|
| `notification` | Server → Client   | `{ id, message, type, is_read, created_at }` |

Triggered automatically when a bulk upload (>3 files) completes.

---

## Upload Rules

- Only `.pdf` files accepted (validated on frontend + backend)
- Files stored in `backend/uploads/` with timestamp prefix
- Metadata stored in MySQL `documents` table
- Bulk uploads (>3 files) show a banner and emit a Socket.IO notification on completion

---

## Notes

- No authentication required (out of scope)
- Notifications persist in MySQL — no localStorage used
- All progress bars are per-file (no shared progress bar)
