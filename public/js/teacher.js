import {
  TEAM_ORDER,
  TEAMS,
  METRIC_KEYS,
  INITIAL_METRICS,
  INITIAL_TEAMS_STATE,
  PHASE_GUIDE,
  QUIZ_QUESTIONS,
  getRoundData,
  getIncomingButterflyForRound,
  resolveRoundOutcome,
  computeFinalEnding
} from './game-data.js';
import {
  supabase,
  getRoomCodeFromUrl,
  ensureRoom,
  fetchAllRoomState,
  subscribeRoomRealtime,
  escapeHtml
} from './supabase-client.js';

const $ = (id) => document.getElementById(id);

let state = {
  roomCode: getRoomCodeFromUrl(),
  lastStageSig: '',
  data: null,
  unsub: null
};

function showToast(msg) {
  const el = $('toast');
  el.textContent = msg;
  el.classList.remove('hidden');
  clearTimeout(showToast._t);
  showToast._t = setTimeout(() => el.classList.add('hidden'), 2800);
}

function getStudentUrl() {
  const base = window.location.origin + window.location.pathname.replace(/teacher(\.html)?$/, '');
  const clean = base.endsWith('/') ? base : base + '/';
  return `${clean}?room=${encodeURIComponent(state.roomCode)}`;
}

async function updateRoom(patch) {
  const { error } = await supabase
    .from('ethica_rooms')
    .update({ ...patch, updated_at: new Date().toISOString() })
    .eq('room_code', state.roomCode);
  if (error) {
    console.error(error);
    showToast('상태 저장 중 오류가 발생했습니다.');
  } else {
    await refreshAll();
  }
}

function renderEffectChips(effects) {
  return METRIC_KEYS.filter((k) => effects[k] && effects[k] !== 0).map((k) => {
    const v = effects[k];
    const cls = v > 0 ? 'chip-pos' : 'chip-neg';
    return `<span class="chip ${cls}">${TEAMS[k].emoji} ${TEAMS[k].metricLabel} ${v > 0 ? '+' + v : v}</span>`;
  }).join('');
}

function renderMetrics(room) {
  const m = room.metrics || INITIAL_METRICS;
  $('t-metrics-grid').innerHTML = METRIC_KEYS.map((key) => {
    const t = TEAMS[key];
    const val = Number(m[key] ?? 50);
    const isDanger = val <= 20;
    return `
      <div class="metric-card ${isDanger ? 'danger' : ''}">
        <div class="metric-head">
          <div class="metric-title">${t.emoji} ${t.metricLabel} <span style="font-size:0.75rem; color:#94a3b8;">(${t.name} 목표)</span></div>
          <div class="metric-val" style="color:${isDanger ? '#fca5a5' : t.color};">${val}</div>
        </div>
        <div class="metric-bar-track">
          <div class="metric-bar-fill" style="width:${Math.max(0, Math.min(100, val))}%; background:${isDanger ? '#ef4444' : t.color};"></div>
        </div>
        ${val <= 0 ? '<div class="danger-tag">🚨 0점 비상! 회복 못 하면 도시 붕괴!</div>' : (isDanger ? '<div class="danger-tag">⚠️ 위험 구간 (20 이하)</div>' : '')}
      </div>
    `;
  }).join('');
}

