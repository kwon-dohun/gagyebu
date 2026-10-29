import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Tx } from './store';
import { c, colorOf } from './theme';

const WEEK = ['일', '월', '화', '수', '목', '금', '토'];

const dow = (s: string) => {
  const [y, m, d] = s.split('-').map(Number);
  return new Date(y, m - 1, d).getDay();
};

type Props = { days: string[]; txs: Tx[]; today: string; selected: string; onSelect: (d: string) => void };

// 주기 전체를 일~토 주 단위로 펼친다. 날짜별로 그날 쓴 구분 색 점을 최대 3개 찍는다.
export default function Calendar({ days, txs, today, selected, onSelect }: Props) {
  const cells: (string | null)[] = [...Array(dow(days[0])).fill(null), ...days];
  while (cells.length % 7) cells.push(null);
  const weeks = Array.from({ length: cells.length / 7 }, (_, i) => cells.slice(i * 7, i * 7 + 7));

  const dots = (date: string) => {
    const set = new Set<string>();
    for (const t of txs) if (t.date === date) set.add(t.category);
    return [...set].slice(0, 3).map(colorOf);
  };

  return (
    <View style={s.wrap}>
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
            return (
              <Pressable
                key={j}
                onPress={() => onSelect(date)}
                style={[s.cell, s.day, sel && s.sel, isToday && s.today]}
                accessibilityLabel={`${m}월 ${d}일`}
              >
                {showMonth && <Text style={s.month}>{m}월</Text>}
                <Text style={[s.num, date > today && s.future, sel && s.numSel]}>{d}</Text>
                <View style={s.dots}>
                  {dots(date).map((col, k) => (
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
  wrap: { gap: 6 },
  row: { flexDirection: 'row', gap: 6 },
  week: { flex: 1, textAlign: 'center', color: c.mute, fontSize: 12, paddingBottom: 2 },
  cell: { flex: 1, height: 58 },
  day: { backgroundColor: c.glass, borderRadius: 14, alignItems: 'center', paddingTop: 15, borderWidth: 1.5, borderColor: c.glassLine },
  sel: { backgroundColor: 'rgba(139,124,255,0.22)' },
  today: { borderColor: c.accent },
  num: { color: c.text, fontSize: 15, fontVariant: ['tabular-nums'] },
  numSel: { fontWeight: '700' },
  month: { position: 'absolute', top: 4, left: 0, right: 0, textAlign: 'center', color: c.mute, fontSize: 10 },
  future: { color: c.mute },
  dots: { flexDirection: 'row', gap: 3, marginTop: 6, height: 7 },
  dot: { width: 7, height: 7, borderRadius: 4 },
});
