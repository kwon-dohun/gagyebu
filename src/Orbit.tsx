import { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, { Easing, interpolate, useAnimatedStyle, useReducedMotion, useSharedValue, withRepeat, withSpring, withTiming } from 'react-native-reanimated';
import Svg, { Circle, Defs, Ellipse, G, Line, LinearGradient, RadialGradient, Rect, Stop } from 'react-native-svg';
import { c, won } from './theme';
import Unit from './Unit';

const SIZE = 300;
const MID = SIZE / 2;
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

// 기울어진 궤도: 납작한 타원을 TILT만큼 돌린다. sin(θ) > 0 이면 행성 앞(보는 사람 쪽), < 0 이면 뒤.
// 위성은 θ = π/2(가장 앞, 아래 가운데)에서 출발해 화면상 시계 방향으로 돈다.
const ORX = 138;
const ORY = 46;
const TILT = (-14 * Math.PI) / 180;
const THETA0 = Math.PI / 2;
const SEG = 96;
const TAIL_SEGS = Math.round((SEG * 75) / 360);
const pointAt = (th: number) => {
  const x0 = ORX * Math.cos(th);
  const y0 = ORY * Math.sin(th);
  return { x: MID + x0 * Math.cos(TILT) - y0 * Math.sin(TILT), y: MID + x0 * Math.sin(TILT) + y0 * Math.cos(TILT), depth: Math.sin(th) };
};
const PTS = Array.from({ length: SEG + 1 }, (_, i) => pointAt(THETA0 + (2 * Math.PI * i) / SEG));
const SEG_DEPTH = Array.from({ length: SEG }, (_, i) => Math.sin(THETA0 + (2 * Math.PI * (i + 0.5)) / SEG));

// 행성 표면 무늬: 한 주기(TEX_P) 분량을 두 번 이어 그리고 옆으로 흘려서 자전처럼 보이게 한다.
const D = 2 * R_MAX;
const TEX_P = Math.round(D * 1.6);
const STRIPES = [{ y: 0.24, h: 0.07, o: 0.1 }, { y: 0.38, h: 0.11, o: 0.07 }, { y: 0.56, h: 0.08, o: 0.12 }, { y: 0.72, h: 0.06, o: 0.08 }];
const SPOTS = [
  { x: 0.18, y: 0.6, rx: 0.13, ry: 0.05, fill: '#2b1f8f', o: 0.35 },
  { x: 0.55, y: 0.33, rx: 0.2, ry: 0.035, fill: '#ffffff', o: 0.12 },
  { x: 0.82, y: 0.68, rx: 0.09, ry: 0.04, fill: '#ffffff', o: 0.16 },
];

const easeOut = (x: number) => 1 - Math.pow(1 - x, 4);

// 궤도·위성·숫자 올라가기를 한 번만 돌리는 타이머. 이 값이 바뀔 때 그려지는 건 궤도와 숫자뿐이다.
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

// 궤도 반쪽(앞 또는 뒤)을 그린다. 앞쪽은 굵고 진하게, 뒤쪽은 가늘고 흐리게 해서 원근감을 준다.
function OrbitHalf({ front, head }: { front: boolean; head: number }) {
  const lines = [];
  for (let i = 0; i < SEG; i++) {
    const depth = SEG_DEPTH[i];
    if (depth > 0 !== front) continue;
    const near = (depth + 1) / 2; // 0(가장 뒤) ~ 1(가장 앞)
    const behind = head - (i + 0.5); // 위성 뒤로 몇 조각째인지
    let stroke = '#ffffff'; // 아직 안 지난 궤도: 행성 위를 지나도 긁힌 자국처럼 안 보이게 흐린 흰 선
    let opacity = 0.16;
    let width = 1.2;
    if (behind > 0) {
      stroke = c.accent;
      opacity = 0.28;
      if (behind < TAIL_SEGS) {
        const f = 1 - behind / TAIL_SEGS;
        stroke = '#b8b0f0';
        opacity = Math.max(opacity, 0.6 * Math.pow(f, 1.6));
        width = 1.2 + 1.6 * f;
      }
    }
    lines.push(
      <Line
        key={i} x1={PTS[i].x} y1={PTS[i].y} x2={PTS[i + 1].x} y2={PTS[i + 1].y}
        stroke={stroke} strokeOpacity={opacity * (0.5 + 0.5 * near)} strokeWidth={width * (0.7 + 0.45 * near)} strokeLinecap="round"
      />,
    );
  }
  const h = pointAt(THETA0 + (2 * Math.PI * head) / SEG);
  const showMoon = h.depth > 0 === front;
  const near = (h.depth + 1) / 2;
  const r = 6 + 2.5 * near;
  return (
    <Svg width={SIZE} height={SIZE}>
      <Defs>
        <RadialGradient id={front ? 'moonF' : 'moonB'} cx="35%" cy="30%" r="75%">
          <Stop offset="0" stopColor="#f2f0ff" />
          <Stop offset="0.6" stopColor="#c2bcef" />
          <Stop offset="1" stopColor="#7a70d6" />
        </RadialGradient>
        <RadialGradient id={front ? 'glowF' : 'glowB'} cx="50%" cy="50%" r="50%">
          <Stop offset="0.2" stopColor="#b9b0ff" stopOpacity="0.3" />
          <Stop offset="1" stopColor="#b9b0ff" stopOpacity="0" />
        </RadialGradient>
      </Defs>
      {lines}
      {showMoon && (
        <>
          <Circle cx={h.x} cy={h.y} r={r * 2.2} fill={`url(#${front ? 'glowF' : 'glowB'})`} />
          <Circle cx={h.x} cy={h.y} r={r} fill={`url(#${front ? 'moonF' : 'moonB'})`} opacity={0.55 + 0.35 * near} />
        </>
      )}
    </Svg>
  );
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

  // 궤도가 3.5초 주기로 ±0.45도 아주 천천히 흔들려 공전 중인 느낌을 준다. 행성 표면은 60초에 한 바퀴 흐른다.
  const drift = useSharedValue(0.5);
  const spin = useSharedValue(0);
  useEffect(() => {
    if (reduced) return;
    drift.set(withRepeat(withTiming(1, { duration: 3500, easing: Easing.inOut(Easing.sin) }), -1, true));
    spin.set(withRepeat(withTiming(1, { duration: 60000, easing: Easing.linear }), -1, false));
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
  const orbitStyle = useAnimatedStyle(() => ({ opacity: t.get(), transform: [{ rotate: `${(drift.get() - 0.5) * 0.9}deg` }] }));
  const texStyle = useAnimatedStyle(() => ({ transform: [{ translateX: -spin.get() * TEX_P }] }));

  const head = ((elapsed - 0.5) / total) * k * SEG;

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

      <Animated.View style={[s.layer, orbitStyle]} pointerEvents="none">
        <OrbitHalf front={false} head={head} />
      </Animated.View>

      <Animated.View style={[s.layer, planetStyle]} pointerEvents="none">
        <Svg width={SIZE} height={SIZE} style={s.abs}>
          <Defs>
            <RadialGradient id="halo" cx="50%" cy="50%" r="50%">
              <Stop offset="0.55" stopColor="#6d5cff" stopOpacity="0.38" />
              <Stop offset="1" stopColor="#6d5cff" stopOpacity="0" />
            </RadialGradient>
          </Defs>
          <Circle cx={MID} cy={MID} r={R_MAX + 46} fill="url(#halo)" />
        </Svg>
        <View style={s.disc}>
          <Svg width={D} height={D} style={s.abs}>
            <Defs>
              <RadialGradient id="sphere" cx="34%" cy="28%" r="85%">
                <Stop offset="0" stopColor="#a9b4ff" />
                <Stop offset="0.55" stopColor="#5a52e0" />
                <Stop offset="1" stopColor="#2a1f94" />
              </RadialGradient>
            </Defs>
            <Rect width={D} height={D} fill="url(#sphere)" />
          </Svg>
          <Animated.View style={[s.tex, texStyle]}>
            <Svg width={TEX_P * 2} height={D}>
              {[0, TEX_P].map((ox) => (
                <G key={ox}>
                  {STRIPES.map((b, i) => (
                    <Rect key={'b' + i} x={ox} y={b.y * D} width={TEX_P} height={b.h * D} fill="#ffffff" opacity={b.o} />
                  ))}
                  {SPOTS.map((p, i) => (
                    <Ellipse key={'s' + i} cx={ox + p.x * TEX_P} cy={p.y * D} rx={p.rx * TEX_P} ry={p.ry * D} fill={p.fill} opacity={p.o} />
                  ))}
                </G>
              ))}
            </Svg>
          </Animated.View>
          <Svg width={D} height={D} style={s.abs}>
            <Defs>
              <RadialGradient id="limb" cx="50%" cy="50%" r="50%">
                <Stop offset="0.62" stopColor="#05050f" stopOpacity="0" />
                <Stop offset="1" stopColor="#05050f" stopOpacity="0.45" />
              </RadialGradient>
              <LinearGradient id="night" x1="0.3" y1="0.2" x2="0.95" y2="0.95">
                <Stop offset="0.35" stopColor="#05050f" stopOpacity="0" />
                <Stop offset="1" stopColor="#05050f" stopOpacity="0.6" />
              </LinearGradient>
              <RadialGradient id="shine" cx="32%" cy="26%" r="40%">
                <Stop offset="0" stopColor="#ffffff" stopOpacity="0.22" />
                <Stop offset="1" stopColor="#ffffff" stopOpacity="0" />
              </RadialGradient>
              <LinearGradient id="rim" x1="0" y1="0" x2="1" y2="1">
                <Stop offset="0" stopColor="#ffffff" stopOpacity="0.7" />
                <Stop offset="0.5" stopColor="#ffffff" stopOpacity="0" />
              </LinearGradient>
            </Defs>
            <Rect width={D} height={D} fill="url(#limb)" />
            <Rect width={D} height={D} fill="url(#night)" />
            <Rect width={D} height={D} fill="url(#shine)" />
            <Circle cx={R_MAX} cy={R_MAX} r={R_MAX - 0.75} fill="none" stroke="url(#rim)" strokeWidth={1.5} />
          </Svg>
        </View>
      </Animated.View>

      <Animated.View style={[s.layer, orbitStyle]} pointerEvents="none">
        <OrbitHalf front head={head} />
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
  abs: { position: 'absolute', left: 0, top: 0 },
  disc: { position: 'absolute', left: MID - R_MAX, top: MID - R_MAX, width: D, height: D, borderRadius: R_MAX, overflow: 'hidden' },
  tex: { position: 'absolute', left: 0, top: 0, width: TEX_P * 2, height: D },
  center: { position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, alignItems: 'center', justifyContent: 'center' },
  label: { color: '#dfe2ff', fontSize: 14, marginBottom: 2 },
  num: { color: '#fff', fontWeight: '700', letterSpacing: -0.5 },
});
