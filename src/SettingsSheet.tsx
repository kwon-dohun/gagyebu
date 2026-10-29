import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { c } from './theme';

type Props = { visible: boolean; startDay: number; onChange: (d: number) => void; onClose: () => void };

// 달의 시작일: 용돈 받는 날로 맞추면 주기가 용돈 기준이 된다. 28일까지만 (월마다 일수가 달라서).
export default function SettingsSheet({ visible, startDay, onChange, onClose }: Props) {
  const step = (dir: number) => onChange(((startDay - 1 + dir + 28) % 28) + 1);
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={s.scrim} onPress={onClose} accessibilityLabel="닫기" />
      <View style={s.sheet}>
        <Text style={s.title}>달의 시작일</Text>
        <Text style={s.hint}>용돈 받는 날로 맞추면 한 달이 용돈 기준으로 계산돼요.</Text>
        <View style={s.stepper}>
          <Pressable onPress={() => step(-1)} style={s.btn} accessibilityLabel="하루 앞으로"><Text style={s.btnText}>−</Text></Pressable>
          <Text style={s.value}>매달 {startDay}일</Text>
          <Pressable onPress={() => step(1)} style={s.btn} accessibilityLabel="하루 뒤로"><Text style={s.btnText}>+</Text></Pressable>
        </View>
        <Pressable onPress={onClose} style={s.done}><Text style={s.doneText}>완료</Text></Pressable>
      </View>
    </Modal>
  );
}

const s = StyleSheet.create({
  scrim: { flex: 1, backgroundColor: '#000a' },
  sheet: { backgroundColor: c.surface, borderTopLeftRadius: 28, borderTopRightRadius: 28, padding: 24, paddingBottom: 32, gap: 14 },
  title: { color: c.text, fontSize: 20, fontWeight: '700' },
  hint: { color: c.mute, fontSize: 14, lineHeight: 20 },
  stepper: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginVertical: 10 },
  btn: { width: 56, height: 56, borderRadius: 28, backgroundColor: c.surfaceHi, alignItems: 'center', justifyContent: 'center' },
  btnText: { color: c.text, fontSize: 26 },
  value: { color: c.text, fontSize: 28, fontWeight: '700' },
  done: { height: 54, borderRadius: 16, backgroundColor: c.accent, alignItems: 'center', justifyContent: 'center' },
  doneText: { color: '#fff', fontSize: 17, fontWeight: '700' },
});
