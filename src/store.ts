import AsyncStorage from '@react-native-async-storage/async-storage';
import { useCallback, useEffect, useState } from 'react';
import { Rule, dueDates } from './rules';

export type Tx = { id: string; amount: number; date: string; category: string; memo: string };
type State = { txs: Tx[]; startDay: number; rules: Rule[] };

const KEY = 'yongdonjang.v1';
const empty: State = { txs: [], startDay: 10, rules: [] };
const newId = () => String(Date.now()) + Math.random().toString(36).slice(2, 6);

export const todayStr = () => {
  const d = new Date();
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
};

// 앱을 열 때 결제일이 지난 정기 항목을 그 날짜로 기록에 채운다.
function applyRules(s: State, today: string): State {
  const txs = [...s.txs];
  const rules = s.rules.map((r) => {
    const due = dueDates(r, today);
    due.forEach((date) => txs.push({ id: newId(), amount: r.amount, date, category: r.category, memo: r.memo }));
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
        const loaded = { ...empty, ...JSON.parse(raw) } as State;
        const next = applyRules(loaded, todayStr());
        setState(next);
        if (next.txs.length !== loaded.txs.length) AsyncStorage.setItem(KEY, JSON.stringify(next));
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

  const add = (t: Omit<Tx, 'id'>) => update((s) => ({ ...s, txs: [...s.txs, { ...t, id: newId() }] }));
  const remove = (id: string) => update((s) => ({ ...s, txs: s.txs.filter((t) => t.id !== id) }));
  const setStartDay = (startDay: number) => update((s) => ({ ...s, startDay }));
  // 직접 저장한 그 건을 첫 회차로 보고, 자동 입력은 다음 달부터 시작한다.
  const addRule = (t: Omit<Tx, 'id'>) =>
    update((s) => ({ ...s, rules: [...s.rules, { id: newId(), amount: t.amount, day: Number(t.date.slice(8)), category: t.category, memo: t.memo, posted: t.date }] }));
  const removeRule = (id: string) => update((s) => ({ ...s, rules: s.rules.filter((r) => r.id !== id) }));

  return { ...state, ready, add, remove, setStartDay, addRule, removeRule };
}
