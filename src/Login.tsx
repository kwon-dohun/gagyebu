import { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import Svg, { Circle, Defs, Ellipse, LinearGradient, Path, RadialGradient, Rect, Stop } from 'react-native-svg';
import { c, serif } from './theme';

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
      <View style={s.box}>
        <View style={s.emblem}>
          <Svg width={68} height={68} viewBox="0 0 100 100">
            <Defs>
              <RadialGradient id="loginGlow" cx="50%" cy="45%" r="50%">
                <Stop offset="0" stopColor={c.accent} stopOpacity="0.28" />
                <Stop offset="1" stopColor={c.accent} stopOpacity="0" />
              </RadialGradient>
              <LinearGradient id="loginGold" x1="0" y1="0" x2="1" y2="1">
                <Stop offset="0" stopColor="#F7D57E" />
                <Stop offset="1" stopColor={c.accent} />
              </LinearGradient>
            </Defs>
            <Circle cx={50} cy={50} r={48} fill="url(#loginGlow)" />
            <Path d="M 22 82 L 22 46 A 28 28 0 0 1 78 46 L 78 82" fill="none" stroke={c.accent} strokeOpacity={0.35} strokeWidth={2} />
            <Ellipse cx={44} cy={66} rx={9} ry={6.5} transform="rotate(-20 44 66)" fill="url(#loginGold)" />
            <Rect x={50} y={26} width={3.6} height={39} rx={1.8} fill="url(#loginGold)" />
            <Path d="M 52 26 C 62 30 68 37 66 47 C 62 41 57 38 52 36 Z" fill="url(#loginGold)" />
          </Svg>
        </View>
        <Text style={s.kicker}>PRIVATE CONCERT LEDGER</Text>
        <Text style={s.title}>가계부</Text>
        <Text style={s.sub}>
          {isNew
            ? '가입하면 기록이 서버에 저장돼서\n폰을 바꿔도 그대로 이어집니다.'
            : '매달 10일, 나만의 정기 연주회가 열립니다.\n로그인하고 오늘의 마디를 채워보세요.'}
        </Text>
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
          <Text style={s.btnText}>{busy ? '잠시만요…' : isNew ? '가입하기' : '입장하기'}</Text>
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
  emblem: { width: 68, height: 68, borderRadius: 20, backgroundColor: c.surface, borderWidth: 1, borderColor: c.line, alignItems: 'center', justifyContent: 'center', marginBottom: 4 },
  kicker: { color: c.accent, fontSize: 11, letterSpacing: 2.2, fontWeight: '600' },
  title: { color: c.text, fontSize: 32, fontWeight: '700', letterSpacing: -0.5, fontFamily: serif },
  sub: { color: c.mute, fontSize: 15, lineHeight: 22, marginBottom: 10 },
  // 16px 미만이면 아이폰 사파리가 입력칸을 누를 때 화면을 확대한다.
  input: { height: 52, borderRadius: 14, backgroundColor: c.surface, borderWidth: 1, borderColor: c.line, color: c.text, paddingHorizontal: 16, fontSize: 16 },
  error: { color: c.expense, fontSize: 14 },
  btn: { height: 54, borderRadius: 16, backgroundColor: c.accent, alignItems: 'center', justifyContent: 'center', marginTop: 4 },
  btnText: { color: c.onAccent, fontSize: 17, fontWeight: '700' },
  switch: { height: 44, alignItems: 'center', justifyContent: 'center' },
  switchText: { color: c.mute, fontSize: 14 },
});
