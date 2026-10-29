import { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, { Easing, SharedValue, interpolate, useAnimatedStyle, useReducedMotion, useSharedValue, withRepeat, withSpring, withTiming } from 'react-native-reanimated';
import Svg, { Circle, Defs, Ellipse, G, LinearGradient, Path, RadialGradient, Rect, Stop } from 'react-native-svg';
import { won } from './theme';
import Unit from './Unit';

const SIZE = 300;
const MID = SIZE / 2;
const R_MAX = 84; // 용돈 직후(남은 비율 100%)의 행성 반지름
const R_MIN = 54; // 다 쓴 뒤의 행성 반지름
const SKY_W = SIZE + 120; // 별 하늘은 화면 가장자리까지 번지도록 좌우로 넓게
const SKY_H = SIZE + 60;
const REVEAL_MS = 1200;
const TILT_DEG = -14;
const TILT = (TILT_DEG * Math.PI) / 180;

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

// 기울어진 타원의 반쪽 호. 앞쪽(보는 사람 쪽)은 아래 반, 뒤쪽은 위 반이다.
const half = (rx: number, ry: number, front: boolean) => {
  const cx = Math.cos(TILT) * rx;
  const sy = Math.sin(TILT) * rx;
  const right = `${MID + cx} ${MID + sy}`;
  const left = `${MID - cx} ${MID - sy}`;
  return front ? `M ${right} A ${rx} ${ry} ${TILT_DEG} 0 1 ${left}` : `M ${left} A ${rx} ${ry} ${TILT_DEG} 0 1 ${right}`;
};

// 행성 고리: 안쪽부터 바깥쪽으로 띠를 겹친다. 1.47~1.53 사이를 비워서 틈(카시니 간극)을 만든다.
const RING_BANDS = [
  { f: 1.26, w: 2.5, o: 0.22 },
  { f: 1.34, w: 7, o: 0.3 },
  { f: 1.43, w: 4, o: 0.38 },
  { f: 1.57, w: 8, o: 0.26 },
  { f: 1.67, w: 3, o: 0.16 },
  { f: 1.73, w: 1.2, o: 0.12 },
];
const RING_FLAT = 0.27;

// 행성 표면 무늬: 한 주기(TEX_P) 분량을 두 번 이어 그리고 옆으로 흘려서 자전처럼 보이게 한다.
const D = 2 * R_MAX;
const TEX_P = Math.round(D * 1.6);
const STRIPES = [{ y: 0.24, h: 0.07, o: 0.1 }, { y: 0.38, h: 0.11, o: 0.07 }, { y: 0.56, h: 0.08, o: 0.12 }, { y: 0.72, h: 0.06, o: 0.08 }];
const SPOTS = [
  { x: 0.18, y: 0.6, rx: 0.13, ry: 0.05, fill: '#2b1f8f', o: 0.35 },
  { x: 0.55, y: 0.33, rx: 0.2, ry: 0.035, fill: '#ffffff', o: 0.12 },
  { x: 0.82, y: 0.68, rx: 0.09, ry: 0.04, fill: '#ffffff', o: 0.16 },
];

// 장식 위성 두 개. 서로 다른 궤도·기울기·속도로 계속 돈다.
type MoonSpec = { id: string; rx: number; ry: number; tilt: number; phase: number; r: number; ms: number; tint: string };
const MOONS: MoonSpec[] = [
  { id: 'a', rx: 140, ry: 40, tilt: TILT, phase: 0.6, r: 7, ms: 40000, tint: '#c9c3f5' },
  { id: 'b', rx: 112, ry: 22, tilt: (8 * Math.PI) / 180, phase: 3.4, r: 3.6, ms: 24000, tint: '#ffd9b8' },
];

const easeOut = (x: number) => 1 - Math.pow(1 - x, 4);

// 숫자 올라가기를 한 번만 돌리는 타이머. 이 값이 바뀔 때 다시 그려지는 건 숫자뿐이다.
function useCountUp(skip: boolean) {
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

// 위성 하나를 앞 또는 뒤 레이어에 그린다. 행성 뒤로 갈 땐 뒤 레이어 쪽만 보여서 행성에 가려진다.
function Moon({ m, v, front }: { m: MoonSpec; v: SharedValue<number>; front: boolean }) {
  const style = useAnimatedStyle(() => {
    const th = m.phase + v.get() * 2 * Math.PI;
    const x0 = m.rx * Math.cos(th);
    const y0 = m.ry * Math.sin(th);
    const x = MID + x0 * Math.cos(m.tilt) - y0 * Math.sin(m.tilt);
    const y = MID + x0 * Math.sin(m.tilt) + y0 * Math.cos(m.tilt);
    const depth = Math.sin(th);
    const near = (depth + 1) / 2;
    const vis = Math.min(1, Math.max(0, (front ? depth : -depth) / 0.12 + 0.5));
    return {
      opacity: vis * (0.45 + 0.45 * near),
      transform: [{ translateX: x - m.r }, { translateY: y - m.r }, { scale: 0.75 + 0.35 * near }],
    };
  });
  const id = m.id + (front ? 'f' : 'b');
  return (
    <Animated.View style={[{ position: 'absolute', left: 0, top: 0, width: 2 * m.r, height: 2 * m.r }, style]}>
      <Svg width={2 * m.r} height={2 * m.r}>
        <Defs>
          <RadialGradient id={id} cx="35%" cy="30%" r="80%">
            <Stop offset="0" stopColor="#ffffff" />
            <Stop offset="0.55" stopColor={m.tint} />
            <Stop offset="1" stopColor="#3b3480" />
          </RadialGradient>
        </Defs>
        <Circle cx={m.r} cy={m.r} r={m.r} fill={`url(#${id})`} />
      </Svg>
    </Animated.View>
  );
}

function RingHalf({ front }: { front: boolean }) {
  return (
    <Svg width={SIZE} height={SIZE} style={s.abs}>
      {RING_BANDS.map((b, i) => (
        <Path
          key={i} d={half(b.f * R_MAX, b.f * R_MAX * RING_FLAT, front)} fill="none"
          stroke="#dcd6ff" strokeWidth={b.w} strokeOpacity={b.o * (front ? 1 : 0.7)}
        />
      ))}
    </Svg>
  );
}

type Props = { balance: number; ratio: number };

// ratio: 이번 주기에 쓸 수 있던 돈 중 남은 비율(0~1). 행성(과 고리) 크기가 이 비율을 따라 줄어든다.
export default function Orbit({ balance, ratio }: Props) {
  const reduced = useReducedMotion();
  const k = useCountUp(reduced);

  const t = useSharedValue(reduced ? 1 : 0);
  const spin = useSharedValue(0);
  const moonA = useSharedValue(0);
  const moonB = useSharedValue(0);
  useEffect(() => {
    if (reduced) return;
    t.set(withTiming(1, { duration: REVEAL_MS, easing: Easing.bezier(0.23, 1, 0.32, 1) }));
    spin.set(withRepeat(withTiming(1, { duration: 60000, easing: Easing.linear }), -1, false));
    moonA.set(withRepeat(withTiming(1, { duration: MOONS[0].ms, easing: Easing.linear }), -1, false));
    moonB.set(withRepeat(withTiming(1, { duration: MOONS[1].ms, easing: Easing.linear }), -1, false));
  }, []);
  const moonValues = [moonA, moonB];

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
  const orbitStyle = useAnimatedStyle(() => ({ opacity: interpolate(t.get(), [0.3, 1], [0, 1], 'clamp') }));
  const texStyle = useAnimatedStyle(() => ({ transform: [{ translateX: -spin.get() * TEX_P }] }));

  const shown = Math.round(balance * k);
  const full = (balance < 0 ? '−' : '') + won(balance);
  // 행성이 작아지면 숫자도 행성 안에 들어가게 글자 크기를 줄인다.
  const fontSize = Math.min(42, Math.floor((1.95 * rP) / (0.54 * full.length + 0.6)));
  const a = MOONS[0];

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
        <Svg width={SIZE} height={SIZE} style={s.abs}>
          <Path d={half(a.rx, a.ry, false)} fill="none" stroke="#ffffff" strokeOpacity={0.07} strokeWidth={1} />
        </Svg>
        {MOONS.map((m, i) => <Moon key={m.id} m={m} v={moonValues[i]} front={false} />)}
      </Animated.View>

      <Animated.View style={[s.layer, planetStyle]} pointerEvents="none">
        <Svg width={SIZE} height={SIZE} style={s.abs}>
          <Defs>
            <RadialGradient id="halo" cx="50%" cy="50%" r="50%">
              <Stop offset="0.55" stopColor="#6d5cff" stopOpacity="0.34" />
              <Stop offset="1" stopColor="#6d5cff" stopOpacity="0" />
            </RadialGradient>
          </Defs>
          <Circle cx={MID} cy={MID} r={R_MAX + 46} fill="url(#halo)" />
        </Svg>
        <RingHalf front={false} />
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
        <RingHalf front />
      </Animated.View>

      <Animated.View style={[s.layer, orbitStyle]} pointerEvents="none">
        <Svg width={SIZE} height={SIZE} style={s.abs}>
          <Path d={half(a.rx, a.ry, true)} fill="none" stroke="#ffffff" strokeOpacity={0.12} strokeWidth={1} />
        </Svg>
        {MOONS.map((m, i) => <Moon key={m.id} m={m} v={moonValues[i]} front />)}
      </Animated.View>

      <View style={s.center} pointerEvents="none">
        <Text style={s.label}>남은 돈</Text>
        <Text style={[s.num, { fontSize }]} numberOfLines={1}>
          {shown < 0 ? '−' : ''}{won(shown)}<Unit size={Math.round(fontSize * 0.42)} />
        </Text>
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  // 기울어진 궤도라 실제 그림은 세로로 납작하다. 위아래 빈 공간을 당겨 달력이 첫 화면에 더 들어오게 한다.
  wrap: { width: SIZE, height: SIZE, alignSelf: 'center', marginVertical: -18 },
  sky: { position: 'absolute', left: -(SKY_W - SIZE) / 2, top: -(SKY_H - SIZE) / 2, width: SKY_W, height: SKY_H },
  layer: { position: 'absolute', left: 0, top: 0, width: SIZE, height: SIZE },
  abs: { position: 'absolute', left: 0, top: 0 },
  disc: { position: 'absolute', left: MID - R_MAX, top: MID - R_MAX, width: D, height: D, borderRadius: R_MAX, overflow: 'hidden' },
  tex: { position: 'absolute', left: 0, top: 0, width: TEX_P * 2, height: D },
  // 기울어진 앞쪽 고리는 오른쪽에서 행성 중심 높이까지 올라오므로, 글자 묶음을 행성 위 반쪽으로 올린다.
  center: { position: 'absolute', left: 0, right: 0, top: 0, bottom: 48, alignItems: 'center', justifyContent: 'center' },
  label: { color: 'rgba(255,255,255,0.72)', fontSize: 12, letterSpacing: 1.5, marginBottom: 2 },
  num: {
    color: '#fff', fontWeight: '300', letterSpacing: -1,
    textShadowColor: 'rgba(12,8,48,0.45)', textShadowOffset: { width: 0, height: 2 }, textShadowRadius: 10,
  },
});
