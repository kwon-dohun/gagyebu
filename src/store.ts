import AsyncStorage from '@react-native-async-storage/async-storage';
import { useCallback, useEffect, useState } from 'react';

export type Tx = { id: string; amount: number; date: string; category: string; memo: string };
type State = { txs: Tx[]; startDay: number };

const KEY = 'yongdonjang.v1';
const empty: State = { txs: [], startDay: 10 };

export const todayStr = () => {
  const d = new Date();
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
};

export function useStore() {
  const [state, setState] = useState<State>(empty);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    AsyncStorage.getItem(KEY)
      .then((raw) => raw && setState({ ...empty, ...JSON.parse(raw) }))
      .finally(() => setReady(true));
  }, []);

  const update = useCallback((fn: (s: State) => State) => {
    setState((s) => {
      const next = fn(s);
      AsyncStorage.setItem(KEY, JSON.stringify(next));
      return next;
    });
  }, []);

  const add = (t: Omit<Tx, 'id'>) =>
    update((s) => ({ ...s, txs: [...s.txs, { ...t, id: String(Date.now()) + Math.random().toString(36).slice(2, 6) }] }));
  const remove = (id: string) => update((s) => ({ ...s, txs: s.txs.filter((t) => t.id !== id) }));
  const setStartDay = (startDay: number) => update((s) => ({ ...s, startDay }));

  return { ...state, ready, add, remove, setStartDay };
}
