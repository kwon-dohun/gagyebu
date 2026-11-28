import { memo, useEffect, useMemo, useRef, useState } from 'react';
import { AccessibilityInfo, Animated, Easing, Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Defs, Ellipse, G, Line, LinearGradient, Path, RadialGradient, Rect, Stop } from 'react-native-svg';
import { DYN_COLOR, DynamicLevel, MEMBER_NAME, Particle, SeasonConfig } from './season';
import { c, serif } from './theme';

// 무대 안 단원 자리(무대 너비·높이에 대한 비율). 등급이 오르는 순서대로 앞에서부터 쓴다.
const SLOT: Record<string, [number, number]> = {
  conductor: [0.5, 0.56], violin: [0.28, 0.62], cello: [0.72, 0.62], flute: [0.38, 0.46], clarinet: [0.62, 0.46],
  horn: [0.17, 0.5], trumpet: [0.83, 0.5], timpani: [0.5, 0.4], harp: [0.08, 0.6],
};
const GUEST_SLOT: [number, number] = [0.92, 0.58]; // 시즌 객원 단원은 무대 우측

const reduceMotion = () => {
  const [r, setR] = useState(false);
  useEffect(() => { AccessibilityInfo.isReduceMotionEnabled().then(setR).catch(() => null); }, []);
  return r;
};

// 단원 스프라이트(임시 벡터). 이미지 에셋이 준비되면 이 자리를 이미지로 바꾼다. 테두리 빛은 다이내믹 색.
function Sprite({ id, dyn, size }: { id: string; dyn: DynamicLevel; size: number }) {
  const rim = DYN_COLOR[dyn];
  const gold = '#d6a53a';
  const wood = '#8a4b24';
  const lean = dyn === 'ff' ? -12 : dyn === 'pp' ? 4 : 0; // ff는 상체를 숙이고, pp는 고개를 살짝 떨군다
  const inst = (() => {
    switch (id) {
      case 'violin': return <><Ellipse cx={22} cy={52} rx={7} ry={4} fill={wood} rotation={-20} origin="22,52" /><Line x1={10} y1={60} x2={42} y2={44} stroke="#d8c9a0" strokeWidth={1.5} /></>;
      case 'cello': return <><Ellipse cx={30} cy={64} rx={10} ry={14} fill={wood} /><Line x1={30} y1={64} x2={30} y2={36} stroke="#5a2e12" strokeWidth={3} /></>;
      case 'flute': return <Line x1={12} y1={54} x2={50} y2={46} stroke="#cfd6e4" strokeWidth={3} strokeLinecap="round" />;
      case 'clarinet': return <><Line x1={30} y1={46} x2={30} y2={76} stroke="#1c1c22" strokeWidth={4} /><Circle cx={30} cy={77} r={4} fill="#1c1c22" /></>;
      case 'horn': return <><Circle cx={30} cy={60} r={12} stroke={gold} strokeWidth={4} fill="none" /><Circle cx={30} cy={60} r={5} fill={gold} /></>;
      case 'trumpet': return <><Line x1={10} y1={52} x2={44} y2={47} stroke={gold} strokeWidth={4} strokeLinecap="round" /><Path d="M44 42 L56 38 L56 58 L44 52 Z" fill={gold} /></>;
      case 'timpani': return <><Ellipse cx={15} cy={70} rx={12} ry={8} fill="#b8742f" /><Ellipse cx={45} cy={70} rx={12} ry={8} fill="#b8742f" /><Line x1={20} y1={52} x2={26} y2={42} stroke="#eee" strokeWidth={2} /><Line x1={40} y1={52} x2={34} y2={42} stroke="#eee" strokeWidth={2} /></>;
      case 'harp': return <><Path d="M46 78 L46 28 Q16 28 20 56 L46 78" stroke={gold} strokeWidth={3} fill="none" /><Line x1={34} y1={34} x2={40} y2={72} stroke="#eee" strokeWidth={0.8} /><Line x1={28} y1={38} x2={36} y2={74} stroke="#eee" strokeWidth={0.8} /></>;
      case 'conductor': return <Line x1={42} y1={46} x2={55} y2={26} stroke="#fff" strokeWidth={2} strokeLinecap="round" />;
      case 'celesta': return <><Rect x={8} y={54} width={44} height={16} rx={2} fill="#6a4524" /><Rect x={10} y={54} width={40} height={5} fill="#e8e2d0" /></>;
      default: return <Rect x={14} y={54} width={32} height={14} rx={3} fill={gold} />; // 그 달의 객원 악기(아직 그림 없음)
    }
  })();
  return (
    <Svg width={size} height={size * (80 / 60)} viewBox="0 0 60 80">
      <G rotation={lean} origin="30,78">
        <Path d="M8 80 L11 48 Q30 38 49 48 L52 80 Z" fill="#10131c" stroke={rim} strokeWidth={1.2} />
        <Path d="M26 44 L30 56 L34 44 Z" fill="#e8e8ee" />
        <Circle cx={30} cy={32} r={10} fill="#d9b99b" stroke={rim} strokeWidth={1} />
        <Path d="M19.5 30 Q30 14 40.5 30 Q30 23 19.5 30" fill="#2a2420" />
        {dyn === 'pp' ? <Path d="M24.5 34 q2.5 2.5 5 0 M32.5 34 q2.5 2.5 5 0" stroke="#2a2420" strokeWidth={1.2} fill="none" strokeLinecap="round" /> : <><Circle cx={27} cy={34} r={1.3} fill="#2a2420" /><Circle cx={35} cy={34} r={1.3} fill="#2a2420" /></>}
        {inst}
      </G>
      {dyn === 'ff' && <Path d="M4 40 l7 -3 M3 50 l8 0 M4 60 l7 3" stroke={rim} strokeWidth={1.5} strokeLinecap="round" opacity={0.8} />}
    </Svg>
  );
}

