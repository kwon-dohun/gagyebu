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
            const colors = dots(date);
            // 기록 없는 지난 날은 숫자를 흐리게 해서, 기록이 있는 날과 오늘·선택한 날이 눈에 띄게 한다.
            const quiet = colors.length === 0 && !isToday && !sel && date <= today;
            return (
              <Pressable
                key={j}
                onPress={() => onSelect(date)}
                style={[s.cell, s.day, sel && s.sel, isToday && s.today]}
                accessibilityLabel={`${m}월 ${d}일`}
              >
                {showMonth && <Text style={s.month}>{m}월</Text>}
                <Text style={[s.num, date > today && s.future, quiet && s.quiet, sel && s.numSel]}>{d}</Text>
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
  wrap: { gap: 8 },
  row: { flexDirection: 'row', gap: 8 },
  week: { flex: 1, textAlign: 'center', color: c.mute, fontSize: 12, paddingBottom: 2 },
  cell: { flex: 1, height: 58 },
  // 칸마다 테두리를 두르면 35개가 똑같이 반복돼 답답해 보인다. 테두리는 없애고 배경도 옅게 한다(오늘만 테두리).
  day: { backgroundColor: 'rgba(255,255,255,0.03)', borderRadius: 14, alignItems: 'center', paddingTop: 15, borderWidth: 1.5, borderColor: 'transparent' },
  sel: { backgroundColor: 'rgba(139,124,255,0.22)' },
  today: { borderColor: c.accent },
  num: { color: c.text, fontSize: 15, fontVariant: ['tabular-nums'] },
  numSel: { fontWeight: '700' },
  month: { position: 'absolute', top: 4, left: 0, right: 0, textAlign: 'center', color: c.mute, fontSize: 10 },
  future: { color: c.mute },
  quiet: { color: 'rgba(241,242,248,0.58)' },
  dots: { flexDirection: 'row', gap: 3, marginTop: 6, height: 7 },
  dot: { width: 7, height: 7, borderRadius: 4 },
});
