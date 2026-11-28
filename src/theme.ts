export const c = {
  bg: '#0B0D12',
  surface: '#141821',
  surfaceHi: '#1d2332',
  line: '#232938',
  text: '#F2F4F8',
  mute: '#8B95A8',
  accent: '#E5A93C', // 샴페인 골드
  onAccent: '#1a1204',
  income: '#6ee7b7',
  expense: '#ff8fa3',
  // 우주 배경이 비쳐 보이는 반투명 유리 면과 그 테두리
  glass: 'rgba(255,255,255,0.045)',
  glassLine: 'rgba(255,255,255,0.07)',
};

// 시즌 타이틀·악장·프로그램 북은 명조 계열로 클래식 프로그램 북 느낌을 낸다.
export const serif = "'Noto Serif KR','Nanum Myeongjo',Georgia,serif";

export const categories = [
  { id: 'meal', name: '외식', color: '#ff9f6b' }, // 밖에서 먹고 마시는 것 전부(식당, 카페, 배달)
  { id: 'grocery', name: '장보기', color: '#ffd86b' }, // 집에서 해먹는 재료
  { id: 'move', name: '교통', color: '#6be3a8' },
  { id: 'fun', name: '여가', color: '#ff7fb0' },
  { id: 'cloth', name: '옷', color: '#7cc4ff' },
  { id: 'etc', name: '생활', color: '#cbd5e1' },
] as const;

// 'allowance'는 예전 입금 기록과 호환되는 id라 그대로 둔다.
export const incomeCategories = [
  { id: 'allowance', name: '용돈', color: '#6ee7b7' },
  { id: 'resale', name: '중고판매', color: '#c4b5fd' },
  { id: 'job', name: '알바', color: '#67e8f9' },
  { id: 'other', name: '기타', color: '#cbd5e1' },
] as const;

const all = [...categories, ...incomeCategories];
export const colorOf = (id: string) => all.find((x) => x.id === id)?.color ?? c.mute;
export const nameOf = (id: string) => all.find((x) => x.id === id)?.name ?? '기타';

export const won = (n: number) => String(Math.abs(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
