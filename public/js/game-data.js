// Ethica City — 2nd Semester Ethics Review Game Data & Engine (No Capital Punishment, Easy & Clear)

export const TEAM_ORDER = ['nature', 'freedom', 'justice', 'future'];

export const TEAMS = {
  nature: {
    id: 'nature',
    name: '생태팀',
    emoji: '🌿',
    metricLabel: '자연·생명',
    color: '#10b981',
    bgSoft: 'rgba(16, 185, 129, 0.14)',
    border: 'rgba(16, 185, 129, 0.45)',
    goalShort: '최종 1위 지표를 [🌿 자연·생명]으로 만들기!',
    thinkers: '테일러 · 레오폴드 · 요나스',
    item: {
      id: 'heuristics',
      name: '공포의 발견술',
      thinker: '요나스',
      emoji: '⚠️',
      shortDesc: '이번 판 나비효과 피해를 취소!',
      detail: '앞 라운드에서 넘어온 나비효과 감점/보너스 피해를 이번 판에 무효화합니다.'
    }
  },
  freedom: {
    id: 'freedom',
    name: '자유팀',
    emoji: '🗽',
    metricLabel: '자유·권리',
    color: '#38bdf8',
    bgSoft: 'rgba(56, 189, 248, 0.14)',
    border: 'rgba(56, 189, 248, 0.45)',
    goalShort: '최종 1위 지표를 [🗽 자유·권리]로 만들기!',
    thinkers: '노직 · 야스퍼스 · 로크',
    item: {
      id: 'complex_equality',
      name: '복합 평등',
      thinker: '왈처',
      emoji: '⚖️',
      shortDesc: '코인 1등 팀의 이번 판 입찰력을 반토막!',
      detail: '경제력이 정치를 지배하는 것을 막아, 현재 코인 1위 팀의 이번 판 입찰력을 절반으로 줄입니다.'
    }
  },
  justice: {
    id: 'justice',
    name: '정의팀',
    emoji: '⚖️',
    metricLabel: '정의·복지',
    color: '#f59e0b',
    bgSoft: 'rgba(245, 158, 11, 0.14)',
    border: 'rgba(245, 158, 11, 0.45)',
    goalShort: '최종 1위 지표를 [⚖️ 정의·복지]로 만들기!',
    thinkers: '롤스 · 맹자 · 공자',
    item: {
      id: 'veil',
      name: '무지의 베일',
      thinker: '롤스',
      emoji: '🎭',
      shortDesc: '이번 판 모든 팀 최대 15코인까지만 인정!',
      detail: '모든 팀의 이번 라운드 유효 입찰력을 최대 15E로 제한해 부자 팀의 독주를 막습니다.'
    }
  },
  future: {
    id: 'future',
    name: '미래팀',
    emoji: '🔮',
    metricLabel: '미래·신뢰',
    color: '#a855f7',
    bgSoft: 'rgba(168, 85, 247, 0.14)',
    border: 'rgba(168, 85, 247, 0.45)',
    goalShort: '최종 1위 지표를 [🔮 미래·신뢰]로 만들기!',
    thinkers: '요나스 · 홉스 · 하이데거',
    item: {
      id: 'disobedience',
      name: '시민 불복종',
      thinker: '소로·롤스',
      emoji: '📢',
      shortDesc: '이번 판 깎이는 지표 피해를 절반으로! (-10E)',
      detail: '처벌 감수(-10E)를 대가로, 통과된 법안으로 깎이는 모든 지표 피해를 절반으로 줄입니다.'
    }
  }
};

export const METRIC_KEYS = ['nature', 'freedom', 'justice', 'future'];

export const INITIAL_METRICS = {
  nature: 50,
  freedom: 50,
  justice: 50,
  future: 50
};

export const INITIAL_TEAMS_STATE = {
  nature: { budget: 100, itemUsed: false },
  freedom: { budget: 100, itemUsed: false },
  justice: { budget: 100, itemUsed: false },
  future: { budget: 100, itemUsed: false }
};

