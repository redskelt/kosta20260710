const db = require('../database');

class Task {
  static create(title, description, priority, category_id, assigned_to, created_by, due_date, callback) {
    const sql = `
      INSERT INTO tasks (title, description, status, priority, category_id, assigned_to, created_by, due_date)
      VALUES (?, ?, 'pending', ?, ?, ?, ?, ?)
    `;
    db.run(sql, [title, description, priority, category_id, assigned_to, created_by, due_date], function(err) {
      if (err) callback(err);
      else callback(null, { id: this.lastID, title, description, status: 'pending', priority, category_id, assigned_to, created_by, due_date });
    });
  }

  static findById(id, callback) {
    const sql = `
      SELECT t.*, u.name as assigned_user, c.name as category_name, cb.name as created_by_name
      FROM tasks t
      LEFT JOIN users u ON t.assigned_to = u.id
      LEFT JOIN categories c ON t.category_id = c.id
      LEFT JOIN users cb ON t.created_by = cb.id
      WHERE t.id = ?
    `;
    db.get(sql, [id], (err, row) => {
      if (err) return callback(err);
      if (!row) return callback(null, null);

      // 태그 조회
      const tagSql = `
        SELECT t.* FROM tags t
        JOIN task_tags tt ON t.id = tt.tag_id
        WHERE tt.task_id = ?
      `;
      db.all(tagSql, [id], (tagErr, tags) => {
        if (tagErr) return callback(tagErr);
        row.tags = tags || [];
        callback(null, row);
      });
    });
  }

  static findAll(filters = {}, callback) {
    let sql = `
      SELECT t.*, u.name as assigned_user, c.name as category_name, cb.name as created_by_name
      FROM tasks t
      LEFT JOIN users u ON t.assigned_to = u.id
      LEFT JOIN categories c ON t.category_id = c.id
      LEFT JOIN users cb ON t.created_by = cb.id
      WHERE 1=1
    `;
    const params = [];

    if (filters.status) {
      sql += ' AND t.status = ?';
      params.push(filters.status);
    }
    if (filters.priority) {
      sql += ' AND t.priority = ?';
      params.push(filters.priority);
    }
    if (filters.category_id) {
      sql += ' AND t.category_id = ?';
      params.push(filters.category_id);
    }
    if (filters.assigned_to) {
      sql += ' AND t.assigned_to = ?';
      params.push(filters.assigned_to);
    }
    if (filters.created_by) {
      sql += ' AND t.created_by = ?';
      params.push(filters.created_by);
    }

    sql += ' ORDER BY t.created_at DESC';

    db.all(sql, params, (err, rows) => {
      if (err) return callback(err);

      if (!rows || rows.length === 0) return callback(null, []);

      let completed = 0;
      rows.forEach((row, index) => {
        const tagSql = `
          SELECT t.* FROM tags t
          JOIN task_tags tt ON t.id = tt.tag_id
          WHERE tt.task_id = ?
        `;
        db.all(tagSql, [row.id], (tagErr, tags) => {
          if (tagErr) return callback(tagErr);
          row.tags = tags || [];
          completed++;
          if (completed === rows.length) {
            callback(null, rows);
          }
        });
      });
    });
  }

  static search(query, callback) {
    const sql = `
      SELECT t.*, u.name as assigned_user, c.name as category_name, cb.name as created_by_name
      FROM tasks t
      LEFT JOIN users u ON t.assigned_to = u.id
      LEFT JOIN categories c ON t.category_id = c.id
      LEFT JOIN users cb ON t.created_by = cb.id
      WHERE t.title LIKE ? OR t.description LIKE ?
      ORDER BY t.created_at DESC
    `;
    const searchTerm = `%${query}%`;
    db.all(sql, [searchTerm, searchTerm], (err, rows) => {
      if (err) return callback(err);

      if (!rows || rows.length === 0) return callback(null, []);

      let completed = 0;
      rows.forEach((row, index) => {
        const tagSql = `
          SELECT t.* FROM tags t
          JOIN task_tags tt ON t.id = tt.tag_id
          WHERE tt.task_id = ?
        `;
        db.all(tagSql, [row.id], (tagErr, tags) => {
          if (tagErr) return callback(tagErr);
          row.tags = tags || [];
          completed++;
          if (completed === rows.length) {
            callback(null, rows);
          }
        });
      });
    });
  }

  static update(id, title, description, status, priority, category_id, assigned_to, due_date, callback) {
    const sql = `
      UPDATE tasks
      SET title = ?, description = ?, status = ?, priority = ?, category_id = ?, assigned_to = ?, due_date = ?, updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `;
    db.run(sql, [title, description, status, priority, category_id, assigned_to, due_date, id], function(err) {
      if (err) callback(err);
      else callback(null, { id, title, description, status, priority, category_id, assigned_to, due_date });
    });
  }

  static addTag(task_id, tag_id, callback) {
    const sql = 'INSERT OR IGNORE INTO task_tags (task_id, tag_id) VALUES (?, ?)';
    db.run(sql, [task_id, tag_id], callback);
  }

  static removeTag(task_id, tag_id, callback) {
    const sql = 'DELETE FROM task_tags WHERE task_id = ? AND tag_id = ?';
    db.run(sql, [task_id, tag_id], callback);
  }

  static delete(id, callback) {
    const sql = 'DELETE FROM tasks WHERE id = ?';
    db.run(sql, [id], callback);
  }
}

module.exports = Task;
