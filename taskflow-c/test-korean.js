async function testKorean() {
  console.log('=== 한글 테스트 시작 ===\n');

  // 1. 사용자 생성
  console.log('1. 한글 사용자 생성...');
  const userResponse = await fetch('http://localhost:3000/users', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
    },
    body: JSON.stringify({
      email: 'test@example.com',
      name: '테스트사용자',
    }),
  });

  const user = await userResponse.json();
  console.log('생성된 사용자:');
  console.log(user);
  console.log();

  // 2. 작업 생성
  console.log('2. 한글 작업 생성...');
  const taskResponse = await fetch('http://localhost:3000/tasks', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
    },
    body: JSON.stringify({
      title: '첫 번째 작업',
      description: '작업 설명입니다',
      priority: 'HIGH',
      userId: user.id,
    }),
  });

  const task = await taskResponse.json();
  console.log('생성된 작업:');
  console.log(task);
  console.log();

  // 3. 사용자 조회
  console.log('3. 저장된 사용자 조회...');
  const getUserResponse = await fetch(`http://localhost:3000/users/${user.id}`);
  const savedUser = await getUserResponse.json();
  console.log('조회된 사용자:');
  console.log(savedUser);
  console.log();

  // 4. 작업 조회
  console.log('4. 저장된 작업 조회...');
  const getTaskResponse = await fetch(`http://localhost:3000/tasks/${task.id}`);
  const savedTask = await getTaskResponse.json();
  console.log('조회된 작업:');
  console.log(savedTask);
}

testKorean().catch(console.error);
