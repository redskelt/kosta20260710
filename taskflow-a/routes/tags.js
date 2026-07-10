const express = require('express');
const router = express.Router();
const Tag = require('../models/tag');

// 태그 생성
router.post('/', (req, res) => {
  const { name, color } = req.body;

  if (!name) {
    return res.status(400).json({ error: '태그명은 필수입니다' });
  }

  Tag.create(name, color, (err, tag) => {
    if (err) {
      return res.status(500).json({ error: '태그 생성 실패: ' + err.message });
    }
    res.status(201).json(tag);
  });
});

// 모든 태그 조회
router.get('/', (req, res) => {
  Tag.findAll((err, tags) => {
    if (err) {
      return res.status(500).json({ error: '태그 조회 실패: ' + err.message });
    }
    res.json(tags);
  });
});

// 특정 태그 조회
router.get('/:id', (req, res) => {
  Tag.findById(req.params.id, (err, tag) => {
    if (err) {
      return res.status(500).json({ error: '태그 조회 실패: ' + err.message });
    }
    if (!tag) {
      return res.status(404).json({ error: '태그를 찾을 수 없습니다' });
    }
    res.json(tag);
  });
});

// 태그 수정
router.put('/:id', (req, res) => {
  const { name, color } = req.body;

  if (!name) {
    return res.status(400).json({ error: '태그명은 필수입니다' });
  }

  Tag.update(req.params.id, name, color, (err, tag) => {
    if (err) {
      return res.status(500).json({ error: '태그 수정 실패: ' + err.message });
    }
    res.json(tag);
  });
});

// 태그 삭제
router.delete('/:id', (req, res) => {
  Tag.delete(req.params.id, (err) => {
    if (err) {
      return res.status(500).json({ error: '태그 삭제 실패: ' + err.message });
    }
    res.json({ message: '태그가 삭제되었습니다' });
  });
});

module.exports = router;
