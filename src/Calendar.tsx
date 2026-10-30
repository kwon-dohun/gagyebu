import { useRef } from 'react';
import { PanResponder, Pressable, StyleSheet, Text, View } from 'react-native';
import { Tx } from './store';
import { c, colorOf } from './theme';

const WEEK = ['일', '월', '화', '수', '목', '금', '토'];

const dow = (s: string) => {
  const [y, m, d] = s.split('-').map(Number);
  return new Date(y, m - 1, d).getDay();
};

// onPrev/onNext가 없으면 그쪽으로는 더 못 넘긴다(기록이 시작되기 전, 다음 주기 너머).
type Props = { days: string[]; title: string; txs: Tx[]; today: string; selected: string; onSelect: (d: string) => void; onPrev?: () => void; onNext?: () => void };

// 주기 전체를 일~토 주 단위로 펼친다. 날짜는 숫자만, 그날 쓴 구분 색 점은 숫자 아래에 최대 3개 찍는다.
// 좌우로 쓸어 넘기면(또는 양옆 화살표) 이전·다음 주기로 간다.
export default function Calendar({ days, title, txs, today, selected, onSelect, onPrev, onNext }: Props) {
  // 손을 뗄 때만 판단한다. 가로로 더 많이 움직였을 때만 가져와서 세로 스크롤은 그대로 둔다.
  // 날짜 칸(Pressable)이 먼저 터치를 잡으므로 캡처 단계에서 가로 움직임을 가로챈다.
  const nav = useRef({ onPrev, onNext });
  nav.current = { onPrev, onNext };
  const pan = useRef(
    PanResponder.create({
      onMoveShouldSetPanResponderCapture: (_, g) => Math.abs(g.dx) > 12 && Math.abs(g.dx) > Math.abs(g.dy) * 1.5,
      onPanResponderRelease: (_, g) => {
        if (Math.abs(g.dx) < 40) return;
        (g.dx > 0 ? nav.current.onPrev : nav.current.onNext)?.();
      },
    }),
  ).current;

  const cells: (string | null)[] = [...Array(dow(days[0])).fill(null), ...days];
  while (cells.length % 7) cells.push(null);
  const weeks = Array.from({ length: cells.length / 7 }, (_, i) => cells.slice(i * 7, i * 7 + 7));

  const dots = (date: string) => {
    const set = new Set<string>();
    for (const t of txs) if (t.date === date) set.add(t.category);
    return [...set].slice(0, 3).map(colorOf);
  };

  return (
    <View style={s.wrap} {...pan.panHandlers}>
      <View style={s.head}>
        <Pressable onPress={onPrev} disabled={!onPrev} style={[s.arrow, !onPrev && s.arrowOff]} accessibilityLabel="이전 달">
          <Text style={s.arrowText}>‹</Text>
        </Pressable>
        <Text style={s.title}>{title}</Text>
        <Pressable onPress={onNext} disabled={!onNext} style={[s.arrow, !onNext && s.arrowOff]} accessibilityLabel="다음 달">
          <Text style={s.arrowText}>›</Text>
        </Pressable>
      </View>
      <View style={s.row}>
        {WEEK.map((w) => (
          <Text key={w} style={s.week}>{w}</Text>
        ))}
      </View>
      {weeks.map((wk, i) => (
        <View key={i} style={s.row}>
          {wk.map((date, j) => {
            if (!date) return <View key={j} style={s.cell} />;
            const [, m, d] = date.split('-').map(Number);
            const sel = date === selected;
            const isToday = date === today;
            const showMonth = d === 1 || date === days[0];
            const colors = dots(date);
            // 기록 없는 지난 날은 숫자를 흐리게 해서, 기록이 있는 날과 오늘·선택한 날이 눈에 띄게 한다.
            const quiet = colors.length === 0 && !isToday && !sel && date <= today;
            return (
              <Pressable key={j} onPress={() => onSelect(date)} style={s.cell} accessibilityLabel={`${m}월 ${d}일`}>
                {showMonth && <Text style={s.month}>{m}월</Text>}
                <View style={[s.circle, sel && s.sel, isToday && s.today]}>
                  <Text style={[s.num, date > today && s.future, quiet && s.quiet, sel && s.numSel]}>{d}</Text>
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
}

const s = StyleSheet.create({
  wrap: { gap: 2 },
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 4 },
  title: { color: c.text, fontSize: 15, fontWeight: '600' },
  arrow: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  arrowOff: { opacity: 0.2 },
  arrowText: { color: c.text, fontSize: 24, lineHeight: 28 },
  row: { flexDirection: 'row', gap: 4 },
  week: { flex: 1, textAlign: 'center', color: c.mute, fontSize: 12, paddingBottom: 4 },
  cell: { flex: 1, height: 62, alignItems: 'center' },
  // 평소 날짜는 배경 없이 숫자만 둔다. 오늘(테두리)과 선택한 날(배경)만 원으로 표시한다.
  circle: { marginTop: 12, width: 42, height: 42, borderRadius: 21, alignItems: 'center', justifyContent: 'center', borderWidth: 1.5, borderColor: 'transparent' },
  sel: { backgroundColor: 'rgba(139,124,255,0.22)' },
  today: { borderColor: c.accent },
  num: { color: c.text, fontSize: 15, fontVariant: ['tabular-nums'] },
  numSel: { fontWeight: '700' },
  month: { position: 'absolute', top: 0, left: 0, right: 0, textAlign: 'center', color: c.mute, fontSize: 10 },
  future: { color: c.mute },
  quiet: { color: 'rgba(241,242,248,0.58)' },
  dots: { flexDirection: 'row', gap: 3, marginTop: 5, height: 7 },
  dot: { width: 7, height: 7, borderRadius: 4 },
});
