// 날짜는 'YYYY-MM-DD' 문자열, 계산은 UTC로 해서 기기 시간대·DST 영향을 없앤다.
const DAY = 86400000;

const toMs = (s: string) => {
  const [y, m, d] = s.split('-').map(Number);
  return Date.UTC(y, m - 1, d);
};
const toStr = (ms: number) => new Date(ms).toISOString().slice(0, 10);

export type Cycle = {
  start: string; // 주기 첫날
  end: string; // 주기 마지막날 (다음 시작일 전날)
  next: string; // 다음 주기 시작일 (= 다음 용돈일)
  total: number; // 주기 총 일수
  elapsed: number; // 오늘까지 지난 일수 (오늘 포함, 1부터)
  left: number; // 오늘 포함 남은 일수
};

// startDay: 1~28. 오늘이 시작일 전이면 지난달 시작일부터 시작한다.
export function cycleOf(today: string, startDay: number): Cycle {
  const [y, m, d] = today.split('-').map(Number);
  const startMonth = d >= startDay ? m - 1 : m - 2; // Date.UTC가 월 범위 밖 값을 보정한다
  const start = Date.UTC(y, startMonth, startDay);
  const nextStart = Date.UTC(y, startMonth + 1, startDay);
  const t = toMs(today);
  const total = (nextStart - start) / DAY;
  const elapsed = (t - start) / DAY + 1;
  return { start: toStr(start), end: toStr(nextStart - DAY), next: toStr(nextStart), total, elapsed, left: total - elapsed + 1 };
}

// 주기의 모든 날짜 문자열 (달력 그리기용)
export const cycleDays = (c: Cycle) =>
  Array.from({ length: c.total }, (_, i) => toStr(toMs(c.start) + i * DAY));

export const inCycle = (date: string, c: Cycle) => date >= c.start && date <= c.end;

// 오늘 시작 시점 잔액을 남은 일수로 나눈 한도(limit)에서 오늘 쓴 만큼 뺀 게 오늘 남은 여유(rest).
// tomorrow: 오늘 이후 남은 날들에 매일 쓸 수 있는 돈 (오늘이 마지막 날이면 null).
export function dayAdvice(balance: number, todayNet: number, c: Cycle) {
  const limit = Math.floor((balance - todayNet) / c.left);
  return { limit, rest: limit + todayNet, tomorrow: c.left > 1 ? Math.floor(balance / (c.left - 1)) : null };
}

// 하루 평균 쓸 수 있는 돈. 잔액이 음수여도 그대로 보여준다.
export const perDay = (balance: number, c: Cycle) => Math.floor(balance / c.left);
