const express = require('express');
const router = express.Router();
const Category = require('../models/category');

// 카테고리 생성
router.post('/', (req, res) => {
  const { name, description } = req.body;

  if (!name) {
    return res.status(400).json({ error: '카테고리명은 필수입니다' });
  }

  Category.create(name, description, (err, category) => {
    if (err) {
      return res.status(500).json({ error: '카테고리 생성 실패: ' + err.message });
    }
    res.status(201).json(category);
  });
});

// 모든 카테고리 조회
router.get('/', (req, res) => {
  Category.findAll((err, categories) => {
    if (err) {
      return res.status(500).json({ error: '카테고리 조회 실패: ' + err.message });
    }
    res.json(categories);
  });
});

// 특정 카테고리 조회
router.get('/:id', (req, res) => {
  Category.findById(req.params.id, (err, category) => {
    if (err) {
      return res.status(500).json({ error: '카테고리 조회 실패: ' + err.message });
    }
    if (!category) {
      return res.status(404).json({ error: '카테고리를 찾을 수 없습니다' });
    }
    res.json(category);
  });
});

// 카테고리 수정
router.put('/:id', (req, res) => {
  const { name, description } = req.body;

  if (!name) {
    return res.status(400).json({ error: '카테고리명은 필수입니다' });
  }

  Category.update(req.params.id, name, description, (err, category) => {
    if (err) {
      return res.status(500).json({ error: '카테고리 수정 실패: ' + err.message });
    }
    res.json(category);
  });
});

// 카테고리 삭제
router.delete('/:id', (req, res) => {
  Category.delete(req.params.id, (err) => {
    if (err) {
      return res.status(500).json({ error: '카테고리 삭제 실패: ' + err.message });
    }
    res.json({ message: '카테고리가 삭제되었습니다' });
  });
});

module.exports = router;
