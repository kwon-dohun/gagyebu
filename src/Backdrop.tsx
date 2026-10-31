import { memo, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Circle, Defs, LinearGradient, Rect, Stop } from 'react-native-svg';

// 화면 전체 배경: 위쪽 깊은 남색에서 아래로 어두워지는 우주와 은은한 별 먼지.
// 스크롤해도 움직이지 않아서, 함께 스크롤되는 히어로의 별과 겹쳐 깊이감이 생긴다.
const rng = (seed: number) => () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const r = rng(42);
const DUST = Array.from({ length: 70 }, () => ({ x: r(), y: r(), s: 0.4 + r() * 0.6, o: 0.12 + r() * 0.22 }));

export default memo(function Backdrop() {
  // 창 크기 대신 실제로 깔린 영역을 잰다. 홈 화면 앱에서는 창 높이가 화면보다 짧게 잡혀 아래가 빈다.
  const [{ width, height }, setSize] = useState({ width: 0, height: 0 });
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none" onLayout={(e) => setSize(e.nativeEvent.layout)}>
      {height > 0 && (
        <Svg width={width} height={height}>
          <Defs>
            <LinearGradient id="space" x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0" stopColor="#17143a" />
              <Stop offset="0.45" stopColor="#0c0b1d" />
              <Stop offset="1" stopColor="#07070f" />
            </LinearGradient>
          </Defs>
          <Rect width={width} height={height} fill="url(#space)" />
          {DUST.map((d, i) => (
            <Circle key={i} cx={d.x * width} cy={d.y * height} r={d.s} fill="#d8dcff" opacity={d.o} />
          ))}
        </Svg>
      )}
    </View>
  );
});
