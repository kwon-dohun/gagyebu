import { Text } from 'react-native';

// 금액 뒤에 붙는 "원". 색은 앞의 숫자를 따라가고 크기만 줄인다.
export default function Unit({ size, label = '원' }: { size: number; label?: string }) {
  return <Text style={{ fontSize: size, fontWeight: '400' }}>{label}</Text>;
}
