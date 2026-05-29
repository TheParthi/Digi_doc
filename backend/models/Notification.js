const pool = require("../db/Connection");

const Notification = {
  async create({ message, type = "info" }) {
    const [result] = await pool.execute(
      "INSERT INTO notifications (message, type) VALUES (?, ?)",
      [message, type]
    );
    const [rows] = await pool.execute(
      "SELECT * FROM notifications WHERE id = ?", [result.insertId]
    );
    return rows[0];
  },

  async findAll() {
    const [rows] = await pool.execute(
      "SELECT * FROM notifications ORDER BY created_at DESC"
    );
    return rows;
  },

  async markRead(id) {
    await pool.execute(
      "UPDATE notifications SET is_read = 1 WHERE id = ?", [id]
    );
  },

  async markAllRead() {
    await pool.execute("UPDATE notifications SET is_read = 1");
  },
};

module.exports = Notification;
