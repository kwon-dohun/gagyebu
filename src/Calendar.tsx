import { useLayoutEffect, useRef, useState } from 'react';
import { Animated, Easing, PanResponder, Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Ellipse, Line, Path } from 'react-native-svg';
import { Tx } from './store';
import { c, colorOf } from './theme';

const WEEK = ['일', '월', '화', '수', '목', '금', '토'];
// 웹: 세로 스크롤은 브라우저가, 가로 끌기는 우리가 맡는다.
const TOUCH = { touchAction: 'pan-y' } as object;

const dow = (s: string) => {
  const [y, m, d] = s.split('-').map(Number);
  return new Date(y, m - 1, d).getDay();
};

// pages: [이전, 지금 보는, 다음] 주기의 날짜들. 가운데 장이 보이는 달이다.
type Props = { pages: string[][]; title: string; txs: Tx[]; recorded: Set<string>; today: string; selected: string; beat?: number; onSelect: (d: string) => void; onPrev: () => void; onNext: () => void };

// 악보 달력: 기록한 날은 음표 도장과 그날 쓴 구분 색 점(최대 3개), 기록 없이 지난 날은 흐린 쉼표.
const Note = () => (
  <Svg width={12} height={14} viewBox="0 0 12 14">
    <Ellipse cx={4} cy={11} rx={3.2} ry={2.3} fill={c.accent} rotation={-20} origin="4,11" />
    <Line x1={6.9} y1={10.6} x2={6.9} y2={1.5} stroke={c.accent} strokeWidth={1.3} strokeLinecap="round" />
    <Path d="M7 1.5 Q11 3 10 7" stroke={c.accent} strokeWidth={1.3} fill="none" strokeLinecap="round" />
  </Svg>
);
const Rest = () => (
  <Svg width={12} height={14} viewBox="0 0 12 14">
    <Path d="M4 1.5 L8 5 L4.5 8 L8 11 Q4 11 4.5 13.5" stroke={c.mute} strokeOpacity={0.5} strokeWidth={1.4} fill="none" strokeLinecap="round" strokeLinejoin="round" />
  </Svg>
);

