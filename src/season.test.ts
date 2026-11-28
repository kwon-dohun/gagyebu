import assert from 'node:assert/strict';
import { cycleOf } from './cycle';
import { Tx } from './ledger';
import { archive, dynamicOf, membersOf, movementOf, rankOf, recordedDays, seasonOf } from './season';

const tx = (date: string, amount = -1000, rid?: string): Tx => ({ id: date + amount, date, amount, category: 'meal', memo: '', rid });

// 시즌은 주기가 시작되는 달로 정한다: 12월 10일 ~ 1월 9일 = 12월 시즌(호두까기 인형)
const dec = seasonOf(cycleOf('2026-12-20', 10));
assert.equal(dec.id, '2026-12');
assert.equal(dec.title, '2026년 12월 정기 연주회');
assert.equal(dec.guestMusician.id, 'celesta');
assert.equal(seasonOf(cycleOf('2027-01-05', 10)).id, '2026-12'); // 1월 5일은 아직 12월 시즌
assert.equal(seasonOf(cycleOf('2026-11-29', 10)).month, 11);

// 악장 경계: 7일차 | 8일차, 15 | 16, 23 | 24
assert.deepEqual([1, 7, 8, 15, 16, 23, 24, 31].map(movementOf), [0, 0, 1, 1, 2, 2, 3, 3]);

// 다이내믹: 0 → pp, 기준선 이하 → mf, 초과 → ff (기준선 0이면 조금만 써도 ff)
assert.deepEqual([[0, 18_000], [1, 18_000], [18_000, 18_000], [18_001, 18_000], [500, 0]].map(([t, d]) => dynamicOf(t, d)), ['pp', 'mf', 'mf', 'ff', 'ff']);

// 기록한 날: 지출·수입 1건 이상 또는 무소비. 정기 항목·계획 지출·앞으로 올 날은 세지 않는다. 하루에 여러 건이어도 하루다.
const days = recordedDays([tx('2026-11-10'), tx('2026-11-10', -500), tx('2026-11-11', 5000), tx('2026-11-12', -9000, 'r1'), tx('2026-11-13', -1, 'planned'), tx('2026-12-01')], ['2026-11-14', '2026-11-30'], '2026-11-29');
assert.deepEqual([...days].sort(), ['2026-11-10', '2026-11-11', '2026-11-14']);

// 등급과 단원: 299 → 실내악단(3명), 300 → 체임버(5), 900 → 심포니(7), 1800 → 필하모닉(9)
assert.deepEqual([0, 290, 300, 890, 900, 1790, 1800].map((e) => rankOf(e).id), ['ensemble', 'ensemble', 'chamber', 'chamber', 'symphony', 'symphony', 'philharmonic']);
assert.deepEqual([0, 300, 900, 1800].map((e) => membersOf(e).length), [3, 5, 7, 9]);

// 아카이브: 첫 기록이 있는 주기까지만, 최근 것부터. 남길 돈을 넘겨 남겼으면 기립박수
const cyc = cycleOf('2026-12-12', 10);
const t = [tx('2026-10-11', 500_000), tx('2026-10-12', -100_000), tx('2026-11-11', 500_000), tx('2026-11-12', -450_000)];
const rec = recordedDays(t, ['2026-10-20'], '2026-12-12');
const a = archive(t, rec, cyc, 10, 300_000);
assert.deepEqual(a.map((x) => x.season.id), ['2026-11', '2026-10']);
assert.deepEqual(a.map((x) => x.goalAchieved), [false, true]); // 11월 +50,000 < 300,000 / 10월 +400,000
assert.deepEqual(a.map((x) => x.recordedDays), [2, 3]);
assert.deepEqual(archive([], new Set(), cyc, 10, 0), []);
console.log('season: all passed');
