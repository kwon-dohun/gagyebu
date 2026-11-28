import { useEffect, useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { Tx, todayStr } from './store';
import { c, categories, incomeCategories, won } from './theme';

const KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '00', '0', '지움'];

type Props = { visible: boolean; date: string; edit?: Tx | null; onClose: () => void; onSave: (t: Omit<Tx, 'id'>, repeat: boolean) => void; onNoSpend: (date: string) => void };

// 금액 → 구분 칩 → 저장. 지출이 기본이고 위 토글로 수입·오늘 무소비로 바꾼다. 무소비는 금액 없이 한 번에 기록한다.
// edit이 있으면 그 기록의 값이 채워진 수정 모드다(날짜는 그대로, '매달'은 숨김).
export default function AddSheet({ visible, date, edit, onClose, onSave, onNoSpend }: Props) {
  const [income, setIncome] = useState(false);
  const [none, setNone] = useState(false); // 오늘 무소비 탭
  const [digits, setDigits] = useState('');
  const [cat, setCat] = useState<string>(categories[0].id);
  const [memo, setMemo] = useState('');
  const [repeat, setRepeat] = useState(false);

  useEffect(() => {
    if (!visible) return;
    setRepeat(false);
    setNone(false);
    if (edit) {
      setIncome(edit.amount > 0);
      setDigits(String(Math.abs(edit.amount)));
      setCat(edit.category);
      setMemo(edit.memo);
    } else {
      setIncome(false); setDigits(''); setCat(categories[0].id); setMemo('');
    }
  }, [visible]);

  const press = (k: string) =>
    setDigits((d) => (k === '지움' ? d.slice(0, -1) : (d + k).replace(/^0+/, '').slice(0, 9)));
  const n = Number(digits || 0);
  const when = edit ? edit.date : date;
  const [, m, d] = when.split('-').map(Number);
  const list = income ? incomeCategories : categories;
  const rows = Array.from({ length: Math.ceil(list.length / 3) }, (_, i) => list.slice(i * 3, i * 3 + 3));

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={s.scrim} onPress={onClose} accessibilityLabel="닫기" />
      <View style={s.sheet}>
        <View style={s.top}>
          <Text style={s.date}>{m}월 {d}일{when > todayStr() ? ' · 예정' : ''}</Text>
          <View style={s.toggle}>
            {(edit ? ['expense', 'income'] : ['expense', 'income', 'none']).map((v) => {
              const on = v === 'none' ? none : !none && income === (v === 'income');
              return (
                <Pressable key={v} onPress={() => { setNone(v === 'none'); if (v !== 'none') { setIncome(v === 'income'); setCat((v === 'income' ? incomeCategories : categories)[0].id); } }} style={[s.seg, on && s.segOn]}>
                  <Text style={[s.segText, on && s.segTextOn]}>{v === 'income' ? '수입' : v === 'none' ? '오늘 무소비' : '지출'}</Text>
                </Pressable>
              );
            })}
          </View>
        </View>

        {none ? (
          <>
            <Text style={s.noneText}>{when > todayStr() ? '아직 오지 않은 날은 무소비로 남길 수 없어요.' : '오늘은 아무것도 쓰지 않았어요.\n조용한 밤도 한 마디로 남아요.'}</Text>
            <Pressable disabled={when > todayStr()} onPress={() => { onNoSpend(when); onClose(); }} style={[s.save, when > todayStr() && { opacity: 0.35 }]}>
              <Text style={s.saveText}>오늘 무소비 기록하기</Text>
            </Pressable>
          </>
        ) : (
          <>
        <Text style={[s.amount, { color: income ? c.income : c.text }]}>
          {income ? '+' : '−'}{won(n)}<Text style={s.unit}> 원</Text>
        </Text>

        <View style={s.chips}>
          {rows.map((row, i) => (
            <View key={i} style={s.chipRow}>
              {row.map((x) => (
                <Pressable
                  key={x.id}
                  onPress={() => setCat(x.id)}
                  style={[s.chip, cat === x.id && { backgroundColor: x.color + '30', borderColor: x.color }]}
                >
                  <View style={[s.chipDot, { backgroundColor: x.color }]} />
                  <Text style={s.chipText} numberOfLines={1}>{x.name}</Text>
                </Pressable>
              ))}
              {Array.from({ length: 3 - row.length }, (_, k) => (
                <View key={'sp' + k} style={s.chip0} />
              ))}
            </View>
          ))}
        </View>

        <View style={s.memoRow}>
          <TextInput value={memo} onChangeText={setMemo} placeholder="메모 (선택)" placeholderTextColor={c.mute} style={s.memo} />
          {!edit && (
            <Pressable onPress={() => setRepeat((v) => !v)} style={[s.repeat, repeat && s.repeatOn]} accessibilityLabel="매달 반복">
              <Text style={[s.repeatText, repeat && s.repeatTextOn]}>매달</Text>
            </Pressable>
          )}
        </View>

        <View style={s.pad}>
          {[0, 1, 2, 3].map((r) => (
            <View key={r} style={s.padRow}>
              {KEYS.slice(r * 3, r * 3 + 3).map((k) => (
                <Pressable key={k} onPress={() => press(k)} style={({ pressed }) => [s.key, pressed && s.keyOn]}>
                  <Text style={[s.keyText, k === '지움' && s.keyDel]}>{k}</Text>
                </Pressable>
              ))}
            </View>
          ))}
        </View>

        <Pressable
          disabled={n === 0}
          onPress={() => { onSave({ amount: income ? n : -n, date: when, category: cat, memo: memo.trim() }, repeat); onClose(); }}
          style={[s.save, n === 0 && { opacity: 0.35 }]}
        >
          <Text style={s.saveText}>{edit ? '수정' : '저장'}</Text>
        </Pressable>
          </>
        )}
      </View>
    </Modal>
  );
}