// 숨 쉬듯 위아래로 흔들린다: pp는 거의 가만히, ff는 크고 빠르게. 동작 줄이기 설정이면 멈춘다.
function Member({ id, dyn, x, y, d, w, i, still }: { id: string; dyn: DynamicLevel; x: number; y: number; d: number; w: number; i: number; still: boolean }) {
  const t = useRef(new Animated.Value(0)).current;
  const amp = dyn === 'ff' ? 5 : dyn === 'mf' ? 2.5 : 1;
  const ms = dyn === 'ff' ? 650 : dyn === 'mf' ? 1500 : 3200;
  useEffect(() => {
    if (still) return;
    const loop = Animated.loop(Animated.sequence([
      Animated.timing(t, { toValue: 1, duration: ms, easing: Easing.inOut(Easing.sin), useNativeDriver: false }),
      Animated.timing(t, { toValue: 0, duration: ms, easing: Easing.inOut(Easing.sin), useNativeDriver: false }),
    ]));
    const id = setTimeout(() => loop.start(), (i % 4) * 180); // 단원마다 박자를 조금씩 어긋나게
    return () => { clearTimeout(id); loop.stop(); };
  }, [ms, still]);
  const size = w * 0.19 * (0.78 + (d - 0.4) * 0.9); // 뒤에 있을수록 작게
  return (
    <Animated.View style={{ position: 'absolute', left: x - size / 2, top: y - size * 0.7, transform: [{ translateY: t.interpolate({ inputRange: [0, 1], outputRange: [0, -amp] }) }] }}>
      <Sprite id={id} dyn={dyn} size={size} />
    </Animated.View>
  );
}

const P: Record<Particle, { color: string; size: [number, number]; ms: [number, number]; up?: boolean; n: number; o: number }> = {
  snow: { color: '#fff', size: [2, 5], ms: [7000, 13000], n: 26, o: 0.85 },
  gold: { color: '#f2c75c', size: [2, 4], ms: [6000, 11000], n: 20, o: 0.8 },
  petal: { color: '#f6b3c8', size: [4, 7], ms: [8000, 14000], n: 18, o: 0.8 },
  star: { color: '#fff', size: [1.5, 3], ms: [1800, 4200], n: 28, o: 1 },
  ember: { color: '#ff8a3c', size: [2, 4], ms: [4000, 8000], up: true, n: 20, o: 0.9 },
  mist: { color: '#cfd8ff', size: [60, 120], ms: [16000, 26000], n: 6, o: 0.035 },
};

