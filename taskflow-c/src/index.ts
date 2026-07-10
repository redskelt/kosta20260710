import app from './app.js';

const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
  console.log(`TaskFlow API 서버가 포트 ${PORT}에서 실행 중입니다.`);
});
