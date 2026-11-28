import { Cycle, inCycle, shiftCycle } from './cycle';
import type { Tx } from './ledger';

export type DynamicLevel = 'pp' | 'mf' | 'ff';
export type Particle = 'snow' | 'gold' | 'petal' | 'star' | 'ember' | 'mist';
export type SeasonConfig = {
  id: string; // "2026-12" (주기가 시작되는 달)
  month: number;
  title: string;
  pieceTitle: string;
  composer: string;
  guestMusician: { id: string; name: string; instrument: string; description: string };
  theme: { bgGradient: [string, string]; accentColor: string; particleType: Particle };
  movements: [string, string, string, string];
};

// 월별 레퍼토리. 주기가 시작되는 달로 정한다(12월 10일에 시작하는 주기 = 12월 시즌).
type Row = [piece: string, composer: string, guest: [id: string, name: string, desc: string], bg: [string, string], accent: string, particle: Particle, mv: [string, string, string, string]];
const ROWS: Row[] = [
  ['사계 중 겨울', '비발디', ['harpsichord', '하프시코드 주자', '바로크의 차가운 울림을 더하는 객원 단원'], ['#0f1a2e', '#1c2a44'], '#8fb8e8', 'snow', ['얼어붙은 아침, 떨리는 현이 한 해의 문을 엽니다.', '난롯가의 느린 선율이 일상의 박자를 잡아줍니다.', '얼음 위를 걷듯 조심스러운 지출 점검의 시간.', '매서운 바람 끝에서 한 달을 힘차게 마무리합니다.']],
  ['녹턴 Op.9', '쇼팽', ['piano', '피아니스트', '밤의 정적을 건반으로 채우는 객원 단원'], ['#14122a', '#2a2347'], '#b9a6ff', 'mist', ['밤의 서주, 조용한 건반이 이 달의 첫 음을 놓습니다.', '흔들리는 촛불처럼 일상의 기록이 이어집니다.', '느린 왈츠 속에서 쓴 돈을 가만히 돌아봅니다.', '마지막 화음이 길게 남으며 한 달이 닫힙니다.']],
  ['사계 중 봄', '비발디', ['piccolo', '피콜로 주자', '새소리처럼 높고 밝은 객원 단원'], ['#1a2a22', '#2f4a3a'], '#f4a6c0', 'petal', ['새들이 노래하며 봄의 막이 오릅니다.', '시냇물 같은 선율이 매일의 기록을 이끕니다.', '갑작스러운 소나기, 지출 흐름을 점검할 때입니다.', '다시 갠 하늘 아래 경쾌한 춤으로 마무리합니다.']],
  ['목신의 오후 전주곡', '드뷔시', ['oboe', '오보에 주자', '안개 낀 숲의 목소리를 내는 객원 단원'], ['#1d2a2a', '#37504d'], '#f6c1d1', 'petal', ['나른한 플루트가 봄날 오후를 엽니다.', '아지랑이 속에서 박자가 천천히 자리를 잡습니다.', '꿈결 같은 느린 악장, 한 번쯤 지출을 돌아봅니다.', '꿈에서 깨듯 선명한 화음으로 한 달을 맺습니다.']],
  ['교향곡 6번 전원', '베토벤', ['bassoon', '바순 주자', '들판의 따뜻한 저음을 맡은 객원 단원'], ['#152a1c', '#2a4a30'], '#9be0a0', 'petal', ['시골에 도착한 즐거운 기분으로 시작합니다.', '시냇가의 정경 속에서 일상의 박자를 맞춥니다.', '폭풍이 오기 전 지출 흐름을 점검합니다.', '폭풍 뒤의 감사, 목동의 노래로 마무리합니다.']],
  ['한여름 밤의 꿈 서곡', '멘델스존', ['viola', '비올라 주자', '요정의 속삭임 같은 중음을 맡은 객원 단원'], ['#102a3a', '#1f4a5e'], '#7fd6e8', 'star', ['요정의 숲, 속삭이는 현이 막을 엽니다.', '장난스러운 선율이 일상의 박자를 이끕니다.', '달빛 아래 조용히 지출을 점검합니다.', '꿈에서 깨어나듯 밝게 한 달을 마무리합니다.']],
  ['수상 음악', '헨델', ['trombone', '트롬본 주자', '강물 위를 가르는 금관의 객원 단원'], ['#0f2a3a', '#1f4e66'], '#8fd0f0', 'mist', ['배가 출항하고 금관 팡파르가 울립니다.', '물결을 따라 일정한 박자로 나아갑니다.', '잔잔한 수면 위에서 쓴 돈을 돌아봅니다.', '축제의 불꽃과 함께 한 달을 맺습니다.']],
  ['사계 중 여름', '비발디', ['marimba', '마림바 주자', '한낮의 열기를 두드리는 객원 단원'], ['#2a1a10', '#4e2f1c'], '#ffb86b', 'ember', ['무더위 속 나른한 서주로 시작합니다.', '매미 소리처럼 끊임없이 기록이 이어집니다.', '숨 막히는 폭염, 지출 흐름을 점검합니다.', '여름 폭풍처럼 거세게 피날레를 맞습니다.']],
  ['사계 중 가을', '비발디', ['contrabass', '콘트라베이스 주자', '가을 수확의 묵직한 저음을 맡은 객원 단원'], ['#2a1f10', '#4a3418'], '#e8b94f', 'gold', ['수확의 기쁨으로 풍성하게 시작합니다.', '취한 듯 흥겨운 춤곡이 박자를 이끕니다.', '깊어가는 밤, 조용히 지출을 점검합니다.', '사냥의 호른 소리와 함께 한 달을 맺습니다.']],
  ['민둥산의 하룻밤', '무소륵스키', ['tuba', '튜바 주자', '어둠 속 깊은 울림을 맡은 객원 단원'], ['#1a0f22', '#3a1f44'], '#ff8a4a', 'ember', ['어둠이 내리고 마녀들의 모임이 시작됩니다.', '불꽃이 튀며 일상의 박자가 빨라집니다.', '한밤의 광란 속에서 지출을 점검합니다.', '새벽 종소리와 함께 한 달이 고요히 끝납니다.']],
  ['교향곡 9번 신세계로부터', '드보르자크', ['englishhorn', '잉글리시호른 주자', '먼 고향의 노래를 부르는 객원 단원'], ['#1a1d2a', '#2f3650'], '#d0a86a', 'mist', ['새로운 세계의 문이 천천히 열립니다.', '향수 어린 선율이 일상의 박자를 이끕니다.', '거센 스케르초, 지출 흐름을 점검합니다.', '모든 주제가 돌아오는 웅장한 마무리입니다.']],
  ['호두까기 인형 모음곡 Op. 71a', '차이콥스키', ['celesta', '첼레스타 주자', '12월 시즌 한정, 무대 우측에서 맑은 종소리를 더하는 객원 단원'], ['#1f0b12', '#3a1220'], '#e5a93c', 'snow', ['작은 서곡 — 겨울밤의 막이 오르고 가벼운 현악 선율로 한 달을 시작합니다.', '행진곡 — 경쾌한 금관과 목관이 어우러져 일상의 박자를 맞춥니다.', '사탕 요정의 춤 — 첼레스타의 맑은 종소리가 고요한 밤을 채웁니다.', '꽃의 왈츠 — 모든 단원이 함께 화려한 피날레로 한 달을 마무리합니다.']],
];

