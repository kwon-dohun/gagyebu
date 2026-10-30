import assert from 'node:assert/strict';
import { Rule, dueDates, upcomingExpense } from './rules';

const rule = (day: number, posted: string, amount = -13500): Rule => ({ id: 'r', amount, day, category: 'etc', memo: '넷플릭스', posted });

// 지난달에 입력한 건: 이번 달 결제일이 지났으면 채운다
assert.deepEqual(dueDates(rule(10, '2026-09-10'), '2026-10-30'), ['2026-10-10']);
// 같은 날 저장한 건은 중복으로 채우지 않는다
assert.deepEqual(dueDates(rule(30, '2026-10-30'), '2026-10-30'), []);
assert.deepEqual(dueDates(rule(30, '2026-10-30'), '2026-11-29'), []);
assert.deepEqual(dueDates(rule(30, '2026-10-30'), '2026-11-30'), ['2026-11-30']);
// 앱을 몇 달 안 열었으면 밀린 달을 모두 채운다
assert.deepEqual(dueDates(rule(15, '2026-07-15'), '2026-10-20'), ['2026-08-15', '2026-09-15', '2026-10-15']);
// 31일 결제는 2월 28일로 당기고, 3월 31일은 아직 안 지났으면 제외
assert.deepEqual(dueDates(rule(31, '2026-01-31'), '2026-03-01'), ['2026-02-28']);
// 연말을 넘긴다
assert.deepEqual(dueDates(rule(5, '2026-11-05'), '2027-01-06'), ['2026-12-05', '2027-01-05']);

// 용돈일(11/10) 전에 예정된 금액만 합산한다: 11/3 지출은 포함, 11/10 용돈은 제외, 이미 지난 10/25는 제외
const rules = [rule(25, '2026-10-25', -13500), rule(3, '2026-10-03', -5000), rule(10, '2026-10-10', 550000)];
assert.equal(upcomingExpense(rules, '2026-10-30', '2026-11-10'), 5000); // 25일 결제는 11/25라 범위 밖
assert.equal(upcomingExpense([rule(25, '2026-09-25', -13500)], '2026-10-20', '2026-11-10'), 13500); // 10/25는 범위 안
// 미래 날짜(10/25)로 처음 저장한 정기 지출은 이미 기록이 있으니(posted=10/25) 예정에 또 세지 않는다
assert.equal(upcomingExpense([rule(25, '2026-10-25', -13500)], '2026-10-20', '2026-11-10'), 0);
assert.equal(upcomingExpense([rule(20, '2026-09-20', 30000)], '2026-10-12', '2026-11-10'), 0); // 수입은 세지 않는다
assert.equal(upcomingExpense([], '2026-10-30', '2026-11-10'), 0);
console.log('rules: all passed');
