const db = require('../database');

class Category {
  static create(name, description, callback) {
    const sql = 'INSERT INTO categories (name, description) VALUES (?, ?)';
    db.run(sql, [name, description], function(err) {
      if (err) callback(err);
      else callback(null, { id: this.lastID, name, description });
    });
  }

  static findById(id, callback) {
    const sql = 'SELECT * FROM categories WHERE id = ?';
    db.get(sql, [id], callback);
  }

  static findAll(callback) {
    const sql = 'SELECT * FROM categories ORDER BY created_at DESC';
    db.all(sql, callback);
  }

  static update(id, name, description, callback) {
    const sql = 'UPDATE categories SET name = ?, description = ? WHERE id = ?';
    db.run(sql, [name, description, id], function(err) {
      if (err) callback(err);
      else callback(null, { id, name, description });
    });
  }

  static delete(id, callback) {
    const sql = 'DELETE FROM categories WHERE id = ?';
    db.run(sql, [id], callback);
  }
}

module.exports = Category;
