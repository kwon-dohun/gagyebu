import { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Defs, RadialGradient, Stop } from 'react-native-svg';
import { c, won } from './theme';
import Unit from './Unit';

const SIZE = 300;
const MID = SIZE / 2;
const RING = 128;
const PLANET = 84;
const STARS = [
  [22, 40, 1.4], [270, 28, 1.2], [60, 250, 1.1], [250, 240, 1.5], [150, 14, 1], [18, 150, 1],
  [286, 140, 1.1], [96, 286, 1], [210, 288, 1.2], [44, 96, 0.9], [262, 84, 0.9],
];

const easeOut = (t: number) => 1 - Math.pow(1 - t, 3);

// 주기 진행도(0~1)만큼 궤도 위 점이 한 바퀴 중 어디까지 왔는지 보여준다. 처음 열 때 한 번만 쓸려간다.
export default function Orbit({ balance, progress }: { balance: number; progress: number }) {
  const [p, setP] = useState(0);
  useEffect(() => {
    const t0 = Date.now();
    let raf = 0;
    const tick = () => {
      const k = Math.min(1, (Date.now() - t0) / 1100);
      setP(progress * easeOut(k));
      if (k < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [progress]);

  const angle = -Math.PI / 2 + p * 2 * Math.PI;
  const dx = MID + RING * Math.cos(angle);
  const dy = MID + RING * Math.sin(angle);
  const circ = 2 * Math.PI * RING;
  const len = won(balance).length;
  const fontSize = len <= 7 ? 36 : len <= 9 ? 30 : 24;

  return (
    <View style={s.wrap}>
      <Svg width={SIZE} height={SIZE}>
        <Defs>
          <RadialGradient id="planet" cx="36%" cy="30%" r="80%">
            <Stop offset="0" stopColor="#9aa6ff" />
            <Stop offset="0.6" stopColor="#4d46d6" />
            <Stop offset="1" stopColor="#241a86" />
          </RadialGradient>
          <RadialGradient id="glow" cx="50%" cy="50%" r="50%">
            <Stop offset="0.55" stopColor="#6d5cff" stopOpacity="0.32" />
            <Stop offset="1" stopColor="#6d5cff" stopOpacity="0" />
          </RadialGradient>
        </Defs>
        {STARS.map(([x, y, r], i) => (
          <Circle key={i} cx={x} cy={y} r={r} fill={c.text} opacity={0.35} />
        ))}
        <Circle cx={MID} cy={MID} r={PLANET + 44} fill="url(#glow)" />
        <Circle cx={MID} cy={MID} r={RING} stroke={c.line} strokeWidth={1.5} fill="none" />
        <Circle
          cx={MID} cy={MID} r={RING} stroke={c.accent} strokeWidth={2.5} fill="none" strokeLinecap="round"
          strokeDasharray={`${circ * p} ${circ}`} rotation={-90} origin={`${MID}, ${MID}`}
        />
        <Circle cx={MID} cy={MID} r={PLANET} fill="url(#planet)" />
        <Circle cx={dx} cy={dy} r={9} fill={c.text} />
      </Svg>
      <View style={s.center} pointerEvents="none">
        <Text style={s.label}>남은 돈</Text>
        <Text style={[s.num, { fontSize }]} numberOfLines={1}>
          {balance < 0 ? '−' : ''}{won(balance)}<Unit size={Math.round(fontSize * 0.5)} />
        </Text>
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  wrap: { width: SIZE, height: SIZE, alignSelf: 'center' },
  center: { position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, alignItems: 'center', justifyContent: 'center' },
  label: { color: '#dfe2ff', fontSize: 14, marginBottom: 2 },
  num: { color: '#fff', fontWeight: '700', letterSpacing: -0.5, fontVariant: ['tabular-nums'] },
});
