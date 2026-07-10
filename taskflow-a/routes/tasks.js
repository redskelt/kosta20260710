const express = require('express');
const router = express.Router();
const Task = require('../models/task');

// 작업 생성
router.post('/', (req, res) => {
  const { title, description, priority, category_id, assigned_to, created_by, due_date, tags } = req.body;

  if (!title) {
    return res.status(400).json({ error: '작업명은 필수입니다' });
  }

  Task.create(title, description, priority || 'normal', category_id, assigned_to, created_by, due_date, (err, task) => {
    if (err) {
      return res.status(500).json({ error: '작업 생성 실패: ' + err.message });
    }

    // 태그 추가
    if (tags && tags.length > 0) {
      let completed = 0;
      tags.forEach(tag_id => {
        Task.addTag(task.id, tag_id, (tagErr) => {
          if (tagErr) {
            return res.status(500).json({ error: '태그 추가 실패: ' + tagErr.message });
          }
          completed++;
          if (completed === tags.length) {
            Task.findById(task.id, (findErr, fullTask) => {
              if (findErr) {
                return res.status(500).json({ error: '작업 조회 실패: ' + findErr.message });
              }
              res.status(201).json(fullTask);
            });
          }
        });
      });
    } else {
      Task.findById(task.id, (findErr, fullTask) => {
        if (findErr) {
          return res.status(500).json({ error: '작업 조회 실패: ' + findErr.message });
        }
        res.status(201).json(fullTask);
      });
    }
  });
});

// 모든 작업 조회 (필터 지원)
router.get('/', (req, res) => {
  const filters = {};
  if (req.query.status) filters.status = req.query.status;
  if (req.query.priority) filters.priority = req.query.priority;
  if (req.query.category_id) filters.category_id = req.query.category_id;
  if (req.query.assigned_to) filters.assigned_to = req.query.assigned_to;
  if (req.query.created_by) filters.created_by = req.query.created_by;

  Task.findAll(filters, (err, tasks) => {
    if (err) {
      return res.status(500).json({ error: '작업 조회 실패: ' + err.message });
    }
    res.json(tasks);
  });
});

// 작업 검색
router.get('/search/:query', (req, res) => {
  const query = req.params.query;

  if (!query || query.trim().length === 0) {
    return res.status(400).json({ error: '검색어는 필수입니다' });
  }

  Task.search(query, (err, tasks) => {
    if (err) {
      return res.status(500).json({ error: '작업 검색 실패: ' + err.message });
    }
    res.json(tasks);
  });
});

// 특정 작업 조회
router.get('/:id', (req, res) => {
  Task.findById(req.params.id, (err, task) => {
    if (err) {
      return res.status(500).json({ error: '작업 조회 실패: ' + err.message });
    }
    if (!task) {
      return res.status(404).json({ error: '작업을 찾을 수 없습니다' });
    }
    res.json(task);
  });
});

// 작업 수정
router.put('/:id', (req, res) => {
  const { title, description, status, priority, category_id, assigned_to, due_date, tags } = req.body;

  if (!title) {
    return res.status(400).json({ error: '작업명은 필수입니다' });
  }

  Task.update(req.params.id, title, description, status, priority, category_id, assigned_to, due_date, (err, task) => {
    if (err) {
      return res.status(500).json({ error: '작업 수정 실패: ' + err.message });
    }

    // 태그 업데이트
    if (tags && Array.isArray(tags)) {
      const db = require('../database');
      const deleteSql = 'DELETE FROM task_tags WHERE task_id = ?';
      db.run(deleteSql, [req.params.id], (deleteErr) => {
        if (deleteErr) {
          return res.status(500).json({ error: '태그 삭제 실패: ' + deleteErr.message });
        }

        if (tags.length === 0) {
          Task.findById(req.params.id, (findErr, fullTask) => {
            if (findErr) {
              return res.status(500).json({ error: '작업 조회 실패: ' + findErr.message });
            }
            res.json(fullTask);
          });
        } else {
          let completed = 0;
          tags.forEach(tag_id => {
            Task.addTag(req.params.id, tag_id, (tagErr) => {
              if (tagErr) {
                return res.status(500).json({ error: '태그 추가 실패: ' + tagErr.message });
              }
              completed++;
              if (completed === tags.length) {
                Task.findById(req.params.id, (findErr, fullTask) => {
                  if (findErr) {
                    return res.status(500).json({ error: '작업 조회 실패: ' + findErr.message });
                  }
                  res.json(fullTask);
                });
              }
            });
          });
        }
      });
    } else {
      Task.findById(req.params.id, (findErr, fullTask) => {
        if (findErr) {
          return res.status(500).json({ error: '작업 조회 실패: ' + findErr.message });
        }
        res.json(fullTask);
      });
    }
  });
});

// 작업에 태그 추가
router.post('/:id/tags/:tag_id', (req, res) => {
  Task.addTag(req.params.id, req.params.tag_id, (err) => {
    if (err) {
      return res.status(500).json({ error: '태그 추가 실패: ' + err.message });
    }
    Task.findById(req.params.id, (findErr, task) => {
      if (findErr) {
        return res.status(500).json({ error: '작업 조회 실패: ' + findErr.message });
      }
      res.json(task);
    });
  });
});

// 작업에서 태그 제거
router.delete('/:id/tags/:tag_id', (req, res) => {
  Task.removeTag(req.params.id, req.params.tag_id, (err) => {
    if (err) {
      return res.status(500).json({ error: '태그 제거 실패: ' + err.message });
    }
    Task.findById(req.params.id, (findErr, task) => {
      if (findErr) {
        return res.status(500).json({ error: '작업 조회 실패: ' + findErr.message });
      }
      res.json(task);
    });
  });
});

// 작업 삭제
router.delete('/:id', (req, res) => {
  Task.delete(req.params.id, (err) => {
    if (err) {
      return res.status(500).json({ error: '작업 삭제 실패: ' + err.message });
    }
    res.json({ message: '작업이 삭제되었습니다' });
  });
});

module.exports = router;
