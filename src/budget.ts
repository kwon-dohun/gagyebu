import { Cycle } from './cycle';
import { Rule, upcoming } from './rules';
import type { Tx } from './store';
import { nameOf, won } from './theme';

// 하루 한도는 한 달 동안 고정이다. 오늘까지 쌓인 한도에서 쓴 돈을 빼면 누적(cum)이 나온다.
// 한도를 넘기면 cum이 음수로 쌓이고, 덜 쓴 날은 거기서 차감된다. 남은 날로 쪼개 다시 나누지 않는다.
export type Budget = {
  D: number; // 하루 한도
  cum: number; // 누적 여유(+) / 초과(−)
  todayVar: number; // 오늘 쓴 돈(정기 지출 제외)
  varSpent: number; // 이번 달 쓴 돈(정기 지출 제외)
  availStart: number; // 오늘 시작할 때 쓸 수 있던 돈
  fixedUpcoming: number; // 용돈일 전 아직 안 나간 정기 지출
  needsIncome: boolean; // 이번 달 쓸 돈이 아직 하나도 없다
};

export function computeBudget(txs: Tx[], rules: Rule[], today: string, cyc: Cycle, goal: number): Budget {
  let carry = 0;
  let incomeIn = 0;
  let fixedOut = 0;
  let varSpent = 0;
  let todayVar = 0;
  for (const t of txs) {
    if (t.date < cyc.start) carry += t.amount;
    else if (t.date > today) continue;
    else if (t.amount > 0) incomeIn += t.amount;
    else if (t.rid) fixedOut -= t.amount;
    else {
      varSpent -= t.amount;
      if (t.date === today) todayVar -= t.amount;
    }
  }
  const up = upcoming(rules, today, cyc.next);
  // 이번 달 쓸 수 있는 돈 = 이월 + 이번 달 수입 − 정기 지출(나간 것+예정) − 남길 돈
  const pool = carry + incomeIn + up.inc - fixedOut - up.exp - goal;
  const D = Math.max(0, Math.floor(pool / cyc.total));
  const cum = D * cyc.elapsed - varSpent;
  return { D, cum, todayVar, varSpent, availStart: cum + todayVar, fixedUpcoming: up.exp, needsIncome: carry + incomeIn <= 0 };
}

export type Tone = 'ok' | 'warn' | 'over';
export const toneOf = (b: Budget): Tone => (b.cum < 0 ? 'over' : b.availStart > 0 && b.cum / b.availStart < 0.2 ? 'warn' : 'ok');

// 옵션별 쓴 돈과 횟수(정기 지출 제외)
function byCategory(txs: Tx[], from: string, to: string) {
  const m: Record<string, { sum: number; n: number }> = {};
  for (const t of txs) {
    if (t.amount >= 0 || t.rid || t.date < from || t.date > to) continue;
    const e = (m[t.category] ??= { sum: 0, n: 0 });
    e.sum -= t.amount;
    e.n++;
  }
  return m;
}

const HINT_CATS = ['meal', 'cloth', 'fun'] as const;

// 아낄 만한 옵션 하나를 골라 직설적으로 말한다. 지난달보다 많이 늘었거나, 이번 달 지출의 거의 절반이면 대상이다.
function hintFor(txs: Tx[], today: string, cyc: Cycle, prev: Cycle): string {
  const cur = byCategory(txs, cyc.start, today);
  const old = byCategory(txs, prev.start, prev.end);
  const total = Object.values(cur).reduce((a, e) => a + e.sum, 0);
  let best = 0;
  let hint = '';
  for (const id of HINT_CATS) {
    const e = cur[id];
    if (!e || e.sum < best) continue;
    const before = old[id]?.sum ?? 0;
    const share = total > 0 ? e.sum / total : 0;
    const grew = before > 0 && e.sum - before >= 50000 && e.sum >= before * 1.3;
    const heavy = total >= 150000 && share >= 0.45 && e.sum >= 100000;
    if (!grew && !heavy) continue;
    best = e.sum;
    const tail = grew ? ` 지난달보다 ${won(e.sum - before)}원 늘었어요.` : ` 이번 달 지출의 ${Math.round(share * 100)}%예요.`;
    if (id === 'meal') hint = `${nameOf(id)}에 ${e.n}번, ${won(e.sum)}원 썼어요.${tail} 집밥으로 바꾸면 아낄 수 있어요!`;
    else if (id === 'cloth') hint = `${nameOf(id)}에 ${won(e.sum)}원 썼어요.${tail} 옷에 쓰는 돈을 줄일 필요가 있어요!`;
    else hint = `${nameOf(id)}에 ${won(e.sum)}원 썼어요.${tail} 여가비를 줄일 필요가 있어요!`;
  }
  return hint;
}

export type Coach = { title: string; sub: string };

export function coach(txs: Tx[], today: string, cyc: Cycle, prev: Cycle, b: Budget): Coach {
  if (b.needsIncome) return { title: '용돈부터 입력해 주세요', sub: '이번 달 용돈을 수입으로 넣으면 하루 한도를 알려줄게요.' };
  const state = b.cum < 0 ? `누적 ${won(b.cum)}원을 아껴야 해요.` : `누적 ${won(b.cum)}원 여유가 있어요.`;
  const hint = hintFor(txs, today, cyc, prev);
  if (hint) return { title: hint, sub: state };
  if (b.cum < 0) return { title: '페이스가 빨라요', sub: `하루 ${won(b.D)}원보다 덜 쓰는 날마다 ${won(b.cum)}원이 줄어들어요.` };
  return { title: '페이스가 좋아요', sub: `하루 ${won(b.D)}원 기준으로 ${state}` };
}