function renderTeamsStatus(room, players, bids) {
  const teamsState = room.teams || INITIAL_TEAMS_STATE;
  const roundBids = bids.filter((b) => b.round === room.round);

  $('t-teams-grid').innerHTML = TEAM_ORDER.map((tid) => {
    const t = TEAMS[tid];
    const ts = teamsState[tid] || { budget: 100, itemUsed: false };
    const members = players.filter((p) => p.team_id === tid);
    const bid = roundBids.find((b) => b.team_id === tid);

    let bidBadge = '';
    if (room.phase === 'bidding') {
      bidBadge = bid
        ? `<span class="pill pill-live" style="padding:2px 8px; font-size:0.75rem;">✅ 입찰 제출 완료</span>`
        : `<span class="pill" style="padding:2px 8px; font-size:0.75rem; color:#fde68a;">⏳ 고민 중...</span>`;
    } else if (room.phase === 'reveal' && bid) {
      bidBadge = `<span class="pill" style="padding:2px 8px; font-size:0.75rem;">${bid.choice}안 · ${bid.amount}E</span>`;
    }

    return `
      <div class="team-box" style="border-color:${t.border};">
        <div class="team-box-head">
          <strong style="color:${t.color};">${t.emoji} ${t.name} (${members.length})</strong>
          <span class="budget-pill">🪙 ${ts.budget}E</span>
        </div>
        <div style="display:flex; justify-content:space-between; align-items:center; gap:6px; flex-wrap:wrap;">
          <span style="font-size:0.76rem; color:${room.round < 3 ? '#64748b' : (ts.itemUsed ? '#64748b' : '#d8b4fe')};">
            ${room.round < 3 ? '🔒 필살기 (R3 오픈)' : `${t.item.emoji} ${t.item.name} ${ts.itemUsed ? '(사용됨)' : '(보유)'}`}
          </span>
          ${bidBadge}
        </div>
        <div class="member-chips">
          ${members.length ? members.map((m) => `<span class="member-chip">${escapeHtml(m.nickname)}</span>`).join('') : '<span style="font-size:0.74rem; color:#64748b;">접속자 없음</span>'}
        </div>
        <div style="display:flex; gap:6px; margin-top:2px;">
          <button class="btn btn-ghost btn-sm" data-bonus-team="${tid}" data-bonus-amt="5">+5E 보너스</button>
          <button class="btn btn-ghost btn-sm" data-bonus-team="${tid}" data-bonus-amt="10">+10E</button>
        </div>
      </div>
    `;
  }).join('');

  $('t-teams-grid').querySelectorAll('[data-bonus-team]').forEach((btn) => {
    btn.onclick = async () => {
      const tid = btn.dataset.bonusTeam;
      const amt = Number(btn.dataset.bonusAmt);
      const nextTeams = JSON.parse(JSON.stringify(room.teams || INITIAL_TEAMS_STATE));
      nextTeams[tid].budget = (nextTeams[tid].budget || 0) + amt;
      await updateRoom({ teams: nextTeams });
      showToast(`${TEAMS[tid].emoji} ${TEAMS[tid].name}에 +${amt}E 지급!`);
    };
  });
}

function renderManualBackup(room, bids) {
  const manualContainer = $('t-manual-bids');
  if (manualContainer.contains(document.activeElement)) return;
  const roundBids = bids.filter((b) => b.round === room.round);
  const teamsState = room.teams || INITIAL_TEAMS_STATE;

  manualContainer.innerHTML = TEAM_ORDER.map((tid) => {
    const t = TEAMS[tid];
    const b = roundBids.find((x) => x.team_id === tid);
    const ts = teamsState[tid] || { budget: 100, itemUsed: false };
    return `
      <div class="manual-row">
        <div style="font-weight:800; font-size:0.86rem; color:${t.color};">${t.emoji} ${t.name} (잔액 ${ts.budget}E)</div>
        <div style="display:flex; gap:6px; align-items:center; flex-wrap:wrap;">
          <select id="mb-choice-${tid}" class="text-input" style="padding:6px 8px; max-width:74px;">
            <option value="A" ${b?.choice === 'A' ? 'selected' : ''}>A안</option>
            <option value="B" ${b?.choice === 'B' ? 'selected' : ''}>B안</option>
          </select>
          <input id="mb-amt-${tid}" class="text-input" type="number" min="0" max="${ts.budget}" value="${b?.amount ?? 0}" style="padding:6px 8px; max-width:80px;" />
          <label style="font-size:0.78rem; display:flex; align-items:center; gap:4px;">
            <input id="mb-item-${tid}" type="checkbox" ${b?.use_item ? 'checked' : ''} ${ts.itemUsed ? 'disabled' : ''} /> 카드
          </label>
          <button class="btn btn-primary btn-sm" data-save-manual="${tid}">저장</button>
        </div>
      </div>
    `;
  }).join('');

  $('t-manual-bids').querySelectorAll('[data-save-manual]').forEach((btn) => {
    btn.onclick = async () => {
      const tid = btn.dataset.saveManual;
      const choice = $(`mb-choice-${tid}`).value;
      const amount = Math.max(0, parseInt($(`mb-amt-${tid}`).value, 10) || 0);
      const useItem = $(`mb-item-${tid}`).checked;
      const { error } = await supabase.from('ethica_bids').upsert({
        room_code: state.roomCode,
        round: room.round,
        team_id: tid,
        choice,
        amount,
        use_item: useItem,
        submitted_by: '선생님 대리입력',
        updated_at: new Date().toISOString()
      }, { onConflict: 'room_code,round,team_id' });
      if (!error) {
        showToast(`${TEAMS[tid].name} 수동 입찰 저장 완료!`);
        await refreshAll();
      }
    };
  });
}