export const PHASE_GUIDE = {
  lobby: {
    badge: '입장 대기 중',
    studentTip: '팀을 고르고 대기하세요! 목표: 우리 팀 지표 1등 만들기 (단, 4개 지표 중 하나라도 0이 되면 다 같이 탈락!)',
    teacherTip: '학생들이 4개 팀에 골고루 들어오면 [게임 시작 (R1)]을 눌러주세요. 규칙은 3줄만 가볍게 안내하세요!'
  },
  discuss: {
    badge: '1단계 · 협상 & 작전 타임',
    studentTip: '안건을 읽고 [전체 광장]에서 협상하거나 속이고, [우리 팀 작전실]에서 얼마를 걸지 상의하세요! (0원 패스도 가능!)',
    teacherTip: '타이머(60초)를 켜고 학생들이 채팅으로 협상·블러핑하게 해주세요. 끝나면 [비밀 입찰 열기] 클릭!'
  },
  bidding: {
    badge: '2단계 · 비밀 입찰 중!',
    studentTip: '지금 A안/B안 중 하나를 골라 코인을 제출하세요! (건 코인은 이기든 지든 사용됩니다. 아끼려면 0원 입력!)',
    teacherTip: '4개 팀 제출 현황(✅)을 보다가 완료되면 [결과 공개 & 판정]을 누르세요. (접속 못한 팀은 아래 수동 입력 가능)'
  },
  reveal: {
    badge: '3단계 · 결과 & 사상가 정리',
    studentTip: '어느 법안이 통과됐는지, 나비효과와 2학기 사상가 1줄 정리를 확인하세요!',
    teacherTip: '통과 결과와 사상가 1줄 정리를 가볍게 짚어주고 다음 단계로 넘어가세요!'
  },
  quiz: {
    badge: '⚡ 중간 보너스 · 쉬운 O/X 퀴즈',
    studentTip: '2학기 핵심 O/X 퀴즈! 팀원의 과반수가 맞히면 우리 팀에 즉시 +10 코인이 지급됩니다!',
    teacherTip: '학생들이 O/X를 고르면 [정답 공개 & +10E 지급]을 눌러 역전 예산을 나눠주세요!'
  },
  finished: {
    badge: '🏁 최종 결과 & 종강 마무리',
    studentTip: '도시 생존 여부와 우승 팀을 확인하고, 마지막으로 2학기에서 가장 기억에 남은 사상가/개념 1줄을 남겨주세요!',
    teacherTip: '우승 팀을 축하하고, 아래에 실시간으로 올라오는 학생들의 종강 한 줄 소감을 함께 읽으며 마무리하세요!'
  }
};

