export type DynamicLevel = 'pp' | 'mf' | 'ff';
export type Particle = 'snow' | 'gold' | 'petal' | 'star' | 'ember' | 'mist';

export type MonthSeasonData = {
  month: number;
  seasonName: string;
  pieceTitle: string;
  composer: string;
  stageConcept: string;
  guestMusician: { id: string; name: string; instrument: string; description: string };
  theme: { bgGradient: [string, string]; accentColor: string; particleType: Particle };
  movements: [string, string, string, string];
};

export const SEASONS: MonthSeasonData[] = [
  {
    month: 1,
    seasonName: '신년 정기 연주회',
    pieceTitle: '아름답고 푸른 도나우 Op. 314',
    composer: '요한 슈트라우스 2세',
    stageConcept: '높은 천장에 금빛 샹들리에가 드리워진 빈 무지크페라인 스타일의 황금빛 콘서트홀.',
    guestMusician: {
      id: 'concertmaster',
      name: '신년 콘서트마스터',
      instrument: '수석 바이올린',
      description: '새해 첫 박자를 이끄는 화려한 솔로 선율 담당.',
    },
    theme: { bgGradient: ['#1C160C', '#0B0D12'], accentColor: '#D4AF37', particleType: 'gold' },
    movements: [
      '서주와 첫 번째 왈츠 — 새해 첫 용돈과 함께 잔잔한 강물처럼 한 달을 엽니다.',
      '두 번째와 세 번째 왈츠 — 경쾌한 삼박자 리듬에 맞춰 일상 소비의 균형을 잡습니다.',
      '네 번째와 다섯 번째 왈츠 — 화려한 선율 속에서 중반부 지출 흐름을 점검합니다.',
      '코다 — 웅장한 총주로 새해 첫 시즌을 산뜻하게 마무리합니다.',
    ],
  },
  {
    month: 2,
    seasonName: '심야의 촛불 연주회',
    pieceTitle: '현악 세레나데 C장조 Op. 48',
    composer: '차이콥스키',
    stageConcept: '조명을 낮추고 무대 바닥 곳곳에 따뜻한 촛불을 배치한 아늑한 목재 실내악 살롱.',
    guestMusician: {
      id: 'salon-piano',
      name: '살롱 피아니스트',
      instrument: '그랜드 피아노',
      description: '어두운 밤 기록의 여운을 감싸는 부드러운 반주 담당.',
    },
    theme: { bgGradient: ['#1A120E', '#0B0D12'], accentColor: '#C88A55', particleType: 'ember' },
    movements: [
      '소나티나 형식의 악장 — 차분하고 우아한 현악 합주로 짧은 달을 시작합니다.',
      '왈츠 — 가볍고 서정적인 선율로 밤마다 쌓이는 기록을 다독입니다.',
      '엘레지 — 깊은 밤 고요한 성찰처럼 이번 달 소비를 조용히 돌아봅니다.',
      '러시아 주제에 의한 피날레 — 활기찬 리듬으로 2월의 마지막 마디를 채웁니다.',
    ],
  },
  {
    month: 3,
    seasonName: '봄의 깨어남 정기 연주회',
    pieceTitle: '봄의 제전',
    composer: '스트라빈스키',
    stageConcept: '어두운 밤하늘이 비치는 대형 유리 온실 아치와 은은한 연둣빛 백라이트 무대.',
    guestMusician: {
      id: 'bassoon',
      name: '바순 주자',
      instrument: '바순',
      description: '곡의 첫머리를 여는 신비롭고 고음역대의 독주 담당.',
    },
    theme: { bgGradient: ['#0E1A14', '#0B0D12'], accentColor: '#7FB069', particleType: 'petal' },
    movements: [
      '서주 — 겨울을 깨우는 바순 독주와 함께 새로운 학기와 시즌이 열립니다.',
      '봄의 전조 — 강렬하고 변칙적인 리듬 속에서 바쁜 일상의 지출을 기록합니다.',
      '대지의 춤 — 넘치는 에너지를 조절하며 한 달의 반환점을 돕니다.',
      '희생의 춤 — 강렬한 피날레로 3월의 모든 기록을 완주합니다.',
    ],
  },
  {
    month: 4,
    seasonName: '벚꽃 야외 공원 음악회',
    pieceTitle: "사계 중 '봄' Op. 8 No. 1",
    composer: '비발디',
    stageConcept: '밤 벚꽃이 흐드러진 공원 야외 파빌리온 무대, 은은한 분홍빛과 상아색 조명.',
    guestMusician: {
      id: 'cembalo',
      name: '쳄발로 주자',
      instrument: '쳄발로',
      description: '바로크 시대 특유의 맑고 또렷한 건반 울림 담당.',
    },
    theme: { bgGradient: ['#1C1219', '#0B0D12'], accentColor: '#E6A4B4', particleType: 'petal' },
    movements: [
      '알레그로 (봄의 도래) — 새소리를 닮은 바이올린 선율로 가볍게 기록을 시작합니다.',
      '봄바람과 시냇물 — 흐르는 물결처럼 자연스럽게 매일 밤 앱을 엽니다.',
      '라르고 — 따뜻한 오후의 휴식처럼 고요한 무소비의 여유를 즐깁니다.',
      '알레그로 (전원 무곡) — 경쾌한 춤곡으로 화사한 4월 시즌을 닫습니다.',
    ],
  },
  {
    month: 5,
    seasonName: '대극장 교향악 갈라',
    pieceTitle: "교향곡 5번 C단조 Op. 67 '운명'",
    composer: '베토벤',
    stageConcept: '거대한 파이프오르간이 정면에 우뚝 선 웅장한 정통 대극장 무대.',
    guestMusician: {
      id: 'organist',
      name: '파이프오르간 주자',
      instrument: '파이프오르간',
      description: '대극장의 압도적인 공간감을 채우는 웅장한 저음 담당.',
    },
    theme: { bgGradient: ['#1A150E', '#0B0D12'], accentColor: '#B8860B', particleType: 'gold' },
    movements: [
      '알레그로 콘 브리오 — 운명이 문을 두드리는 첫 네 음처럼 단호하게 시즌을 엽니다.',
      '안단테 콘 모토 — 묵직한 긴장감을 내려놓고 차분한 기록 리듬을 찾습니다.',
      '스케르초 — 어둠에서 빛으로 넘어가기 직전의 집중력을 유지합니다.',
      '알레그로 (승리의 피날레) — 찬란한 C장조 총주로 한 달의 기록을 완성합니다.',
    ],
  },
  {
    month: 6,
    seasonName: '한여름 밤의 별빛 야외극장',
    pieceTitle: '행성 모음곡 Op. 32',
    composer: '홀스트',
    stageConcept: '지붕이 없는 야외 원형극장, 밤하늘의 은하수와 무대 양옆의 조명 타워.',
    guestMusician: {
      id: 'glockenspiel',
      name: '글로켄슈필 주자',
      instrument: '글로켄슈필',
      description: '별빛처럼 맑고 영롱한 금속 타악기 음색 담당.',
    },
    theme: { bgGradient: ['#0D1524', '#0B0D12'], accentColor: '#5B8FB9', particleType: 'star' },
    movements: [
      '화성 (전쟁의 사자) — 강렬한 리듬으로 초여름 시즌의 막을 올립니다.',
      '금성 (평화의 사자) — 고요하고 서정적인 밤하늘 아래 차분히 하루를 정산합니다.',
      '목성 (쾌락의 사자) — 웅장하고 넉넉한 선율로 한 달의 절정을 지나갑니다.',
      '해왕성 (신비주의자) — 아득한 여운을 남기며 6월의 밤을 마무리합니다.',
    ],
  },
  {
    month: 7,
    seasonName: '태양의 정열 페스티벌',
    pieceTitle: '볼레로',
    composer: '라벨',
    stageConcept: '붉은 석양이 지는 남유럽 야외 광장 특설무대, 강렬한 주황빛과 붉은 스포트라이트.',
    guestMusician: {
      id: 'snare',
      name: '스네어 드럼 주자',
      instrument: '스네어 드럼',
      description: '처음부터 끝까지 단 하나의 리듬을 흔들림 없이 지키는 핵심 주자.',
    },
    theme: { bgGradient: ['#21110D', '#0B0D12'], accentColor: '#D95D39', particleType: 'ember' },
    movements: [
      '피아니시모의 시작 — 스네어 드럼의 작은 리듬에 맞춰 매일 밤 기록을 쌓기 시작합니다.',
      '목관의 이어받기 — 같은 리듬 위에 악기가 하나씩 더해지듯 기록이 단단해집니다.',
      '금관의 고조 — 한여름의 열기처럼 선율이 점차 크고 선명해집니다.',
      '전 단원 크레셴도 — 모든 악기가 폭발하는 마지막 마디로 7월을 완주합니다.',
    ],
  },
  {
    month: 8,
    seasonName: '심해와 환상의 밤',
    pieceTitle: '교향곡 2번 E단조 Op. 27',
    composer: '라흐마니노프',
    stageConcept: '깊은 바다 속을 연상시키는 짙은 청록색과 딥블루 조명, 물결 무늬가 반사되는 몽환적인 홀.',
    guestMusician: {
      id: 'englishhorn',
      name: '잉글리시 호른 주자',
      instrument: '잉글리시 호른',
      description: '라흐마니노프 특유의 깊고 애절한 서정성을 더하는 목관 솔리스트.',
    },
    theme: { bgGradient: ['#0A1926', '#0B0D12'], accentColor: '#3A7CA5', particleType: 'star' },
    movements: [
      '라르고 - 알레그로 모데라토 — 깊고 묵직한 저음 현악으로 한여름의 대작을 시작합니다.',
      '알레그로 몰토 — 역동적이고 빠른 호흡으로 바쁜 8월의 일상을 기록합니다.',
      '아다지오 — 클라리넷의 긴 호흡처럼 가장 아름답고 차분한 밤을 보냅니다.',
      '알레그로 비바체 — 벅찬 감동과 화려한 피날레로 대곡을 완성합니다.',
    ],
  },
  {
    month: 9,
    seasonName: '가을의 낭만주의 연주회',
    pieceTitle: "교향곡 9번 E단조 Op. 95 '신세계로부터'",
    composer: '드보르자크',
    stageConcept: '따뜻한 호박색 조명과 고풍스러운 짙은 원목 패널이 돋보이는 가을 콘서트홀.',
    guestMusician: {
      id: 'solo-cello',
      name: '첼로 수석 솔리스트',
      instrument: '수석 첼로',
      description: '가을밤의 깊은 울림을 책임지는 중저음 솔로 담당.',
    },
    theme: { bgGradient: ['#1E140D', '#0B0D12'], accentColor: '#C46D3B', particleType: 'ember' },
    movements: [
      '아다지오 - 알레그로 몰토 — 선선해진 바람과 함께 새로운 시즌의 문을 엽니다.',
      '라르고 — 잉글리시 호른의 구슬픈 선율처럼 고요한 밤의 기록에 집중합니다.',
      '스케르초 — 경쾌하고 리드미컬한 악상으로 중반부의 탄력을 유지합니다.',
      '알레그로 콘 푸오코 — 강렬한 금관의 외침과 함께 9월을 멋지게 끝맺습니다.',
    ],
  },
  {
    month: 10,
    seasonName: '미스터리 나이트 갈라',
    pieceTitle: "교향시 '죽음의 무도' Op. 40",
    composer: '생상스',
    stageConcept: '보랏빛 안개가 바닥에 깔린 고딕 아치형 대성당 스타일의 미스터리 무대.',
    guestMusician: {
      id: 'xylophone',
      name: '실로폰 주자',
      instrument: '실로폰',
      description: '10월 밤의 기묘하고 경쾌한 타악 리듬을 만드는 핵심 주자.',
    },
    theme: { bgGradient: ['#17101E', '#0B0D12'], accentColor: '#8E6C88', particleType: 'mist' },
    movements: [
      '자정의 종소리 — 하프의 열두 번의 울림과 함께 신비로운 10월 시즌이 열립니다.',
      '바이올린의 춤 — 기묘하고 매혹적인 왈츠 리듬에 맞춰 매일 밤 기록을 남깁니다.',
      '실로폰의 합류 — 경쾌한 타악 소리가 더해지며 무대의 분위기가 무르익습니다.',
      '새벽의 여명 — 오보에가 새벽을 알리며 화려했던 밤의 무도가 막을 내립니다.',
    ],
  },
  {
    month: 11,
    seasonName: '시즌 결산 마스터피스',
    pieceTitle: '교향곡 5번 E단조 Op. 64',
    composer: '차이콥스키',
    stageConcept: '연말을 앞둔 웅장한 풀 필하모닉 대극장, 깊은 브론즈와 다크 네이비 톤의 중후한 조명.',
    guestMusician: {
      id: 'percussion',
      name: '베이스 드럼 및 심벌즈 주자',
      instrument: '베이스 드럼 & 심벌즈',
      description: '4악장 행진곡의 웅장한 타격을 완성하는 타악 주자.',
    },
    theme: { bgGradient: ['#15141C', '#0B0D12'], accentColor: '#9E7B4F', particleType: 'gold' },
    movements: [
      '안단테 - 알레그로 콘 아니마 — 운명의 주제를 품고 차분하게 한 달을 시작합니다.',
      '안단테 칸타빌레 — 호른의 따뜻하고 깊은 독주처럼 밤의 정산을 이어갑니다.',
      '왈츠 — 우아한 삼박자 속에서 연말 전 지출 흐름을 가다듬습니다.',
      '피날레 (안단테 마에스토소) — 당당한 승리의 행진으로 11월을 마무리합니다.',
    ],
  },
  {
    month: 12,
    seasonName: '겨울 클래식 갈라',
    pieceTitle: '호두까기 인형 모음곡 Op. 71a',
    composer: '차이콥스키',
    stageConcept: '붉은 벨벳 커튼과 아치형 창문 밖으로 눈이 내리는 겨울 콘서트홀.',
    guestMusician: {
      id: 'celesta',
      name: '첼레스타 주자',
      instrument: '첼레스타',
      description: '겨울밤의 동화 같은 종소리 선율 담당.',
    },
    theme: { bgGradient: ['#1E0F14', '#0B0D12'], accentColor: '#C83E4D', particleType: 'snow' },
    movements: [
      '작은 서곡 — 겨울밤의 막이 오르고 가벼운 현악 선율로 한 달을 시작합니다.',
      '행진곡 — 경쾌한 금관과 목관이 어우러져 일상의 박자를 맞춥니다.',
      '사탕 요정의 춤 — 첼레스타의 맑은 종소리가 고요한 밤을 채웁니다.',
      '꽃의 왈츠 — 모든 단원이 함께 화려한 피날레로 한 해를 마무리합니다.',
    ],
  },
];