function Dot({ k, type, w, h, still, seed }: { k: Particle; type: (typeof P)[Particle]; w: number; h: number; still: boolean; seed: number }) {
  const p = useRef(new Animated.Value(0)).current;
  const r = (n: number) => { const v = Math.sin(seed * 9301 + n * 49297) * 10000; return v - Math.floor(v); };
  const size = type.size[0] + r(1) * (type.size[1] - type.size[0]);
  const ms = type.ms[0] + r(2) * (type.ms[1] - type.ms[0]);
  const x = r(3) * w;
  const phase = r(4);
  useEffect(() => {
    p.setValue(phase);
    if (still) return;
    let loop: Animated.CompositeAnimation | undefined;
    const first = Animated.timing(p, { toValue: 1, duration: (1 - phase) * ms, easing: Easing.linear, useNativeDriver: false });
    first.start(({ finished }) => {
      if (!finished) return;
      loop = Animated.loop(Animated.timing(p, { toValue: 1, duration: ms, easing: Easing.linear, useNativeDriver: false }));
      loop.start();
    });
    return () => { first.stop(); loop?.stop(); };
  }, [still, ms]);
  const sway = (r(5) - 0.5) * 40;
  const style = k === 'star'
    ? { top: r(6) * h * 0.5, left: x, opacity: p.interpolate({ inputRange: [0, 0.5, 1], outputRange: [0.15, type.o, 0.15] }) }
    : {
        top: 0, left: x - size / 2, opacity: type.o,
        transform: [
          { translateY: p.interpolate({ inputRange: [0, 1], outputRange: type.up ? [h, -10] : [-10, h] }) },
          { translateX: p.interpolate({ inputRange: [0, 0.5, 1], outputRange: [0, k === 'mist' ? sway * 3 : sway, 0] }) },
        ],
      };
  return <Animated.View pointerEvents="none" style={[{ position: 'absolute', width: size, height: k === 'petal' ? size * 0.65 : size, borderRadius: size, backgroundColor: type.color }, style as object]} />;
}

type Props = { season: SeasonConfig; dyn: DynamicLevel; members: string[]; speaker: string; text: string; height: number; onBubble?: () => void };

