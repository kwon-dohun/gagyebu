import { useEffect, useState } from 'react';
import { Image, Modal, Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import { Archive, SeasonConfig, rankOf } from './season';
import { c, serif } from './theme';

const POSTER_ASSET: Partial<Record<number, ReturnType<typeof require>>> = {
  12: require('../assets/poster-12.jpg'),
};

const RANGE = ['1~7일차', '8~15일차', '16~23일차', '24일차~말일'];
type Props = { visible: boolean; season: SeasonConfig; movement: number; exp: number; past: Archive[]; onClose: () => void };

// 시즌 표지(매달 10일 자동으로 열린다) + 4악장 해설 + 객원 단원 + 지난 시즌 아카이브.
export default function ProgramBook({ visible, season, movement, exp, past, onClose }: Props) {
  const { height } = useWindowDimensions();
  const [tab, setTab] = useState<'now' | 'past'>('now');
  useEffect(() => { if (visible) setTab('now'); }, [visible]);
  const [top, bot] = season.theme.bgGradient;
  const poster = POSTER_ASSET[season.month];
  const gold = season.theme.accentColor;
  const rank = rankOf(exp);
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={s.scrim}>
        <View style={[s.book, { maxHeight: height * 0.9 }]}>
          <ScrollView contentContainerStyle={{ paddingBottom: 8 }}>
            <View style={s.poster}>
              {poster && <Image source={poster} style={StyleSheet.absoluteFill} resizeMode="cover" />}
              <Svg width="100%" height="100%" style={StyleSheet.absoluteFill} viewBox="0 0 300 280" preserveAspectRatio="none">
                <Defs>
                  <LinearGradient id="pbBg" x1="0" y1="0" x2="0" y2="1">
                    <Stop offset="0" stopColor={top} />
                    <Stop offset="1" stopColor={bot} />
                  </LinearGradient>
                  <LinearGradient id="pbFade" x1="0" y1="0" x2="0" y2="1">
                    <Stop offset="0.45" stopColor={c.surface} stopOpacity="0" />
                    <Stop offset="0.82" stopColor={c.surface} stopOpacity="0.85" />
                    <Stop offset="1" stopColor={c.surface} stopOpacity="1" />
                  </LinearGradient>
                </Defs>
                {!poster && <Rect width={300} height={280} fill="url(#pbBg)" />}
                <Rect width={300} height={280} fill="url(#pbFade)" />
              </Svg>
              <Text style={s.composer}>{season.composer}</Text>
              <Text style={s.piece}>{season.pieceTitle}</Text>
              <Text style={s.seasonTitle}>{season.title}</Text>
            </View>

            <View style={s.tabs}>
              {([['now', '이번 시즌'], ['past', '과거 시즌 아카이브']] as const).map(([k, label]) => (
                <Pressable key={k} onPress={() => setTab(k)} style={[s.tab, tab === k && s.tabOn]}>
                  <Text style={[s.tabText, tab === k && s.tabTextOn]}>{label}</Text>
                </Pressable>
              ))}
            </View>

            {tab === 'now' ? (
              <View style={s.body}>
                {season.movements.map((m, i) => (
                  <View key={i} style={[s.mv, i === movement && { borderColor: gold, backgroundColor: 'rgba(229,169,60,0.08)' }]}>
                    <Text style={[s.mvHead, i === movement && { color: gold }]}>{i + 1}악장 · {RANGE[i]}{i === movement ? '  ▸ 지금' : ''}</Text>
                    <Text style={s.mvText}>{m}</Text>
                  </View>
                ))}
                <View style={s.guest}>
                  <Text style={s.mvHead}>특별 객원 단원</Text>
                  <Text style={s.guestName}>{season.guestMusician.name}</Text>
                  <Text style={s.mvText}>{season.guestMusician.description}</Text>
                </View>
                <Text style={s.rank}>우리 악단 · {rank.name} · {exp} EXP</Text>
              </View>
            ) : (
              <View style={s.body}>
                {past.length === 0 && <Text style={s.mvText}>아직 마친 시즌이 없어요. 이번 시즌이 첫 연주회예요.</Text>}
                {past.map((a) => (
                  <View key={a.season.id} style={s.mv}>
                    <Text style={s.pastTitle}>{a.season.title}</Text>
                    <Text style={s.mvText}>{a.season.composer}, {a.season.pieceTitle}</Text>
                    <Text style={s.pastSub}>리허설 {a.recordedDays}/{a.totalDays}일{a.goalAchieved ? '  ·  👏 기립박수' : ''}</Text>
                  </View>
                ))}
              </View>
            )}
          </ScrollView>
          <Pressable onPress={onClose} style={s.close}><Text style={s.closeText}>닫기</Text></Pressable>
        </View>
      </View>
    </Modal>
  );
}

const s = StyleSheet.create({
  scrim: { flex: 1, backgroundColor: '#000c', justifyContent: 'center', padding: 20 },
  book: { backgroundColor: c.surface, borderRadius: 24, overflow: 'hidden', borderWidth: 1, borderColor: c.line, width: '100%', maxWidth: 440, alignSelf: 'center' },
  poster: { height: 280, alignItems: 'center', justifyContent: 'flex-end', paddingBottom: 20, paddingHorizontal: 24, overflow: 'hidden' },
  composer: { color: '#E5A93C', fontSize: 13, letterSpacing: 2, fontFamily: serif },
  piece: { color: c.text, fontSize: 22, fontWeight: '700', textAlign: 'center', marginTop: 4, fontFamily: serif, ...({ wordBreak: 'keep-all' } as object) },
  seasonTitle: { color: c.mute, fontSize: 13, marginTop: 6, fontFamily: serif },
  tabs: { flexDirection: 'row', borderBottomWidth: 1, borderBottomColor: c.line },
  tab: { flex: 1, height: 46, alignItems: 'center', justifyContent: 'center', borderBottomWidth: 2, borderBottomColor: 'transparent' },
  tabOn: { borderBottomColor: '#E5A93C' },
  tabText: { color: c.mute, fontSize: 14 },
  tabTextOn: { color: c.text, fontWeight: '600' },
  body: { padding: 16, gap: 10 },
  mv: { borderWidth: 1, borderColor: c.line, borderRadius: 14, padding: 14, gap: 4 },
  mvHead: { color: c.mute, fontSize: 12, fontWeight: '600' },
  mvText: { color: 'rgba(242,244,248,0.88)', fontSize: 14, lineHeight: 21, fontFamily: serif, ...({ wordBreak: 'keep-all' } as object) },
  guest: { borderWidth: 1, borderColor: c.line, borderRadius: 14, padding: 14, gap: 4, marginTop: 4 },
  guestName: { color: c.text, fontSize: 16, fontWeight: '600', fontFamily: serif },
  rank: { color: c.mute, fontSize: 13, textAlign: 'center', marginTop: 6 },
  pastTitle: { color: c.text, fontSize: 15, fontWeight: '600', fontFamily: serif },
  pastSub: { color: '#E5A93C', fontSize: 13, marginTop: 2 },
  close: { height: 54, alignItems: 'center', justifyContent: 'center', borderTopWidth: 1, borderTopColor: c.line },
  closeText: { color: c.text, fontSize: 16 },
});
