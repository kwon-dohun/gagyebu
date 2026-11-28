import { memo, useEffect, useMemo, useRef, useState } from 'react';
import { AccessibilityInfo, Animated, Easing, Image, ImageSourcePropType, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Defs, Ellipse, G, Line, LinearGradient, Path, RadialGradient, Rect, Stop } from 'react-native-svg';
import ParticleLayer from './ParticleLayer';
import { DYN_COLOR, DynamicLevel, MEMBER_NAME, RANKS, SeasonConfig, rankOf } from './season';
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

// 숨 쉬듯 위아래·좌우 리듬을 타며 연주한다: pp는 평온하게, mf는 안정된 박자로, ff는 격렬하게.
// 단원을 탭하면 점프하며 음표를 띄운다.
function Member({ id, dyn, x, y, d, w, i, still, onTap }: { id: string; dyn: DynamicLevel; x: number; y: number; d: number; w: number; i: number; still: boolean; onTap: (id: string, x: number, y: number) => void }) {
  const t = useRef(new Animated.Value(0)).current;
  const tap = useRef(new Animated.Value(0)).current;
  const amp = dyn === 'ff' ? 6 : dyn === 'mf' ? 3 : 1.5;
  const swayDeg = dyn === 'ff' ? 4.5 : dyn === 'mf' ? 2.2 : 1;
  const ms = dyn === 'ff' ? 460 : dyn === 'mf' ? 1100 : 2600;
  useEffect(() => {
    if (still) return;
    const loop = Animated.loop(Animated.sequence([
      Animated.timing(t, { toValue: 1, duration: ms, easing: Easing.inOut(Easing.sin), useNativeDriver: false }),
      Animated.timing(t, { toValue: 0, duration: ms, easing: Easing.inOut(Easing.sin), useNativeDriver: false }),
    ]));
    const timer = setTimeout(() => loop.start(), (i % 4) * 160);
    return () => { clearTimeout(timer); loop.stop(); };
  }, [ms, still]);
  const triggerTap = () => {
    tap.setValue(1);
    Animated.spring(tap, { toValue: 0, friction: 4, tension: 140, useNativeDriver: false }).start();
    onTap(id, x, y);
  };
  const base = id === 'harp' || id === 'timpani' || id === 'percussion' ? w * 0.27 : w * 0.24;
  const size = base * (0.86 + (d - 0.56) * 0.6);
  const dir = i % 2 === 0 ? 1 : -1;
  return (
    <Pressable onPress={triggerTap} style={{ position: 'absolute', left: x - size / 2, top: y - size * 0.94, width: size, height: size, alignItems: 'center' }}>
      {/* 무대 바닥 접지용 타원 그림자 */}
      <Animated.View
        pointerEvents="none"
        style={{
          position: 'absolute',
          bottom: size * 0.03,
          width: size * 0.54,
          height: Math.max(5, size * 0.1),
          borderRadius: size,
          backgroundColor: 'rgba(0,0,0,0.46)',
          transform: [{ scaleX: tap.interpolate({ inputRange: [0, 1], outputRange: [1, 0.72] }) }],
        }}
      />
      <Animated.View
        style={{
          transform: [
            { translateY: t.interpolate({ inputRange: [0, 1], outputRange: [0, -amp] }) },
            { translateY: tap.interpolate({ inputRange: [0, 1], outputRange: [0, -14] }) },
            { rotate: t.interpolate({ inputRange: [0, 0.5, 1], outputRange: [`${-swayDeg * dir}deg`, `${swayDeg * dir}deg`, `${-swayDeg * dir}deg`] }) },
            { scale: tap.interpolate({ inputRange: [0, 1], outputRange: [1, 1.14] }) },
          ],
        }}
      >
        <Sprite id={id} dyn={dyn} size={size} />
      </Animated.View>
    </Pressable>
  );
}

const NOTES = ['♪', '♫', '♬'];

// 연주 중인 단원들 위로 음표가 둥실 피어오른다
function FloatingNotes({ w, h, dyn, still, subtle }: { w: number; h: number; dyn: DynamicLevel; still: boolean; subtle?: boolean }) {
  const count = dyn === 'ff' ? 8 : dyn === 'mf' ? 5 : 3;
  const col = DYN_COLOR[dyn];
  const items = useMemo(() => Array.from({ length: count }, (_, i) => i), [count]);
  if (still || w <= 0) return null;
  return (
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, subtle && { opacity: 0.7 }]}>
      {items.map((i) => (
        <NoteDrift key={`${dyn}-${i}`} i={i} w={w} h={h} dyn={dyn} col={col} />
      ))}
    </View>
  );
}