const s = StyleSheet.create({
  scrim: { flex: 1, backgroundColor: '#000a' },
  sheet: { backgroundColor: c.surface, borderTopLeftRadius: 28, borderTopRightRadius: 28, padding: 20, paddingBottom: 32, gap: 16 },
  top: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  date: { color: c.mute, fontSize: 15 },
  toggle: { flexDirection: 'row', backgroundColor: c.bg, borderRadius: 20, padding: 3 },
  seg: { paddingHorizontal: 14, height: 34, borderRadius: 17, justifyContent: 'center' },
  segOn: { backgroundColor: c.surfaceHi },
  segText: { color: c.mute, fontSize: 14 },
  segTextOn: { color: c.text, fontWeight: '600' },
  noneText: { color: c.mute, fontSize: 15, lineHeight: 22, textAlign: 'center', paddingVertical: 36, ...({ wordBreak: 'keep-all' } as object) },
  amount: { fontSize: 44, fontWeight: '700', letterSpacing: -1, textAlign: 'right', fontVariant: ['tabular-nums'] },
  unit: { fontSize: 18, fontWeight: '400', color: c.mute },
  chips: { gap: 8 },
  chipRow: { flexDirection: 'row', gap: 8 },
  chip: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, height: 44, borderRadius: 22, borderWidth: 1.5, borderColor: c.line },
  chip0: { flex: 1 },
  chipDot: { width: 9, height: 9, borderRadius: 5 },
  chipText: { color: c.text, fontSize: 15 },
  memoRow: { flexDirection: 'row', gap: 8 },
  // 16px 미만이면 아이폰 사파리가 입력칸을 누를 때 화면을 확대한다.
  memo: { flex: 1, height: 44, borderRadius: 12, backgroundColor: c.bg, color: c.text, paddingHorizontal: 14, fontSize: 16 },
  repeat: { height: 44, paddingHorizontal: 16, borderRadius: 22, borderWidth: 1.5, borderColor: c.line, alignItems: 'center', justifyContent: 'center' },
  repeatOn: { backgroundColor: c.accent + '30', borderColor: c.accent },
  repeatText: { color: c.mute, fontSize: 15 },
  repeatTextOn: { color: c.text, fontWeight: '600' },
  pad: { gap: 8 },
  padRow: { flexDirection: 'row', gap: 8 },
  key: { flex: 1, height: 52, borderRadius: 14, backgroundColor: c.surfaceHi, alignItems: 'center', justifyContent: 'center' },
  keyOn: { backgroundColor: c.line },
  keyText: { color: c.text, fontSize: 22 },
  keyDel: { fontSize: 15, color: c.mute },
  save: { height: 54, borderRadius: 16, backgroundColor: c.accent, alignItems: 'center', justifyContent: 'center' },
  saveText: { color: c.onAccent, fontSize: 17, fontWeight: '700' },
});
