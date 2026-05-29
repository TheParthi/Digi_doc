const pool = require("../db/Connection");

const Document = {
  async create({ file_name, file_size, file_type, file_path, status = "complete" }) {
    const [result] = await pool.execute(
      "INSERT INTO documents (file_name, file_size, file_type, file_path, status) VALUES (?, ?, ?, ?, ?)",
      [file_name, file_size, file_type, file_path, status]
    );
    return result.insertId;
  },

  async findAll() {
    const [rows] = await pool.execute(
      "SELECT * FROM documents ORDER BY upload_date DESC"
    );
    return rows;
  },

  async findById(id) {
    const [rows] = await pool.execute("SELECT * FROM documents WHERE id = ?", [id]);
    return rows[0];
  },
};

module.exports = Document;
