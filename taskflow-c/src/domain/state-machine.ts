import type { TaskStatus } from '../schemas/validation.js';

// 작업 상태 전이 규칙
// - TODO → IN_PROGRESS: 작업 시작
// - IN_PROGRESS → DONE: 작업 완료
// - DONE: 최종 상태, 어디로도 갈 수 없음
// - 그 외 모든 전이는 불가능 (예: 동일 상태 유지, 되돌리기)
const VALID_TRANSITIONS: Record<TaskStatus, TaskStatus[]> = {
  TODO: ['IN_PROGRESS'],
  IN_PROGRESS: ['DONE'],
  DONE: [],
};

export function isValidTransition(from: TaskStatus, to: TaskStatus): boolean {
  if (from === to) return false;
  return VALID_TRANSITIONS[from]?.includes(to) ?? false;
}

export function getValidTransitions(status: TaskStatus): TaskStatus[] {
  return VALID_TRANSITIONS[status] || [];
}