export const ROUNDS = [
  {
    round: 1,
    unit: '2-3 자연과 윤리',
    title: '희귀 동물 서식지에 친환경 발전소·도로 건설',
    story: '도시의 전기가 부족해지고 출퇴근길이 막히고 있습니다. 희귀 야생 동물이 사는 숲을 가로질러 발전소와 도로를 지을까요, 아니면 자연을 그대로 지킬까요?',
    teacherReminder: '연습 라운드! 꼭 이기고 싶지 않으면 0원 내고 코인을 아껴도 됩니다.',
    optionA: {
      label: 'A안 · 발전소·도로 건설',
      tagline: '인간의 편리함과 복지가 먼저!',
      speech: '“자연은 인간의 행복한 삶을 위한 도구예요. 편리한 도로와 전기를 먼저 확보합시다!”',
      thinkers: '베이컨 · 칸트 (인간 중심주의)',
      effects: { nature: -20, freedom: 15, justice: 10, future: 0 }
    },
    optionB: {
      label: 'B안 · 서식지 그대로 보전',
      tagline: '자연과 생명 그 자체를 존중!',
      speech: '“동물과 생태계도 인간과 똑같이 소중한 존재예요. 서식지를 함부로 파괴하면 안 돼요!”',
      thinkers: '테일러 · 레오폴드 (생명·생태 중심주의)',
      effects: { nature: 20, freedom: -15, justice: 0, future: 5 }
    },
    butterflyOnA: {
      flag: 'r1_eco_protest',
      preview: '환경·동물권 단체가 분노했습니다 → 4라운드 시위 규모가 커져 [자연 -5] 추가 피해가 예고됩니다!',
      shortTag: 'R4 환경단체 시위 합류 예정'
    },
    butterflyOnB: {
      flag: 'r1_ai_pressure',
      preview: '개발이 막히자 시민들이 AI로 효율을 높이자고 요구합니다 → 2라운드 [A안 입찰력 +10 보너스] 예고!',
      shortTag: 'R2 AI 도입(A안) +10 보너스'
    },
    reviewSummary: '인간을 위한 수단으로 자연을 보는 인간 중심주의(베이컨·칸트) vs 모든 생명과 생태계 전체를 존중하는 생명·생태 중심주의(테일러·레오폴드)의 대결이었습니다!'
  },
  {
    round: 2,
    unit: '3-1 과학기술과 윤리',
    title: '부작용이 불확실한 최첨단 AI 전면 도입',
    story: '의료·교통·행정 효율을 2배로 올려줄 초거대 AI가 개발됐습니다. 아직 어떤 부작용이 생길지 다 알 수 없지만, 지금 바로 도입할까요?',
    teacherReminder: '방금 1라운드 나비효과 보셨죠? 이번 판 선택도 3라운드에 돌아옵니다!',
    optionA: {
      label: 'A안 · AI 전면 도입',
      tagline: '기술 자체는 중립적인 도구일 뿐!',
      speech: '“과학기술 그 자체는 선도 악도 아니에요. 인간이 잘 활용하면 모두가 편리해집니다!”',
      thinkers: '야스퍼스 (가치 중립성)',
      effects: { nature: 0, freedom: 20, justice: 10, future: -20 }
    },
    optionB: {
      label: 'B안 · 안전 검증까지 제한',
      tagline: '예측 못 할 미래 위험부터 막자!',
      speech: '“기술이 인간을 지배하거나 미래 세대에 큰 위험을 줄 수 있어요. 미리 책임지고 멈춰야 해요!”',
      thinkers: '요나스 (책임 윤리) · 하이데거',
      effects: { nature: 10, freedom: -15, justice: 0, future: 20 }
    },
    butterflyOnA: {
      flag: 'r2_ai_jobs',
      preview: 'AI가 많은 일자리를 빠르게 대체하기 시작합니다 → 3라운드 시작 시 [정의 -15] 선타격 예고!',
      shortTag: 'R3 AI 일자리 감소 (정의 -15)'
    },
    butterflyOnB: {
      flag: 'r2_biz_slow',
      preview: '기술 규제로 기업 성장이 둔화됩니다 → 3라운드 시작 시 [자유 -10] 선타격 예고!',
      shortTag: 'R3 기업 성장 둔화 (자유 -10)'
    },
    reviewSummary: '기술은 쓰는 사람에 달렸다는 야스퍼스(도구적 관점) vs 미래 세대의 생존까지 미리 걱정하고 책임지자는 요나스(책임 윤리)·하이데거의 대결이었습니다!'
  },
  {
    round: 3,
    unit: '4-1 직업 · 4-3 분배 정의',
    title: 'AI 시대, 대기업·부자 세금 늘려 복지 확대',
    story: '경제 격차가 커지고 있습니다. 대기업과 초고소득층에게 세금을 더 걷어 어려운 시민의 기본 생계를 지원할까요, 아니면 개인 재산과 자유 시장을 지킬까요?',
    teacherReminder: '지표가 20 이하로 떨어지면 위험! 하나라도 0이 되면 전원 탈락이니 채팅으로 협상해 보세요!',
    optionA: {
      label: 'A안 · 세금↑ 복지 확대',
      tagline: '가장 어려운 약자부터 챙기자!',
      speech: '“최소 수혜자에게 이익이 돌아가도록 공정하게 나누고, 기본 생계(항산)를 보장해야 해요!”',
      thinkers: '롤스 (차등의 원칙) · 맹자 (항산항심) · 보겔',
      effects: { nature: 0, freedom: -20, justice: 25, future: 10 }
    },
    optionB: {
      label: 'B안 · 세금↓ 자유 시장',
      tagline: '정당하게 번 내 재산은 내 것!',
      speech: '“정당하게 얻은 소유물을 국가가 강제로 빼앗아 나누면 안 돼요. 최소 국가가 정의롭습니다!”',
      thinkers: '노직 (소유 권리론) · 프리드먼',
      effects: { nature: 0, freedom: 25, justice: -20, future: -5 }
    },
    butterflyOnA: {
      flag: 'r3_tax_protest',
      preview: '세금 인상에 반발한 시민·기업인들이 광장에 모입니다 → 4라운드 [조세 저항 시위] 발동!',
      shortTag: 'R4 조세 저항 시위 발동'
    },
    butterflyOnB: {
      flag: 'r3_gap_protest',
      preview: '빈부격차에 분노한 시민들이 광장에 모입니다 → 4라운드 [생존권 보장 시위] 발동!',
      shortTag: 'R4 생존권 보장 시위 발동'
    },
    reviewSummary: '약자를 배려하는 분배와 기본 생계(롤스·맹자·보겔) vs 정당한 소유권과 최소 국가(노직·프리드먼)의 핵심 대결이었습니다!'
  },
  {
    round: 4,
    unit: '4-2 국가와 시민의 윤리',
    title: '부당한 법에 맞선 시민들의 평화 도로 시위',
    story: '앞선 정책에 반발한 시민들이 시청 앞 도로를 점거하고 평화 시위를 벌이고 있습니다. 경찰력으로 즉각 진압할까요, 아니면 정당한 시민 불복종으로 인정하고 대화할까요?',
    teacherReminder: '아직 안 쓴 팀 특수 카드 1장을 지금 쓰거나 마지막 판에 아껴 두세요!',
    optionA: {
      label: 'A안 · 강력 진압 & 질서 유지',
      tagline: '법치와 사회 질서가 최우선!',
      speech: '“아무리 뜻이 좋아도 도로 점거는 불법! 국가의 강력한 권위로 혼란을 막아야 모두가 안전해요!”',
      thinkers: '홉스 (리바이어던) · 한비자',
      effects: { nature: 0, freedom: -20, justice: -10, future: 15 }
    },
    optionB: {
      label: 'B안 · 시위 인정 & 대화',
      tagline: '평화롭다면 정당한 시민 불복종!',
      speech: '“비폭력적이고 공개적으로 부당한 법을 알리는 행위는 더 정의로운 사회를 위한 시민 불복종이에요!”',
      thinkers: '롤스 · 싱어 (시민 불복종) · 로크',
      effects: { nature: 0, freedom: 15, justice: 15, future: -15 }
    },
    butterflyOnA: {
      flag: 'r4_strict_mood',
      preview: '질서와 전통을 중시하는 여론이 강해집니다 → 5라운드 [B안(존엄사 금지) 입찰력 +10 보너스]!',
      shortTag: 'R5 존엄사 금지(B안) +10 보너스'
    },
    butterflyOnB: {
      flag: 'r4_autonomy_mood',
      preview: '개인의 선택과 권리를 중시하는 여론이 강해집니다 → 5라운드 [A안(존엄사 허용) 입찰력 +10 보너스]!',
      shortTag: 'R5 존엄사 허용(A안) +10 보너스'
    },
    reviewSummary: '국가 질서와 안전을 최우선하는 홉스 vs 평화적·공개적 저항으로 부정의한 법을 고치자는 시민 불복종(롤스·싱어)의 대결이었습니다!'
  },
  {
    round: 5,
    unit: '2-1 삶과 죽음의 윤리',
    title: '최종 올인: 말기 환자의 존엄사(연명 치료 중단)',
    story: '회복 가능성이 전혀 없고 극심한 고통을 겪는 말기 환자가 본인 의사로 연명 치료 중단을 요청했습니다. 도시의 마지막 법안으로 존엄사를 허용할까요?',
    teacherReminder: '마지막 판! 남은 코인을 전부 올인해서 우승을 노리세요! (단, 0점 붕괴 주의!)',
    optionA: {
      label: 'A안 · 존엄사(연명 중단) 허용',
      tagline: '내 삶과 죽음은 내가 스스로 결정!',
      speech: '“인간은 자율적 주체예요. 극심한 고통을 덜고 품위 있게 죽음을 선택할 권리를 존중해야 해요!”',
      thinkers: '자율성 · 고통 경감 · 의료 자원 효율',
      effects: { nature: -20, freedom: 20, justice: 10, future: 0 }
    },
    optionB: {
      label: 'B안 · 존엄사 금지 & 생명 수호',
      tagline: '모든 생명은 끝까지 소중하다!',
      speech: '“어떤 상황에서도 인간 생명은 존엄해요. 죽음을 앞당기는 것은 자연의 질서와 의료인의 의무에 어긋납니다!”',
      thinkers: '생명 존엄성 · 자연의 질서 · 의료인 의무',
      effects: { nature: 25, freedom: -15, justice: -10, future: 10 }
    },
    butterflyOnA: {
      flag: 'r5_autonomy',
      preview: '개인의 자율적 선택을 존중한 도시 헌장이 완성되었습니다!',
      shortTag: '자율적 선택 헌장'
    },
    butterflyOnB: {
      flag: 'r5_sanctity',
      preview: '모든 생명의 존엄을 끝까지 지키는 도시 헌장이 완성되었습니다!',
      shortTag: '생명 존엄 헌장'
    },
    reviewSummary: '환자의 자기결정권·고통 경감(찬성) vs 생명의 절대적 존엄성·의료인의 의무(반대) — 2학기 동안 배운 삶의 가치로 마지막 선택을 마쳤습니다!'
  }
];

