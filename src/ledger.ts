import { Rule, dueDates } from './rules';

// rid: 정기 항목에서 나온 기록이면 그 항목의 id. 한도 계산에서 "날마다 쓰는 돈"과 구분하려고 쓴다.
export type Tx = { id: string; amount: number; date: string; category: string; memo: string; rid?: string };
// noSpend: 무소비로 기록한 날짜들. posterSeen: 프로그램 북 표지를 이미 본 시즌 id.
export type State = { txs: Tx[]; startDay: number; rules: Rule[]; goal: number; noSpend: string[]; posterSeen: string | null };

export const empty: State = { txs: [], startDay: 10, rules: [], goal: 0, noSpend: [], posterSeen: null };
export const newId = () => String(Date.now()) + Math.random().toString(36).slice(2, 6);

export const todayStr = () => {
  const d = new Date();
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
};

// 예전 '카페' 옵션은 '외식'(meal)으로 합쳐졌다.
const fixCat = (c: string) => (c === 'cafe' ? 'meal' : c);
export const migrate = (s: State): State => ({
  ...empty,
  ...s,
  noSpend: s.noSpend ?? [],
  posterSeen: s.posterSeen ?? null,
  txs: (s.txs ?? []).map((t) => ({ ...t, category: fixCat(t.category) })),
  rules: (s.rules ?? []).map((r) => ({ ...r, category: fixCat(r.category) })),
});

// 앱을 열 때 결제일이 지난 정기 항목을 그 날짜로 기록에 채운다.
// id를 "항목:날짜"로 고정해서, 두 기기가 같은 날 각자 채워도 합칠 때 한 건이 된다.
export function applyRules(s: State, today: string): State {
  const txs = [...s.txs];
  const rules = s.rules.map((r) => {
    const due = dueDates(r, today);
    due.forEach((date) => txs.push({ id: `${r.id}:${date}`, amount: r.amount, date, category: r.category, memo: r.memo, rid: r.id }));
    return due.length ? { ...r, posted: due[due.length - 1] } : r;
  });
  return { ...s, txs, rules };
}

// 다른 기기가 먼저 저장했을 때: 기록·정기 항목은 id로 합치고(같은 id면 이 폰 것), 설정값은 이 폰 것.
// 한계: 다른 기기에서 지운 기록이 되살아날 수 있다.
export function merge(server: State, local: State): State {
  const byId = <T extends { id: string }>(a: T[], b: T[]) => [...new Map([...a, ...b].map((x) => [x.id, x])).values()];
  const days = [...new Set([...(server.noSpend ?? []), ...local.noSpend])].sort();
  return { ...local, txs: byId(server.txs ?? [], local.txs), rules: byId(server.rules ?? [], local.rules), noSpend: days };
}

