import assert from 'node:assert/strict';
import { State, Tx, applyRules, empty, merge } from './ledger';
import { Rule } from './rules';

const tx = (id: string, amount = -1000, date = '2026-11-05'): Tx => ({ id, amount, date, category: 'meal', memo: '' });
const netflix: Rule = { id: 'r1', amount: -13_500, day: 5, category: 'etc', memo: '넷플릭스', posted: '2026-10-05' };

// 정기 항목 자동 기록은 id가 "항목:날짜"로 고정된다
const a = applyRules({ ...empty, rules: [netflix] }, '2026-11-07');
assert.deepEqual(a.txs.map((t) => t.id), ['r1:2026-11-05']);
assert.equal(a.rules[0].posted, '2026-11-05');

// 두 기기가 같은 날 각자 채운 정기 기록은 합치면 한 건이다
const b = applyRules({ ...empty, rules: [netflix] }, '2026-11-08');
assert.equal(merge(a, b).txs.length, 1);

// 서로 다른 기기에서 적은 기록은 둘 다 남는다. 같은 id면 이 폰 것이 이긴다
const server: State = { ...empty, txs: [tx('s1'), tx('x', -1000)], goal: 50_000, startDay: 25 };
const local: State = { ...empty, txs: [tx('l1'), tx('x', -9000)], goal: 0, startDay: 10, rules: [netflix] };
const m = merge(server, local);
assert.deepEqual(m.txs.map((t) => t.id).sort(), ['l1', 's1', 'x']);
assert.equal(m.txs.find((t) => t.id === 'x')!.amount, -9000);
// 설정값은 이 폰 것
assert.equal(m.goal, 0);
assert.equal(m.startDay, 10);
assert.deepEqual(m.rules, [netflix]);
// 서버 쪽에 필드가 빠져 있어도 깨지지 않는다
assert.equal(merge({ goal: 0 } as State, local).txs.length, 2);
// 무소비 날짜는 두 기기 것을 합친다(중복 없이 날짜순)
assert.deepEqual(merge({ ...server, noSpend: ['2026-11-03', '2026-11-05'] }, { ...local, noSpend: ['2026-11-05', '2026-11-04'] }).noSpend, ['2026-11-03', '2026-11-04', '2026-11-05']);
assert.deepEqual(merge({ goal: 0 } as State, local).noSpend, []);
console.log('ledger: all passed');