// 시작일이 속한 달이 시즌이다. 12개를 돌려 쓰므로 해가 바뀌어도 레퍼토리는 같다.
export function seasonOf(cyc: Cycle): SeasonConfig {
  const [y, m] = cyc.start.split('-').map(Number);
  const [piece, composer, g, bg, accent, particle, mv] = ROWS[m - 1];
  return {
    id: `${y}-${String(m).padStart(2, '0')}`, month: m, title: `${y}년 ${m}월 정기 연주회`,
    pieceTitle: piece, composer,
    guestMusician: { id: g[0], name: g[1], instrument: g[1], description: g[2] },
    theme: { bgGradient: bg, accentColor: accent, particleType: particle }, movements: mv,
  };
}

// 몇 악장인지(0~3). elapsed는 주기 시작부터 오늘까지 일수(오늘 포함).
export const movementOf = (elapsed: number) => (elapsed <= 7 ? 0 : elapsed <= 15 ? 1 : elapsed <= 23 ? 2 : 3);

// 오늘 쓴 돈(T)과 하루 기준선(D)으로 무대 상태를 정한다.
export const dynamicOf = (T: number, D: number): DynamicLevel => (T <= 0 ? 'pp' : T <= D ? 'mf' : 'ff');
export const DYN_COLOR: Record<DynamicLevel, string> = { pp: '#4A8FE7', mf: '#E5A93C', ff: '#E04F5F' };
export const DYN_TEXT: Record<DynamicLevel, string> = { pp: '고요한 솔로 연습', mf: '안정적인 합주', ff: '격렬한 클라이맥스' };

