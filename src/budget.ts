import { Cycle, addDays } from './cycle';
import { Rule, upcomingExpense } from './rules';
import type { Tx } from './store';

// 하루 한도(D)는 한 달 동안 고정이다. 페이스(pace)는 "오늘까지 쌓인 한도 − 지금까지 쓴 돈"이라서,
// 오늘 쓴 돈은 한도 안이어도 바로 빠지고, 오늘 하루치 한도는 아침부터 들어 있다.
// 중간에 들어온 수입은 한도를 올리지 않고 아낀 돈(bonus)으로 페이스에 더한다.
export type Budget = {
  D: number; // 하루 한도
  pace: number; // 페이스: 여유(+) / 아껴야 할 돈(−)
  todayVar: number; // 오늘 쓴 돈(정기 지출 제외)
  varSpent: number; // 이번 달 쓴 돈(정기 지출 제외)
  bonus: number; // 중간에 들어온 수입(한도에는 안 넣고 아낀 돈으로 더한다)
  fixedUpcoming: number; // 용돈일 전 아직 안 나간 예정 지출(정기 항목 + 미래 날짜로 적어둔 계획 지출)
  needsIncome: boolean; // 이번 달 용돈이 아직 하나도 없다
};

// 주기 첫 3일 안에 기록한 '용돈'만 한 달 한도의 기준 수입이다 (하루 이틀 늦게 기록해도 괜찮게).
const BASE_DAYS = 3;

export function computeBudget(txs: Tx[], rules: Rule[], today: string, cyc: Cycle, goal: number): Budget {
  const baseEnd = addDays(cyc.start, BASE_DAYS - 1);
  let baseIn = 0;
  let bonus = 0;
  let fixedOut = 0;
  let varSpent = 0;
  let todayVar = 0;
  let plannedAhead = 0; // 미래 날짜로 미리 적어둔 이번 주기 지출(계획 지출)
  for (const t of txs) {
    if (t.date < cyc.start) continue; // 지난 주기는 이월하지 않는다: 매 주기 그 달 수입으로 새로 시작
    if (t.date > today) {
      if (t.amount < 0 && t.date <= cyc.end) plannedAhead -= t.amount;
    } else if (t.amount > 0) {
      if (t.category === 'allowance' && t.date <= baseEnd) baseIn += t.amount;
      else bonus += t.amount;
    } else if (t.rid) fixedOut -= t.amount;
    else {
      varSpent -= t.amount;
      if (t.date === today) todayVar -= t.amount;
    }
  }
  const upExp = upcomingExpense(rules, today, cyc.next);
  // 이번 달 쓸 수 있는 돈 = 용돈 − 정기·계획 지출(나간 것+예정) − 남길 돈
  const pool = baseIn - fixedOut - upExp - plannedAhead - goal;
  const D = Math.max(0, Math.floor(pool / cyc.total));
  const pace = D * cyc.elapsed - varSpent + bonus;
  return { D, pace, todayVar, varSpent, bonus, fixedUpcoming: upExp + plannedAhead, needsIncome: baseIn <= 0 };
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

// 직접 정한 경고 기준: 외식은 횟수, 옷과 여가는 이번 달 쓴 돈. 정기 지출은 세지 않는다.
const MEAL_COUNT = 15;
const CLOTH_LIMIT = 200_000;
const FUN_LIMIT = 100_000;

// 기준에 닿은 항목마다 담당 단원이 직설적으로 한마디 한다(기준을 많이 넘긴 순, 최대 3개).
export type Coach = { who: 'flute' | 'violin' | 'horn'; text: string };
export function coach(txs: Tx[], today: string, cyc: Cycle): Coach[] {
  const cur = byCategory(txs, cyc.start, today);
  const hits: (Coach & { score: number })[] = [];
  const meal = cur.meal;
  if (meal && meal.n >= MEAL_COUNT) hits.push({ score: meal.n / MEAL_COUNT, who: 'flute', text: '외식이 너무 많습니다. 이제 집에서 밥을 먹을 때가 됐어요.' });
  const cloth = cur.cloth;
  if (cloth && cloth.sum >= CLOTH_LIMIT) hits.push({ score: cloth.sum / CLOTH_LIMIT, who: 'violin', text: '옷 지출이 기준을 넘겼습니다. 당분간 옷장은 닫아두는 편이 좋겠습니다.' });
  const fun = cur.fun;
  if (fun && fun.sum >= FUN_LIMIT) hits.push({ score: fun.sum / FUN_LIMIT, who: 'horn', text: '여가 지출이 꽤 큽니다. 이번 주는 연습실에 머무르시죠.' });
  return hits.sort((a, b) => b.score - a.score).slice(0, 3).map(({ who, text }) => ({ who, text }));
}