export const QUIZ_QUESTIONS = [
  {
    index: 0,
    unit: '3-1 과학기술과 윤리',
    question: '요나스는 현세대가 아직 태어나지 않은 ‘미래 세대’에 대해서도 책임을 져야 한다고 보았다.',
    answer: 'O',
    explanation: '정답은 O! 요나스의 책임 윤리는 현재뿐 아니라 미래 세대와 자연의 존속까지 현세대가 책임져야 한다고 강조합니다.'
  },
  {
    index: 1,
    unit: '4-3 분배적 정의',
    question: '노직은 가난한 사람을 돕기 위해 국가가 부자에게 세금을 강제로 걷어 나누어 주는 것에 찬성했다.',
    answer: 'X',
    explanation: '정답은 X! 노직은 개인이 정당하게 얻은 재산의 소유권을 중시하므로, 재분배를 위한 강제 과세에 반대했습니다.'
  },
  {
    index: 2,
    unit: '4-2 시민 불복종',
    question: '롤스는 시민 불복종이 폭력적인 방법을 쓰더라도 목적만 정당하면 허용된다고 보았다.',
    answer: 'X',
    explanation: '정답은 X! 롤스의 시민 불복종은 반드시 ‘비폭력적·공개적’이어야 하며, 법 위반에 대한 처벌도 감수해야 합니다.'
  }
];

