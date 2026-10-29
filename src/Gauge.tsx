import { StyleSheet, Text, View } from 'react-native';
import { Budget, Tone } from './budget';
import { c, won } from './theme';
import Unit from './Unit';

const TONE: Record<Tone, string> = { ok: '#6ee7b7', warn: '#ffc46b', over: c.expense };

// 첫 화면의 계기판. 신호등 같은 빛나는 점, 오늘 써도 되는 돈(또는 아껴야 하는 돈), 오늘 쓴 만큼 차오르는 게이지.
export default function Gauge({ b, tone }: { b: Budget; tone: Tone }) {
  const color = b.needsIncome ? c.mute : TONE[tone];
  const over = b.cum < 0;
  const pct = b.availStart <= 0 ? 1 : Math.min(1, b.todayVar / b.availStart);

  return (
    <View style={s.panel}>
      <View style={s.row}>
        <View style={[s.lamp, { backgroundColor: color, shadowColor: color }]} />
        {b.needsIncome ? (
          <Text style={s.phrase}>용돈을 입력하면 하루 한도가 보여요</Text>
        ) : (
          <Text style={s.line}>
            <Text style={[s.num, { color }]}>{won(b.cum)}<Unit size={15} /></Text>
            <Text style={s.phrase}>{over ? '  아껴야 해요' : '  더 써도 돼요'}</Text>
          </Text>
        )}
      </View>
      {!b.needsIncome && (
        <>
          <View style={s.track}>
            <View style={[s.fill, { width: `${pct * 100}%`, backgroundColor: color, shadowColor: color }]} />
          </View>
          <View style={s.meta}>
            <Text style={s.metaText}>오늘 쓴 돈 {won(b.todayVar)}원</Text>
            <Text style={s.metaText}>하루 한도 {won(b.D)}원</Text>
          </View>
        </>
      )}
    </View>
  );
}

const s = StyleSheet.create({
  panel: { marginTop: -8, backgroundColor: c.glass, borderWidth: 1, borderColor: c.glassLine, borderRadius: 20, paddingTop: 16, paddingBottom: 14, paddingHorizontal: 18, gap: 12 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  lamp: { width: 10, height: 10, borderRadius: 5, shadowOpacity: 0.95, shadowRadius: 8, shadowOffset: { width: 0, height: 0 } },
  line: { flex: 1 },
  num: { fontSize: 26, fontWeight: '700', letterSpacing: -0.5 },
  phrase: { color: c.text, fontSize: 16, fontWeight: '500' },
  track: { height: 6, borderRadius: 3, backgroundColor: 'rgba(255,255,255,0.08)', overflow: 'visible' },
  fill: { height: 6, borderRadius: 3, shadowOpacity: 0.7, shadowRadius: 6, shadowOffset: { width: 0, height: 0 } },
  meta: { flexDirection: 'row', justifyContent: 'space-between' },
  metaText: { color: c.mute, fontSize: 13 },
});
