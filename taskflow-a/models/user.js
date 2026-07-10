const db = require('../database');

class User {
  static create(name, email, callback) {
    const sql = 'INSERT INTO users (name, email) VALUES (?, ?)';
    db.run(sql, [name, email], function(err) {
      if (err) callback(err);
      else callback(null, { id: this.lastID, name, email });
    });
  }

  static findById(id, callback) {
    const sql = 'SELECT * FROM users WHERE id = ?';
    db.get(sql, [id], callback);
  }

  static findAll(callback) {
    const sql = 'SELECT * FROM users ORDER BY created_at DESC';
    db.all(sql, callback);
  }

  static findByName(name, callback) {
    const sql = 'SELECT * FROM users WHERE name = ?';
    db.get(sql, [name], callback);
  }

  static update(id, name, email, callback) {
    const sql = 'UPDATE users SET name = ?, email = ? WHERE id = ?';
    db.run(sql, [name, email, id], function(err) {
      if (err) callback(err);
      else callback(null, { id, name, email });
    });
  }

  static delete(id, callback) {
    const sql = 'DELETE FROM users WHERE id = ?';
    db.run(sql, [id], callback);
  }
}

module.exports = User;
