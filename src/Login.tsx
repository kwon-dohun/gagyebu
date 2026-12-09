import { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import Backdrop from './Backdrop';
import { c } from './theme';

// 로그인 안 하면 보이는 첫 화면. 로그인/가입은 아래 글자 하나로 바꾼다.
export default function Login({ onSubmit }: { onSubmit: (email: string, password: string, isNew: boolean) => Promise<string | null> }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isNew, setIsNew] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const ok = /\S+@\S+\.\S+/.test(email) && password.length >= 8;

  const submit = async () => {
    if (!ok || busy) return;
    setBusy(true);
    setError(await onSubmit(email.trim(), password, isNew));
    setBusy(false);
  };

  return (
    <View style={s.root}>
      <Backdrop />
      <View style={s.box}>
        <Text style={s.title}>가계부</Text>
        <Text style={s.sub}>{isNew ? '가입하면 기록이 서버에 저장돼서\n폰을 바꿔도 그대로예요.' : '로그인하고 이어서 기록해요.'}</Text>
        <TextInput
          value={email} onChangeText={setEmail} placeholder="이메일" placeholderTextColor={c.mute} style={s.input}
          autoCapitalize="none" autoComplete="email" keyboardType="email-address" inputMode="email"
        />
        <TextInput
          value={password} onChangeText={setPassword} placeholder={isNew ? '비밀번호 (8자 이상)' : '비밀번호'} placeholderTextColor={c.mute} style={s.input}
          secureTextEntry autoComplete={isNew ? 'new-password' : 'current-password'} onSubmitEditing={submit}
        />
        {error && <Text style={s.error}>{error}</Text>}
        <Pressable onPress={submit} disabled={!ok || busy} style={[s.btn, (!ok || busy) && { opacity: 0.4 }]}>
          <Text style={s.btnText}>{busy ? '잠시만요…' : isNew ? '가입하기' : '로그인'}</Text>
        </Pressable>
        <Pressable onPress={() => { setIsNew(!isNew); setError(null); }} style={s.switch}>
          <Text style={s.switchText}>{isNew ? '이미 계정이 있어요 · 로그인' : '처음이에요 · 가입하기'}</Text>
        </Pressable>
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: c.bg, justifyContent: 'center', padding: 24 },
  box: { gap: 12, width: '100%', maxWidth: 400, alignSelf: 'center' },
  title: { color: c.text, fontSize: 32, fontWeight: '700', letterSpacing: -0.5 },
  sub: { color: c.mute, fontSize: 15, lineHeight: 22, marginBottom: 12 },
  // 16px 미만이면 아이폰 사파리가 입력칸을 누를 때 화면을 확대한다.
  input: { height: 52, borderRadius: 14, backgroundColor: c.surface, borderWidth: 1, borderColor: c.line, color: c.text, paddingHorizontal: 16, fontSize: 16 },
  error: { color: c.expense, fontSize: 14 },
  btn: { height: 54, borderRadius: 16, backgroundColor: c.accent, alignItems: 'center', justifyContent: 'center', marginTop: 4 },
  btnText: { color: '#fff', fontSize: 17, fontWeight: '700' },
  switch: { height: 44, alignItems: 'center', justifyContent: 'center' },
  switchText: { color: c.mute, fontSize: 14 },
});
