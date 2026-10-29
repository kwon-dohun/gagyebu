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
  // 주인공은 행성과 달력이라서, 계기판은 작고 가볍게 한다(글자 크기·굵기·밝기를 낮춤).
  panel: { marginTop: -8, backgroundColor: c.glass, borderWidth: 1, borderColor: c.glassLine, borderRadius: 18, paddingTop: 13, paddingBottom: 11, paddingHorizontal: 16, gap: 9 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  lamp: { width: 8, height: 8, borderRadius: 4, shadowOpacity: 0.8, shadowRadius: 6, shadowOffset: { width: 0, height: 0 } },
  line: { flex: 1, color: 'rgba(241,242,248,0.88)', fontSize: 15, fontWeight: '500', lineHeight: 22 },
  num: { fontSize: 18, fontWeight: '600' },
  track: { height: 4, borderRadius: 2, backgroundColor: 'rgba(255,255,255,0.07)' },
  fill: { height: 4, borderRadius: 2, shadowOpacity: 0.5, shadowRadius: 4, shadowOffset: { width: 0, height: 0 } },
  meta: { flexDirection: 'row', justifyContent: 'space-between' },
  metaText: { color: c.mute, fontSize: 12 },
});
