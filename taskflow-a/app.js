const express = require('express');
const bodyParser = require('body-parser');
const cors = require('cors');
const db = require('./database');

const app = express();
const PORT = process.env.PORT || 3000;

// 미들웨어
app.use(cors());
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));

// 라우트 임포트
const tasksRouter = require('./routes/tasks');
const usersRouter = require('./routes/users');
const categoriesRouter = require('./routes/categories');
const tagsRouter = require('./routes/tags');

// 라우트 등록
app.use('/api/tasks', tasksRouter);
app.use('/api/users', usersRouter);
app.use('/api/categories', categoriesRouter);
app.use('/api/tags', tagsRouter);

// 루트 엔드포인트
app.get('/api', (req, res) => {
  res.json({
    message: '작업 관리 REST API',
    endpoints: {
      tasks: '/api/tasks',
      users: '/api/users',
      categories: '/api/categories',
      tags: '/api/tags'
    }
  });
});

// 404 처리
app.use((req, res) => {
  res.status(404).json({ error: '엔드포인트를 찾을 수 없습니다' });
});

// 서버 시작
app.listen(PORT, () => {
  console.log(`서버가 http://localhost:${PORT} 에서 실행 중입니다`);
  console.log(`API 문서: http://localhost:${PORT}/api`);
});

module.exports = app;
