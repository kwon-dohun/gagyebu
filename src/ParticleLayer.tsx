import { memo, useEffect, useMemo, useRef } from 'react';
import { Animated, Easing, StyleSheet, View } from 'react-native';
import type { Particle } from './data/seasons';

type Spec = {
  color: string;
  size: [number, number];
  ms: [number, number];
  n: number;
  o: number;
  mode: 'fall' | 'diagonal' | 'twinkle' | 'rise' | 'mist';
};

const BG_SPEC: Record<Particle, Spec> = {
  snow: { color: '#E8F2FF', size: [1.8, 3.8], ms: [8500, 15000], n: 34, o: 0.62, mode: 'fall' },
  gold: { color: '#f2c75c', size: [2, 4], ms: [6000, 11000], n: 22, o: 0.72, mode: 'fall' },
  petal: { color: '#f6b3c8', size: [4.5, 8], ms: [7500, 13000], n: 18, o: 0.72, mode: 'diagonal' },
  star: { color: '#ffffff', size: [1.5, 3.2], ms: [1800, 4200], n: 28, o: 0.92, mode: 'twinkle' },
  ember: { color: '#ff8a3c', size: [2, 4.2], ms: [4200, 8200], n: 22, o: 0.84, mode: 'rise' },
  mist: { color: '#c7b8ea', size: [64, 124], ms: [16000, 26000], n: 7, o: 0.045, mode: 'mist' },
};

const FG_SPEC: Partial<Record<Particle, Spec>> = {
  snow: { color: '#ffffff', size: [4, 7.5], ms: [6000, 10500], n: 14, o: 0.52, mode: 'fall' },
  petal: { color: '#ffd1e0', size: [5, 8.5], ms: [6200, 10500], n: 8, o: 0.82, mode: 'diagonal' },
  gold: { color: '#ffe38a', size: [2.5, 4.5], ms: [5200, 9200], n: 8, o: 0.8, mode: 'fall' },
};

function Dot({ k, spec, w, h, still, seed }: { k: Particle; spec: Spec; w: number; h: number; still: boolean; seed: number }) {
  const p = useRef(new Animated.Value(0)).current;
  const r = (n: number) => {
    const v = Math.sin(seed * 9301 + n * 49297) * 10000;
    return v - Math.floor(v);
  };
  const size = spec.size[0] + r(1) * (spec.size[1] - spec.size[0]);
  const ms = spec.ms[0] + r(2) * (spec.ms[1] - spec.ms[0]);
  const x = r(3) * w;
  const phase = r(4);
  const sway = (r(5) - 0.5) * 40;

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
    return () => {
      first.stop();
      loop?.stop();
    };
  }, [still, ms]);

  const animStyle = (() => {
    switch (spec.mode) {
      case 'twinkle':
        return {
          top: r(6) * h * 0.56,
          left: x,
          opacity: p.interpolate({ inputRange: [0, 0.5, 1], outputRange: [0.15, spec.o, 0.15] }),
        };
      case 'mist':
        return {
          top: h * (0.58 + r(6) * 0.28) - size / 2,
          left: x - size / 2,
          opacity: spec.o,
          transform: [{ translateX: p.interpolate({ inputRange: [0, 0.5, 1], outputRange: [0, sway * 3.2, 0] }) }],
        };
      case 'diagonal':
        return {
          top: 0,
          left: x - size / 2,
          opacity: spec.o,
          transform: [
            { translateY: p.interpolate({ inputRange: [0, 1], outputRange: [-12, h + 10] }) },
            { translateX: p.interpolate({ inputRange: [0, 1], outputRange: [-24, 36 + sway] }) },
            { rotate: p.interpolate({ inputRange: [0, 1], outputRange: ['0deg', `${sway > 0 ? 220 : -220}deg`] }) },
          ],
        };
      case 'rise':
        return {
          top: 0,
          left: x - size / 2,
          opacity: p.interpolate({ inputRange: [0, 0.2, 0.85, 1], outputRange: [0.2, spec.o, spec.o * 0.7, 0] }),
          transform: [
            { translateY: p.interpolate({ inputRange: [0, 1], outputRange: [h, -12] }) },
            { translateX: p.interpolate({ inputRange: [0, 0.5, 1], outputRange: [0, sway, 0] }) },
          ],
        };
      default: {
        const flakeOpacity = k === 'snow' ? spec.o * (0.55 + r(6) * 0.45) : spec.o;
        const wind = k === 'snow' ? 14 + r(7) * 18 : 0;
        return {
          top: 0,
          left: x - size / 2,
          opacity: k === 'gold'
            ? p.interpolate({ inputRange: [0, 0.3, 0.6, 1], outputRange: [spec.o * 0.5, spec.o, spec.o * 0.45, spec.o] })
            : k === 'snow'
              ? p.interpolate({ inputRange: [0, 0.1, 0.85, 1], outputRange: [0, flakeOpacity, flakeOpacity * 0.8, 0] })
              : flakeOpacity,
          transform: [
            { translateY: p.interpolate({ inputRange: [0, 1], outputRange: [-14, h + 10] }) },
            { translateX: p.interpolate({ inputRange: [0, 0.5, 1], outputRange: [-wind * 0.4, sway * 0.7 + wind * 0.3, wind] }) },
          ],
          ...(k === 'snow' ? { shadowColor: '#ffffff', shadowOpacity: 0.7, shadowRadius: size * 0.7, shadowOffset: { width: 0, height: 0 } } : null),
        };
      }
    }
  })();

  return (
    <Animated.View
      pointerEvents="none"
      style={[
        {
          position: 'absolute',
          width: size,
          height: k === 'petal' ? size * 0.62 : size,
          borderRadius: size,
          backgroundColor: spec.color,
        },
        animStyle as object,
      ]}
    />
  );
}

// 6종 파티클 공통 레이어(snow, gold, petal, star, ember, mist). bg/fg 2단 레이어 지원.
export default memo(function ParticleLayer({ type, w, h, still, layer = 'bg' }: { type: Particle; w: number; h: number; still: boolean; layer?: 'bg' | 'fg' }) {
  const spec = layer === 'fg' ? FG_SPEC[type] : BG_SPEC[type];
  const seeds = useMemo(() => (spec ? Array.from({ length: spec.n }, (_, i) => i + (layer === 'fg' ? 101 : 1)) : []), [spec?.n, layer]);
  if (!spec || w <= 0 || h <= 0) return null;
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      {seeds.map((sd) => (
        <Dot key={`${layer}-${type}-${sd}`} k={type} spec={spec} w={w} h={h} still={still} seed={sd} />
      ))}
    </View>
  );
});