function configurePrimaryButton(room, bids, quizAnswers) {
  const btn = $('btn-primary-action');
  btn.className = 'btn btn-primary';

  if (room.phase === 'lobby') {
    btn.textContent = '▶ 게임 시작 (1라운드 협상)';
    btn.onclick = () => updateRoom({
      phase: 'discuss',
      round: 1,
      timer_end_at: new Date(Date.now() + 60 * 1000).toISOString()
    });
    return;
  }

  if (room.phase === 'discuss') {
    btn.textContent = '🔒 비밀 입찰 열기 (30초)';
    btn.className = 'btn btn-warning';
    btn.onclick = () => updateRoom({
      phase: 'bidding',
      timer_end_at: new Date(Date.now() + 30 * 1000).toISOString()
    });
    return;
  }

  if (room.phase === 'bidding') {
    btn.textContent = '🎲 입찰 결과 공개 & 자동 판정!';
    btn.className = 'btn btn-success';
    btn.onclick = async () => {
      const roundBids = bids.filter((b) => b.round === room.round);
      const outcome = resolveRoundOutcome(room, roundBids);
      await updateRoom({
        phase: 'reveal',
        timer_end_at: null,
        ...outcome
      });
      showToast(`ROUND ${room.round} 판정 완료! ${outcome.last_result.winningLabel} 통과!`);
    };
    return;
  }

  if (room.phase === 'reveal') {
    if (room.round === 2) {
      btn.textContent = '⚡ 중간 O/X 예산 퀴즈 시작!';
      btn.className = 'btn btn-warning';
      btn.onclick = () => updateRoom({
        phase: 'quiz',
        quiz_index: 0,
        quiz_revealed: false,
        timer_end_at: new Date(Date.now() + 25 * 1000).toISOString()
      });
    } else if (room.round < 5) {
      const nextR = room.round + 1;
      btn.textContent = `▶ 다음 라운드 (R${nextR} 협상)`;
      btn.onclick = () => updateRoom({
        phase: 'discuss',
        round: nextR,
        timer_end_at: new Date(Date.now() + 60 * 1000).toISOString()
      });
    } else {
      btn.textContent = '🏁 최종 도시 엔딩 & 우승 발표!';
      btn.className = 'btn btn-success';
      btn.onclick = () => updateRoom({ phase: 'finished', timer_end_at: null });
    }
    return;
  }

  if (room.phase === 'quiz') {
    const q = QUIZ_QUESTIONS[room.quiz_index] || QUIZ_QUESTIONS[0];
    if (!room.quiz_revealed) {
      btn.textContent = '💡 정답 공개 & +10E 자동 지급';
      btn.className = 'btn btn-success';
      btn.onclick = async () => {
        const qAns = quizAnswers.filter((a) => a.quiz_index === q.index);
        const nextTeams = JSON.parse(JSON.stringify(room.teams || INITIAL_TEAMS_STATE));
        const rewarded = [];

        for (const tid of TEAM_ORDER) {
          const teamResponses = qAns.filter((a) => a.team_id === tid);
          if (teamResponses.length > 0) {
            const correctCount = teamResponses.filter((a) => a.answer === q.answer).length;
            if (correctCount * 2 >= teamResponses.length) {
              nextTeams[tid].budget = (nextTeams[tid].budget || 0) + 10;
              rewarded.push(`${TEAMS[tid].emoji}${TEAMS[tid].name}`);
            }
          }
        }

        await updateRoom({
          quiz_revealed: true,
          timer_end_at: null,
          teams: nextTeams
        });
        showToast(rewarded.length ? `+10E 지급: ${rewarded.join(', ')}` : '이번 문제 보너스 팀이 없어요!');
      };
    } else if (room.quiz_index < QUIZ_QUESTIONS.length - 1) {
      btn.textContent = `▶ 다음 O/X 문제 (${room.quiz_index + 2}/${QUIZ_QUESTIONS.length})`;
      btn.onclick = () => updateRoom({
        quiz_index: room.quiz_index + 1,
        quiz_revealed: false,
        timer_end_at: new Date(Date.now() + 25 * 1000).toISOString()
      });
    } else {
      btn.textContent = '▶ 본게임 복귀 (3라운드 협상)';
      btn.onclick = () => updateRoom({
        phase: 'discuss',
        round: 3,
        timer_end_at: new Date(Date.now() + 60 * 1000).toISOString()
      });
    }
    return;
  }

  if (room.phase === 'finished') {
    btn.textContent = '🔄 새 게임 다시 시작';
    btn.onclick = resetRoom;
  }
}