function NoteDrift({ i, w, h, dyn, col }: { i: number; w: number; h: number; dyn: DynamicLevel; col: string }) {
  const p = useRef(new Animated.Value((i * 0.27) % 1)).current;
  const ms = dyn === 'ff' ? 1900 + (i % 3) * 350 : dyn === 'mf' ? 3000 + (i % 3) * 450 : 4200 + (i % 2) * 600;
  useEffect(() => {
    p.setValue((i * 0.27) % 1);
    let loop: Animated.CompositeAnimation | undefined;
    const first = Animated.timing(p, { toValue: 1, duration: (1 - ((i * 0.27) % 1)) * ms, easing: Easing.linear, useNativeDriver: false });
    first.start(({ finished }) => {
      if (!finished) return;
      loop = Animated.loop(Animated.timing(p, { toValue: 1, duration: ms, easing: Easing.linear, useNativeDriver: false }));
      loop.start();
    });
    return () => { first.stop(); loop?.stop(); };
  }, [ms]);
  const startX = w * (0.18 + ((i * 0.17) % 0.68));
  const startY = h * (0.58 + (i % 3) * 0.04);
  const driftX = (i % 2 === 0 ? 1 : -1) * (10 + (i % 3) * 6);
  return (
    <Animated.Text
      style={{
        position: 'absolute',
        left: startX,
        top: startY,
        fontSize: dyn === 'ff' ? 15 : 13,
        fontWeight: '700',
        color: i % 2 === 0 ? col : '#F7D57E',
        opacity: p.interpolate({ inputRange: [0, 0.15, 0.75, 1], outputRange: [0, 0.88, 0.65, 0] }),
        transform: [
          { translateY: p.interpolate({ inputRange: [0, 1], outputRange: [0, -h * 0.34] }) },
          { translateX: p.interpolate({ inputRange: [0, 0.5, 1], outputRange: [0, driftX, 0] }) },
          { scale: p.interpolate({ inputRange: [0, 0.5, 1], outputRange: [0.7, 1.08, 0.85] }) },
        ],
      }}
    >
      {NOTES[i % NOTES.length]}
    </Animated.Text>
  );
}

type Burst = { id: number; x: number; y: number; label: string; col: string };

type Props = { season: SeasonConfig; dyn: DynamicLevel; members: string[]; exp: number; speaker: string; text: string; height: number; beat?: number; onBubble?: () => void };

