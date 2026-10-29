import { StatusBar } from 'expo-status-bar';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle, Defs, LinearGradient, Path, Stop } from 'react-native-svg';
import AddSheet from './src/AddSheet';
import Backdrop from './src/Backdrop';
import Calendar from './src/Calendar';
import { cycleDays, cycleOf, dayAdvice, inCycle } from './src/cycle';
import Orbit from './src/Orbit';
import { upcomingNet } from './src/rules';
import SettingsSheet from './src/SettingsSheet';
import { todayStr, useStore } from './src/store';
import { c, colorOf, nameOf, won } from './src/theme';
import Unit from './src/Unit';

const DAYNAME = ['일', '월', '화', '수', '목', '금', '토'];

function Home() {
  const insets = useSafeAreaInsets();
  const store = useStore();
  const today = todayStr();
  const [selected, setSelected] = useState(today);
  const [adding, setAdding] = useState(false);
  const [settings, setSettings] = useState(false);
  const [openId, setOpenId] = useState<string | null>(null);

  if (!store.ready) return <View style={s.root} />;

  const cyc = cycleOf(today, store.startDay);
  const balance = store.txs.reduce((a, t) => a + t.amount, 0);
  const spent = -store.txs.filter((t) => t.amount < 0 && inCycle(t.date, cyc)).reduce((a, t) => a + t.amount, 0);
  const day = store.txs.filter((t) => t.date === selected);
  const daySum = day.reduce((a, t) => a + t.amount, 0);
  const [sy, sm, sd] = selected.split('-').map(Number);
  const dn = DAYNAME[new Date(sy, sm - 1, sd).getDay()];
  const md = (d: string) => d.slice(5).replace('-', '.');
  const todayNet = store.txs.filter((t) => t.date === today).reduce((a, t) => a + t.amount, 0);
  const upcoming = upcomingNet(store.rules, today, cyc.next);
  const room = balance + upcoming;
  const adv = dayAdvice(room, todayNet, cyc);

  return (
    <View style={s.root}>
      <Backdrop />
      <ScrollView contentContainerStyle={{ paddingTop: insets.top + 8, paddingBottom: insets.bottom + 120, paddingHorizontal: 16 }}>
        <View style={s.header}>
          <Text style={s.range}>{md(cyc.start)} – {md(cyc.end)} · 용돈일까지 {cyc.left}일</Text>
          <Pressable onPress={() => setSettings(true)} style={s.gear} accessibilityLabel="설정">
            <Svg width={24} height={24} viewBox="0 0 24 24" fill="none" stroke={c.mute} strokeWidth={1.8} strokeLinecap="round">
              <Circle cx={12} cy={12} r={3} />
              <Path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3M5.3 5.3l2.1 2.1M16.6 16.6l2.1 2.1M5.3 18.7l2.1-2.1M16.6 7.4l2.1-2.1" />
            </Svg>
          </Pressable>
        </View>

        <Orbit balance={balance} ratio={balance > 0 ? balance / (balance + spent) : 0} />

        <View style={{ marginTop: 28 }}>
          <Calendar days={cycleDays(cyc)} txs={store.txs} today={today} selected={selected} onSelect={(d) => { setSelected(d); setOpenId(null); }} />
        </View>

        <View style={s.dayHead}>
          <Text style={s.dayTitle}>{sm}월 {sd}일 ({dn})</Text>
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
                  <Pressable onPress={() => { store.remove(t.id); setOpenId(null); }} style={s.del}>
                    <Text style={s.delText}>삭제</Text>
                  </Pressable>
                )}
              </Pressable>
            ))}
          </View>
        )}

        <View style={s.advice}>
          {room <= 0 ? (
            <>
              <Text style={s.adviceTitle}>남은 돈이 없어요</Text>
              <Text style={s.adviceSub}>{md(cyc.next)} 용돈일까지 {cyc.left}일 남았어요</Text>
            </>
          ) : adv.rest >= 0 ? (
            <>
              <Text style={s.adviceTitle}>오늘 <Text style={{ color: c.accent, fontWeight: '700' }}>{won(adv.rest)}원</Text> 더 써도 돼요</Text>
              <Text style={s.adviceSub}>하루 {won(adv.limit)}원씩 쓰면 {md(cyc.next)} 용돈일까지 버텨요</Text>
            </>
          ) : (
            <>
              <Text style={s.adviceTitle}>오늘 <Text style={{ color: c.expense, fontWeight: '700' }}>{won(adv.rest)}원</Text> 넘게 썼어요</Text>
              <Text style={s.adviceSub}>
                {adv.tomorrow === null ? '내일이 용돈일이에요' : `남은 ${cyc.left - 1}일은 하루 ${won(adv.tomorrow)}원씩 쓰면 돼요`}
              </Text>
            </>
          )}
          {upcoming !== 0 && (
            <Text style={s.adviceSub}>정기 {upcoming < 0 ? '지출' : '수입'} {won(upcoming)}원 예정분을 {upcoming < 0 ? '미리 뺐어요' : '더했어요'}</Text>
          )}
          <View style={s.adviceRow}>
            <Text style={s.adviceSub}>이번 달 쓴 돈</Text>
            <Text style={s.adviceSub}>{won(spent)}<Unit size={14} /></Text>
          </View>
        </View>
      </ScrollView>

      <Pressable onPress={() => setAdding(true)} style={[s.fab, { bottom: insets.bottom + 24 }]} accessibilityLabel="기록 추가">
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

      <AddSheet visible={adding} date={selected} onClose={() => setAdding(false)} onSave={(t, repeat) => { store.add(t); if (repeat) store.addRule(t); }} />
      <SettingsSheet visible={settings} startDay={store.startDay} rules={store.rules} onChange={store.setStartDay} onRemoveRule={store.removeRule} onClose={() => setSettings(false)} />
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
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', height: 44, zIndex: 1 },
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
  del: { alignSelf: 'flex-end', marginTop: 10, height: 36, paddingHorizontal: 16, borderRadius: 18, backgroundColor: c.surfaceHi, justifyContent: 'center' },
  delText: { color: c.expense, fontSize: 14 },
  advice: { marginTop: 28, backgroundColor: c.glass, borderWidth: 1, borderColor: c.glassLine, borderRadius: 18, paddingVertical: 18, paddingHorizontal: 16, gap: 6 },
  adviceTitle: { color: c.text, fontSize: 18, fontWeight: '600' },
  adviceSub: { color: c.mute, fontSize: 14, lineHeight: 20 },
  adviceRow: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 8, paddingTop: 12, borderTopWidth: 1, borderTopColor: c.line },
  fab: { position: 'absolute', right: 20, width: 64, height: 64, borderRadius: 32, backgroundColor: 'rgba(139,124,255,0.72)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.22)', alignItems: 'center', justifyContent: 'center', shadowColor: c.accent, shadowOpacity: 0.35, shadowRadius: 18, shadowOffset: { width: 0, height: 6 }, elevation: 8 },
});