function renderStage(room, players, bids, quizAnswers, reflections) {
  const stage = $('t-stage');
  const guide = PHASE_GUIDE[room.phase] || PHASE_GUIDE.lobby;
  $('t-phase-badge').textContent = room.phase === 'lobby' || room.phase === 'quiz' || room.phase === 'finished'
    ? guide.badge
    : `R${room.round} · ${guide.badge}`;
  $('t-guide-text').textContent = guide.teacherTip;

  if (room.phase === 'lobby') {
    const url = getStudentUrl();
    const qrSrc = `https://api.qrserver.com/v1/create-qr-code/?size=220x220&data=${encodeURIComponent(url)}`;
    stage.innerHTML = `
      <div style="display:grid; grid-template-columns: 1fr 220px; gap:18px; align-items:center;">
        <div>
          <span class="unit-tag">2학기 현대사회와 윤리 총복습</span>
          <h2 class="round-title" style="margin-top:8px; font-size:1.6rem;">🏙️ 에티카 시티에 오신 것을 환영합니다!</h2>
          <p class="round-story">학생들이 <strong>이름만 입력하면 접속 순서대로 4팀 자동 배정</strong>됩니다! (현재 <strong>${players.length}명</strong> 접속 중)</p>
          <div class="rules-list">
            <div class="rule-row"><div class="rule-num">1</div><div><strong>우리 팀 지표 1등 만들기!</strong> (하나라도 0점 되면 도시 붕괴 = 전원 탈락)</div></div>
            <div class="rule-row"><div class="rule-num">2</div><div><strong>코인으로 A/B 밀기!</strong> 합계가 큰 쪽 통과 (예: A 30E vs B 15E → A 통과 · 0E 패스 가능)</div></div>
            <div class="rule-row"><div class="rule-num">3</div><div><strong>1~2라운드는 연습 겸 순수 입찰!</strong> 3라운드부터 팀 필살기 카드 1장이 열립니다.</div></div>
          </div>
        </div>
        <div style="text-align:center; background:rgba(255,255,255,0.04); padding:14px; border-radius:14px; border:1px solid var(--border);">
          <img src="${qrSrc}" alt="QR" style="width:180px; height:180px; border-radius:10px; background:#fff; padding:6px;" />
          <div style="font-size:0.78rem; color:#a5b4fc; margin-top:8px; font-weight:700;">방 코드: ${state.roomCode}</div>
        </div>
      </div>
    `;
    return;
  }

  if (room.phase === 'discuss' || room.phase === 'bidding') {
    const rd = getRoundData(room.round);
    const incoming = getIncomingButterflyForRound(room.round, room.active_effects || {});
    const submittedCount = bids.filter((b) => b.round === room.round).length;

    stage.innerHTML = `
      <div class="round-meta">
        <span class="unit-tag">ROUND ${rd.round} / 5 · ${rd.unit}</span>
        ${room.phase === 'bidding' ? `<span class="pill pill-live">비밀 입찰 접수: ${submittedCount} / 4팀</span>` : `<span class="pill">협상 &amp; 블러핑 타임</span>`}
      </div>
      <h2 class="round-title" style="font-size:1.55rem;">${rd.title}</h2>
      <p class="round-story" style="font-size:1.02rem;">${rd.story}</p>

      ${incoming.alerts.length ? `<div class="butterfly-box">${incoming.alerts.map((a) => `<div>${a}</div>`).join('')}</div>` : ''}

      <div class="reminder-strip">🗣️ <strong>학생들에게 한 번 더 안내:</strong> ${rd.teacherReminder}</div>

      <div class="options-grid">
        <div class="option-card opt-a">
          <div class="opt-label" style="color:#fdba74; font-size:1.12rem;">${rd.optionA.label}</div>
          <div class="opt-tagline">${rd.optionA.tagline}</div>
          <div class="opt-speech">${rd.optionA.speech}</div>
          <div class="opt-thinkers">📚 ${rd.optionA.thinkers}</div>
          <div class="effect-chips">${renderEffectChips(rd.optionA.effects)}</div>
        </div>
        <div class="option-card opt-b">
          <div class="opt-label" style="color:#67e8f9; font-size:1.12rem;">${rd.optionB.label}</div>
          <div class="opt-tagline">${rd.optionB.tagline}</div>
          <div class="opt-speech">${rd.optionB.speech}</div>
          <div class="opt-thinkers">📚 ${rd.optionB.thinkers}</div>
          <div class="effect-chips">${renderEffectChips(rd.optionB.effects)}</div>
        </div>
      </div>
    `;
    return;
  }

  if (room.phase === 'reveal') {
    const res = room.last_result;
    if (!res) return;
    const sum = Math.max(1, res.totalA + res.totalB);
    const pctA = Math.round((res.totalA / sum) * 100);
    const pctB = 100 - pctA;

    stage.innerHTML = `
      <div class="unit-tag">ROUND ${res.round} 판정 결과</div>
      <h2 class="round-title" style="margin-top:8px; font-size:1.6rem;">🏆 ${res.winningLabel} 통과!</h2>
      <div style="font-size:0.94rem; color:#a5b4fc; font-weight:700; margin-bottom:10px;">📚 연결 사상가: ${res.winningThinkers}</div>

      ${res.tieBreakNote ? `<div class="butterfly-box">${res.tieBreakNote}</div>` : ''}
      ${res.triggeredItems?.length ? `<div class="butterfly-box" style="border-color:#c084fc; background:rgba(168,85,247,0.16); color:#f3e8ff;">${res.triggeredItems.map((i) => `<div>${i}</div>`).join('')}</div>` : ''}

      <div class="battle-bar-wrap">
        <div class="battle-bar-labels">
          <span style="color:#fdba74;">A안 총 ${res.totalA}E ${res.bonusA ? `(나비효과 +${res.bonusA})` : ''}</span>
          <span style="color:#67e8f9;">B안 총 ${res.totalB}E ${res.bonusB ? `(나비효과 +${res.bonusB})` : ''}</span>
        </div>
        <div class="battle-bar">
          <div class="battle-bar-a" style="width:${pctA}%;"></div>
          <div class="battle-bar-b" style="width:${pctB}%;"></div>
        </div>
      </div>

      <div class="teams-status-grid" style="margin-top:12px;">
        ${(res.bids || []).map((b) => {
          const t = TEAMS[b.team_id];
          return `
            <div class="team-box">
              <strong style="color:${t.color};">${t.emoji} ${t.name}</strong>
              <div style="font-size:1rem; font-weight:800;">${b.choice}안 · ${b.rawAmount}E</div>
              <div style="font-size:0.78rem; color:#94a3b8;">유효 ${b.effectiveAmount}E ${b.useItem ? `· ${t.item.emoji}발동!` : ''}</div>
            </div>
          `;
        }).join('')}
      </div>

      <div style="margin-top:12px;">
        <div class="effect-chips">${renderEffectChips(res.metricDeltas || {})}</div>
      </div>

      <div class="butterfly-box" style="margin-top:12px; margin-bottom:0;">
        <strong>🦋 다음 라운드 나비효과 예고:</strong> ${res.nextButterflyPreview}
      </div>

      <div class="review-box">
        <div style="font-size:0.86rem; font-weight:800; color:#c7d2fe; margin-bottom:4px;">📚 선생님 1줄 핵심 복습</div>
        <div style="font-size:1rem;">${res.reviewSummary}</div>
      </div>
    `;
    return;
  }

  if (room.phase === 'quiz') {
    const q = QUIZ_QUESTIONS[room.quiz_index] || QUIZ_QUESTIONS[0];
    const qAns = quizAnswers.filter((a) => a.quiz_index === q.index);

    const teamProgress = TEAM_ORDER.map((tid) => {
      const t = TEAMS[tid];
      const list = qAns.filter((a) => a.team_id === tid);
      const correct = list.filter((a) => a.answer === q.answer).length;
      const passed = list.length > 0 && correct * 2 >= list.length;
      return `
        <div class="team-box">
          <strong style="color:${t.color};">${t.emoji} ${t.name}</strong>
          <div style="font-size:0.88rem;">응답: ${list.length}명</div>
          ${room.quiz_revealed ? `<div style="font-size:0.86rem; font-weight:800; color:${passed ? '#6ee7b7' : '#fca5a5'};">${passed ? '🎉 과반 정답 (+10E!)' : `정답 ${correct}/${list.length}명`}</div>` : '<div style="font-size:0.8rem; color:#94a3b8;">응답 대기 중...</div>'}
        </div>
      `;
    }).join('');

    stage.innerHTML = `
      <div class="unit-tag">⚡ 긴급 예산 지원 O/X 퀴즈 (${q.index + 1} / ${QUIZ_QUESTIONS.length}) · ${q.unit}</div>
      <h2 class="round-title" style="margin-top:12px; font-size:1.55rem; line-height:1.45;">Q${q.index + 1}. ${q.question}</h2>
      <p class="round-story">팀 내 응답자의 과반수(50% 이상)가 정답이면 해당 팀에 <strong>+10 코인</strong>이 즉시 지급됩니다!</p>
      <div class="teams-status-grid">${teamProgress}</div>
      ${room.quiz_revealed ? `
        <div class="review-box" style="margin-top:14px;">
          <div style="font-size:1.2rem; font-weight:900; color:#fde68a; margin-bottom:6px;">정답: ${q.answer === 'O' ? '⭕ O (맞다)' : '❌ X (틀리다)'}</div>
          <div style="font-size:1rem;">${q.explanation}</div>
        </div>
      ` : ''}
    `;
    return;
  }

  if (room.phase === 'finished') {
    const ending = computeFinalEnding(room.metrics);
    stage.innerHTML = `
      <div class="unit-tag">${ending.survived ? '🎉 최종 도시 생존 성공!' : '💥 도시 붕괴 엔딩'}</div>
      <h2 class="round-title" style="margin-top:8px; font-size:1.8rem;">${ending.cityTitle}</h2>
      <p style="font-size:1.08rem; font-weight:800; color:${ending.survived ? '#6ee7b7' : '#fca5a5'}; margin-bottom:8px;">${ending.citySubtitle}</p>
      <p class="round-story">${ending.summary}</p>

      ${ending.survived ? `
        <div style="padding:14px 16px; border-radius:14px; background:rgba(16,185,129,0.18); border:1px solid #10b981; font-size:1.05rem; font-weight:800; margin-bottom:14px;">
          🏆 최종 우승 팀: ${ending.winnerTeams.map((k) => `${TEAMS[k].emoji} ${TEAMS[k].name} (${room.metrics[k]}점)`).join(' · ')}
        </div>
      ` : ''}

      <div style="margin-top:14px;">
        <h3 style="font-size:1rem; margin-bottom:6px;">💛 학생들의 2학기 종강 한 줄 방명록 (${reflections.length}개)</h3>
        <div class="reflection-wall">
          ${reflections.length ? reflections.map((r) => {
            const t = TEAMS[r.team_id];
            return `
              <div class="reflection-item">
                <div style="font-size:0.78rem; font-weight:800; color:${t?.color || '#a5b4fc'}; margin-bottom:4px;">
                  ${t?.emoji || ''} ${escapeHtml(r.sender_name)} (${t?.name || ''})
                </div>
                <div>${escapeHtml(r.content)}</div>
              </div>
            `;
          }).join('') : '<div style="color:#94a3b8; font-size:0.9rem;">학생들이 방명록을 작성하면 여기에 실시간으로 뜹니다!</div>'}
        </div>
      </div>
    `;
  }
}