// 콘서트홀 무대: 월별 무대 배경 + 방사형 조명 + 파티클 + 연주 음표 + 인터랙티브 단원 + 기록 이펙트 + 하단 말풍선.
export default memo(function Stage({ season, dyn, members, exp, speaker, text, height: h, beat = 0, onBubble }: Props) {
  const [w, setW] = useState(0);
  const [bursts, setBursts] = useState<Burst[]>([]);
  const [banner, setBanner] = useState<string | null>(null);
  const still = reduceMotion();
  const col = DYN_COLOR[dyn];
  const ffPulse = useRef(new Animated.Value(0.35)).current;
  const glowPulse = useRef(new Animated.Value(0.85)).current;
  const bubblePop = useRef(new Animated.Value(1)).current;
  const bannerAnim = useRef(new Animated.Value(0)).current;
  const rank = rankOf(exp);
  const nextRank = RANKS.find((r) => r.from > exp);
  const rankPct = nextRank ? Math.min(1, (exp - rank.from) / (nextRank.from - rank.from)) : 1;

  useEffect(() => {
    if (still) { glowPulse.setValue(0.95); return; }
    const dur = dyn === 'ff' ? 850 : dyn === 'mf' ? 1800 : 2800;
    const loop = Animated.loop(Animated.sequence([
      Animated.timing(glowPulse, { toValue: 1, duration: dur, easing: Easing.inOut(Easing.sin), useNativeDriver: false }),
      Animated.timing(glowPulse, { toValue: 0.55, duration: dur, easing: Easing.inOut(Easing.sin), useNativeDriver: false }),
    ]));
    loop.start();
    return () => loop.stop();
  }, [dyn, still]);

  useEffect(() => {
    if (still || dyn !== 'ff') { ffPulse.setValue(0.35); return; }
    const loop = Animated.loop(Animated.sequence([
      Animated.timing(ffPulse, { toValue: 0.78, duration: 750, easing: Easing.inOut(Easing.sin), useNativeDriver: false }),
      Animated.timing(ffPulse, { toValue: 0.25, duration: 750, easing: Easing.inOut(Easing.sin), useNativeDriver: false }),
    ]));
    loop.start();
    return () => loop.stop();
  }, [dyn, still]);

  const spawnBurst = (bx: number, by: number, label: string, bcol: string) => {
    const id = Date.now() + Math.random();
    setBursts((prev) => [...prev.slice(-5), { id, x: bx, y: by, label, col: bcol }]);
    setTimeout(() => setBursts((prev) => prev.filter((b) => b.id !== id)), 1100);
  };

  useEffect(() => {
    if (!beat) return;
    if (!still) {
      bubblePop.setValue(0.92);
      setTimeout(() => Animated.spring(bubblePop, { toValue: 1, friction: 5, tension: 130, useNativeDriver: false }).start(), 220);
      if (w > 0) {
        spawnBurst(w * 0.5, h * 0.52, '♪ +10 EXP', col);
        spawnBurst(w * 0.34, h * 0.56, '♫', '#F7D57E');
        spawnBurst(w * 0.66, h * 0.56, '♬', '#F7D57E');
      }
    }
    setBanner(dyn === 'pp' ? '♪ 고요한 솔로 완료 · +10 EXP' : dyn === 'mf' ? '♫ 오늘 마디 연주 완료 · +10 EXP' : '♬ 클라이맥스 기록 · +10 EXP');
    bannerAnim.setValue(0);
    Animated.sequence([
      Animated.timing(bannerAnim, { toValue: 1, duration: 220, useNativeDriver: false }),
      Animated.delay(1300),
      Animated.timing(bannerAnim, { toValue: 0, duration: 350, useNativeDriver: false }),
    ]).start(({ finished }) => { if (finished) setBanner(null); });
  }, [beat]);

  const handleTapMember = (id: string, mx: number, my: number) => {
    const label = id === season.guestMusician.id ? season.guestMusician.name : (MEMBER_NAME[id] ?? '단원');
    spawnBurst(mx, my - h * 0.14, `♪ ${label}`, col);
  };
  const [top] = season.theme.bgGradient;
  const stageBg = STAGE_ASSET[season.month] ?? STAGE_HALL;
  const all = [...members, season.guestMusician.id];
  return (
    <View style={[s.stage, { height: h }]} onLayout={(e) => setW(e.nativeEvent.layout.width)}>
      {w > 0 && (
        <>
          <Image source={stageBg} style={[{ position: 'absolute', left: 0, top: 0, width: w, height: h }, PIXELATED]} resizeMode="cover" />
          <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, { opacity: glowPulse }]}>
            <Svg width={w} height={h} style={StyleSheet.absoluteFill}>
              <Defs>
                <RadialGradient id="stageGlow" cx="50%" cy="46%" r="58%">
                  <Stop offset="0" stopColor={col} stopOpacity={dyn === 'ff' ? 0.28 : dyn === 'mf' ? 0.16 : 0.2} />
                  <Stop offset="0.65" stopColor={col} stopOpacity={dyn === 'ff' ? 0.1 : 0.04} />
                  <Stop offset="1" stopColor={col} stopOpacity="0" />
                </RadialGradient>
                <RadialGradient id="vig" cx="50%" cy="52%" r="72%">
                  <Stop offset="0.52" stopColor={col} stopOpacity="0" />
                  <Stop offset="1" stopColor={col} stopOpacity="0.45" />
                </RadialGradient>
              </Defs>
              {!STAGE_ASSET[season.month] && <Rect width={w} height={h} fill={top} opacity={0.28} />}
              <Rect width={w} height={h} fill="url(#stageGlow)" />
              {dyn === 'ff' && <Rect width={w} height={h} fill="url(#vig)" />}
              {dyn === 'pp' && <Rect width={w} height={h} fill="#0a1630" opacity={0.22} />}
            </Svg>
          </Animated.View>
          {dyn === 'ff' && <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, { borderWidth: 2, borderRadius: 24, borderColor: col, opacity: ffPulse }]} />}
          <ParticleLayer type={season.theme.particleType} w={w} h={h} still={still} layer="bg" />
          <FloatingNotes w={w} h={h} dyn={dyn} still={still} subtle={season.month === 12} />
          {all.map((id, i) => {
            const [fx, fy] = id === season.guestMusician.id ? GUEST_SLOT : SLOT[id];
            return <Member key={id} id={id} dyn={dyn} x={fx * w} y={fy * h} d={fy} w={w} i={i} still={still} onTap={handleTapMember} />;
          })}
          {/* 무대 위 톡 튀어오르는 음표/반응 이펙트 */}
          {bursts.map((b) => <BurstPop key={b.id} b={b} />)}
          {/* 상단 악단 등급 & EXP 진행 HUD */}
          <View pointerEvents="none" style={s.hud}>
            <Text style={s.hudRank}>{rank.name}</Text>
            <View style={s.hudBar}>
              <View style={[s.hudFill, { width: `${Math.round(rankPct * 100)}%`, backgroundColor: col }]} />
            </View>
            <Text style={s.hudExp}>{exp} EXP</Text>
          </View>
          {/* 기록 완료 축하 배너 */}
          {banner && (
            <Animated.View pointerEvents="none" style={[s.banner, { borderColor: col + '88', opacity: bannerAnim, transform: [{ translateY: bannerAnim.interpolate({ inputRange: [0, 1], outputRange: [8, 0] }) }] }]}>
              <Text style={[s.bannerText, { color: col }]}>{banner}</Text>
            </Animated.View>
          )}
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

function BurstPop({ b }: { b: Burst }) {
  const p = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.timing(p, { toValue: 1, duration: 950, easing: Easing.out(Easing.cubic), useNativeDriver: false }).start();
  }, []);
  return (
    <Animated.Text
      pointerEvents="none"
      style={{
        position: 'absolute',
        left: b.x - 48,
        top: b.y,
        width: 96,
        textAlign: 'center',
        fontSize: 12,
        fontWeight: '700',
        color: b.col,
        textShadowColor: 'rgba(0,0,0,0.9)',
        textShadowRadius: 6,
        opacity: p.interpolate({ inputRange: [0, 0.2, 0.75, 1], outputRange: [0, 1, 1, 0] }),
        transform: [
          { translateY: p.interpolate({ inputRange: [0, 1], outputRange: [6, -28] }) },
          { scale: p.interpolate({ inputRange: [0, 0.25, 1], outputRange: [0.7, 1.08, 1] }) },
        ],
      }}
    >
      {b.label}
    </Animated.Text>
  );
}

