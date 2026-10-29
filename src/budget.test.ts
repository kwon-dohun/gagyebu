import assert from 'node:assert/strict';
import { coach, computeBudget, paceMessage, toneOf } from './budget';
import { addDays, cycleOf } from './cycle';
import { Rule } from './rules';
import type { Tx } from './store';

const tx = (date: string, amount: number, category = 'meal', rid?: string): Tx => ({ id: date + amount + category, date, amount, category, memo: '', rid });
const START = '2026-10-10';
const at = (day: string) => cycleOf(day, 10);
const dayN = (n: number) => addDays(START, n - 1); // n일째 날짜
// 용돈 310만 원 ÷ 31일 = 하루 한도 10만 원
const pay = tx(START, 3_100_000, 'allowance');
const pace = (txs: Tx[], day: string, rules: Rule[] = [], goal = 0) => computeBudget(txs, rules, day, at(day), goal);

// ── 사용자 시나리오: 1~3일째는 한도대로(10만 원씩), 4일째에 20만 원을 썼다 ──
const base = [pay, tx(dayN(1), -100_000), tx(dayN(2), -100_000), tx(dayN(3), -100_000), tx(dayN(4), -200_000)];

// 5일째 아침: 4일째까지 한도 40만 원인데 50만 원을 썼으니 10만 원을 아껴야 한다
let b = pace(base, dayN(5));
assert.equal(b.D, 100_000);
assert.equal(b.pace, -100_000);
assert.deepEqual(paceMessage(b), { lead: '', amount: 100_000, tail: '원을 아껴야 해요!' });
assert.equal(toneOf(b), 'over');

// 5일째에 하나도 안 쓰면 6일째 아침: 한도 50만 원 = 쓴 돈 50만 원 → 페이스 좋아요
b = pace(base, dayN(6));
assert.equal(b.pace, 0);
assert.deepEqual(paceMessage(b), { lead: '페이스 좋아요. 이대로만 가요!', tail: '' });

// 6일째도 안 쓰면 7일째 아침: 한도 60만 원, 쓴 돈 50만 원 → 10만 원을 아낄 수 있다
b = pace(base, dayN(7));
assert.equal(b.pace, 100_000);
assert.deepEqual(paceMessage(b), { lead: '페이스 좋아요. 이대로만 가면 ', amount: 100_000, tail: '원을 아낄 수 있어요!' });
assert.equal(toneOf(b), 'ok');

// ── 오늘 쓴 돈의 반영: 한도 안에서 쓰면 페이스는 그대로, 한도를 넘기면 바로 깎인다 ──
b = pace([...base, tx(dayN(5), -30_000)], dayN(5)); // 오늘 3만 원 (한도 10만 원 이내)
assert.equal(b.pace, -100_000);
b = pace([...base, tx(dayN(5), -150_000)], dayN(5)); // 오늘 15만 원 (한도 5만 원 초과)
assert.equal(b.pace, -150_000);
// 하루가 끝나고 다음 날 아침에는 같은 값이 정산으로 나온다
b = pace([...base, tx(dayN(5), -150_000)], dayN(6));
assert.equal(b.pace, -150_000);

// 사용자 예시: 하루 한도 5만 원에 8만 원을 쓰면 3만 원을 아껴야 한다 (첫날)
const pay50 = tx(START, 1_550_000, 'allowance');
b = pace([pay50, tx(START, -80_000)], START);
assert.equal(b.D, 50_000);
assert.equal(b.pace, -30_000);

// 첫날 아침: 페이스 0 → 페이스 좋아요
b = pace([pay], START);
assert.equal(b.pace, 0);
assert.equal(paceMessage(b).lead, '페이스 좋아요. 이대로만 가요!');

// 오늘 한도의 80% 이상 쓰면 주황 신호
b = pace([pay, tx(START, -85_000)], START);
assert.equal(toneOf(b), 'warn');

// ── 정기 지출은 한도에서 미리 빼고, 날마다 쓰는 돈에는 세지 않는다 ──
const posted = tx(START, -13_500, 'etc', 'r1'); // 이미 나간 정기 지출
b = pace([pay, posted], START);
assert.equal(b.D, Math.floor((3_100_000 - 13_500) / 31));
assert.equal(b.varSpent, 0);
const futureRule: Rule = { id: 'r2', amount: -31_000, day: 25, category: 'etc', memo: '구독', posted: '2026-09-25' };
b = pace([pay], START, [futureRule]);
assert.equal(b.D, 99_000); // (3,100,000 − 31,000) ÷ 31
assert.equal(b.fixedUpcoming, 31_000);

// 남길 돈 목표는 한도를 줄인다
assert.equal(pace([pay], START, [], 310_000).D, 90_000);

// 용돈을 아직 안 넣었으면 페이스를 말하지 않는다
b = pace([], START);
assert.equal(b.needsIncome, true);
assert.equal(paceMessage(b).lead, '용돈을 입력하면 페이스를 알려줄게요');

// ── 옵션 코칭 ──
const day = '2026-10-20';
const prevOf = (d: string) => at(addDays(at(d).start, -1));
// 옷이 이번 달 지출의 대부분이면 직설적으로 말한다
let txs = [pay, tx('2026-10-12', -180_000, 'cloth'), tx('2026-10-15', -30_000, 'meal')];
let hint = coach(txs, day, at(day), prevOf(day));
assert.match(hint, /옷에 180,000원/);
assert.match(hint, /줄일 필요가 있어요/);
// 외식이 지난달보다 7만 원 늘면 집밥을 권한다
txs = [pay, tx('2026-09-12', -50_000, 'meal'), tx('2026-10-12', -70_000, 'meal'), tx('2026-10-14', -50_000, 'meal'), tx('2026-10-18', -90_000, 'cloth')];
hint = coach(txs, day, at(day), prevOf(day));
assert.match(hint, /외식에 2번, 120,000원/);
assert.match(hint, /지난달보다 70,000원 늘었어요/);
assert.match(hint, /집밥/);
// 별일 없으면 말하지 않는다
assert.equal(coach([pay, tx('2026-10-12', -10_000, 'move')], day, at(day), prevOf(day)), '');
console.log('budget: all passed');
