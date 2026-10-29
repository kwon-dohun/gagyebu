import { Cycle } from './cycle';
import { Rule, upcoming } from './rules';
import type { Tx } from './store';
import { nameOf, won } from './theme';

// 하루 한도(D)는 한 달 동안 고정이다. 페이스(pace)는 "어제까지 정산된 누적"에서 시작한다:
//   정산 = D × (오늘 전까지 지난 일수) − 어제까지 쓴 돈
// 오늘 쓴 돈이 오늘 한도(D)를 넘기면 그만큼 바로 깎이고, 덜 쓴 여유는 하루가 끝나야 적립된다.
export type Budget = {
  D: number; // 하루 한도
  pace: number; // 페이스: 여유(+) / 아껴야 할 돈(−)
  todayVar: number; // 오늘 쓴 돈(정기 지출 제외)
  varSpent: number; // 이번 달 쓴 돈(정기 지출 제외)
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
  const settled = D * (cyc.elapsed - 1) - (varSpent - todayVar);
  const pace = settled + Math.min(0, D - todayVar);
  return { D, pace, todayVar, varSpent, fixedUpcoming: up.exp, needsIncome: carry + incomeIn <= 0 };
}

export type Tone = 'ok' | 'warn' | 'over';
// 초과는 분홍, 오늘 한도의 80% 이상을 썼으면 주황, 그 외 초록
export const toneOf = (b: Budget): Tone => (b.pace < 0 ? 'over' : b.D > 0 && b.todayVar >= b.D * 0.8 ? 'warn' : 'ok');

// 계기판 메인 문장. amount는 색을 입혀 강조한다.
export type PaceMsg = { lead: string; amount?: number; tail: string };
export function paceMessage(b: Budget): PaceMsg {
  if (b.needsIncome) return { lead: '용돈을 입력하면 페이스를 알려줄게요', tail: '' };
  if (b.pace < 0) return { lead: '', amount: -b.pace, tail: '원을 아껴야 해요!' };
  if (b.pace === 0) return { lead: '페이스 좋아요. 이대로만 가요!', tail: '' };
  return { lead: '페이스 좋아요. 이대로만 가면 ', amount: b.pace, tail: '원을 아낄 수 있어요!' };
}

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

// 아낄 만한 옵션 하나를 골라 직설적으로 말한다. 지난달보다 많이 늘었거나, 이번 달 지출의 거의 절반이면 대상이다. 없으면 빈 문자열.
export function coach(txs: Tx[], today: string, cyc: Cycle, prev: Cycle): string {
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
    const pct = Math.round(share * 100);
    const tail = grew ? ` 지난달보다 ${won(e.sum - before)}원 늘었어요.` : pct >= 100 ? ' 이번 달 지출이 전부 이거예요.' : ` 이번 달 지출의 ${pct}%예요.`;
    if (id === 'meal') hint = `${nameOf(id)}에 ${e.n}번, ${won(e.sum)}원 썼어요.${tail} 집밥으로 바꾸면 아낄 수 있어요!`;
    else if (id === 'cloth') hint = `${nameOf(id)}에 ${won(e.sum)}원 썼어요.${tail} 옷에 쓰는 돈을 줄일 필요가 있어요!`;
    else hint = `${nameOf(id)}에 ${won(e.sum)}원 썼어요.${tail} 여가비를 줄일 필요가 있어요!`;
  }
  return hint;
}
