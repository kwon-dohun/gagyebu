import { memo, useEffect, useMemo, useRef, useState } from 'react';
import { AccessibilityInfo, Animated, Easing, Image, ImageSourcePropType, Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Defs, Ellipse, G, Line, LinearGradient, Path, RadialGradient, Rect, Stop } from 'react-native-svg';
import { DYN_COLOR, DynamicLevel, MEMBER_NAME, Particle, SeasonConfig } from './season';
import { c, serif } from './theme';

const STAGE_BG = require('../assets/stage-12.jpg');

const SPRITE_IMG: Record<string, ImageSourcePropType> = {
  conductor: require('../assets/musician-conductor.png'),
  violin: require('../assets/musician-violin.png'),
  cello: require('../assets/musician-cello.png'),
  celesta: require('../assets/musician-celesta.png'),
  flute: require('../assets/musician-flute.png'),
  clarinet: require('../assets/musician-clarinet.png'),
  horn: require('../assets/musician-horn.png'),
  trumpet: require('../assets/musician-trumpet.png'),
  timpani: require('../assets/musician-timpani.png'),
  harp: require('../assets/musician-harp.png'),
};

// 무대 안 단원 자리(무대 너비·높이에 대한 비율). 등급이 오르는 순서대로 앞에서부터 쓴다.
const SLOT: Record<string, [number, number]> = {
  conductor: [0.5, 0.54],
  violin: [0.27, 0.57],
  cello: [0.71, 0.57],
  flute: [0.37, 0.45],
  clarinet: [0.63, 0.45],
  horn: [0.16, 0.48],
  trumpet: [0.83, 0.48],
  timpani: [0.5, 0.39],
  harp: [0.09, 0.56],
};
const GUEST_SLOT: [number, number] = [0.87, 0.59]; // 시즌 객원 단원은 무대 우측

const reduceMotion = () => {
  const [r, setR] = useState(false);
  useEffect(() => { AccessibilityInfo.isReduceMotionEnabled().then(setR).catch(() => null); }, []);
  return r;
};

// 단원 스프라이트: 생성된 일러스트 PNG를 우선 쓰고, 미생성 악기는 동일 톤의 골드/다크 실루엣으로 대체한다.
function Sprite({ id, dyn, size }: { id: string; dyn: DynamicLevel; size: number }) {
  const img = SPRITE_IMG[id];
  const rim = DYN_COLOR[dyn];
  const leanDeg = dyn === 'ff' ? '-5deg' : dyn === 'pp' ? '1.5deg' : '0deg';
  if (img) {
    return (
      <View style={{ width: size, height: size, transform: [{ rotate: leanDeg }] }}>
        <Image source={img} style={{ width: size, height: size }} resizeMode="contain" />
      </View>
    );
  }
  const gold = '#d6a53a';
  const lean = dyn === 'ff' ? -10 : dyn === 'pp' ? 3 : 0;
  const inst = (() => {
    switch (id) {
      case 'horn': return <><Circle cx={30} cy={60} r={11} stroke={gold} strokeWidth={3.5} fill="none" /><Circle cx={30} cy={60} r={4.5} fill={gold} /></>;
      case 'timpani': return <><Ellipse cx={16} cy={70} rx={11} ry={7} fill="#b8742f" /><Ellipse cx={44} cy={70} rx={11} ry={7} fill="#b8742f" /><Line x1={20} y1={52} x2={26} y2={42} stroke="#eee" strokeWidth={2} /><Line x1={40} y1={52} x2={34} y2={42} stroke="#eee" strokeWidth={2} /></>;
      case 'harp': return <><Path d="M46 78 L46 28 Q16 28 20 56 L46 78" stroke={gold} strokeWidth={3} fill="none" /><Line x1={34} y1={34} x2={40} y2={72} stroke="#eee" strokeWidth={0.8} /><Line x1={28} y1={38} x2={36} y2={74} stroke="#eee" strokeWidth={0.8} /></>;
      default: return <Rect x={16} y={54} width={28} height={14} rx={3} fill={gold} opacity={0.9} />;
    }
  })();
  return (
    <Svg width={size} height={size} viewBox="0 0 60 80">
      <G rotation={lean} origin="30,78">
        <Path d="M10 80 L13 48 Q30 39 47 48 L50 80 Z" fill="#131824" stroke={rim} strokeWidth={1.1} />
        <Circle cx={30} cy={32} r={9.5} fill="#d9b292" stroke={rim} strokeWidth={0.9} />
        <Path d="M20 30 Q30 15 40 30 Q30 23 20 30" fill="#231f20" />
        {inst}
      </G>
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
    const timer = setTimeout(() => loop.start(), (i % 4) * 180); // 단원마다 박자를 조금씩 어긋나게
    return () => { clearTimeout(timer); loop.stop(); };
  }, [ms, still]);
  const base = id === 'harp' ? w * 0.37 : id === 'timpani' ? w * 0.36 : id === 'horn' || id === 'celesta' ? w * 0.34 : w * 0.29;
  const size = base * (0.78 + (d - 0.4) * 0.85); // 뒤에 있을수록 작게
  return (
    <Animated.View style={{ position: 'absolute', left: x - size / 2, top: y - size * 0.58, transform: [{ translateY: t.interpolate({ inputRange: [0, 1], outputRange: [0, -amp] }) }] }}>
      <Sprite id={id} dyn={dyn} size={size} />
    </Animated.View>
  );
}

