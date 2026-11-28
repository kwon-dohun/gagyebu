import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';
import * as api from './api';
import { State, Tx, applyRules, empty, merge, migrate, newId, todayStr } from './ledger';

export { todayStr } from './ledger';
export type { State, Tx } from './ledger';
// owner: 이 폰의 기록이 누구 것인지(로그인 이메일). version: 마지막으로 서버와 맞춘 버전. dirty: 서버에 아직 안 올라간 변경이 있다.
type Sync = { owner: string | null; version: number; dirty: boolean };

const KEY = 'yongdonjang.v1';
const SYNC_KEY = 'yongdonjang.sync';

const parse = (raw: string | null): State | null => {
  if (!raw) return null;
  try {
    return migrate({ ...empty, ...JSON.parse(raw) });
  } catch {
    AsyncStorage.setItem(KEY + '.broken', raw); // 빈 상태로 시작하되, 읽지 못한 원본은 남겨둔다
    return null;
  }
};

// 폰 저장이 먼저고 서버는 뒤따른다: 바꾸면 바로 폰에 저장하고, 서버에는 잠깐 뒤 올린다. 실패하면 dirty로 남겨 다음에 다시 올린다.
export function useStore() {
  const [state, setState] = useState<State>(empty);
  const [user, setUser] = useState<string | null>(null);
  const [ready, setReady] = useState(false);
  const cur = useRef(empty);
  const meta = useRef<Sync>({ owner: null, version: 0, dirty: false });
  const busy = useRef(false);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  const apply = (s: State) => {
    cur.current = s;
    setState(s);
    AsyncStorage.setItem(KEY, JSON.stringify(s));
  };
  const saveMeta = (m: Partial<Sync>) => {
    meta.current = { ...meta.current, ...m };
    AsyncStorage.setItem(SYNC_KEY, JSON.stringify(meta.current));
  };

  const upload = async () => {
    if (busy.current || !meta.current.owner || !meta.current.dirty) return;
    busy.current = true;
    try {
      // 올리는 사이에 또 바뀌었거나 충돌을 합쳤으면 한 번 더 올린다
      for (let i = 0; i < 3 && meta.current.dirty; i++) {
        const sent = cur.current;
        const r = await api.push(sent, meta.current.version);
        if (r.status === 200) saveMeta({ version: r.json.version, dirty: cur.current !== sent });
        else if (r.status === 409) {
          saveMeta({ version: r.json.version });
          apply(merge(r.json.data, cur.current));
        } else {
          if (r.status === 401) setUser(null);
          break;
        }
      }
    } catch {
      // 오프라인: dirty로 남겨 두고 다음에 다시
    } finally {
      busy.current = false;
    }
  };

  const pull = async () => {
    try {
      const r = await api.pull();
      if (r.status === 401) return setUser(null);
      if (r.status !== 200) return;
      const server: State | null = r.json.data && migrate({ ...empty, ...r.json.data });
      if (server) {
        const base = meta.current.dirty ? merge(server, cur.current) : server;
        const next = applyRules(base, todayStr());
        apply(next);
        saveMeta({ version: r.json.version, dirty: meta.current.dirty || next.txs.length !== base.txs.length });
      } else saveMeta({ version: 0, dirty: true }); // 서버가 비었다(첫 로그인): 이 폰 것을 올린다
      upload();
    } catch {}
  };

  // 로그인한 사람을 정한다. 이 폰의 기록이 다른 계정 것이면 섞지 않고 비운다.
  const adopt = (email: string | null) => {
    if (email && meta.current.owner && meta.current.owner !== email) {
      apply(empty);
      saveMeta({ version: 0, dirty: false });
    }
    setUser(email);
    if (!email) return;
    saveMeta({ owner: email });
    pull();
  };

  useEffect(() => {
    (async () => {
      const [raw, m] = await Promise.all([AsyncStorage.getItem(KEY), AsyncStorage.getItem(SYNC_KEY)]);
      const local = parse(raw);
      // 동기화 전부터 있던 기록은 아직 서버에 없으니 dirty로 시작한다
      meta.current = m ? JSON.parse(m) : { owner: null, version: 0, dirty: !!local };
      if (local) apply(applyRules(local, todayStr()));
      let email: string | null;
      try {
        email = (await api.session()).json?.user?.email ?? null;
      } catch {
        email = meta.current.owner; // 오프라인이면 마지막 로그인을 믿고 폰 기록으로 쓴다
      }
      adopt(email);
      setReady(true);
    })();
    // 다시 앞으로 오면 서버 것을 받고, 뒤로 가면 남은 변경을 올린다
    const sub = AppState.addEventListener('change', (st) => {
      if (!meta.current.owner) return;
      if (st === 'active') pull();
      else upload();
    });
    return () => sub.remove();
  }, []);

  const update = (fn: (s: State) => State) => {
    apply(fn(cur.current));
    saveMeta({ dirty: true });
    clearTimeout(timer.current);
    timer.current = setTimeout(upload, 400);
  };

  // 성공하면 null, 실패하면 보여줄 문구
  const login = async (email: string, password: string, isNew: boolean) => {
    try {
      const r = await (isNew ? api.signUp(email, password) : api.signIn(email, password));
      if (r.status !== 200) return (r.json?.message as string | undefined) ?? '로그인하지 못했어요';
      adopt(r.json?.user?.email ?? email);
      return null;
    } catch {
      return '인터넷 연결을 확인해 주세요';
    }
  };
  // 남은 변경을 올려 보고 나서 이 폰의 기록을 지운다(다음 사람이 보지 않게)
  const logout = async () => {
    await upload();
    await api.signOut().catch(() => null);
    apply(empty);
    saveMeta({ owner: null, version: 0, dirty: false });
    setUser(null);
  };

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
  // 무소비 기록(같은 날 두 번 눌러도 한 번만)과 프로그램 북 표지 확인
  const addNoSpend = (date: string) => update((s) => ({ ...s, noSpend: s.noSpend.includes(date) ? s.noSpend : [...s.noSpend, date].sort() }));
  const removeNoSpend = (date: string) => update((s) => ({ ...s, noSpend: s.noSpend.filter((d) => d !== date) }));
  const markPoster = (id: string) => update((s) => ({ ...s, posterSeen: id }));
  const removeRule = (id: string) => update((s) => ({ ...s, rules: s.rules.filter((r) => r.id !== id) }));

  return { ...state, ready, user, login, logout, add, remove, edit, setStartDay, setGoal, removeRule, sync, addNoSpend, removeNoSpend, markPoster };
}