// 주기 전체를 일~토 주 단위로 펼친다.
// 지금 달만 자리를 차지하고(높이도 이 달 기준), 이전·다음 달은 양옆에 붙어 있다가 손가락을 따라 함께 밀린다.
// 놓으면 정확히 한 장만 미끄러지고, 다 넘어간 뒤 달을 바꾸면서 같은 프레임에 위치를 0으로 되돌린다.
// 브라우저 스크롤(관성)에 맡기지 않아서 한 번에 두 장이 넘어가는 일이 없다.
export default function Calendar({ pages, title, txs, recorded, today, selected, beat = 0, onSelect, onPrev, onNext }: Props) {
  const [w, setW] = useState(0);
  const tx = useRef(new Animated.Value(0)).current;
  const stampPop = useRef(new Animated.Value(1)).current;
  useLayoutEffect(() => {
    if (!beat) return;
    stampPop.setValue(1.75);
    Animated.spring(stampPop, { toValue: 1, friction: 5, tension: 140, useNativeDriver: false }).start();
  }, [beat]);
  const busy = useRef(false);
  const latest = useRef({ onPrev, onNext, w });
  latest.current = { onPrev, onNext, w };

  // 달이 바뀐 직후, 화면에 그리기 전에 제자리로. (웹의 Animated.Value는 바로 스타일에 반영된다)
  useLayoutEffect(() => {
    tx.setValue(0);
    busy.current = false;
  }, [pages[1][0]]);

  // dir: +1 다음 달, −1 이전 달, 0 제자리로
  const flip = (dir: number) => {
    const { w } = latest.current;
    if (dir === 0) {
      Animated.spring(tx, { toValue: 0, useNativeDriver: false, bounciness: 0, speed: 20 }).start();
      return;
    }
    busy.current = true;
    Animated.timing(tx, { toValue: -dir * w, duration: 240, easing: Easing.bezier(0.23, 1, 0.32, 1), useNativeDriver: false }).start(({ finished }) => {
      if (finished) (dir > 0 ? latest.current.onNext : latest.current.onPrev)();
      else busy.current = false;
    });
  };

  // 가로로 더 많이 움직일 때만 가져간다(세로 스크롤은 그대로). 날짜 칸이 먼저 터치를 잡으므로 캡처 단계에서 가로챈다.
  const pan = useRef(
    PanResponder.create({
      onMoveShouldSetPanResponderCapture: (_, g) => !busy.current && Math.abs(g.dx) > 10 && Math.abs(g.dx) > Math.abs(g.dy) * 1.2,
      onPanResponderTerminationRequest: () => false,
      onPanResponderMove: (_, g) => tx.setValue(g.dx),
      onPanResponderRelease: (_, g) => {
        const { w } = latest.current;
        // 4분의 1 넘게 끌었거나 휙 튕겼으면 넘긴다
        flip(g.dx < -w / 4 || g.vx < -0.3 ? 1 : g.dx > w / 4 || g.vx > 0.3 ? -1 : 0);
      },
      onPanResponderTerminate: () => flip(0),
    }),
  ).current;

  const first = pages[0][0];
  const last = pages[2][pages[2].length - 1];
  const cats = new Map<string, Set<string>>();
  for (const t of txs) {
    if (t.date < first || t.date > last) continue;
    if (!cats.has(t.date)) cats.set(t.date, new Set());
    cats.get(t.date)!.add(t.category);
  }
  const dots = (date: string) => [...(cats.get(date) ?? [])].slice(0, 3).map(colorOf);

  const month = (days: string[]) => {
    const cells: (string | null)[] = [...Array(dow(days[0])).fill(null), ...days];
    while (cells.length % 7) cells.push(null);
    const weeks = Array.from({ length: cells.length / 7 }, (_, i) => cells.slice(i * 7, i * 7 + 7));
    return (
      <View style={[s.page, { width: w }]}>
        {weeks.map((wk, i) => (
          <View key={i} style={s.row}>
            {wk.map((date, j) => {
              if (!date) return <View key={j} style={s.cell} />;
              const [, m, d] = date.split('-').map(Number);
              const sel = date === selected;
              const isToday = date === today;
              const showMonth = d === 1 || date === days[0];
              const colors = dots(date);
              const rec = recorded.has(date);
              const missed = !rec && date < today;
              // 기록 없는 지난 날은 숫자를 흐리게 해서, 기록이 있는 날과 오늘·선택한 날이 눈에 띄게 한다.
              const quiet = !rec && !isToday && !sel && date <= today;
              return (
                <Pressable key={j} onPress={() => onSelect(date)} style={s.cell} accessibilityLabel={`${m}월 ${d}일`}>
                  {showMonth && <Text style={s.month}>{m}월</Text>}
                  <View style={[s.circle, sel && s.sel, isToday && s.today]}>
                    <Text style={[s.num, date > today && s.future, quiet && s.quiet, sel && s.numSel]}>{d}</Text>
                  </View>
                  <View style={s.stamp}>
                    {rec ? (
                      isToday && beat > 0 ? <Animated.View style={{ transform: [{ scale: stampPop }] }}><Note /></Animated.View> : <Note />
                    ) : missed ? <Rest /> : null}
                  </View>
                  <View style={s.dots}>
                    {colors.map((col, k) => (
                      <View key={k} style={[s.dot, { backgroundColor: col }]} />
                    ))}
                  </View>
                </Pressable>
              );
            })}
          </View>
        ))}
      </View>
    );
  };

  return (
    <View style={s.wrap} onLayout={(e) => setW(e.nativeEvent.layout.width)}>
      <View style={s.head}>
        <Pressable onPress={() => !busy.current && flip(-1)} style={s.arrow} accessibilityLabel="이전 달">
          <Text style={s.arrowText}>‹</Text>
        </Pressable>
        <Text style={s.title}>{title}</Text>
        <Pressable onPress={() => !busy.current && flip(1)} style={s.arrow} accessibilityLabel="다음 달">
          <Text style={s.arrowText}>›</Text>
        </Pressable>
      </View>
      <View style={s.row}>
        {WEEK.map((d) => (
          <Text key={d} style={s.week}>{d}</Text>
        ))}
      </View>
      {w > 0 && (
        <View style={[s.clip, TOUCH]} {...pan.panHandlers}>
          <Animated.View style={{ transform: [{ translateX: tx }] }}>
            {month(pages[1])}
            <View style={[s.side, { left: -w }]}>{month(pages[0])}</View>
            <View style={[s.side, { left: w }]}>{month(pages[2])}</View>
          </Animated.View>
        </View>
      )}
    </View>
  );
}

const s = StyleSheet.create({
  wrap: { gap: 2 },
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 4 },
  title: { color: c.text, fontSize: 15, fontWeight: '600' },
  arrow: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  arrowText: { color: c.text, fontSize: 24, lineHeight: 28 },
  page: { gap: 2 },
  clip: { overflow: 'hidden' },
  side: { position: 'absolute', top: 0 },
  row: { flexDirection: 'row', gap: 4 },
  week: { flex: 1, textAlign: 'center', color: c.mute, fontSize: 12, paddingBottom: 4 },
  cell: { flex: 1, height: 74, alignItems: 'center' },
  // 평소 날짜는 배경 없이 숫자만 둔다. 오늘(테두리)과 선택한 날(배경)만 원으로 표시한다.
  circle: { marginTop: 12, width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center', borderWidth: 1.5, borderColor: 'transparent' },
  sel: { backgroundColor: 'rgba(229,169,60,0.2)' },
  today: { borderColor: c.accent },
  num: { color: c.text, fontSize: 15, fontVariant: ['tabular-nums'] },
  numSel: { fontWeight: '700' },
  month: { position: 'absolute', top: 0, left: 0, right: 0, textAlign: 'center', color: c.mute, fontSize: 10 },
  future: { color: c.mute },
  quiet: { color: 'rgba(241,242,248,0.58)' },
  stamp: { height: 14, marginTop: 2 },
  dots: { flexDirection: 'row', gap: 3, marginTop: 2, height: 6 },
  dot: { width: 6, height: 6, borderRadius: 3 },
});