export function getRoundData(roundNum) {
  return ROUNDS.find((r) => r.round === roundNum) || ROUNDS[0];
}

export function getIncomingButterflyForRound(roundNum, activeEffects = {}) {
  const alerts = [];
  let metricPenalty = { nature: 0, freedom: 0, justice: 0, future: 0 };
  let bidBonusA = 0;
  let bidBonusB = 0;

  if (roundNum === 2 && activeEffects.r1_ai_pressure) {
    bidBonusA += 10;
    alerts.push('🦋 1라운드 나비효과: 자연 보전으로 개발이 막히자 AI 효율화 요구가 커졌습니다! (이번 판 A안 입찰력 +10 보너스)');
  }
  if (roundNum === 3 && activeEffects.r2_ai_jobs) {
    metricPenalty.justice -= 15;
    alerts.push('🦋 2라운드 나비효과: AI 전면 도입으로 일자리가 급감했습니다! (정의·복지 -15 피해 예정)');
  }
  if (roundNum === 3 && activeEffects.r2_biz_slow) {
    metricPenalty.freedom -= 10;
    alerts.push('🦋 2라운드 나비효과: AI 규제로 기업 성장이 둔화되었습니다! (자유·권리 -10 피해 예정)');
  }
  if (roundNum === 4) {
    if (activeEffects.r1_eco_protest) {
      metricPenalty.nature -= 5;
      alerts.push('🦋 1라운드 나비효과: 서식지 개발에 분노한 환경단체가 광장 시위에 합류했습니다! (자연·생명 -5 피해 예정)');
    }
    if (activeEffects.r3_tax_protest) {
      alerts.push('🦋 3라운드 나비효과: 세금 인상에 반발한 시민들이 시청 앞 도로를 점거했습니다!');
    }
    if (activeEffects.r3_gap_protest) {
      alerts.push('🦋 3라운드 나비효과: 빈부격차에 분노한 시민들이 생존권 보장을 외치며 도로를 점거했습니다!');
    }
  }
  if (roundNum === 5) {
    if (activeEffects.r4_strict_mood) {
      bidBonusB += 10;
      alerts.push('🦋 4라운드 나비효과: 질서와 규범을 중시하는 여론이 강해졌습니다! (이번 판 B안 입찰력 +10 보너스)');
    }
    if (activeEffects.r4_autonomy_mood) {
      bidBonusA += 10;
      alerts.push('🦋 4라운드 나비효과: 개인의 자율과 권리를 중시하는 여론이 강해졌습니다! (이번 판 A안 입찰력 +10 보너스)');
    }
  }

  return { alerts, metricPenalty, bidBonusA, bidBonusB };
}

