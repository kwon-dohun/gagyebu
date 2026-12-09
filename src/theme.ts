export const c = {
  bg: '#0a0a14',
  surface: '#14151f',
  surfaceHi: '#1d1e2d',
  line: '#26283a',
  text: '#f1f2f8',
  mute: '#9a9db3',
  accent: '#8b7cff',
  income: '#6ee7b7',
  expense: '#ff8fa3',
  // 우주 배경이 비쳐 보이는 반투명 유리 면과 그 테두리
  glass: 'rgba(255,255,255,0.045)',
  glassLine: 'rgba(255,255,255,0.07)',
};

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
