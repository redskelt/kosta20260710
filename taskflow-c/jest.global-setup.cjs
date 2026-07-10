const { execSync } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');

module.exports = async function () {
  process.env.NODE_ENV = 'test';
  process.env.DATABASE_URL = 'file:../test.db?connection_limit=1';

  // 이전 실행이 비정상 종료되어 남은 test.db/wal/shm 파일 제거 → 매 실행마다 결정적인 스키마 상태 보장
  const root = path.resolve(__dirname);
  for (const f of ['test.db', 'test.db-journal', 'test.db-wal', 'test.db-shm']) {
    fs.rmSync(path.join(root, f), { force: true });
  }

  // 테스트용 DB에 마이그레이션 적용
  execSync('npx prisma migrate deploy', { stdio: 'inherit', env: process.env });
};