/**
 * Deterministic auction & butterfly resolution engine.
 * Runs cleanly on teacher client before writing atomic state to ethica_rooms.
 */
export function resolveRoundOutcome(room, bidsList) {
  const roundNum = room.round;
  const roundData = getRoundData(roundNum);
  const currentMetrics = { ...INITIAL_METRICS, ...(room.metrics || {}) };
  const currentTeams = JSON.parse(JSON.stringify(room.teams || INITIAL_TEAMS_STATE));
  const activeEffects = { ...(room.active_effects || {}) };
  const incoming = getIncomingButterflyForRound(roundNum, activeEffects);

  // Map bids by team_id (default 0 pass if missing)
  const bidMap = {};
  for (const tid of TEAM_ORDER) {
    const found = bidsList.find((b) => b.team_id === tid);
    const maxBudget = Math.max(0, currentTeams[tid]?.budget ?? 0);
    if (found) {
      const clampedAmount = Math.max(0, Math.min(Number(found.amount) || 0, maxBudget));
      const canUseItem = Boolean(found.use_item) && !currentTeams[tid]?.itemUsed;
      bidMap[tid] = {
        team_id: tid,
        choice: found.choice === 'B' ? 'B' : 'A',
        rawAmount: clampedAmount,
        effectiveAmount: clampedAmount,
        useItem: canUseItem,
        submittedBy: found.submitted_by || ''
      };
    } else {
      bidMap[tid] = {
        team_id: tid,
        choice: 'A',
        rawAmount: 0,
        effectiveAmount: 0,
        useItem: false,
        submittedBy: '(미제출 0E 패스)'
      };
    }
  }

  const triggeredItems = [];

  // Item 1: 무지의 베일 (정의팀) — cap every team's effective bid at 15E
  if (bidMap.justice.useItem) {
    for (const tid of TEAM_ORDER) {
      bidMap[tid].effectiveAmount = Math.min(bidMap[tid].effectiveAmount, 15);
    }
    triggeredItems.push('🎭 정의팀 [무지의 베일(롤스)] 발동! 이번 판 모든 팀의 유효 입찰력이 최대 15E로 제한됩니다.');
  }

  // Item 2: 복합 평등 (자유팀) — halve effective bid of richest team(s) before spending
  if (bidMap.freedom.useItem) {
    const maxBefore = Math.max(...TEAM_ORDER.map((t) => currentTeams[t].budget));
    const richest = TEAM_ORDER.filter((t) => currentTeams[t].budget === maxBefore);
    for (const tid of richest) {
      bidMap[tid].effectiveAmount = Math.floor(bidMap[tid].effectiveAmount / 2);
    }
    const names = richest.map((t) => `${TEAMS[t].emoji}${TEAMS[t].name}`).join(', ');
    triggeredItems.push(`⚖️ 자유팀 [복합 평등(왈처)] 발동! 코인 1위(${names})의 이번 판 입찰력이 절반으로 줄어듭니다.`);
  }

  // Item 3: 공포의 발견술 (생태팀) — cancel incoming butterfly penalties & bonuses
  let butterflyCanceled = false;
  if (bidMap.nature.useItem) {
    butterflyCanceled = true;
    triggeredItems.push('⚠️ 생태팀 [공포의 발견술(요나스)] 발동! 이번 라운드 나비효과 피해와 편향 보너스를 모두 무효화했습니다!');
  }

  // Item 4: 시민 불복종 (미래팀) — halve negative metric impacts from winning option (-10E penalty)
  let disobedienceActive = false;
  if (bidMap.future.useItem) {
    disobedienceActive = true;
    triggeredItems.push('📢 미래팀 [시민 불복종(소로·롤스)] 발동! 처벌(-10E)을 감수하고 이번 판 마이너스 지표 피해를 절반으로 줄였습니다!');
  }

  // Compute totals A vs B
  let totalA = butterflyCanceled ? 0 : incoming.bidBonusA;
  let totalB = butterflyCanceled ? 0 : incoming.bidBonusB;
  for (const tid of TEAM_ORDER) {
    if (bidMap[tid].choice === 'A') totalA += bidMap[tid].effectiveAmount;
    else totalB += bidMap[tid].effectiveAmount;
  }

  // Decide winner (tie-breaker: option that protects the lowest current metric)
  let winner = 'A';
  let tieBreakNote = '';
  if (totalA > totalB) {
    winner = 'A';
  } else if (totalB > totalA) {
    winner = 'B';
  } else {
    // Pick the option with better effect on the lowest current metric
    const lowestKey = METRIC_KEYS.reduce((minK, k) => (currentMetrics[k] < currentMetrics[minK] ? k : minK), METRIC_KEYS[0]);
    const effA = roundData.optionA.effects[lowestKey] || 0;
    const effB = roundData.optionB.effects[lowestKey] || 0;
    winner = effB > effA ? 'B' : 'A';
    tieBreakNote = `⚡ 동점(${totalA}E vs ${totalB}E)! 위기 지표 [${TEAMS[lowestKey].emoji} ${TEAMS[lowestKey].metricLabel}]를 더 보호하는 ${winner}안이 극적으로 채택되었습니다!`;
  }

  // Spend budgets & mark used items
  for (const tid of TEAM_ORDER) {
    currentTeams[tid].budget = Math.max(0, currentTeams[tid].budget - bidMap[tid].rawAmount);
    if (bidMap[tid].useItem) {
      currentTeams[tid].itemUsed = true;
    }
  }
  if (disobedienceActive) {
    currentTeams.future.budget = Math.max(0, currentTeams.future.budget - 10);
  }

  // Calculate metric deltas
  const winningOpt = winner === 'A' ? roundData.optionA : roundData.optionB;
  const metricDeltas = { nature: 0, freedom: 0, justice: 0, future: 0 };
  const newMetrics = { ...currentMetrics };

  for (const key of METRIC_KEYS) {
    let delta = winningOpt.effects[key] || 0;
    if (disobedienceActive && delta < 0) {
      delta = Math.ceil(delta / 2); // e.g., -20 -> -10, -15 -> -7
    }
    const penalty = butterflyCanceled ? 0 : (incoming.metricPenalty[key] || 0);
    const totalDelta = delta + penalty;
    metricDeltas[key] = totalDelta;
    newMetrics[key] = Math.max(0, Math.min(100, currentMetrics[key] + totalDelta));
  }

  // Register new butterfly effect flag for future rounds
  const butterflyInfo = winner === 'A' ? roundData.butterflyOnA : roundData.butterflyOnB;
  const newActiveEffects = { ...activeEffects, [butterflyInfo.flag]: true };

  const dangerKeys = METRIC_KEYS.filter((k) => newMetrics[k] <= 0);
  const warningKeys = METRIC_KEYS.filter((k) => newMetrics[k] > 0 && newMetrics[k] <= 20);

  const resultRecord = {
    round: roundNum,
    title: roundData.title,
    winner,
    winningLabel: winningOpt.label,
    winningThinkers: winningOpt.thinkers,
    totalA,
    totalB,
    bonusA: butterflyCanceled ? 0 : incoming.bidBonusA,
    bonusB: butterflyCanceled ? 0 : incoming.bidBonusB,
    tieBreakNote,
    bids: TEAM_ORDER.map((t) => bidMap[t]),
    triggeredItems,
    incomingAlerts: butterflyCanceled ? ['⚠️ 공포의 발견술로 이번 판 나비효과 피해가 무효화되었습니다!'] : incoming.alerts,
    metricDeltas,
    metricsAfter: newMetrics,
    nextButterflyPreview: butterflyInfo.preview,
    nextButterflyTag: butterflyInfo.shortTag,
    reviewSummary: roundData.reviewSummary,
    dangerKeys,
    warningKeys
  };

  const history = [...(room.history || []).filter((h) => h.round !== roundNum), resultRecord];

  return {
    metrics: newMetrics,
    teams: currentTeams,
    active_effects: newActiveEffects,
    history,
    last_result: resultRecord
  };
}