function renderChat(messages) {
  const globalMsgs = (messages || []).filter((m) => m.channel === 'global');
  const box = $('t-chat-messages');
  const shouldScroll = box.scrollHeight - box.scrollTop - box.clientHeight < 90;

  if (!globalMsgs.length) {
    box.innerHTML = `<div style="text-align:center; color:#64748b; font-size:0.84rem; margin-top:40px;">아직 광장 채팅이 없습니다.</div>`;
  } else {
    box.innerHTML = globalMsgs.map((m) => {
      const isTeacher = m.team_id === 'teacher';
      const t = TEAMS[m.team_id];
      const badge = isTeacher ? '🎓 선생님' : `${t?.emoji || ''} ${t?.name || ''}`;
      const color = isTeacher ? '#a5b4fc' : (t?.color || '#e2e8f0');
      return `
        <div class="chat-msg ${isTeacher ? 'from-teacher' : ''}">
          <div class="chat-msg-head">
            <span style="color:${color};">${badge}</span>
            <span>${escapeHtml(m.sender_name)}</span>
          </div>
          <div>${escapeHtml(m.content)}</div>
        </div>
      `;
    }).join('');
  }
  if (shouldScroll) box.scrollTop = box.scrollHeight;
}

function updateTimerDisplay() {
  const endStr = state.data?.room?.timer_end_at;
  const chip = $('t-timer-chip');
  if (!endStr) {
    chip.classList.add('hidden');
    return;
  }
  const remain = Math.max(0, Math.ceil((new Date(endStr).getTime() - Date.now()) / 1000));
  chip.classList.remove('hidden');
  if (remain <= 0) {
    chip.classList.add('urgent');
    chip.textContent = '⏱ 시간 종료!';
    return;
  }
  const mm = String(Math.floor(remain / 60)).padStart(2, '0');
  const ss = String(remain % 60).padStart(2, '0');
  chip.classList.toggle('urgent', remain <= 10);
  chip.textContent = `⏱ ${mm}:${ss}`;
}

