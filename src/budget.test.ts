import assert from 'node:assert/strict';
import { coach, computeBudget, toneOf } from './budget';
import { addDays, cycleOf } from './cycle';
import { Rule } from './rules';
import type { Tx } from './store';

const tx = (date: string, amount: number, category = 'meal', rid?: string): Tx => ({ id: date + amount + category, date, amount, category, memo: '', rid });
const START = '2026-10-10';
// 용돈 155만 원 ÷ 31일 = 하루 한도 5만 원
const pay = tx(START, 1_550_000, 'allowance');
const at = (day: string) => cycleOf(day, 10);

// 사용자 예시: 하루 한도 5만 원인데 8만 원을 쓰면 3만 원을 아껴야 한다
let b = computeBudget([pay, tx(START, -80_000)], [], START, at(START), 0);
assert.equal(b.D, 50_000);
assert.equal(b.cum, -30_000);
assert.equal(toneOf(b), 'over');

// 다음 날 하나도 안 쓰면: 하루치 한도 5만 원에서 갚을 3만 원을 뺀 2만 원이 오늘 쓸 수 있는 돈
const d2 = addDays(START, 1);
b = computeBudget([pay, tx(START, -80_000)], [], d2, at(d2), 0);
assert.equal(b.cum, 20_000);
assert.equal(b.availStart, 20_000);

// 다음 날 4만 원을 쓰면 누적 −2만 원 (덜 쓴 1만 원이 차감됨)
b = computeBudget([pay, tx(START, -80_000), tx(d2, -40_000)], [], d2, at(d2), 0);
assert.equal(b.cum, -20_000);
assert.equal(b.todayVar, 40_000);

// 정기 지출은 한도에서 미리 빼고, 날마다 쓰는 돈에는 세지 않는다
const posted = tx(START, -13_500, 'etc', 'r1'); // 이미 나간 정기 지출
b = computeBudget([pay, posted], [], START, at(START), 0);
assert.equal(b.D, Math.floor((1_550_000 - 13_500) / 31));
assert.equal(b.varSpent, 0);
const futureRule: Rule = { id: 'r2', amount: -31_000, day: 25, category: 'etc', memo: '구독', posted: '2026-09-25' };
b = computeBudget([pay], [futureRule], START, at(START), 0);
assert.equal(b.D, 49_000); // (1,550,000 − 31,000) ÷ 31
assert.equal(b.fixedUpcoming, 31_000);

// 남길 돈 목표는 한도를 줄인다
b = computeBudget([pay], [], START, at(START), 155_000);
assert.equal(b.D, 45_000);

// 용돈을 아직 안 넣었으면 한도를 말하지 않는다
b = computeBudget([], [], START, at(START), 0);
assert.equal(b.needsIncome, true);
assert.equal(coach([], START, at(START), at(addDays(START, -1)), b).title, '용돈부터 입력해 주세요');

// 코칭: 옷이 이번 달 지출의 거의 전부면 직설적으로 말한다
const day = '2026-10-20';
const txs = [pay, tx('2026-10-12', -180_000, 'cloth'), tx('2026-10-15', -30_000, 'meal')];
b = computeBudget(txs, [], day, at(day), 0);
const c1 = coach(txs, day, at(day), at(addDays(at(day).start, -1)), b);
assert.match(c1.title, /옷에 180,000원/);
assert.match(c1.title, /줄일 필요가 있어요/);

// 코칭: 외식이 지난달보다 6만 원 넘게 늘면 집밥을 권한다
const prevMonth = [tx('2026-09-12', -50_000, 'meal')];
const meals = [pay, ...prevMonth, tx('2026-10-12', -70_000, 'meal'), tx('2026-10-14', -50_000, 'meal'), tx('2026-10-18', -90_000, 'cloth')];
b = computeBudget(meals, [], day, at(day), 0);
const c2 = coach(meals, day, at(day), at(addDays(at(day).start, -1)), b);
assert.match(c2.title, /외식에 2번, 120,000원/);
assert.match(c2.title, /지난달보다 70,000원 늘었어요/);
assert.match(c2.title, /집밥/);

// 코칭: 별일 없으면 페이스 문구, 초과면 아껴야 한다는 문구
b = computeBudget([pay, tx(START, -10_000, 'move')], [], START, at(START), 0);
assert.equal(coach([pay], START, at(START), at(addDays(START, -1)), b).title, '페이스가 좋아요');
b = computeBudget([pay, tx(START, -80_000, 'move')], [], START, at(START), 0);
assert.equal(coach([pay], START, at(START), at(addDays(START, -1)), b).title, '페이스가 빨라요');
assert.match(coach([pay], START, at(START), at(addDays(START, -1)), b).sub, /30,000원이 줄어들어요/);
console.log('budget: all passed');
