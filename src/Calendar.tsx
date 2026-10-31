import { useLayoutEffect, useRef, useState } from 'react';
import { NativeScrollEvent, NativeSyntheticEvent, Pressable, ScrollView, ScrollViewInstance, StyleSheet, Text, View } from 'react-native';
import { Tx } from './store';
import { c, colorOf } from './theme';

const WEEK = ['일', '월', '화', '수', '목', '금', '토'];

const dow = (s: string) => {
  const [y, m, d] = s.split('-').map(Number);
  return new Date(y, m - 1, d).getDay();
};

// pages: [이전, 지금 보는, 다음] 주기의 날짜들. 가운데 장이 보이는 달이다.
type Props = { pages: string[][]; title: string; txs: Tx[]; today: string; selected: string; onSelect: (d: string) => void; onPrev: () => void; onNext: () => void };

// 주기 전체를 일~토 주 단위로 펼친다. 날짜는 숫자만, 그날 쓴 구분 색 점은 숫자 아래에 최대 3개 찍는다.
// 세 장을 가로로 깔아 둔 페이지 스크롤이라 손가락을 따라 밀리고, 놓으면 기기 기본 스크롤 물리로 옆 장에 붙는다.
// 옆 장에 멈추면 그쪽으로 한 칸 넘기고(onPrev/onNext), 그리기 전에 다시 가운데 장으로 맞춰서 끝없이 넘길 수 있다.
export default function Calendar({ pages, title, txs, today, selected, onSelect, onPrev, onNext }: Props) {
  const ref = useRef<ScrollViewInstance>(null);
  const [w, setW] = useState(0);
  const settle = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const nav = useRef({ onPrev, onNext, w });
  nav.current = { onPrev, onNext, w };

  useLayoutEffect(() => {
    if (w) ref.current?.scrollTo({ x: w, animated: false });
  }, [w, pages[1][0]]);

  // 스크롤이 잠깐 멈춘 뒤(관성까지 끝난 뒤) 어느 장에 있는지 본다. 웹에는 관성 끝 이벤트가 없어서 시간으로 판단한다.
  const lastX = useRef(0);
  const onScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    lastX.current = e.nativeEvent.contentOffset.x;
    clearTimeout(settle.current);
    settle.current = setTimeout(() => {
      const { onPrev, onNext, w } = nav.current;
      const x = lastX.current;
      if (x <= 1) onPrev();
      else if (x >= 2 * w - 1) onNext();
    }, 90);
  };
  const slide = (page: number) => ref.current?.scrollTo({ x: page * w, animated: true });

  const first = pages[0][0];
  const last = pages[2][pages[2].length - 1];
  const cats = new Map<string, Set<string>>();
  for (const t of txs) {
    if (t.date < first || t.date > last) continue;
    if (!cats.has(t.date)) cats.set(t.date, new Set());
    cats.get(t.date)!.add(t.category);
  }
  const dots = (date: string) => [...(cats.get(date) ?? [])].slice(0, 3).map(colorOf);

  const month = (days: string[], idx: number) => {
    const cells: (string | null)[] = [...Array(dow(days[0])).fill(null), ...days];
    while (cells.length % 7) cells.push(null);
    const weeks = Array.from({ length: cells.length / 7 }, (_, i) => cells.slice(i * 7, i * 7 + 7));
    return (
      <View key={idx} style={[s.page, { width: w }]}>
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
  };

  return (
    <View style={s.wrap} onLayout={(e) => setW(e.nativeEvent.layout.width)}>
      <View style={s.head}>
        <Pressable onPress={() => slide(0)} style={s.arrow} accessibilityLabel="이전 달">
          <Text style={s.arrowText}>‹</Text>
        </Pressable>
        <Text style={s.title}>{title}</Text>
        <Pressable onPress={() => slide(2)} style={s.arrow} accessibilityLabel="다음 달">
          <Text style={s.arrowText}>›</Text>
        </Pressable>
      </View>
      <View style={s.row}>
        {WEEK.map((d) => (
          <Text key={d} style={s.week}>{d}</Text>
        ))}
      </View>
      {w > 0 && (
        <ScrollView
          ref={ref} horizontal pagingEnabled showsHorizontalScrollIndicator={false}
          onScroll={onScroll} scrollEventThrottle={16} contentOffset={{ x: w, y: 0 }}
        >
          {pages.map(month)}
        </ScrollView>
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
  page: { gap: 2, alignSelf: 'flex-start' },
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