// 기록한 날: 그날 지출/수입을 1건 이상 적었거나 무소비를 눌렀다. 정기 항목 자동 입력과 아직 안 온 날은 세지 않는다.
export function recordedDays(txs: Tx[], noSpend: string[], today: string): Set<string> {
  const days = new Set(noSpend.filter((d) => d <= today));
  for (const t of txs) if (!t.rid && t.date <= today) days.add(t.date);
  return days;
}

// 영구 성장: 하루 기록 10 EXP(하루 최대 1회). 시즌이 바뀌어도 유지된다.
export const EXP_PER_DAY = 10;
export type Rank = 'ensemble' | 'chamber' | 'symphony' | 'philharmonic';
export const RANKS: { id: Rank; name: string; from: number; add: string[] }[] = [
  { id: 'ensemble', name: '실내악단', from: 0, add: ['conductor', 'violin', 'cello'] },
  { id: 'chamber', name: '체임버 오케스트라', from: 300, add: ['flute', 'clarinet'] },
  { id: 'symphony', name: '심포니 오케스트라', from: 900, add: ['horn', 'trumpet'] },
  { id: 'philharmonic', name: '필하모닉 오케스트라', from: 1800, add: ['timpani', 'harp'] },
];
export const rankOf = (exp: number) => [...RANKS].reverse().find((r) => exp >= r.from)!;
export const membersOf = (exp: number) => RANKS.filter((r) => exp >= r.from).flatMap((r) => r.add);

export const MEMBER_NAME: Record<string, string> = {
  conductor: '지휘자', violin: '바이올리니스트', cello: '첼리스트', flute: '플루티스트', clarinet: '클라리넷 주자',
  horn: '호른 주자', trumpet: '트럼펫 주자', timpani: '팀파니 주자', harp: '하프 연주자',
};

// 기록 직후 말풍선 한 줄. 무소비·기준선 이내·초과로 나뉜다.
export const LINES: Record<DynamicLevel, string> = {
  pp: '오늘은 아주 고요한 밤이네요. 현악기 소리가 유독 맑게 들립니다.',
  mf: '박자가 아주 안정적입니다. 이 흐름대로 다음 악장까지 가보죠.',
  ff: '오늘 연주는 에너지가 넘치네요. 금관 파트가 땀을 꽤 흘렸습니다.',
};
export const WAITING = '오늘 밤의 리허설을 기다리고 있습니다.';

// 지난 시즌 기록(아카이브): 최근 것부터. 기록이 처음 시작된 주기까지만 거슬러 간다.
export type Archive = { season: SeasonConfig; recordedDays: number; totalDays: number; goalAchieved: boolean };
export function archive(txs: Tx[], recorded: Set<string>, cyc: Cycle, startDay: number, goal: number): Archive[] {
  const first = [...recorded, ...txs.map((t) => t.date)].sort()[0];
  const out: Archive[] = [];
  for (let k = 1; first && k <= 120; k++) {
    const c = shiftCycle(cyc, startDay, -k);
    if (c.end < first) break;
    const net = txs.filter((t) => inCycle(t.date, c)).reduce((a, t) => a + t.amount, 0);
    out.push({
      season: seasonOf(c), recordedDays: [...recorded].filter((d) => inCycle(d, c)).length, totalDays: c.total,
      goalAchieved: goal > 0 && net >= goal,
    });
  }
  return out;
}