// 콘서트홀 무대: 시즌 배경 + 눈송이 같은 경량 파티클 + 해금된 단원 + 맨 아래 말풍선.
export default memo(function Stage({ season, dyn, members, speaker, text, height: h, onBubble }: Props) {
  const [w, setW] = useState(0);
  const still = reduceMotion();
  const col = DYN_COLOR[dyn];
  const seeds = useMemo(() => Array.from({ length: P[season.theme.particleType].n }, (_, i) => i + 1), [season.theme.particleType]);
  const [top, bottom] = season.theme.bgGradient;
  const all = [...members, season.guestMusician.id];
  return (
    <View style={[s.stage, { height: h }]} onLayout={(e) => setW(e.nativeEvent.layout.width)}>
      {w > 0 && (
        <>
          <Svg width={w} height={h} style={StyleSheet.absoluteFill}>
            <Defs>
              <LinearGradient id="bg" x1="0" y1="0" x2="0" y2="1"><Stop offset="0" stopColor={top} /><Stop offset="1" stopColor={bottom} /></LinearGradient>
              <LinearGradient id="floor" x1="0" y1="0" x2="0" y2="1"><Stop offset="0" stopColor="#3a2414" /><Stop offset="1" stopColor="#170e08" /></LinearGradient>
              <LinearGradient id="curtain" x1="0" y1="0" x2="1" y2="0"><Stop offset="0" stopColor="#3a0a14" /><Stop offset="0.6" stopColor="#6a1426" /><Stop offset="1" stopColor="#3a0a14" /></LinearGradient>
              <RadialGradient id="vig" cx="50%" cy="55%" r="75%"><Stop offset="0.55" stopColor={col} stopOpacity="0" /><Stop offset="1" stopColor={col} stopOpacity="0.5" /></RadialGradient>
            </Defs>
            <Rect width={w} height={h} fill="url(#bg)" />
            {/* 뒤쪽 아치 창: 눈 내리는 밤하늘이 보인다 */}
            {[0.3, 0.5, 0.7].map((fx) => {
              const aw = w * 0.14;
              const x0 = w * fx - aw / 2;
              return <Path key={fx} d={`M${x0} ${h * 0.5} V${h * 0.2} A${aw / 2} ${aw / 2} 0 0 1 ${x0 + aw} ${h * 0.2} V${h * 0.5} Z`} fill="#070b16" opacity={0.85} stroke={season.theme.accentColor} strokeOpacity={0.35} strokeWidth={1.5} />;
            })}
            <Rect x={0} y={h * 0.5} width={w} height={h * 0.06} fill={season.theme.accentColor} opacity={0.12} />
            {/* 조명: 다이내믹 색 */}
            <Path d={`M${w * 0.42} 0 L${w * 0.58} 0 L${w * 0.88} ${h * 0.86} L${w * 0.12} ${h * 0.86} Z`} fill={col} opacity={dyn === 'ff' ? 0.26 : dyn === 'mf' ? 0.18 : 0.13} />
            <Path d={`M0 ${h * 0.72} L${w} ${h * 0.72} L${w} ${h} L0 ${h} Z`} fill="url(#floor)" />
            <Line x1={0} y1={h * 0.72} x2={w} y2={h * 0.72} stroke={season.theme.accentColor} strokeOpacity={0.4} strokeWidth={1} />
            <Path d={`M0 0 L${w * 0.17} 0 Q${w * 0.08} ${h * 0.5} ${w * 0.15} ${h} L0 ${h} Z`} fill="url(#curtain)" />
            <Path d={`M${w} 0 L${w * 0.83} 0 Q${w * 0.92} ${h * 0.5} ${w * 0.85} ${h} L${w} ${h} Z`} fill="url(#curtain)" />
            {dyn === 'ff' && <Rect width={w} height={h} fill="url(#vig)" />}
          </Svg>
          {seeds.map((sd) => <Dot key={season.theme.particleType + sd} k={season.theme.particleType} type={P[season.theme.particleType]} w={w} h={h} still={still} seed={sd} />)}
          {all.map((id, i) => {
            const [fx, fy] = id === season.guestMusician.id ? GUEST_SLOT : SLOT[id];
            return <Member key={id} id={id} dyn={dyn} x={fx * w} y={fy * h} d={fy} w={w} i={i} still={still} />;
          })}
          <Pressable onPress={onBubble} style={s.bubble} accessibilityLabel="단원의 한마디">
            <Text style={s.who}>{speaker}</Text>
            <Text style={s.say}>{text}</Text>
          </Pressable>
        </>
      )}
    </View>
  );
});

export const speakerName = (id: string, season: SeasonConfig) => (id === season.guestMusician.id ? season.guestMusician.name : MEMBER_NAME[id] ?? '단원');

const s = StyleSheet.create({
  stage: { borderRadius: 24, overflow: 'hidden', backgroundColor: c.surface },
  bubble: { position: 'absolute', left: 12, right: 12, bottom: 12, minHeight: 48, borderRadius: 14, paddingHorizontal: 14, paddingVertical: 10, backgroundColor: 'rgba(11,13,18,0.72)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)' },
  who: { color: '#E5A93C', fontSize: 11, fontWeight: '600', marginBottom: 2, letterSpacing: 0.3 },
  say: { color: c.text, fontSize: 14, lineHeight: 20, fontFamily: serif, ...({ wordBreak: 'keep-all' } as object) },
});
