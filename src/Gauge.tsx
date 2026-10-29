import { StyleSheet, Text, View } from 'react-native';
import { Budget, Tone, paceMessage } from './budget';
import { c, won } from './theme';

const TONE: Record<Tone, string> = { ok: '#6ee7b7', warn: '#ffc46b', over: c.expense };
const KEEP = { wordBreak: 'keep-all' } as object; // 한글은 띄어쓰기에서만 줄을 바꾼다(웹용)

// 첫 화면의 계기판. 메인은 페이스 한 문장. 그 밑에 작은 글씨로 하루 한도와 오늘 쓴 돈, 오늘 한도가 차오르는 게이지.
export default function Gauge({ b, tone }: { b: Budget; tone: Tone }) {
  const color = b.needsIncome ? c.mute : TONE[tone];
  const msg = paceMessage(b);
  const pct = b.D <= 0 ? (b.todayVar > 0 ? 1 : 0) : Math.min(1, b.todayVar / b.D);

  return (
    <View style={s.panel}>
      <View style={s.row}>
        <View style={[s.lamp, { backgroundColor: color, shadowColor: color }]} />
        <Text style={[s.line, KEEP]}>
          {msg.lead}
          {msg.amount !== undefined && <Text style={[s.num, { color }]}>{won(msg.amount)}</Text>}
          {msg.tail}
        </Text>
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
  line: { flex: 1, color: c.text, fontSize: 18, fontWeight: '600', lineHeight: 26 },
  num: { fontSize: 26, fontWeight: '700', letterSpacing: -0.5 },
  track: { height: 6, borderRadius: 3, backgroundColor: 'rgba(255,255,255,0.08)' },
  fill: { height: 6, borderRadius: 3, shadowOpacity: 0.7, shadowRadius: 6, shadowOffset: { width: 0, height: 0 } },
  meta: { flexDirection: 'row', justifyContent: 'space-between' },
  metaText: { color: c.mute, fontSize: 13 },
});
