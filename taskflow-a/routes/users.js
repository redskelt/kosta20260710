const express = require('express');
const router = express.Router();
const User = require('../models/user');

// 사용자 생성
router.post('/', (req, res) => {
  const { name, email } = req.body;

  if (!name) {
    return res.status(400).json({ error: '사용자명은 필수입니다' });
  }

  User.create(name, email, (err, user) => {
    if (err) {
      return res.status(500).json({ error: '사용자 생성 실패: ' + err.message });
    }
    res.status(201).json(user);
  });
});

// 모든 사용자 조회
router.get('/', (req, res) => {
  User.findAll((err, users) => {
    if (err) {
      return res.status(500).json({ error: '사용자 조회 실패: ' + err.message });
    }
    res.json(users);
  });
});

// 특정 사용자 조회
router.get('/:id', (req, res) => {
  User.findById(req.params.id, (err, user) => {
    if (err) {
      return res.status(500).json({ error: '사용자 조회 실패: ' + err.message });
    }
    if (!user) {
      return res.status(404).json({ error: '사용자를 찾을 수 없습니다' });
    }
    res.json(user);
  });
});

// 사용자 수정
router.put('/:id', (req, res) => {
  const { name, email } = req.body;

  if (!name) {
    return res.status(400).json({ error: '사용자명은 필수입니다' });
  }

  User.update(req.params.id, name, email, (err, user) => {
    if (err) {
      return res.status(500).json({ error: '사용자 수정 실패: ' + err.message });
    }
    res.json(user);
  });
});

// 사용자 삭제
router.delete('/:id', (req, res) => {
  User.delete(req.params.id, (err) => {
    if (err) {
      return res.status(500).json({ error: '사용자 삭제 실패: ' + err.message });
    }
    res.json({ message: '사용자가 삭제되었습니다' });
  });
});

module.exports = router;