async function resetRoom() {
  if (!confirm('정말 방을 초기화하고 새 게임을 시작할까요? (접속 인원·입찰·채팅·퀴즈·소감이 모두 초기화됩니다)')) return;
  await Promise.all([
    supabase.from('ethica_players').delete().eq('room_code', state.roomCode),
    supabase.from('ethica_bids').delete().eq('room_code', state.roomCode),
    supabase.from('ethica_messages').delete().eq('room_code', state.roomCode),
    supabase.from('ethica_quiz_answers').delete().eq('room_code', state.roomCode),
    supabase.from('ethica_reflections').delete().eq('room_code', state.roomCode)
  ]);
  await updateRoom({
    phase: 'lobby',
    round: 1,
    quiz_index: 0,
    quiz_revealed: false,
    timer_end_at: null,
    metrics: INITIAL_METRICS,
    teams: INITIAL_TEAMS_STATE,
    history: [],
    active_effects: {},
    last_result: null
  });
  showToast('새 게임으로 깔끔하게 초기화했습니다!');
}

async function refreshAll() {
  try {
    const data = await fetchAllRoomState(state.roomCode);
    if (!data.room) {
      await ensureRoom(state.roomCode);
      return refreshAll();
    }
    state.data = data;
    renderMetrics(data.room);
    renderTeamsStatus(data.room, data.players, data.bids);
    renderManualBackup(data.room, data.bids);
    configurePrimaryButton(data.room, data.bids, data.quizAnswers);

    const stageSig = JSON.stringify({
      phase: data.room.phase,
      round: data.room.round,
      quiz_index: data.room.quiz_index,
      quiz_revealed: data.room.quiz_revealed,
      metrics: data.room.metrics,
      last_result: data.room.last_result?.round + ':' + data.room.last_result?.winner,
      players: data.room.phase === 'lobby' ? data.players.length : 0,
      bidsCount: data.bids.filter((b) => b.round === data.room.round).length,
      quizCount: data.quizAnswers.filter((a) => a.quiz_index === data.room.quiz_index).length,
      reflCount: data.reflections.length
    });
    if (stageSig !== state.lastStageSig) {
      state.lastStageSig = stageSig;
      renderStage(data.room, data.players, data.bids, data.quizAnswers, data.reflections);
    }

    renderChat(data.messages);
    updateTimerDisplay();
  } catch (err) {
    console.error('Teacher sync error:', err);
  }
}