const P: Record<Particle, { color: string; size: [number, number]; ms: [number, number]; up?: boolean; n: number; o: number }> = {
  snow: { color: '#fff', size: [2, 4.5], ms: [6500, 12000], n: 22, o: 0.65 },
  gold: { color: '#f2c75c', size: [2, 4], ms: [6000, 11000], n: 20, o: 0.75 },
  petal: { color: '#f6b3c8', size: [4, 7], ms: [8000, 14000], n: 18, o: 0.78 },
  star: { color: '#fff', size: [1.5, 3], ms: [1800, 4200], n: 26, o: 0.95 },
  ember: { color: '#ff8a3c', size: [2, 4], ms: [4000, 8000], up: true, n: 20, o: 0.85 },
  mist: { color: '#cfd8ff', size: [60, 120], ms: [16000, 26000], n: 6, o: 0.035 },
};
const SNOW_FG: (typeof P)[Particle] = { color: '#ffffff', size: [3.5, 6.5], ms: [5000, 9500], n: 16, o: 0.88 };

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

type Props = { season: SeasonConfig; dyn: DynamicLevel; members: string[]; speaker: string; text: string; height: number; beat?: number; onBubble?: () => void };

// 콘서트홀 무대: 페인터리 무대 배경 + 다이내믹 조명 + 파티클 + 단원 일러스트 + 하단 말풍선.
export default memo(function Stage({ season, dyn, members, speaker, text, height: h, beat = 0, onBubble }: Props) {
  const [w, setW] = useState(0);
  const still = reduceMotion();
  const col = DYN_COLOR[dyn];
  const ffPulse = useRef(new Animated.Value(0.35)).current;
  const bubblePop = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    if (still || dyn !== 'ff') { ffPulse.setValue(0.35); return; }
    const loop = Animated.loop(Animated.sequence([
      Animated.timing(ffPulse, { toValue: 0.72, duration: 900, easing: Easing.inOut(Easing.sin), useNativeDriver: false }),
      Animated.timing(ffPulse, { toValue: 0.3, duration: 900, easing: Easing.inOut(Easing.sin), useNativeDriver: false }),
    ]));
    loop.start();
    return () => loop.stop();
  }, [dyn, still]);
  useEffect(() => {
    if (!beat || still) return;
    bubblePop.setValue(0.94);
    const t = setTimeout(() => {
      Animated.spring(bubblePop, { toValue: 1, friction: 6, tension: 120, useNativeDriver: false }).start();
    }, 240);
    return () => clearTimeout(t);
  }, [beat, still]);
  const seeds = useMemo(() => Array.from({ length: P[season.theme.particleType].n }, (_, i) => i + 1), [season.theme.particleType]);
  const fgSeeds = useMemo(() => (season.theme.particleType === 'snow' ? Array.from({ length: SNOW_FG.n }, (_, i) => i + 101) : []), [season.theme.particleType]);
  const [top] = season.theme.bgGradient;
  const all = [...members, season.guestMusician.id];
  return (
    <View style={[s.stage, { height: h }]} onLayout={(e) => setW(e.nativeEvent.layout.width)}>
      {w > 0 && (
        <>
          <Image source={STAGE_BG} style={StyleSheet.absoluteFill} resizeMode="cover" />
          <Svg width={w} height={h} style={StyleSheet.absoluteFill} pointerEvents="none">
            <Defs>
              <RadialGradient id="vig" cx="50%" cy="52%" r="72%">
                <Stop offset="0.52" stopColor={col} stopOpacity="0" />
                <Stop offset="1" stopColor={col} stopOpacity="0.45" />
              </RadialGradient>
            </Defs>
            {season.month !== 12 && <Rect width={w} height={h} fill={top} opacity={0.32} />}
            {/* 다이내믹 스포트라이트 */}
            <Path d={`M${w * 0.42} 0 L${w * 0.58} 0 L${w * 0.88} ${h * 0.84} L${w * 0.12} ${h * 0.84} Z`} fill={col} opacity={dyn === 'ff' ? 0.22 : dyn === 'mf' ? 0.1 : 0.16} />
            {dyn === 'ff' && <Rect width={w} height={h} fill="url(#vig)" />}
            {dyn === 'pp' && <Rect width={w} height={h} fill="#0a1630" opacity={0.28} />}
          </Svg>
          {dyn === 'ff' && <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, { borderWidth: 2, borderRadius: 24, borderColor: col, opacity: ffPulse }]} />}
          {seeds.map((sd) => <Dot key={season.theme.particleType + sd} k={season.theme.particleType} type={P[season.theme.particleType]} w={w} h={h} still={still} seed={sd} />)}
          {all.map((id, i) => {
            const [fx, fy] = id === season.guestMusician.id ? GUEST_SLOT : SLOT[id];
            return <Member key={id} id={id} dyn={dyn} x={fx * w} y={fy * h} d={fy} w={w} i={i} still={still} />;
          })}
          {/* 무대 하단 자연스러운 페이드: 상반신 스프라이트가 무대 바닥과 말풍선에 자연스럽게 어우러진다 */}
          <Svg width={w} height={h} style={StyleSheet.absoluteFill} pointerEvents="none">
            <Defs>
              <LinearGradient id="bottomFade" x1="0" y1="0" x2="0" y2="1">
                <Stop offset="0.56" stopColor="#0B0D12" stopOpacity="0" />
                <Stop offset="0.82" stopColor="#0B0D12" stopOpacity="0.62" />
                <Stop offset="1" stopColor="#0B0D12" stopOpacity="0.94" />
              </LinearGradient>
            </Defs>
            <Rect width={w} height={h} fill="url(#bottomFade)" />
          </Svg>
          {fgSeeds.map((sd) => <Dot key={'snow-fg-' + sd} k="snow" type={SNOW_FG} w={w} h={h} still={still} seed={sd} />)}
          <Animated.View style={[s.bubbleWrap, { transform: [{ scale: bubblePop }] }]}>
            <Pressable onPress={onBubble} style={[s.bubble, { borderColor: col + '44' }]} accessibilityLabel="단원의 한마디">
              <Text style={[s.who, { color: col }]}>{speaker}</Text>
              <Text style={s.say}>{text}</Text>
            </Pressable>
          </Animated.View>
        </>
      )}
    </View>
  );
});

export const speakerName = (id: string, season: SeasonConfig) => (id === season.guestMusician.id ? season.guestMusician.name : MEMBER_NAME[id] ?? '단원');

const s = StyleSheet.create({
  stage: { borderRadius: 24, overflow: 'hidden', backgroundColor: c.surface, borderWidth: 1, borderColor: c.line },
  bubbleWrap: { position: 'absolute', left: 12, right: 12, bottom: 12 },
  bubble: { minHeight: 48, borderRadius: 14, paddingHorizontal: 14, paddingVertical: 10, backgroundColor: 'rgba(11,13,18,0.82)', borderWidth: 1 },
  who: { fontSize: 11, fontWeight: '600', marginBottom: 2, letterSpacing: 0.3 },
  say: { color: c.text, fontSize: 14, lineHeight: 20, fontFamily: serif, ...({ wordBreak: 'keep-all' } as object) },
});
