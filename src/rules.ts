// 정기 항목: 금액·구분·메모가 매달 같은 날 자동으로 들어간다.
// posted = 마지막으로 기록된 날짜. 처음엔 사용자가 직접 저장한 그 날짜라, 자동 입력은 그다음 달부터 시작한다.
export type Rule = { id: string; amount: number; day: number; category: string; memo: string; posted: string };

const pad = (n: number) => String(n).padStart(2, '0');
const daysIn = (y: number, m: number) => new Date(Date.UTC(y, m, 0)).getUTCDate();
// 29~31일 결제는 짧은 달의 마지막 날로 당긴다.
const dueIn = (y: number, m: number, day: number) => `${y}-${pad(m)}-${pad(Math.min(day, daysIn(y, m)))}`;

// from 달부터 to 달까지 매달 결제일을 돌린다.
function* monthlyDues(day: number, from: string, to: string) {
  let [y, m] = from.split('-').map(Number);
  const [ty, tm] = to.split('-').map(Number);
  while (y < ty || (y === ty && m <= tm)) {
    yield dueIn(y, m, day);
    if (++m > 12) { m = 1; y++; }
  }
}

// 아직 기록되지 않은 결제일 중 today까지 지난 것들 (오래된 순).
export const dueDates = (r: Rule, today: string) =>
  [...monthlyDues(r.day, r.posted, today)].filter((d) => d > r.posted && d <= today);

// today 다음날 ~ before 전날 사이에 아직 기록되지 않은(posted 이후) 정기 지출 합. 양수로 돌려준다.
// posted 이전 결제일은 이미 기록(tx)으로 들어가 있으니 여기서 또 세면 한도에서 두 번 빠진다.
export function upcomingExpense(rules: Rule[], today: string, before: string) {
  let exp = 0;
  for (const r of rules) {
    if (r.amount >= 0) continue;
    for (const d of monthlyDues(r.day, today, before)) {
      if (d > today && d < before && d > r.posted) exp -= r.amount;
    }
  }
  return exp;
}
