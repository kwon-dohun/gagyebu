import { memo, useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Animated, Easing, Image, ImageSourcePropType, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Defs, Ellipse, G, Line, LinearGradient, Path, RadialGradient, Rect, Stop } from 'react-native-svg';
import ParticleLayer from './ParticleLayer';
import { DYN_COLOR, DynamicLevel, MEMBER_NAME, SeasonConfig } from './season';
import { c, serif } from './theme';

const PIXELATED = Platform.OS === 'web' ? ({ imageRendering: 'pixelated' } as object) : undefined;

const STAGE_HALL = require('../assets/stage-hall.jpg');
const STAGE_ASSET: Partial<Record<number, ImageSourcePropType>> = {
  12: require('../assets/stage-12.jpg'),
};

const SPRITE_IMG: Record<string, ImageSourcePropType> = {
  conductor: require('../assets/musician-conductor.png'),
  violin: require('../assets/musician-violin.png'),
  cello: require('../assets/musician-cello.png'),
  celesta: require('../assets/musician-celesta.png'),
  percussion: require('../assets/musician-percussion.png'),
  flute: require('../assets/musician-flute.png'),
  clarinet: require('../assets/musician-clarinet.png'),
  horn: require('../assets/musician-horn.png'),
  trumpet: require('../assets/musician-trumpet.png'),
  timpani: require('../assets/musician-timpani.png'),
  harp: require('../assets/musician-harp.png'),
};

// 무대 안 단원 자리(무대 너비·높이에 대한 비율). 모든 스프라이트 발끝이 나무 무대 바닥선(0.72~0.81) 위에 안착한다.
const SLOT: Record<string, [number, number]> = {
  conductor: [0.5, 0.8],
  violin: [0.27, 0.77],
  cello: [0.71, 0.77],
  flute: [0.36, 0.73],
  clarinet: [0.64, 0.73],
  horn: [0.16, 0.75],
  trumpet: [0.83, 0.75],
  timpani: [0.5, 0.71],
  harp: [0.09, 0.78],
};
const GUEST_SLOT: [number, number] = [0.86, 0.78]; // 시즌 객원 단원은 무대 우측

const reduceMotion = () => {
  const [r, setR] = useState(false);
  useEffect(() => { AccessibilityInfo.isReduceMotionEnabled().then(setR).catch(() => null); }, []);
  return r;
};

// 단원 스프라이트: 생성된 일러스트 PNG를 우선 쓰고, 미생성 객원 악기는 동일 톤의 실루엣으로 대체한다.
function Sprite({ id, dyn, size }: { id: string; dyn: DynamicLevel; size: number }) {
  const img = SPRITE_IMG[id];
  const rim = DYN_COLOR[dyn];
  const leanDeg = dyn === 'ff' ? '-5deg' : dyn === 'pp' ? '1.5deg' : '0deg';
  if (img) {
    return (
      <View style={{ width: size, height: size, transform: [{ rotate: leanDeg }] }}>
        <Image source={img} style={[{ width: size, height: size }, PIXELATED]} resizeMode="contain" />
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
  const base = id === 'harp' || id === 'timpani' || id === 'percussion' ? w * 0.27 : w * 0.24;
  const size = base * (0.86 + (d - 0.56) * 0.6); // 뒤에 있을수록 살짝 작게
  return (
    <View style={{ position: 'absolute', left: x - size / 2, top: y - size * 0.94, width: size, height: size, alignItems: 'center' }}>
      {/* 무대 바닥 접지용 타원 그림자 */}
      <View style={{ position: 'absolute', bottom: size * 0.03, width: size * 0.54, height: Math.max(5, size * 0.1), borderRadius: size, backgroundColor: 'rgba(0,0,0,0.44)' }} />
      <Animated.View style={{ transform: [{ translateY: t.interpolate({ inputRange: [0, 1], outputRange: [0, -amp] }) }] }}>
        <Sprite id={id} dyn={dyn} size={size} />
      </Animated.View>
    </View>
  );
}

type Props = { season: SeasonConfig; dyn: DynamicLevel; members: string[]; speaker: string; text: string; height: number; beat?: number; onBubble?: () => void };

// 콘서트홀 무대: 월별 무대 배경(폴백 그라데이션) + 다이내믹 조명 + 6종 파티클 + 단원 일러스트 + 하단 말풍선.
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
  const [top] = season.theme.bgGradient;
  const stageBg = STAGE_ASSET[season.month] ?? STAGE_HALL;
  const all = [...members, season.guestMusician.id];
  return (
    <View style={[s.stage, { height: h }]} onLayout={(e) => setW(e.nativeEvent.layout.width)}>
      {w > 0 && (
        <>
          <Image source={stageBg} style={[{ position: 'absolute', left: 0, top: 0, width: w, height: h }, PIXELATED]} resizeMode="cover" />
          <Svg width={w} height={h} style={StyleSheet.absoluteFill} pointerEvents="none">
            <Defs>
              <RadialGradient id="stageGlow" cx="50%" cy="46%" r="58%">
                <Stop offset="0" stopColor={col} stopOpacity={dyn === 'ff' ? 0.24 : dyn === 'mf' ? 0.14 : 0.18} />
                <Stop offset="0.65" stopColor={col} stopOpacity={dyn === 'ff' ? 0.08 : 0.03} />
                <Stop offset="1" stopColor={col} stopOpacity="0" />
              </RadialGradient>
              <RadialGradient id="vig" cx="50%" cy="52%" r="72%">
                <Stop offset="0.52" stopColor={col} stopOpacity="0" />
                <Stop offset="1" stopColor={col} stopOpacity="0.45" />
              </RadialGradient>
            </Defs>
            {!STAGE_ASSET[season.month] && <Rect width={w} height={h} fill={top} opacity={0.28} />}
            {/* 은은한 원형 방사형 배경 글로우 (삼각형 도형 대신 자연스러운 빛 번짐) */}
            <Rect width={w} height={h} fill="url(#stageGlow)" />
            {dyn === 'ff' && <Rect width={w} height={h} fill="url(#vig)" />}
            {dyn === 'pp' && <Rect width={w} height={h} fill="#0a1630" opacity={0.22} />}
          </Svg>
          {dyn === 'ff' && <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, { borderWidth: 2, borderRadius: 24, borderColor: col, opacity: ffPulse }]} />}
          <ParticleLayer type={season.theme.particleType} w={w} h={h} still={still} layer="bg" />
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
          <ParticleLayer type={season.theme.particleType} w={w} h={h} still={still} layer="fg" />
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
