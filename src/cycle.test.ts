import assert from 'node:assert/strict';
import { addDays, cycleDays, cycleOf, inCycle, shiftCycle } from './cycle';

// 시작일 당일: 새 주기의 1일차
let c = cycleOf('2026-10-10', 10);
assert.deepEqual([c.start, c.end, c.total, c.elapsed, c.left], ['2026-10-10', '2026-11-09', 31, 1, 31]);

// 시작일 전날: 이전 주기의 마지막날
c = cycleOf('2026-10-09', 10);
assert.deepEqual([c.start, c.end, c.total, c.elapsed, c.left], ['2026-09-10', '2026-10-09', 30, 30, 1]);

// 오늘(10/30): 10/10 주기 21일차, 남은 11일
c = cycleOf('2026-10-30', 10);
assert.deepEqual([c.start, c.elapsed, c.left], ['2026-10-10', 21, 11]);

// 연도 경계: 1월 5일, 시작일 10 → 전년 12월 10일 시작
c = cycleOf('2027-01-05', 10);
assert.deepEqual([c.start, c.end], ['2026-12-10', '2027-01-09']);

// 윤년 2월: 시작일 28, 2028-02-29 → 2/28 시작, 3/27 끝
c = cycleOf('2028-02-29', 28);
assert.deepEqual([c.start, c.end, c.total], ['2028-02-28', '2028-03-27', 29]);

// 시작일 1일은 달력 월과 같다
c = cycleOf('2026-02-15', 1);
assert.deepEqual([c.start, c.end, c.total], ['2026-02-01', '2026-02-28', 28]);

assert.equal(inCycle('2026-10-10', cycleOf('2026-10-30', 10)), true);
assert.equal(inCycle('2026-10-09', cycleOf('2026-10-30', 10)), false);
const days = cycleDays(cycleOf('2026-10-30', 10));
assert.equal(days.length, 31);
assert.deepEqual([days[0], days[22], days[30]], ['2026-10-10', '2026-11-01', '2026-11-09']);
assert.equal(cycleOf('2026-10-30', 10).next, '2026-11-10');
assert.equal(addDays('2026-10-10', -1), '2026-10-09');
assert.equal(addDays('2026-12-31', 1), '2027-01-01');
// 주기 넘기기: 10.10 시작 기준 한 칸 뒤는 9.10~10.09, 두 칸 뒤는 8.10~9.09, 한 칸 앞은 11.10~12.09
const cur = cycleOf('2026-10-30', 10);
assert.equal(shiftCycle(cur, 10, -1).start, '2026-09-10');
assert.equal(shiftCycle(cur, 10, -1).end, '2026-10-09');
assert.equal(shiftCycle(cur, 10, -2).start, '2026-08-10');
assert.equal(shiftCycle(cur, 10, 1).end, '2026-12-09');
assert.equal(shiftCycle(cur, 10, 0).start, cur.start);
console.log('cycle: all passed');
