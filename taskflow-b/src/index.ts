import app from './app.js';
import { initDB } from './db.js';

const PORT = process.env.PORT || 3000;

async function main() {
  try {
    // 데이터베이스 초기화
    initDB();
    console.log('✓ 데이터베이스 연결됨');

    // 서버 시작
    app.listen(PORT, () => {
      console.log(`✓ 서버 실행 중: http://localhost:${PORT}`);
    });
  } catch (error) {
    console.error('❌ 시작 실패:', error);
    process.exit(1);
  }
}

main();
