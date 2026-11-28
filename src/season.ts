import { Cycle, inCycle, shiftCycle } from './cycle';
import { SEASONS } from './data/seasons';
import type { DynamicLevel, Particle } from './data/seasons';
import type { Tx } from './ledger';

export type { DynamicLevel, Particle } from './data/seasons';
export type SeasonConfig = {
  id: string; // "2026-12" (주기가 시작되는 달)
  month: number;
  title: string;
  seasonName: string;
  pieceTitle: string;
  composer: string;
  stageConcept: string;
  guestMusician: { id: string; name: string; instrument: string; description: string };
  theme: { bgGradient: [string, string]; accentColor: string; particleType: Particle };
  movements: [string, string, string, string];
};

// 시작일이 속한 달이 시즌이다. 12개를 돌려 쓰므로 해가 바뀌어도 레퍼토리는 같다.
export function seasonOf(cyc: Cycle): SeasonConfig {
  const [y, m] = cyc.start.split('-').map(Number);
  const data = SEASONS[m - 1];
  return { ...data, id: `${y}-${String(m).padStart(2, '0')}`, title: `${y}년 ${m}월 정기 연주회` };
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