export const speakerName = (id: string, season: SeasonConfig) => (id === season.guestMusician.id ? season.guestMusician.name : MEMBER_NAME[id] ?? '단원');

const s = StyleSheet.create({
  stage: { borderRadius: 24, overflow: 'hidden', backgroundColor: c.surface, borderWidth: 1, borderColor: c.line },
  hud: { position: 'absolute', top: 10, left: 10, flexDirection: 'row', alignItems: 'center', gap: 7, paddingHorizontal: 10, paddingVertical: 5, borderRadius: 12, backgroundColor: 'rgba(11,13,18,0.68)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.08)' },
  hudRank: { color: c.text, fontSize: 11, fontWeight: '600', fontFamily: serif },
  hudBar: { width: 38, height: 4, borderRadius: 2, backgroundColor: 'rgba(255,255,255,0.14)', overflow: 'hidden' },
  hudFill: { height: 4, borderRadius: 2 },
  hudExp: { color: c.mute, fontSize: 10, fontVariant: ['tabular-nums'] },
  banner: { position: 'absolute', top: 44, alignSelf: 'center', paddingHorizontal: 14, paddingVertical: 6, borderRadius: 14, backgroundColor: 'rgba(11,13,18,0.88)', borderWidth: 1 },
  bannerText: { fontSize: 12, fontWeight: '700' },
  bubbleWrap: { position: 'absolute', left: 12, right: 12, bottom: 12 },
  bubble: { minHeight: 48, borderRadius: 14, paddingHorizontal: 14, paddingVertical: 10, backgroundColor: 'rgba(11,13,18,0.82)', borderWidth: 1 },
  who: { fontSize: 11, fontWeight: '600', marginBottom: 2, letterSpacing: 0.3 },
  say: { color: c.text, fontSize: 14, lineHeight: 20, fontFamily: serif, ...({ wordBreak: 'keep-all' } as object) },
});