function bindEvents() {
  $('teacher-room-code').textContent = state.roomCode;

  const copyUrl = async () => {
    const url = getStudentUrl();
    try {
      await navigator.clipboard.writeText(url);
      showToast('학생 입장 링크가 복사되었습니다!');
    } catch {
      prompt('아래 학생 입장 링크를 복사하세요:', url);
    }
  };
  $('btn-copy-link').onclick = copyUrl;
  $('btn-qr-copy').onclick = copyUrl;

  $('btn-show-qr').onclick = () => {
    const url = getStudentUrl();
    $('qr-image').src = `https://api.qrserver.com/v1/create-qr-code/?size=240x240&data=${encodeURIComponent(url)}`;
    $('qr-url-text').textContent = url;
    $('qr-modal').classList.remove('hidden');
  };
  $('btn-close-qr').onclick = () => $('qr-modal').classList.add('hidden');
  $('qr-modal').onclick = (e) => { if (e.target === $('qr-modal')) $('qr-modal').classList.add('hidden'); };

  $('btn-show-rules').onclick = () => $('t-rules-modal').classList.remove('hidden');
  $('btn-t-close-rules').onclick = () => $('t-rules-modal').classList.add('hidden');
  $('t-rules-modal').onclick = (e) => { if (e.target === $('t-rules-modal')) $('t-rules-modal').classList.add('hidden'); };

  $('btn-timer-60').onclick = () => updateRoom({ timer_end_at: new Date(Date.now() + 60 * 1000).toISOString() });
  $('btn-timer-30').onclick = () => updateRoom({ timer_end_at: new Date(Date.now() + 30 * 1000).toISOString() });
  $('btn-timer-stop').onclick = () => updateRoom({ timer_end_at: null });
  $('btn-reset-room').onclick = resetRoom;

  document.querySelectorAll('[data-jump]').forEach((btn) => {
    btn.onclick = () => {
      const target = btn.dataset.jump;
      if (target === 'quiz') {
        updateRoom({ phase: 'quiz', quiz_index: 0, quiz_revealed: false, timer_end_at: null });
      } else {
        updateRoom({ phase: 'discuss', round: Number(target), timer_end_at: null });
      }
    };
  });

  $('t-chat-form').onsubmit = async (e) => {
    e.preventDefault();
    const input = $('t-chat-input');
    const content = input.value.trim();
    if (!content) return;
    input.value = '';
    await supabase.from('ethica_messages').insert({
      room_code: state.roomCode,
      channel: 'global',
      sender_name: '선생님',
      team_id: 'teacher',
      content
    });
    await refreshAll();
  };
}

async function init() {
  bindEvents();
  await ensureRoom(state.roomCode);
  await refreshAll();
  state.unsub = subscribeRoomRealtime(state.roomCode, refreshAll);
  setInterval(updateTimerDisplay, 500);
}

init();
