import AsyncStorage from '@react-native-async-storage/async-storage';
import { useCallback, useEffect, useState } from 'react';
import { Rule, dueDates } from './rules';

// rid: 정기 항목에서 나온 기록이면 그 항목의 id. 한도 계산에서 "날마다 쓰는 돈"과 구분하려고 쓴다.
export type Tx = { id: string; amount: number; date: string; category: string; memo: string; rid?: string };
type State = { txs: Tx[]; startDay: number; rules: Rule[]; goal: number };

const KEY = 'yongdonjang.v1';
const empty: State = { txs: [], startDay: 10, rules: [], goal: 0 };
const newId = () => String(Date.now()) + Math.random().toString(36).slice(2, 6);

export const todayStr = () => {
  const d = new Date();
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
};

// 예전 '카페' 옵션은 '외식'(meal)으로 합쳐졌다.
const fixCat = (c: string) => (c === 'cafe' ? 'meal' : c);
const migrate = (s: State): State => ({
  ...s,
  txs: s.txs.map((t) => ({ ...t, category: fixCat(t.category) })),
  rules: s.rules.map((r) => ({ ...r, category: fixCat(r.category) })),
});

// 앱을 열 때 결제일이 지난 정기 항목을 그 날짜로 기록에 채운다.
function applyRules(s: State, today: string): State {
  const txs = [...s.txs];
  const rules = s.rules.map((r) => {
    const due = dueDates(r, today);
    due.forEach((date) => txs.push({ id: newId(), amount: r.amount, date, category: r.category, memo: r.memo, rid: r.id }));
    return due.length ? { ...r, posted: due[due.length - 1] } : r;
  });
  return { ...s, txs, rules };
}

export function useStore() {
  const [state, setState] = useState<State>(empty);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    AsyncStorage.getItem(KEY)
      .then((raw) => {
        if (!raw) return;
        let parsed: State;
        try {
          parsed = { ...empty, ...JSON.parse(raw) };
        } catch {
          return AsyncStorage.setItem(KEY + '.broken', raw); // 빈 상태로 시작하되, 읽지 못한 원본은 남겨둔다
        }
        const next = applyRules(migrate(parsed), todayStr());
        setState(next);
        AsyncStorage.setItem(KEY, JSON.stringify(next));
      })
      .finally(() => setReady(true));
  }, []);

  const update = useCallback((fn: (s: State) => State) => {
    setState((s) => {
      const next = fn(s);
      AsyncStorage.setItem(KEY, JSON.stringify(next));
      return next;
    });
  }, []);

  // repeat이면 이 기록을 정기 항목의 첫 회차로 보고, 자동 입력은 다음 달부터 시작한다.
  // 미래 날짜로 적은 지출은 계획 지출('planned')이라 한도에서 미리 빼고, 그날이 와도 날마다 쓰는 돈에는 세지 않는다.
  const add = (t: Omit<Tx, 'id' | 'rid'>, repeat = false) =>
    update((s) => {
      const id = newId();
      const ruleId = repeat ? newId() : undefined;
      const rid = ruleId ?? (t.amount < 0 && t.date > todayStr() ? 'planned' : undefined);
      return {
        ...s,
        txs: [...s.txs, { ...t, id, rid }],
        rules: ruleId ? [...s.rules, { id: ruleId, amount: t.amount, day: Number(t.date.slice(8)), category: t.category, memo: t.memo, posted: t.date }] : s.rules,
      };
    });
  const remove = (id: string) => update((s) => ({ ...s, txs: s.txs.filter((t) => t.id !== id) }));
  const edit = (id: string, t: Omit<Tx, 'id' | 'rid'>) => update((s) => ({ ...s, txs: s.txs.map((x) => (x.id === id ? { ...x, ...t } : x)) }));
  const setStartDay = (startDay: number) => update((s) => ({ ...s, startDay }));
  const setGoal = (goal: number) => update((s) => ({ ...s, goal }));
  // 날짜가 바뀌었을 때(앱을 켜둔 채 밤을 넘긴 경우) 그날 결제일인 정기 항목을 채운다.
  const sync = () => update((s) => applyRules(s, todayStr()));
  const removeRule = (id: string) => update((s) => ({ ...s, rules: s.rules.filter((r) => r.id !== id) }));

  return { ...state, ready, add, remove, edit, setStartDay, setGoal, removeRule, sync };
}
