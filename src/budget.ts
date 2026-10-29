import { Cycle, addDays } from './cycle';
import { Rule, upcoming } from './rules';
import type { Tx } from './store';
import { nameOf, won } from './theme';

// 하루 한도(D)는 한 달 동안 고정이다. 페이스(pace)는 "오늘까지 쌓인 한도 − 지금까지 쓴 돈"이라서,
// 오늘 쓴 돈은 한도 안이어도 바로 빠지고, 오늘 하루치 한도는 아침부터 들어 있다.
// 중간에 들어온 수입은 한도를 올리지 않고 아낀 돈(bonus)으로 페이스에 더한다.
export type Budget = {
  D: number; // 하루 한도
  pace: number; // 페이스: 여유(+) / 아껴야 할 돈(−)
  todayVar: number; // 오늘 쓴 돈(정기 지출 제외)
  varSpent: number; // 이번 달 쓴 돈(정기 지출 제외)
  bonus: number; // 중간에 들어온 수입(한도에는 안 넣고 아낀 돈으로 더한다)
  fixedUpcoming: number; // 용돈일 전 아직 안 나간 정기 지출
  needsIncome: boolean; // 이번 달 용돈이 아직 하나도 없다
};

// 주기 첫 3일 안에 기록한 '용돈'만 한 달 한도의 기준 수입이다 (하루 이틀 늦게 기록해도 괜찮게).
const BASE_DAYS = 3;

export function computeBudget(txs: Tx[], rules: Rule[], today: string, cyc: Cycle, goal: number): Budget {
  const baseEnd = addDays(cyc.start, BASE_DAYS - 1);
  let carry = 0;
  let baseIn = 0;
  let bonus = 0;
  let fixedOut = 0;
  let varSpent = 0;
  let todayVar = 0;
  for (const t of txs) {
    if (t.date < cyc.start) carry += t.amount;
    else if (t.date > today) continue;
    else if (t.amount > 0) {
      if (t.category === 'allowance' && t.date <= baseEnd) baseIn += t.amount;
      else bonus += t.amount;
    } else if (t.rid) fixedOut -= t.amount;
    else {
      varSpent -= t.amount;
      if (t.date === today) todayVar -= t.amount;
    }
  }
  const up = upcoming(rules, today, cyc.next);
  // 이번 달 쓸 수 있는 돈 = 이월 + 용돈 − 정기 지출(나간 것+예정) − 남길 돈
  const pool = carry + baseIn - fixedOut - up.exp - goal;
  const D = Math.max(0, Math.floor(pool / cyc.total));
  const pace = D * cyc.elapsed - varSpent + bonus;
  return { D, pace, todayVar, varSpent, bonus, fixedUpcoming: up.exp, needsIncome: carry + baseIn <= 0 };
}

export type Tone = 'ok' | 'warn' | 'over';
// 초과는 분홍, 오늘 한도의 80% 이상을 썼으면 주황, 그 외 초록
export const toneOf = (b: Budget): Tone => (b.pace < 0 ? 'over' : b.D > 0 && b.todayVar >= b.D * 0.8 ? 'warn' : 'ok');

// 계기판 메인 문장. amount는 색을 입혀 강조한다.
export type PaceMsg = { lead: string; amount?: number; tail: string };
export function paceMessage(b: Budget): PaceMsg {
  if (b.needsIncome) return { lead: '용돈을 입력하면 페이스를 알려줄게요', tail: '' };
  if (b.pace < 0) return { lead: '', amount: -b.pace, tail: '원을 아껴야 해요!' };
  if (b.pace === 0) return { lead: '페이스 좋아요.\n이대로만 가요!', tail: '' };
  return { lead: '페이스 좋아요.\n이대로만 가면 ', amount: b.pace, tail: '원을 아낄 수 있어요!' };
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
const HINT_MIN = 50000;

// 옷·외식·여가 중 많이 쓴 옵션마다 직설적으로 한 줄씩 말한다(많이 쓴 순, 최대 3줄). 퍼센트 없이 금액만 말한다.
// 대상: 이번 달 쓴 돈이 하루 한도의 3배(최소 5만 원)를 넘었거나, 지난달보다 5만 원 넘게 30% 이상 늘었을 때.
export function coach(txs: Tx[], today: string, cyc: Cycle, prev: Cycle, D: number): string[] {
  const cur = byCategory(txs, cyc.start, today);
  const old = byCategory(txs, prev.start, prev.end);
  const hits: { sum: number; text: string }[] = [];
  for (const id of HINT_CATS) {
    const e = cur[id];
    if (!e) continue;
    const before = old[id]?.sum ?? 0;
    const grew = before > 0 && e.sum - before >= 50000 && e.sum >= before * 1.3;
    if (e.sum < Math.max(HINT_MIN, D * 3) && !grew) continue;
    // 문장이 끝나면 줄을 바꾼다: 쓴 돈 → (늘었으면) 지난달 비교 → 한마디
    const spent = id === 'meal' ? `${nameOf(id)}에 ${e.n}번, ${won(e.sum)}원 썼어요.` : `${nameOf(id)}에 ${won(e.sum)}원 썼어요.`;
    const compare = grew ? `지난달보다 ${won(e.sum - before)}원 늘었어요.` : '';
    const advice = id === 'meal' ? '집밥으로 바꾸면 아낄 수 있어요!' : id === 'cloth' ? '옷에 쓰는 돈을 줄일 필요가 있어요!' : '여가비를 줄일 필요가 있어요!';
    hits.push({ sum: e.sum, text: [spent, compare, advice].filter(Boolean).join('\n') });
  }
  return hits.sort((a, b) => b.sum - a.sum).slice(0, 3).map((h) => h.text);
}