export function computeFinalEnding(metrics) {
  const m = { ...INITIAL_METRICS, ...(metrics || {}) };
  const collapsedKeys = METRIC_KEYS.filter((k) => m[k] <= 0);
  const totalScore = METRIC_KEYS.reduce((s, k) => s + m[k], 0);

  if (collapsedKeys.length > 0) {
    const names = collapsedKeys.map((k) => `${TEAMS[k].emoji}${TEAMS[k].metricLabel}`).join(', ');
    return {
      survived: false,
      winnerTeams: [],
      cityTitle: '💥 붕괴된 에티카 시티',
      citySubtitle: `[${names}] 지표가 0에 도달해 도시의 균형이 무너졌습니다!`,
      summary: '어느 한 가치만 밀어붙이고 다른 윤리적 가치를 외면하면 공동체 전체가 위기에 빠진다는 교훈을 직접 체험했습니다.',
      totalScore
    };
  }

  const maxVal = Math.max(...METRIC_KEYS.map((k) => m[k]));
  const winnerTeams = METRIC_KEYS.filter((k) => m[k] === maxVal);
  const topKey = winnerTeams[0];

  const titles = {
    nature: {
      title: '🌿 생명과 공존하는 생태 도시',
      subtitle: '자연과 생명의 존엄성을 최우선으로 지켜낸 에티카 시티!',
      summary: '테일러와 레오폴드, 생명 존중 윤리가 살아 숨 쉬는 지속 가능한 도시를 만들었습니다.'
    },
    freedom: {
      title: '🗽 개인의 권리가 빛나는 자유 도시',
      subtitle: '개인의 선택과 소유권, 기술의 자유를 활짝 열어낸 에티카 시티!',
      summary: '노직과 야스퍼스, 자율적 개인의 권리가 중심이 되는 역동적인 도시를 설계했습니다.'
    },
    justice: {
      title: '⚖️ 약자를 품는 공정한 복지 도시',
      subtitle: '함께 나누고 기본 생계를 지키는 대동·정의의 에티카 시티!',
      summary: '롤스의 차등의 원칙과 맹자의 항산항심이 실현된 따뜻한 공동체를 세웠습니다.'
    },
    future: {
      title: '🔮 미래 세대를 지키는 책임 도시',
      subtitle: '신중한 책임과 사회 질서로 내일을 지켜낸 에티카 시티!',
      summary: '요나스의 책임 윤리와 미래 지향적 성찰로 안전한 내일을 약속하는 도시를 완성했습니다.'
    }
  };

  const info = winnerTeams.length > 1
    ? {
        title: '✨ 완벽한 조화의 균형 도시',
        subtitle: `${winnerTeams.map((k) => TEAMS[k].emoji + TEAMS[k].name).join(' & ')} 공동 우승!`,
        summary: '어느 한쪽으로 치우치지 않고 다양한 윤리적 가치를 균형 있게 조율한 성숙한 시민 공동체입니다!'
      }
    : titles[topKey];

  return {
    survived: true,
    winnerTeams,
    cityTitle: info.title,
    citySubtitle: info.subtitle,
    summary: info.summary,
    totalScore
  };
}
