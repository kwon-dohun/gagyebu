import { Modal, Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { Rule } from './rules';
import { c, colorOf, nameOf, won } from './theme';
import Unit from './Unit';

type Props = {
  visible: boolean;
  startDay: number;
  goal: number;
  rules: Rule[];
  user: string;
  onLogout: () => void;
  onChange: (d: number) => void;
  onGoal: (g: number) => void;
  onRemoveRule: (id: string) => void;
  onClose: () => void;
};

const GOAL_STEP = 10000;
const GOAL_MAX = 5000000;

// 달의 시작일: 용돈 받는 날로 맞추면 주기가 용돈 기준이 된다. 28일까지만 (월마다 일수가 달라서).
// 남길 돈: 이번 달에 남기고 싶은 금액. 하루 한도가 그만큼 줄어든다.
export default function SettingsSheet({ visible, startDay, goal, rules, user, onLogout, onChange, onGoal, onRemoveRule, onClose }: Props) {
  const { height } = useWindowDimensions();
  const step = (dir: number) => onChange(((startDay - 1 + dir + 28) % 28) + 1);
  const stepGoal = (dir: number) => onGoal(Math.min(GOAL_MAX, Math.max(0, goal + dir * GOAL_STEP)));
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={s.scrim} onPress={onClose} accessibilityLabel="닫기" />
      <View style={[s.sheet, { maxHeight: height * 0.88 }]}>
        <ScrollView contentContainerStyle={s.body}>
          <Text style={s.title}>달의 시작일</Text>
          <Text style={s.hint}>용돈 받는 날로 맞추면 한 달이 용돈 기준으로 계산돼요.</Text>
          <View style={s.stepper}>
            <Pressable onPress={() => step(-1)} style={s.btn} accessibilityLabel="하루 앞으로"><Text style={s.btnText}>−</Text></Pressable>
            <Text style={s.value}>매달 {startDay}일</Text>
            <Pressable onPress={() => step(1)} style={s.btn} accessibilityLabel="하루 뒤로"><Text style={s.btnText}>+</Text></Pressable>
          </View>

          <Text style={s.title}>이번 달 남길 돈</Text>
          <Text style={s.hint}>목표를 정하면 하루 한도가 그만큼 줄어요. 0원이면 용돈 안에서만 쓰면 돼요.</Text>
          <View style={s.stepper}>
            <Pressable onPress={() => stepGoal(-1)} style={s.btn} accessibilityLabel="목표 줄이기"><Text style={s.btnText}>−</Text></Pressable>
            <Text style={s.value}>{won(goal)}<Unit size={16} /></Text>
            <Pressable onPress={() => stepGoal(1)} style={s.btn} accessibilityLabel="목표 늘리기"><Text style={s.btnText}>+</Text></Pressable>
          </View>

          <Text style={s.title}>정기 항목</Text>
          {rules.length === 0 ? (
            <Text style={s.hint}>기록을 입력할 때 '매달'을 켜면 여기에 쌓여요.</Text>
          ) : (
            rules.map((r) => (
              <View key={r.id} style={s.rule}>
                <View style={[s.dot, { backgroundColor: colorOf(r.category) }]} />
                <View style={{ flex: 1 }}>
                  <Text style={s.ruleName} numberOfLines={1}>{r.memo || nameOf(r.category)}</Text>
                  <Text style={s.ruleSub}>매달 {r.day}일 · {r.amount < 0 ? '−' : '+'}{won(r.amount)}<Unit size={12} /></Text>
                </View>
                <Pressable onPress={() => onRemoveRule(r.id)} style={s.del} accessibilityLabel="정기 항목 삭제">
                  <Text style={s.delText}>삭제</Text>
                </Pressable>
              </View>
            ))
          )}

          <Text style={s.title}>계정</Text>
          <View style={s.rule}>
            <Text style={[s.ruleName, { flex: 1 }]} numberOfLines={1}>{user}</Text>
            <Pressable onPress={onLogout} style={s.del} accessibilityLabel="로그아웃">
              <Text style={s.logoutText}>로그아웃</Text>
            </Pressable>
          </View>
        </ScrollView>
        <Pressable onPress={onClose} style={s.done}><Text style={s.doneText}>완료</Text></Pressable>
      </View>
    </Modal>
  );
}

const s = StyleSheet.create({
  scrim: { flex: 1, backgroundColor: '#000a' },
  sheet: { backgroundColor: c.surface, borderTopLeftRadius: 28, borderTopRightRadius: 28, padding: 24, paddingBottom: 32, gap: 14 },
  body: { gap: 14 },
  title: { color: c.text, fontSize: 20, fontWeight: '700', marginTop: 6 },
  hint: { color: c.mute, fontSize: 14, lineHeight: 20 },
  stepper: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginVertical: 6 },
  btn: { width: 56, height: 56, borderRadius: 28, backgroundColor: c.surfaceHi, alignItems: 'center', justifyContent: 'center' },
  btnText: { color: c.text, fontSize: 26 },
  value: { color: c.text, fontSize: 28, fontWeight: '700' },
  rule: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10 },
  dot: { width: 10, height: 10, borderRadius: 5 },
  ruleName: { color: c.text, fontSize: 16 },
  ruleSub: { color: c.mute, fontSize: 13, marginTop: 2 },
  del: { height: 36, paddingHorizontal: 14, borderRadius: 18, backgroundColor: c.surfaceHi, justifyContent: 'center' },
  delText: { color: c.expense, fontSize: 14 },
  logoutText: { color: c.text, fontSize: 14 },
  done: { height: 54, borderRadius: 16, backgroundColor: c.accent, alignItems: 'center', justifyContent: 'center' },
  doneText: { color: c.onAccent, fontSize: 17, fontWeight: '700' },
});
