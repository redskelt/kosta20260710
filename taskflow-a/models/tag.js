const db = require('../database');

class Tag {
  static create(name, color, callback) {
    const sql = 'INSERT INTO tags (name, color) VALUES (?, ?)';
    db.run(sql, [name, color], function(err) {
      if (err) callback(err);
      else callback(null, { id: this.lastID, name, color });
    });
  }

  static findById(id, callback) {
    const sql = 'SELECT * FROM tags WHERE id = ?';
    db.get(sql, [id], callback);
  }

  static findAll(callback) {
    const sql = 'SELECT * FROM tags ORDER BY created_at DESC';
    db.all(sql, callback);
  }

  static update(id, name, color, callback) {
    const sql = 'UPDATE tags SET name = ?, color = ? WHERE id = ?';
    db.run(sql, [name, color, id], function(err) {
      if (err) callback(err);
      else callback(null, { id, name, color });
    });
  }

  static delete(id, callback) {
    const sql = 'DELETE FROM tags WHERE id = ?';
    db.run(sql, [id], callback);
  }
}

module.exports = Tag;
