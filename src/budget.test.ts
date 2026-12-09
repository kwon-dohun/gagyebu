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

// 미래 날짜로 '매달'을 켜고 처음 저장한 지출은 기록과 정기 예정에 두 번 잡히면 안 된다 (한 번만 뺀다)
const netflixRule: Rule = { id: 'r9', amount: -31_000, day: 25, category: 'etc', memo: '넷플릭스', posted: '2026-10-25' };
b = pace([pay, tx('2026-10-25', -31_000, 'etc', 'r9')], '2026-10-20', [netflixRule]);
assert.equal(b.D, 99_000);
assert.equal(b.fixedUpcoming, 31_000);

// ── 미래 날짜로 적어둔 계획 지출: 한도에서 미리 빼고, 그날이 와도 날마다 쓰는 돈에는 세지 않는다 ──
const ticket = tx(dayN(20), -310_000, 'fun', 'planned'); // 20일째 공연 예매(계획)
b = pace([pay, ticket], dayN(5));
assert.equal(b.D, 90_000); // (3,100,000 − 310,000) ÷ 31
assert.equal(b.fixedUpcoming, 310_000);
assert.equal(b.varSpent, 0);
// 그날이 되어도(rid가 planned) 날마다 쓰는 돈이 아니라서 한도는 그대로, 쓴 돈에도 안 센다
b = pace([pay, ticket], dayN(21));
assert.equal(b.D, 90_000);
assert.equal(b.varSpent, 0);
assert.equal(b.fixedUpcoming, 0);
// rid 없이 미래 날짜로 들어있는 예전 기록도 아직 안 온 지출이면 미리 뺀다
b = pace([pay, tx(dayN(20), -310_000, 'fun')], dayN(5));
assert.equal(b.D, 90_000);
// 미래 날짜의 수입은 그날이 오기 전엔 계산에 안 넣는다. 다음 주기(이번 주기가 끝난 뒤) 날짜의 지출도 안 넣는다
b = pace([pay, tx(dayN(20), 500_000, 'job'), tx(addDays(at(START).end, 3), -400_000, 'fun', 'planned')], dayN(5));
assert.equal(b.D, 100_000);
assert.equal(b.bonus, 0);
assert.equal(b.fixedUpcoming, 0);

// 이월 없음: 지난 주기에 10만 원 손해(용돈보다 더 씀)였어도 이번 주기는 이번 용돈으로만 한도를 정한다
const lastMonth = [tx('2026-09-10', 550_000, 'allowance'), tx('2026-09-20', -650_000)];
b = pace([...lastMonth, pay], START);
assert.equal(b.D, 100_000);
assert.equal(b.needsIncome, false);
// 지난 주기에 남긴 돈도 넘어오지 않는다. 이번 용돈을 아직 안 넣었으면 한도를 말하지 않는다
b = pace([tx('2026-09-10', 550_000, 'allowance')], START);
assert.equal(b.needsIncome, true);
assert.equal(b.D, 0);

// 남길 돈 목표는 한도를 줄인다
assert.equal(pace([pay], START, [], 310_000).D, 90_000);

// 용돈을 아직 안 넣었으면 페이스를 말하지 않는다
b = pace([], START);
assert.equal(b.needsIncome, true);
assert.equal(paceMessage(b).lead, '용돈을 입력하면 페이스를 알려줄게요');

// ── 옵션 코칭: 직접 정한 기준(외식 15번, 옷 20만 원, 여가 10만 원) ──
const day = '2026-10-20';
const hints = (txs: Tx[]) => coach(txs, day, at(day));
const meals = (n: number, each = 8_000) => Array.from({ length: n }, (_, i) => tx(addDays(START, i % 10), -each - i, 'meal')); // n번, 금액은 조금씩 다르게
// 옷: 20만 원에 닿으면 말한다. 19만 9천 원은 아직 조용하다
assert.deepEqual(hints([pay, tx('2026-10-12', -199_000, 'cloth')]), []);
let h = hints([pay, tx('2026-10-12', -200_000, 'cloth')]);
assert.deepEqual(h, ['옷에 200,000원 썼어요.\n옷 좀 그만 사요! 😡']);
// 여가: 10만 원
assert.deepEqual(hints([pay, tx('2026-10-12', -99_000, 'fun')]), []);
assert.deepEqual(hints([pay, tx('2026-10-12', -100_000, 'fun')]), ['여가에 100,000원 썼어요.\n그만 좀 놀아요! 😒']);
// 외식: 15번째에 닿으면 말한다. 14번까지는 조용하다 (금액은 상관없다)
assert.deepEqual(hints([pay, ...meals(14)]), []);
h = hints([pay, ...meals(15, 10_000)]);
assert.equal(h.length, 1);
assert.match(h[0], /^외식에 15번, \d[\d,]*원 썼어요\.\n외식이 너무 많아요\. 이제 집에서 밥 먹어요! 😤$/);
// 여러 개가 걸리면 기준을 많이 넘긴 순서로: 옷 40만 원(2배) → 여가 12만 원(1.2배)
h = hints([pay, tx('2026-10-12', -400_000, 'cloth'), tx('2026-10-14', -120_000, 'fun')]);
assert.equal(h.length, 2);
assert.match(h[0], /^옷에 400,000원/);
assert.match(h[1], /^여가에 120,000원/);
// 문장이 끝나면 줄을 바꾸고, 퍼센트는 말하지 않는다
assert.ok(h.every((s) => s.split('\n').length === 2 && !s.includes('%')));
// 정기 지출(구독 등)과 다른 옵션은 세지 않는다
assert.deepEqual(hints([pay, tx('2026-10-12', -300_000, 'cloth', 'r1'), tx('2026-10-13', -400_000, 'etc')]), []);
console.log('budget: all passed');
