import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function check() {
  try {
    const users = await prisma.user.findMany();
    console.log('=== 데이터베이스의 사용자 목록 ===');
    console.log(JSON.stringify(users, null, 2));

    const tasks = await prisma.task.findMany();
    console.log('\n=== 데이터베이스의 작업 목록 ===');
    console.log(JSON.stringify(tasks, null, 2));
  } catch (error) {
    console.error('에러:', error);
  } finally {
    await prisma.$disconnect();
  }
}

check();
