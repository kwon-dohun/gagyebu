import { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, { Easing, interpolate, useAnimatedStyle, useReducedMotion, useSharedValue, withRepeat, withSpring, withTiming } from 'react-native-reanimated';
import Svg, { Circle, ClipPath, Defs, Ellipse, G, LinearGradient, Path, RadialGradient, Rect, Stop } from 'react-native-svg';
import { c, won } from './theme';
import Unit from './Unit';

const SIZE = 300;
const MID = SIZE / 2;
const RING = 128;
const R_MAX = 84; // 용돈 직후(남은 비율 100%)의 행성 반지름
const R_MIN = 54; // 다 쓴 뒤의 행성 반지름
const SKY_W = SIZE + 120; // 별 하늘은 화면 가장자리까지 번지도록 좌우로 넓게
const SKY_H = SIZE + 60;
const REVEAL_MS = 1200;

// 별 위치는 고정 시드로 만들어서 앱을 열 때마다 같은 하늘이 나온다.
const rng = (seed: number) => () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const makeStars = (n: number, seed: number, rMin: number, rMax: number, oMin: number, oMax: number) => {
  const r = rng(seed);
  return Array.from({ length: n }, () => ({
    x: r() * SKY_W, y: r() * SKY_H, r: rMin + r() * (rMax - rMin), o: oMin + r() * (oMax - oMin), warm: r() < 0.15,
  }));
};
const FAR_STARS = makeStars(90, 7, 0.5, 0.9, 0.25, 0.5); // 멀리: 작고 흐리다
const NEAR_STARS = makeStars(14, 21, 1.1, 1.7, 0.6, 0.95); // 가까이: 크고 밝다
const BANDS = [{ y: -38, h: 9, o: 0.1 }, { y: -14, h: 16, o: 0.07 }, { y: 16, h: 11, o: 0.12 }, { y: 44, h: 8, o: 0.08 }];

// 위성 꼬리: 위성이 12시 방향에 있다고 보고 그 뒤쪽(반시계) 75도를 조각내어 머리 쪽일수록 밝고 굵게 그린다.
// 한 번만 계산하고, 실제 위치는 그룹 전체를 회전시켜 맞춘다.
const TAIL_SPAN = (75 * Math.PI) / 180;
const TAIL_N = 48;
const TAIL = Array.from({ length: TAIL_N }, (_, i) => {
  const a0 = -Math.PI / 2 - TAIL_SPAN * (1 - i / TAIL_N);
  const a1 = -Math.PI / 2 - TAIL_SPAN * (1 - (i + 1) / TAIL_N);
  const f = (i + 1) / TAIL_N;
  return {
    d: `M ${MID + RING * Math.cos(a0)} ${MID + RING * Math.sin(a0)} A ${RING} ${RING} 0 0 1 ${MID + RING * Math.cos(a1)} ${MID + RING * Math.sin(a1)}`,
    o: Math.pow(f, 1.7) * 0.95,
    w: 1 + 2.6 * f,
  };
});

const easeOut = (x: number) => 1 - Math.pow(1 - x, 4);

// 궤도 링·위성·숫자 올라가기를 한 번만 돌리는 타이머. 이 값이 바뀔 때 그려지는 건 링과 숫자뿐이다.
function useReveal(skip: boolean) {
  const [k, setK] = useState(skip ? 1 : 0);
  useEffect(() => {
    if (skip) return;
    const t0 = Date.now();
    let raf = 0;
    const tick = () => {
      const x = Math.min(1, (Date.now() - t0) / REVEAL_MS);
      setK(easeOut(x));
      if (x < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [skip]);
  return k;
}

type Props = { balance: number; total: number; elapsed: number; ratio: number };

// ratio: 이번 주기에 쓸 수 있던 돈 중 남은 비율(0~1). 행성 크기가 이 비율을 따라 줄어든다.
export default function Orbit({ balance, total, elapsed, ratio }: Props) {
  const reduced = useReducedMotion();
  const k = useReveal(reduced);

  const t = useSharedValue(reduced ? 1 : 0);
  useEffect(() => {
    if (!reduced) t.set(withTiming(1, { duration: REVEAL_MS, easing: Easing.bezier(0.23, 1, 0.32, 1) }));
  }, []);

  // 궤도 전체가 3.5초 주기로 ±0.45도 아주 천천히 흔들려서 위성이 공전 중인 느낌을 준다. UI 스레드에서만 돈다.
  const drift = useSharedValue(0.5);
  useEffect(() => {
    if (!reduced) drift.set(withRepeat(withTiming(1, { duration: 3500, easing: Easing.inOut(Easing.sin) }), -1, true));
  }, []);

  const rP = R_MIN + (R_MAX - R_MIN) * Math.max(0, Math.min(1, ratio));
  const sizeScale = useSharedValue(rP / R_MAX);
  useEffect(() => {
    sizeScale.set(withSpring(rP / R_MAX, { duration: 600, dampingRatio: 1 }));
  }, [rP]);

  const skyStyle = useAnimatedStyle(() => ({ opacity: t.get() }));
  const planetStyle = useAnimatedStyle(() => ({
    opacity: interpolate(t.get(), [0, 0.55], [0, 1], 'clamp'),
    transform: [{ translateY: interpolate(t.get(), [0, 1], [16, 0]) }, { scale: interpolate(t.get(), [0, 1], [0.9, 1]) * sizeScale.get() }],
  }));
  const ringStyle = useAnimatedStyle(() => ({ transform: [{ rotate: `${(drift.get() - 0.5) * 0.9}deg` }] }));

  const progress = (elapsed - 0.5) / total;
  const circ = 2 * Math.PI * RING;

  const shown = Math.round(balance * k);
  const full = (balance < 0 ? '−' : '') + won(balance);
  // 행성이 작아지면 숫자도 행성 안에 들어가게 글자 크기를 줄인다.
  const fontSize = Math.min(36, Math.floor((1.9 * rP) / (0.56 * full.length + 0.6)));

  return (
    <View style={s.wrap}>
      <Animated.View style={[s.sky, skyStyle]} pointerEvents="none">
        <Svg width={SKY_W} height={SKY_H}>
          <Defs>
            <RadialGradient id="neb1" cx="50%" cy="50%" r="50%">
              <Stop offset="0" stopColor="#4a6bff" stopOpacity="0.2" />
              <Stop offset="1" stopColor="#4a6bff" stopOpacity="0" />
            </RadialGradient>
            <RadialGradient id="neb2" cx="50%" cy="50%" r="50%">
              <Stop offset="0" stopColor="#c04dff" stopOpacity="0.16" />
              <Stop offset="1" stopColor="#c04dff" stopOpacity="0" />
            </RadialGradient>
          </Defs>
          <Ellipse cx={SKY_W * 0.74} cy={SKY_H * 0.28} rx={100} ry={80} fill="url(#neb1)" />
          <Ellipse cx={SKY_W * 0.26} cy={SKY_H * 0.74} rx={100} ry={80} fill="url(#neb2)" />
          {FAR_STARS.map((st, i) => (
            <Circle key={'f' + i} cx={st.x} cy={st.y} r={st.r} fill={st.warm ? '#ffd9b0' : '#cfd6ff'} opacity={st.o} />
          ))}
          {NEAR_STARS.map((st, i) => (
            <Circle key={'n' + i} cx={st.x} cy={st.y} r={st.r} fill={st.warm ? '#ffe3c2' : '#ffffff'} opacity={st.o} />
          ))}
        </Svg>
      </Animated.View>

      <Animated.View style={[s.layer, planetStyle]} pointerEvents="none">
        <Svg width={SIZE} height={SIZE}>
          <Defs>
            <RadialGradient id="halo" cx="50%" cy="50%" r="50%">
              <Stop offset="0.55" stopColor="#6d5cff" stopOpacity="0.38" />
              <Stop offset="1" stopColor="#6d5cff" stopOpacity="0" />
            </RadialGradient>
            <RadialGradient id="sphere" cx="34%" cy="28%" r="85%">
              <Stop offset="0" stopColor="#a9b4ff" />
              <Stop offset="0.55" stopColor="#5a52e0" />
              <Stop offset="1" stopColor="#2a1f94" />
            </RadialGradient>
            <LinearGradient id="night" x1="0.3" y1="0.2" x2="0.95" y2="0.95">
              <Stop offset="0.35" stopColor="#05050f" stopOpacity="0" />
              <Stop offset="1" stopColor="#05050f" stopOpacity="0.62" />
            </LinearGradient>
            <LinearGradient id="rim" x1="0" y1="0" x2="1" y2="1">
              <Stop offset="0" stopColor="#ffffff" stopOpacity="0.7" />
              <Stop offset="0.5" stopColor="#ffffff" stopOpacity="0" />
            </LinearGradient>
            <ClipPath id="disc">
              <Circle cx={MID} cy={MID} r={R_MAX} />
            </ClipPath>
          </Defs>
          <Circle cx={MID} cy={MID} r={R_MAX + 46} fill="url(#halo)" />
          <Circle cx={MID} cy={MID} r={R_MAX} fill="url(#sphere)" />
          <G clipPath="url(#disc)">
            {BANDS.map((b, i) => (
              <Ellipse key={i} cx={MID} cy={MID + b.y} rx={R_MAX * 1.3} ry={b.h} fill="#ffffff" opacity={b.o} />
            ))}
            <Rect x={MID - R_MAX} y={MID - R_MAX} width={2 * R_MAX} height={2 * R_MAX} fill="url(#night)" />
          </G>
          <Circle cx={MID} cy={MID} r={R_MAX - 0.75} fill="none" stroke="url(#rim)" strokeWidth={1.5} />
        </Svg>
      </Animated.View>

      <Animated.View style={[s.layer, ringStyle]} pointerEvents="none">
        <Svg width={SIZE} height={SIZE}>
          <Defs>
            <RadialGradient id="moon" cx="35%" cy="30%" r="75%">
              <Stop offset="0" stopColor="#ffffff" />
              <Stop offset="0.6" stopColor="#d7d3ff" />
              <Stop offset="1" stopColor="#8f84ff" />
            </RadialGradient>
            <RadialGradient id="moonGlow" cx="50%" cy="50%" r="50%">
              <Stop offset="0.2" stopColor="#b9b0ff" stopOpacity="0.55" />
              <Stop offset="1" stopColor="#b9b0ff" stopOpacity="0" />
            </RadialGradient>
          </Defs>
          <Circle cx={MID} cy={MID} r={RING} stroke={c.line} strokeWidth={1.5} fill="none" />
          <Circle
            cx={MID} cy={MID} r={RING} stroke={c.accent} strokeWidth={1.5} strokeOpacity={0.45} fill="none" strokeLinecap="round"
            strokeDasharray={`${circ * progress * k} ${circ}`} rotation={-90} origin={`${MID}, ${MID}`}
          />
          <G rotation={progress * k * 360} origin={`${MID}, ${MID}`}>
            {TAIL.map((seg, i) => (
              <Path key={i} d={seg.d} stroke="#c4bcff" strokeWidth={seg.w} strokeOpacity={seg.o} strokeLinecap="round" fill="none" />
            ))}
            <Circle cx={MID} cy={MID - RING} r={20} fill="url(#moonGlow)" />
            <Circle cx={MID} cy={MID - RING} r={8.5} fill="url(#moon)" />
          </G>
        </Svg>
      </Animated.View>

      <View style={s.center} pointerEvents="none">
        <Text style={s.label}>남은 돈</Text>
        <Text style={[s.num, { fontSize }]} numberOfLines={1}>
          {shown < 0 ? '−' : ''}{won(shown)}<Unit size={Math.round(fontSize * 0.5)} />
        </Text>
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  wrap: { width: SIZE, height: SIZE, alignSelf: 'center' },
  sky: { position: 'absolute', left: -(SKY_W - SIZE) / 2, top: -(SKY_H - SIZE) / 2, width: SKY_W, height: SKY_H },
  layer: { position: 'absolute', left: 0, top: 0, width: SIZE, height: SIZE },
  center: { position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, alignItems: 'center', justifyContent: 'center' },
  label: { color: '#dfe2ff', fontSize: 14, marginBottom: 2 },
  num: { color: '#fff', fontWeight: '700', letterSpacing: -0.5 },
});
