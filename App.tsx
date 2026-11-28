import { StatusBar } from 'expo-status-bar';
import { useEffect, useRef, useState } from 'react';
import { AppState, Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle, Defs, LinearGradient, Path, Stop } from 'react-native-svg';
import AddSheet from './src/AddSheet';
import Calendar from './src/Calendar';
import { coach, computeBudget } from './src/budget';
import { cycleDays, cycleOf, inCycle, shiftCycle } from './src/cycle';
import Login from './src/Login';
import ProgramBook from './src/ProgramBook';
import { DYN_COLOR, EXP_PER_DAY, LINES, MEMBER_NAME, WAITING, archive, dynamicOf, membersOf, movementOf, recordedDays, seasonOf } from './src/season';
import SettingsSheet from './src/SettingsSheet';
import Stage, { speakerName } from './src/Stage';
import { Tx, todayStr, useStore } from './src/store';
import { c, colorOf, nameOf, serif, won } from './src/theme';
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

  const { width: winW, height: winH } = useWindowDimensions();
  const [book, setBook] = useState(false); // 프로그램 북
  const [tip, setTip] = useState(0); // 코칭이 여러 개일 때 지금 말하는 차례
  const [beat, setBeat] = useState(0); // 기록 직후 무대 말풍선 한 박자 연출
  const cyc = cycleOf(today, store.startDay);
  const season = seasonOf(cyc);
  const hints = coach(store.txs, today, cyc);

  // 새 시즌의 첫 접속이면 프로그램 북 표지를 연다
  useEffect(() => {
    if (store.ready && store.user && store.posterSeen !== season.id) setBook(true);
  }, [store.ready, store.user, store.posterSeen, season.id]);
  // 코칭이 여럿이면 6초마다 돌아가며 말한다(말풍선을 눌러도 넘어간다)
  useEffect(() => {
    if (hints.length < 2) return;
    const id = setInterval(() => setTip((t) => t + 1), 6000);
    return () => clearInterval(id);
  }, [hints.length]);

  if (!store.ready) return <View style={s.root} />;
  if (!store.user) return <Login onSubmit={store.login} />;

  const day = store.txs.filter((t) => t.date === selected);
  const daySum = day.reduce((a, t) => a + t.amount, 0);
  const [sy, sm, sd] = selected.split('-').map(Number);
  const dn = DAYNAME[new Date(sy, sm - 1, sd).getDay()];
  const md = (d: string) => d.slice(5).replace('-', '.');
  // 앞뒤 어느 쪽으로든 끝없이 넘긴다(날짜는 그때그때 계산하니 미리 만들어둘 게 없다).
  const vc = shiftCycle(cyc, store.startDay, view);
  const go = (n: number) => {
    const v = (viewRef.current += n);
    const nc = shiftCycle(cyc, store.startDay, v);
    setView(v);
    setSelected(inCycle(today, nc) ? today : nc.start);
    setOpenId(null);
  };
  const b = computeBudget(store.txs, store.rules, today, cyc, store.goal);
  const recorded = recordedDays(store.txs, store.noSpend, today);
  const exp = recorded.size * EXP_PER_DAY; // 하루 기록 10 EXP, 시즌이 바뀌어도 유지
  const members = membersOf(exp);
  const mv = movementOf(cyc.elapsed);
  const dyn = dynamicOf(b.todayVar, b.D);
  const hint = hints.length ? hints[tip % hints.length] : null;
  // 코칭이 없으면 오늘의 한마디: 말하는 단원은 날짜로 정해서 하루 동안 그대로다
  const who = hint?.who ?? members[Number(today.slice(8)) % members.length];
  const speaker = hint ? MEMBER_NAME[hint.who] : speakerName(who, season);
  const text = hint ? hint.text : recorded.has(today) ? LINES[dyn] : WAITING;
  const stageW = Math.min(Math.max(280, winW - 32), 488);
  const stageH = Math.round(Math.min(460, Math.max(300, Math.min(winH * 0.48, stageW * 0.92))));
  const quiet = store.noSpend.includes(selected);

  return (
    <View style={s.root}>
      <ScrollView contentContainerStyle={{ paddingTop: Math.max(4, insets.top - 4), paddingBottom: insets.bottom + 120, paddingHorizontal: 16 }}>
        <View style={s.col}>
        <View style={s.header}>
          <Text style={s.range} numberOfLines={1}>{season.month}월 정기 연주회 · {mv + 1}악장</Text>
          <Text style={s.dday}>D-{cyc.left}</Text>
          <Pressable onPress={() => setBook(true)} style={s.gear} accessibilityLabel="프로그램 북">
            <Svg width={24} height={24} viewBox="0 0 24 24" fill="none" stroke={c.mute} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
              <Path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z" />
              <Path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z" />
            </Svg>
          </Pressable>
          <Pressable onPress={() => setSettings(true)} style={[s.gear, { marginRight: -10 }]} accessibilityLabel="설정">
            {/* 톱니바퀴(설정의 표준 아이콘, Lucide 'settings'). 빛살 모양은 라이트·다크 전환으로 오해돼서 바꿨다. */}
            <Svg width={24} height={24} viewBox="0 0 24 24" fill="none" stroke={c.mute} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
              <Path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z" />
              <Circle cx={12} cy={12} r={3} />
            </Svg>
          </Pressable>
        </View>

        <Stage season={season} dyn={dyn} members={members} exp={exp} speaker={speaker} text={text} height={stageH} beat={beat} onBubble={() => setTip((t) => t + 1)} />

        <View style={s.numbar}>
          <View>
            <Text style={s.numLabel}>오늘 쓴 돈</Text>
            <Text style={s.num}>{won(b.todayVar)}<Unit size={16} /></Text>
          </View>
          <View style={s.numRight}>
            <View style={[s.badge, { borderColor: DYN_COLOR[dyn], backgroundColor: DYN_COLOR[dyn] + '18' }]}>
              <Text style={[s.badgeText, { color: DYN_COLOR[dyn] }]}>{dyn}</Text>
            </View>
            <Text style={s.measure}>{recorded.has(today) ? '♪ 오늘 마디 완료' : '오늘 마디 비어 있음'}</Text>
          </View>
        </View>

        <View style={s.calCard}>
          <Calendar
            pages={[-1, 0, 1].map((n) => cycleDays(shiftCycle(cyc, store.startDay, view + n)))} title={`${md(vc.start)} – ${md(vc.end)}`} txs={store.txs} recorded={recorded} today={today} selected={selected} beat={beat}
            onSelect={(d) => { setSelected(d); setOpenId(null); }}
            onPrev={() => go(-1)} onNext={() => go(1)}
          />
        </View>

        <View style={s.dayHead}>
          <Text style={s.dayTitle}>{sm}월 {sd}일 ({dn}){selected > today ? ' · 예정' : ''}</Text>
          {day.length > 0 && <Text style={[s.daySum, { color: daySum < 0 ? c.expense : c.income }]}>{daySum < 0 ? '−' : '+'}{won(daySum)}<Unit size={13} /></Text>}
        </View>
        {day.length === 0 && !quiet ? (
          <Text style={s.empty}>이 날은 기록이 없어요</Text>
        ) : (
          <View style={s.list}>
            {quiet && (
              <View style={[s.item, s.itemRow]}>
                <View style={[s.itemDot, { backgroundColor: DYN_COLOR.pp }]} />
                <Text style={s.itemName}>무소비</Text>
                <Pressable onPress={() => store.removeNoSpend(selected)} style={s.del} accessibilityLabel="무소비 기록 삭제"><Text style={s.delText}>삭제</Text></Pressable>
              </View>
            )}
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
        </View>
      </ScrollView>

      <Pressable onPress={() => { setEditing(null); setAdding(true); }} style={[s.fab, { bottom: insets.bottom + 24, right: Math.max(20, (winW - 520) / 2 + 20) }]} accessibilityLabel="기록 추가">
        <Svg width={64} height={64} style={StyleSheet.absoluteFill}>
          <Defs>
            <LinearGradient id="sheen" x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0" stopColor="#ffffff" stopOpacity="0.25" />
              <Stop offset="0.5" stopColor="#ffffff" stopOpacity="0" />
            </LinearGradient>
          </Defs>
          <Circle cx={32} cy={32} r={32} fill="url(#sheen)" />
        </Svg>
        <Svg width={28} height={28} viewBox="0 0 28 28" stroke={c.onAccent} strokeWidth={3} strokeLinecap="round" style={{ zIndex: 1 }}>
          <Path d="M14 5v18M5 14h18" />
        </Svg>
      </Pressable>

      <AddSheet
        visible={adding} date={selected} edit={editing}
        onClose={() => { setAdding(false); setEditing(null); }}
        onSave={(t, repeat) => { editing ? store.edit(editing.id, t) : store.add(t, repeat); setBeat((n) => n + 1); }}
        onNoSpend={(d) => { store.addNoSpend(d); setBeat((n) => n + 1); }}
      />
      <ProgramBook
        visible={book} season={season} movement={mv} exp={exp}
        past={archive(store.txs, recorded, cyc, store.startDay, store.goal)}
        onClose={() => { setBook(false); store.markPoster(season.id); }}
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
  col: { width: '100%', maxWidth: 520, alignSelf: 'center' },
  header: { flexDirection: 'row', alignItems: 'center', height: 48, marginBottom: 8, zIndex: 1 },
  range: { flex: 1, color: c.text, fontSize: 15, fontWeight: '600', fontFamily: serif },
  dday: { color: c.accent, fontSize: 12, fontWeight: '600', fontVariant: ['tabular-nums'], paddingHorizontal: 8, paddingVertical: 3, borderRadius: 10, backgroundColor: c.surface, borderWidth: 1, borderColor: c.line, overflow: 'hidden', marginRight: 4 },
  numbar: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 12, paddingHorizontal: 16, paddingVertical: 12, borderRadius: 18, backgroundColor: c.surface, borderWidth: 1, borderColor: c.line },
  numLabel: { color: c.mute, fontSize: 12 },
  num: { color: c.text, fontSize: 28, fontWeight: '700', letterSpacing: -0.5, fontVariant: ['tabular-nums'] },
  numRight: { alignItems: 'flex-end', gap: 4 },
  badge: { paddingHorizontal: 12, height: 26, borderRadius: 13, borderWidth: 1.5, justifyContent: 'center' },
  badgeText: { fontSize: 14, fontStyle: 'italic', fontWeight: '700', fontFamily: serif },
  measure: { color: c.mute, fontSize: 12 },
  calCard: { marginTop: 12, paddingHorizontal: 10, paddingTop: 6, paddingBottom: 10, borderRadius: 20, backgroundColor: c.surface, borderWidth: 1, borderColor: c.line },
  gear: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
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
  fab: { position: 'absolute', right: 20, width: 64, height: 64, borderRadius: 32, backgroundColor: 'rgba(229,169,60,0.92)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.22)', alignItems: 'center', justifyContent: 'center', shadowColor: c.accent, shadowOpacity: 0.35, shadowRadius: 18, shadowOffset: { width: 0, height: 6 }, elevation: 8 },
});
