import { Text } from 'react-native';

// 금액 뒤에 붙는 "원". 색은 앞의 숫자를 따라가고 크기만 줄인다.
// 간격은 단위 글자 크기에 비례하는 공백 하나로 모든 곳에서 똑같이 준다.
export default function Unit({ size, label = '원' }: { size: number; label?: string }) {
  return <Text style={{ fontSize: size, fontWeight: '400' }}>{' ' + label}</Text>;
}
