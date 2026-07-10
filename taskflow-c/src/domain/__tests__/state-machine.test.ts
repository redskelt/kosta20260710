import { isValidTransition, getValidTransitions } from '../state-machine.js';
import type { TaskStatus } from '../../schemas/validation.js';

describe('상태 전이 규칙 (state-machine)', () => {
  describe('isValidTransition — 허용되는 전이', () => {
    test('진행 전(TODO)에서 진행중(IN_PROGRESS)으로 전이 가능', () => {
      expect(isValidTransition('TODO', 'IN_PROGRESS')).toBe(true);
    });

    test('진행중(IN_PROGRESS)에서 완료(DONE)으로 전이 가능', () => {
      expect(isValidTransition('IN_PROGRESS', 'DONE')).toBe(true);
    });
  });

  describe('isValidTransition — 거부되는 전이: 직행/스킵', () => {
    test('진행 전(TODO)에서 완료(DONE)로 직행 불가', () => {
      expect(isValidTransition('TODO', 'DONE')).toBe(false);
    });
  });

  describe('isValidTransition — 거부되는 전이: 역행/되돌리기', () => {
    test('진행중(IN_PROGRESS)에서 진행 전(TODO)으로 역행 불가', () => {
      expect(isValidTransition('IN_PROGRESS', 'TODO')).toBe(false);
    });

    test('완료(DONE)에서 진행중(IN_PROGRESS)으로 역행 불가', () => {
      expect(isValidTransition('DONE', 'IN_PROGRESS')).toBe(false);
    });

    test('완료(DONE)에서 진행 전(TODO)으로 역행 불가', () => {
      expect(isValidTransition('DONE', 'TODO')).toBe(false);
    });
  });

  describe('isValidTransition — 거부되는 전이: 동일 상태 유지', () => {
    test('진행 전(TODO)에서 진행 전(TODO)으로 유지 불가', () => {
      expect(isValidTransition('TODO', 'TODO')).toBe(false);
    });

    test('진행중(IN_PROGRESS)에서 진행중(IN_PROGRESS)으로 유지 불가', () => {
      expect(isValidTransition('IN_PROGRESS', 'IN_PROGRESS')).toBe(false);
    });

    test('완료(DONE)에서 완료(DONE)로 유지 불가', () => {
      expect(isValidTransition('DONE', 'DONE')).toBe(false);
    });
  });

  describe('isValidTransition — 거부되는 전이: 완료(DONE)는 모든 전이 불가', () => {
    test('완료(DONE)에서 나가려는 모든 전이는 거부된다', () => {
      const toStates: TaskStatus[] = ['TODO', 'IN_PROGRESS', 'DONE'];
      toStates.forEach((toState) => {
        expect(isValidTransition('DONE', toState)).toBe(false);
      });
    });
  });

  describe('isValidTransition — 거부되는 전이: 알수 없는 상태', () => {
    test('알수 없는 상태에서 출발하는 전이는 거부된다', () => {
      expect(isValidTransition('CANCELLED' as TaskStatus, 'TODO')).toBe(false);
      expect(isValidTransition('CANCELLED' as TaskStatus, 'IN_PROGRESS')).toBe(false);
    });

    test('알수 없는 상태로 향하는 전이는 거부된다', () => {
      expect(isValidTransition('TODO', 'CANCELLED' as TaskStatus)).toBe(false);
      expect(isValidTransition('IN_PROGRESS', 'CANCELLED' as TaskStatus)).toBe(false);
    });
  });

  describe('getValidTransitions — 각 상태에서 허용되는 다음 상태 목록', () => {
    test('진행 전(TODO)에서는 진행중(IN_PROGRESS)만 허용', () => {
      expect(getValidTransitions('TODO')).toEqual(['IN_PROGRESS']);
    });

    test('진행중(IN_PROGRESS)에서는 완료(DONE)만 허용', () => {
      expect(getValidTransitions('IN_PROGRESS')).toEqual(['DONE']);
    });

    test('완료(DONE)에서는 어떤 전이도 허용되지 않음(빈 배열)', () => {
      expect(getValidTransitions('DONE')).toEqual([]);
    });

    test('알수 없는 상태는 빈 배열 반환', () => {
      expect(getValidTransitions('CANCELLED' as TaskStatus)).toEqual([]);
    });
  });
});
