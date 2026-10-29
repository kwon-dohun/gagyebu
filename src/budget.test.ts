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

// 4일째 기록을 마친 때: 오늘까지 한도 40만 원인데 50만 원을 썼으니 10만 원을 아껴야 한다
let b = pace(base, dayN(4));
assert.equal(b.D, 100_000);
assert.equal(b.pace, -100_000);
assert.deepEqual(paceMessage(b), { lead: '', amount: 100_000, tail: '원을 아껴야 해요!' });
assert.equal(toneOf(b), 'over');

// 5일째에 하나도 안 쓰면 한도 50만 원 = 쓴 돈 50만 원 → 페이스 좋아요
b = pace(base, dayN(5));
assert.equal(b.pace, 0);
assert.deepEqual(paceMessage(b), { lead: '페이스 좋아요.\n이대로만 가요!', tail: '' });

// 6일째도 안 쓰면 한도 60만 원, 쓴 돈 50만 원 → 10만 원을 아낄 수 있다
b = pace(base, dayN(6));
assert.equal(b.pace, 100_000);
assert.deepEqual(paceMessage(b), { lead: '페이스 좋아요.\n이대로만 가면 ', amount: 100_000, tail: '원을 아낄 수 있어요!' });
assert.equal(toneOf(b), 'ok');

// ── 오늘치 포함: 기록하는 즉시 쓴 만큼 줄어든다 (한도 안이어도) ──
const before = pace(base, dayN(6)).pace;
assert.equal(pace([...base, tx(dayN(6), -5_000)], dayN(6)).pace, before - 5_000);
// 사용자 예: 305,880을 아낄 수 있을 때 5,000원을 기록하면 300,880
const surplus = pace([pay, tx(dayN(1), -100_000)], dayN(6)).pace; // 한도 60만 − 쓴 10만 = 50만
assert.equal(pace([pay, tx(dayN(1), -100_000), tx(dayN(6), -5_000)], dayN(6)).pace, surplus - 5_000);

// 사용자 예시: 하루 한도 5만 원에 8만 원을 쓰면 3만 원을 아껴야 한다 (첫날)
const pay50 = tx(START, 1_550_000, 'allowance');
b = pace([pay50, tx(START, -80_000)], START);
assert.equal(b.D, 50_000);
assert.equal(b.pace, -30_000);

// 오늘 한도의 80% 이상 쓰면 주황 신호 (페이스가 플러스일 때)
b = pace([pay, tx(dayN(3), -85_000)], dayN(3));
assert.ok(b.pace > 0);
assert.equal(toneOf(b), 'warn');

// ── 중간 수입은 한도를 올리지 않고 아낀 돈으로 더한다 ──
const job = tx(dayN(5), 100_000, 'job'); // 알바
b = pace([pay, job], dayN(5));
assert.equal(b.D, 100_000); // 한도는 그대로
assert.equal(b.bonus, 100_000);
assert.equal(b.pace, 100_000 * 5 + 100_000);
// 중간에 들어온 '용돈'(명절 등)도 보너스다
b = pace([pay, tx(dayN(8), 50_000, 'allowance')], dayN(8));
assert.equal(b.D, 100_000);
assert.equal(b.bonus, 50_000);
// 주기 첫 3일 안에 기록한 용돈은 한도 기준에 들어간다 (하루 이틀 늦게 기록해도 괜찮게)
b = pace([tx(dayN(3), 3_100_000, 'allowance')], dayN(3));
assert.equal(b.D, 100_000);
assert.equal(b.bonus, 0);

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

// ── 옵션 코칭: 옷·외식·여가 모두, 퍼센트 없이 금액만 ──
const day = '2026-10-20';
const prevOf = (d: string) => at(addDays(at(d).start, -1));
const small = tx(START, 620_000, 'allowance'); // 하루 한도 2만 원 → 코칭 기준은 하루 한도의 3배(6만 원)
const hints = (txs: Tx[]) => coach(txs, day, at(day), prevOf(day), pace(txs, day).D);
assert.equal(pace([small], day).D, 20_000);
// 옷
let h = hints([small, tx('2026-10-12', -180_000, 'cloth')]);
assert.equal(h.length, 1);
assert.match(h[0], /옷에 180,000원 썼어요/);
assert.match(h[0], /줄일 필요가 있어요/);
// 외식과 여가도 똑같이 걸린다
h = hints([small, tx('2026-10-12', -120_000, 'meal'), tx('2026-10-14', -150_000, 'meal'), tx('2026-10-18', -130_000, 'fun')]);
assert.equal(h.length, 2);
assert.match(h[0], /외식에 2번, 270,000원 썼어요/);
assert.match(h[0], /집밥으로 바꾸면/);
assert.match(h[1], /여가에 130,000원 썼어요/);
assert.match(h[1], /여가비를 줄일 필요가 있어요/);
// 퍼센트는 말하지 않는다
assert.ok(h.every((s) => !s.includes('%')));
// 문장이 끝나면 줄을 바꾼다 (쓴 돈 / 한마디)
assert.deepEqual(h[0].split('\n'), ['외식에 2번, 270,000원 썼어요.', '집밥으로 바꾸면 아낄 수 있어요!']);
// 지난달보다 많이 늘면 늘어난 금액을 말한다
h = hints([small, tx('2026-09-12', -50_000, 'meal'), tx('2026-10-12', -70_000, 'meal'), tx('2026-10-14', -50_000, 'meal')]);
assert.match(h[0], /지난달보다 70,000원 늘었어요/);
assert.equal(h[0].split('\n').length, 3); // 쓴 돈 / 지난달 비교 / 한마디
// 조금만 썼거나 해당 옵션이 아니면 말하지 않는다
assert.deepEqual(hints([small, tx('2026-10-12', -30_000, 'meal'), tx('2026-10-13', -400_000, 'etc')]), []);
console.log('budget: all passed');
