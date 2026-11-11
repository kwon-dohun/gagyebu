import { StatusBar } from 'expo-status-bar';
import { useEffect, useRef, useState } from 'react';
import { AppState, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle, Defs, LinearGradient, Path, Stop } from 'react-native-svg';
import AddSheet from './src/AddSheet';
import Backdrop from './src/Backdrop';
import Calendar from './src/Calendar';
import { coach, computeBudget, toneOf } from './src/budget';
import { cycleDays, cycleOf, inCycle, shiftCycle } from './src/cycle';
import Gauge from './src/Gauge';
import Login from './src/Login';
import Orbit from './src/Orbit';
import SettingsSheet from './src/SettingsSheet';
import { Tx, todayStr, useStore } from './src/store';
import { c, colorOf, nameOf, won } from './src/theme';
import Unit from './src/Unit';

const DAYNAME = ['일', '월', '화', '수', '목', '금', '토'];

function Home() {
  const insets = useSafeAreaInsets();
  const store = useStore();
  const [today, setToday] = useState(todayStr());
  const todayRef = useRef(today);
  const [selected, setSelected] = useState(today);
  const [adding, setAdding] = useState(false);
  const [editing, setEditing] = useState<Tx | null>(null);
  const [settings, setSettings] = useState(false);
  const [openId, setOpenId] = useState<string | null>(null);
  const [view, setView] = useState(0); // 달력이 보여주는 주기: 0 = 이번 주기, −1 = 지난 주기, +1 = 다음 주기
  const viewRef = useRef(0); // 넘기기가 연달아 와도(다시 그리기 전) 마지막 값에서 이어 넘기도록

  // 앱을 켜둔 채 날짜가 넘어가면 "오늘"과 선택한 날을 새 날짜로 옮기고 그날 정기 항목을 채운다.
  useEffect(() => {
    const check = () => {
      const now = todayStr();
      const old = todayRef.current;
      if (now === old) return;
      todayRef.current = now;
      setToday(now);
      setSelected((sel) => (sel === old ? now : sel));
      store.sync();
    };
    const sub = AppState.addEventListener('change', (st) => st === 'active' && check());
    const id = setInterval(check, 60_000);
    return () => { sub.remove(); clearInterval(id); };
  }, []);

  if (!store.ready) return <View style={s.root} />;
  if (!store.user) return <Login onSubmit={store.login} />;

  const cyc = cycleOf(today, store.startDay);
  // 아직 안 온 날짜(예정)의 기록은 남은 돈과 쓴 돈에 넣지 않는다. 한도에서 따로 미리 뺀다.
  const spentIn = (c: typeof cyc) => -store.txs.filter((t) => t.amount < 0 && t.date <= today && inCycle(t.date, c)).reduce((a, t) => a + t.amount, 0);
  const spent = spentIn(cyc);
  const day = store.txs.filter((t) => t.date === selected);
  const daySum = day.reduce((a, t) => a + t.amount, 0);
  const [sy, sm, sd] = selected.split('-').map(Number);
  const dn = DAYNAME[new Date(sy, sm - 1, sd).getDay()];
  const md = (d: string) => d.slice(5).replace('-', '.');
  // 앞뒤 어느 쪽으로든 끝없이 넘긴다(날짜는 그때그때 계산하니 미리 만들어둘 게 없다).
  const vc = shiftCycle(cyc, store.startDay, view);
  // 행성은 달력에서 보는 주기의 남은 돈이다(이월 없음): 그 주기 수입 − 쓴 돈. 지난 주기면 그 달이 끝났을 때 남은 돈.
  const balance = store.txs.filter((t) => t.date <= today && inCycle(t.date, vc)).reduce((a, t) => a + t.amount, 0);
  const vSpent = spentIn(vc);
  const go = (n: number) => {
    const v = (viewRef.current += n);
    const nc = shiftCycle(cyc, store.startDay, v);
    setView(v);
    setSelected(inCycle(today, nc) ? today : nc.start);
    setOpenId(null);
  };
  const b = computeBudget(store.txs, store.rules, today, cyc, store.goal);
  const hints = coach(store.txs, today, cyc);

  return (
    <View style={s.root}>
      <Backdrop />
      <ScrollView contentContainerStyle={{ paddingTop: Math.max(4, insets.top - 4), paddingBottom: insets.bottom + 120, paddingHorizontal: 16 }}>
        <View style={s.header}>
          <Text style={s.range}>{md(cyc.start)} – {md(cyc.end)} · 용돈일까지 {cyc.left}일</Text>
          <Pressable onPress={() => setSettings(true)} style={s.gear} accessibilityLabel="설정">
            {/* 톱니바퀴(설정의 표준 아이콘, Lucide 'settings'). 빛살 모양은 라이트·다크 전환으로 오해돼서 바꿨다. */}
            <Svg width={24} height={24} viewBox="0 0 24 24" fill="none" stroke={c.mute} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
              <Path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z" />
              <Circle cx={12} cy={12} r={3} />
            </Svg>
          </Pressable>
        </View>

        <Orbit balance={balance} ratio={balance > 0 ? balance / (balance + vSpent) : 0} />

        <Gauge b={b} tone={toneOf(b)} />

        <View style={{ marginTop: 24 }}>
          <Calendar
            pages={[-1, 0, 1].map((n) => cycleDays(shiftCycle(cyc, store.startDay, view + n)))} title={`${md(vc.start)} – ${md(vc.end)}`} txs={store.txs} today={today} selected={selected}
            onSelect={(d) => { setSelected(d); setOpenId(null); }}
            onPrev={() => go(-1)} onNext={() => go(1)}
          />
        </View>

        <View style={s.dayHead}>
          <Text style={s.dayTitle}>{sm}월 {sd}일 ({dn}){selected > today ? ' · 예정' : ''}</Text>
          {day.length > 0 && <Text style={[s.daySum, { color: daySum < 0 ? c.expense : c.income }]}>{daySum < 0 ? '−' : '+'}{won(daySum)}<Unit size={13} /></Text>}
        </View>
        {day.length === 0 ? (
          <Text style={s.empty}>이 날은 기록이 없어요</Text>
        ) : (
          <View style={s.list}>
            {day.map((t) => (
              <Pressable key={t.id} onPress={() => setOpenId(openId === t.id ? null : t.id)} style={s.item}>
                <View style={s.itemRow}>
                  <View style={[s.itemDot, { backgroundColor: colorOf(t.category) }]} />
                  <Text style={s.itemName} numberOfLines={1}>{t.memo || nameOf(t.category)}</Text>
                  <Text style={[s.itemAmt, { color: t.amount < 0 ? c.text : c.income }]}>{t.amount < 0 ? '−' : '+'}{won(t.amount)}<Unit size={13} /></Text>
                </View>
                {openId === t.id && (
                  <View style={s.rowActions}>
                    <Pressable onPress={() => { setEditing(t); setAdding(true); setOpenId(null); }} style={s.del}>
                      <Text style={s.editText}>수정</Text>
                    </Pressable>
                    <Pressable onPress={() => { store.remove(t.id); setOpenId(null); }} style={s.del}>
                      <Text style={s.delText}>삭제</Text>
                    </Pressable>
                  </View>
                )}
              </Pressable>
            ))}
          </View>
        )}

        <View style={s.advice}>
          {hints.map((h, i) => <Text key={h} style={[s.adviceTitle, i > 0 && { marginTop: 8 }]}>{h}</Text>)}
          {b.fixedUpcoming > 0 && <Text style={s.adviceSub}>예정된 지출 {won(b.fixedUpcoming)}원은 한도에서 미리 뺐어요</Text>}
          <View style={[s.adviceRow, hints.length === 0 && b.fixedUpcoming <= 0 && s.adviceRowBare]}>
            <Text style={s.adviceSub}>이번 달 쓴 돈</Text>
            <Text style={s.adviceSub}>{won(spent)}원</Text>
          </View>
          {b.bonus > 0 && (
            <View style={s.adviceLine}>
              <Text style={s.adviceSub}>뜻밖의 수입</Text>
              <Text style={s.adviceSub}>+{won(b.bonus)}원</Text>
            </View>
          )}
          <Pressable onPress={() => setSettings(true)} style={s.adviceLine} accessibilityLabel="이번 달 목표 설정">
            <Text style={s.adviceSub}>이번 달 목표</Text>
            <Text style={s.adviceSub}>{store.goal > 0 ? `${won(store.goal)}원 남기기` : '정하기 ›'}</Text>
          </Pressable>
        </View>
      </ScrollView>

      <Pressable onPress={() => { setEditing(null); setAdding(true); }} style={[s.fab, { bottom: insets.bottom + 24 }]} accessibilityLabel="기록 추가">
        <Svg width={64} height={64} style={StyleSheet.absoluteFill}>
          <Defs>
            <LinearGradient id="sheen" x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0" stopColor="#ffffff" stopOpacity="0.2" />
              <Stop offset="0.5" stopColor="#ffffff" stopOpacity="0" />
            </LinearGradient>
          </Defs>
          <Circle cx={32} cy={32} r={32} fill="url(#sheen)" />
        </Svg>
        <Svg width={28} height={28} viewBox="0 0 28 28" stroke="#fff" strokeWidth={3} strokeLinecap="round" style={{ zIndex: 1 }}>
          <Path d="M14 5v18M5 14h18" />
        </Svg>
      </Pressable>

      <AddSheet
        visible={adding} date={selected} edit={editing}
        onClose={() => { setAdding(false); setEditing(null); }}
        onSave={(t, repeat) => (editing ? store.edit(editing.id, t) : store.add(t, repeat))}
      />
      <SettingsSheet
        visible={settings} startDay={store.startDay} goal={store.goal} rules={store.rules} user={store.user}
        onLogout={() => { setSettings(false); store.logout(); }}
        onChange={store.setStartDay} onGoal={store.setGoal} onRemoveRule={store.removeRule} onClose={() => setSettings(false)}
      />
      <StatusBar style="light" />
    </View>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <Home />
    </SafeAreaProvider>
  );
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: c.bg },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', height: 44, marginBottom: 12, zIndex: 1 },
  range: { color: c.mute, fontSize: 14 },
  gear: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center', marginRight: -10 },
  dayHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', marginTop: 32, marginBottom: 10 },
  dayTitle: { color: c.text, fontSize: 17, fontWeight: '600' },
  daySum: { fontSize: 15, fontVariant: ['tabular-nums'] },
  empty: { color: c.mute, fontSize: 14, paddingVertical: 12 },
  list: { backgroundColor: c.glass, borderWidth: 1, borderColor: c.glassLine, borderRadius: 18, paddingHorizontal: 16 },
  item: { paddingVertical: 14 },
  itemRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  itemDot: { width: 10, height: 10, borderRadius: 5 },
  itemName: { flex: 1, color: c.text, fontSize: 16 },
  itemAmt: { fontSize: 16, fontVariant: ['tabular-nums'] },
  rowActions: { flexDirection: 'row', justifyContent: 'flex-end', gap: 8, marginTop: 10 },
  del: { height: 36, paddingHorizontal: 16, borderRadius: 18, backgroundColor: c.surfaceHi, justifyContent: 'center' },
  delText: { color: c.expense, fontSize: 14 },
  editText: { color: c.text, fontSize: 14 },
  // 코칭 카드도 보조 정보라서 작고 가볍게 한다.
  advice: { marginTop: 24, backgroundColor: c.glass, borderWidth: 1, borderColor: c.glassLine, borderRadius: 18, paddingVertical: 13, paddingHorizontal: 16, gap: 4 },
  // 한글은 띄어쓰기에서만 줄을 바꾼다 (웹용 속성이라 타입에는 없어서 캐스팅)
  adviceTitle: { color: 'rgba(241,242,248,0.85)', fontSize: 14, fontWeight: '500', lineHeight: 21, ...({ wordBreak: 'keep-all' } as object) },
  adviceSub: { color: c.mute, fontSize: 13, lineHeight: 19, ...({ wordBreak: 'keep-all' } as object) },
  adviceRow: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 6, paddingTop: 10, borderTopWidth: 1, borderTopColor: c.line },
  adviceRowBare: { marginTop: 0, paddingTop: 0, borderTopWidth: 0 },
  adviceLine: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 3 },
  fab: { position: 'absolute', right: 20, width: 64, height: 64, borderRadius: 32, backgroundColor: 'rgba(139,124,255,0.72)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.22)', alignItems: 'center', justifyContent: 'center', shadowColor: c.accent, shadowOpacity: 0.35, shadowRadius: 18, shadowOffset: { width: 0, height: 6 }, elevation: 8 },
});
