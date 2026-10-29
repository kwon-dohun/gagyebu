import assert from 'node:assert/strict';
import { cycleDays, cycleOf, dayAdvice, inCycle, perDay } from './cycle';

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
assert.equal(perDay(535300, cycleOf('2026-10-30', 10)), 48663); // 535,300 ÷ 11 내림
const days = cycleDays(cycleOf('2026-10-30', 10));
assert.equal(days.length, 31);
assert.deepEqual([days[0], days[22], days[30]], ['2026-10-10', '2026-11-01', '2026-11-09']);
// 오늘 시작 잔액 120,000 ÷ 11일 = 10,909 한도, 오늘 10,000 썼으니 909 남음, 이후 10일은 하루 11,000
const adv = dayAdvice(110000, -10000, cycleOf('2026-10-30', 10));
assert.deepEqual(adv, { limit: 10909, rest: 909, tomorrow: 11000 });
assert.equal(dayAdvice(5000, 0, cycleOf('2026-11-09', 10)).tomorrow, null); // 주기 마지막 날
assert.equal(cycleOf('2026-10-30', 10).next, '2026-11-10');
console.log('cycle: all passed');
