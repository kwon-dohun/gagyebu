import { memo, useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, { Easing, SharedValue, interpolate, useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withRepeat, withSequence, withSpring, withTiming } from 'react-native-reanimated';
import Svg, { Circle, Defs, Ellipse, G, Line, LinearGradient, Path, RadialGradient, Rect, Stop } from 'react-native-svg';
import { won } from './theme';
import Unit from './Unit';

const SIZE = 300;
const MID = SIZE / 2;
const R_MAX = 96; // 용돈 직후(남은 비율 100%)의 행성 반지름
const R_MIN = 62; // 다 쓴 뒤의 행성 반지름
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

// 이스터에그: 별 하늘 왼쪽 위에 쌍둥이자리, 오른쪽 아래에 처녀자리. 별은 [x, y, 반지름], 선은 별 번호 쌍.
// 좌표는 각 별자리 상자(약 80×95) 안의 값이고, 선은 거의 안 보일 만큼 흐리게 그린다.
// tw: 깜빡이는 별 번호(가장 밝은 별들). 나머지는 가만히 있는다.
type Constellation = { name: string; x: number; y: number; stars: [number, number, number][]; lines: [number, number][]; tw: number[] };
const CONSTELLATIONS: Constellation[] = [
  {
    // 참고 도안(가로로 누운 두 쌍둥이)을 0.27배로 옮겼다. 머리 별은 왼쪽(밝은 두 별), 몸통은 오른쪽으로 길게 평행하게 뻗는다.
    name: '쌍둥이자리', x: 36, y: 18, // 히어로 전체를 24px 내렸으니 순수하게는 12px만 아래로 간 셈
    stars: [
      [38.9, 0, 2.0], [4.9, 24.3, 2.2], [29.4, 23.0, 1.7], [20.0, 39.2, 1.4], [11.3, 47.3, 1.7], [0, 45.9, 2.4], [7.8, 61.3, 1.5], [35.9, 62.1, 1.6],
      [54.8, 60.5, 1.5], [88.0, 64.8, 2.0], [47.0, 84.5, 1.6], [88.3, 85.1, 1.8], [64.5, 32.9, 1.6], [90.2, 33.5, 1.5], [98.6, 28.1, 1.5], [89.4, 46.2, 1.5],
    ],
    lines: [[0, 2], [1, 2], [2, 3], [3, 4], [4, 5], [4, 6], [2, 12], [12, 13], [13, 14], [12, 15], [4, 7], [7, 8], [8, 9], [7, 10], [10, 11]],
    tw: [5, 1, 9], // 폴룩스(1.14등급), 카스토르(1.58), 알헤나(1.92)
  },
  {
    // 참고 도안을 0.30배로 옮겼다. 위쪽 Y 가지, 큰 별에서 스피카(가장 밝음)로 내려오는 줄기, 왼쪽 긴 팔, 아래 꼬리.
    name: '처녀자리', x: SKY_W - 28 - 92, y: 231, // 히어로를 24px 내린 위에 16px 더: 쌍둥이(+12) < 행성(+24) < 처녀(+40)
    stars: [
      [45.9, 0, 1.8], [54.3, 16.2, 1.4], [66.9, 25.2, 2.1], [91.5, 3.6, 1.8], [78.6, 18.6, 1.3], [35.4, 35.1, 1.5], [20.7, 34.8, 1.4],
      [0, 42.6, 1.7], [53.1, 42.3, 1.5], [49.8, 56.7, 2.6], [25.5, 64.2, 1.7], [21.6, 55.2, 1.2], [8.4, 60.3, 1.5],
    ],
    lines: [[0, 1], [1, 2], [2, 4], [4, 3], [2, 8], [8, 9], [9, 10], [10, 11], [11, 12], [7, 6], [6, 5], [5, 1]],
    tw: [9, 2, 0], // 스피카(1.0등급)와 줄기·가지의 큰 별
  },
];

// 깜빡이는 배경 별(가까운 별 중 5개)과 별자리의 밝은 별을 모아, 별마다 따로 깜빡이게 한다.
const NEAR_TW = [1, 4, 7, 10, 12];
const TWINKLES = [
  ...CONSTELLATIONS.flatMap((k) => k.tw.map((i) => ({ x: k.x + k.stars[i][0], y: k.y + k.stars[i][1], r: k.stars[i][2] }))),
  ...NEAR_TW.map((i) => ({ x: NEAR_STARS[i].x, y: NEAR_STARS[i].y, r: NEAR_STARS[i].r })),
];

// 기울어진 타원의 반쪽 호. 앞쪽(보는 사람 쪽)은 아래 반, 뒤쪽은 위 반이다.
const half = (rx: number, ry: number, front: boolean, tilt: number) => {
  const cx = Math.cos(tilt) * rx;
  const sy = Math.sin(tilt) * rx;
  const rot = (tilt * 180) / Math.PI;
  const right = `${MID + cx} ${MID + sy}`;
  const left = `${MID - cx} ${MID - sy}`;
  return front ? `M ${right} A ${rx} ${ry} ${rot} 0 1 ${left}` : `M ${left} A ${rx} ${ry} ${rot} 0 1 ${right}`;
};

// 행성 표면 무늬: 한 주기(TEX_P) 분량을 두 번 이어 그리고 옆으로 흘려서 자전처럼 보이게 한다.
const D = 2 * R_MAX;
const TEX_P = Math.round(D * 1.6);
const STRIPES = [{ y: 0.24, h: 0.07, o: 0.1 }, { y: 0.38, h: 0.11, o: 0.07 }, { y: 0.56, h: 0.08, o: 0.12 }, { y: 0.72, h: 0.06, o: 0.08 }];
const SPOTS = [
  { x: 0.18, y: 0.6, rx: 0.13, ry: 0.05, fill: '#2b1f8f', o: 0.35 },
  { x: 0.55, y: 0.33, rx: 0.2, ry: 0.035, fill: '#ffffff', o: 0.12 },
  { x: 0.82, y: 0.68, rx: 0.09, ry: 0.04, fill: '#ffffff', o: 0.16 },
];

// 장식 위성 두 개. 궤도 크기는 같고, 기울기를 -21° / +6°로 좌우 대칭이 아니게 줬다. 속도도 달라서 엇갈려 돈다.
const deg = (d: number) => (d * Math.PI) / 180;
type MoonSpec = { id: string; rx: number; ry: number; tilt: number; phase: number; r: number; ms: number; tint: string };
const MOONS: MoonSpec[] = [
  { id: 'a', rx: 140, ry: 40, tilt: deg(-21), phase: 0.6, r: 7, ms: 40000, tint: '#c9c3f5' },
  { id: 'b', rx: 140, ry: 40, tilt: deg(6), phase: 3.4, r: 3.6, ms: 24000, tint: '#ffd9b8' },
];

// 별 하나가 "깜빡"한다: 순간 어두워졌다(0.42초) 다시 밝아지고(0.52초), 별마다 다른 시간(1.8~4.4초) 동안 밝게 머문다.
// 시작 시점도 별마다 달라서 한꺼번에 반짝이지 않는다. UI 스레드에서만 돈다.
function Twinkle({ x, y, r, seed, still }: { x: number; y: number; r: number; seed: number; still: boolean }) {
  const v = useSharedValue(1);
  useEffect(() => {
    if (still) return;
    const hold = 1800 + ((seed * 997) % 2600);
    const delay = (seed * 613) % 3500;
    v.set(
      withDelay(
        delay,
        withRepeat(
          withSequence(
            withTiming(0.12, { duration: 420, easing: Easing.inOut(Easing.sin) }),
            withTiming(1, { duration: 520, easing: Easing.inOut(Easing.sin) }),
            withTiming(1, { duration: hold }),
          ),
          -1,
        ),
      ),
    );
  }, []);
  const style = useAnimatedStyle(() => ({ opacity: v.get(), transform: [{ scale: 0.75 + 0.25 * v.get() }] }));
  const d = r * 6;
  return (
    <Animated.View
      pointerEvents="none"
      style={[{ position: 'absolute', left: x - d / 2, top: y - d / 2, width: d, height: d, alignItems: 'center', justifyContent: 'center' }, style]}
    >
      <View style={{ position: 'absolute', width: d, height: d, borderRadius: d / 2, backgroundColor: 'rgba(207,214,255,0.2)' }} />
      <View style={{ width: r * 2, height: r * 2, borderRadius: r, backgroundColor: '#ffffff' }} />
    </Animated.View>
  );
}

const easeOut = (x: number) => 1 - Math.pow(1 - x, 4);

// 숫자 올라가기를 한 번만 돌리는 타이머. CountUp 안에서만 써서, 매 프레임 다시 그려지는 건 숫자뿐이다.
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

function CountUp({ value, fontSize, skip }: { value: number; fontSize: number; skip: boolean }) {
  const shown = Math.round(value * useCountUp(skip));
  return (
    <Text style={[s.num, { fontSize }]} numberOfLines={1}>
      {shown < 0 ? '−' : ''}{won(shown)}<Unit size={Math.round(fontSize * 0.5)} />
    </Text>
  );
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

type Props = { balance: number; ratio: number };

// ratio: 이번 주기에 쓸 수 있던 돈 중 남은 비율(0~1). 행성 크기가 이 비율을 따라 줄어든다.
function Orbit({ balance, ratio }: Props) {
  const reduced = useReducedMotion();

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

  const full = (balance < 0 ? '−' : '') + won(balance);
  // 숫자 폭이 행성 지름의 약 82%가 되게 한다. 행성이 작아지면 같이 줄어든다.
  const fontSize = Math.min(36, Math.floor((1.64 * rP) / (0.58 * full.length + 0.55)));
  const [a, b] = MOONS;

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
          {NEAR_STARS.map((st, i) =>
            NEAR_TW.includes(i) ? null : <Circle key={'n' + i} cx={st.x} cy={st.y} r={st.r} fill={st.warm ? '#ffe3c2' : '#ffffff'} opacity={st.o} />,
          )}
          {CONSTELLATIONS.map((k) => (
            <G key={k.name} x={k.x} y={k.y}>
              {k.lines.map(([a, b], i) => (
                <Line key={'l' + i} x1={k.stars[a][0]} y1={k.stars[a][1]} x2={k.stars[b][0]} y2={k.stars[b][1]} stroke="#cfd6ff" strokeOpacity={0.13} strokeWidth={0.8} />
              ))}
              {k.stars.map(([x, y, r], i) =>
                k.tw.includes(i) ? null : (
                  <G key={'s' + i}>
                    {r >= 2 && <Circle cx={x} cy={y} r={r * 3.2} fill="#cfd6ff" opacity={0.1} />}
                    <Circle cx={x} cy={y} r={r} fill="#ffffff" opacity={0.85} />
                  </G>
                ),
              )}
            </G>
          ))}
        </Svg>
        {TWINKLES.map((p, i) => (
          <Twinkle key={i} x={p.x} y={p.y} r={p.r} seed={i + 1} still={reduced} />
        ))}
      </Animated.View>

      <Animated.View style={[s.layer, orbitStyle]} pointerEvents="none">
        <Svg width={SIZE} height={SIZE} style={s.abs}>
          <Path d={half(a.rx, a.ry, false, a.tilt)} fill="none" stroke="#ffffff" strokeOpacity={0.07} strokeWidth={1} />
          <Path d={half(b.rx, b.ry, false, b.tilt)} fill="none" stroke="#ffffff" strokeOpacity={0.07} strokeWidth={1} />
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
        <Svg width={SIZE} height={SIZE} style={s.abs}>
          <Path d={half(a.rx, a.ry, true, a.tilt)} fill="none" stroke="#ffffff" strokeOpacity={0.12} strokeWidth={1} />
          <Path d={half(b.rx, b.ry, true, b.tilt)} fill="none" stroke="#ffffff" strokeOpacity={0.12} strokeWidth={1} />
        </Svg>
        {MOONS.map((m, i) => <Moon key={m.id} m={m} v={moonValues[i]} front />)}
      </Animated.View>

      <View style={s.center} pointerEvents="none">
        <View>
          <Text style={s.label}>남은 돈</Text>
          <CountUp value={balance} fontSize={fontSize} skip={reduced} />
        </View>
      </View>
    </View>
  );
}

export default memo(Orbit);

const s = StyleSheet.create({
  // 위쪽 여백을 늘려 쌍둥이자리·행성·처녀자리가 위아래로 숨 쉴 공간을 준다(처녀자리 맨 아래 별이 계기판에 닿지 않게 아래도 조금).
  wrap: { width: SIZE, height: SIZE, alignSelf: 'center', marginTop: 16, marginBottom: 4 },
  sky: { position: 'absolute', left: -(SKY_W - SIZE) / 2, top: -(SKY_H - SIZE) / 2, width: SKY_W, height: SKY_H },
  layer: { position: 'absolute', left: 0, top: 0, width: SIZE, height: SIZE },
  abs: { position: 'absolute', left: 0, top: 0 },
  disc: { position: 'absolute', left: MID - R_MAX, top: MID - R_MAX, width: D, height: D, borderRadius: R_MAX, overflow: 'hidden' },
  tex: { position: 'absolute', left: 0, top: 0, width: TEX_P * 2, height: D },
  center: { position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, alignItems: 'center', justifyContent: 'center' },
  // 숫자가 행성 정중앙에 오고, 라벨은 그 위에 얹힌다(라벨이 숫자 위치를 밀지 않도록 absolute).
  label: { position: 'absolute', bottom: '100%', left: 0, right: 0, paddingBottom: 4, textAlign: 'center', color: 'rgba(255,255,255,0.75)', fontSize: 13 },
  num: {
    color: '#fff', fontWeight: '600', letterSpacing: -0.5,
    textShadowColor: 'rgba(12,8,48,0.45)', textShadowOffset: { width: 0, height: 2 }, textShadowRadius: 10,
  },
});
