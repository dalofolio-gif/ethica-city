import {
  TEAM_ORDER,
  TEAMS,
  METRIC_KEYS,
  PHASE_GUIDE,
  QUIZ_QUESTIONS,
  getRoundData,
  getIncomingButterflyForRound,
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

const STORAGE_KEY = 'ethica_city_student_v2';

let state = {
  roomCode: getRoomCodeFromUrl(),
  clientId: '',
  nickname: '',
  teamId: '',
  joined: false,
  chatTab: 'team', // Start on team private chat so 2-3 teammates immediately connect!
  draftChoice: 'A',
  draftAmount: 10,
  draftUseItem: false,
  draftRoundSynced: 0,
  draftReflection: '',
  lastStageSignature: '',
  data: null,
  unsub: null
};

const $ = (id) => document.getElementById(id);

function showToast(msg) {
  const el = $('toast');
  el.textContent = msg;
  el.classList.remove('hidden');
  clearTimeout(showToast._t);
  showToast._t = setTimeout(() => el.classList.add('hidden'), 2600);
}

function loadIdentity() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}');
    state.clientId = saved.clientId || `stu_${Math.random().toString(36).slice(2, 10)}${Date.now().toString(36)}`;
    state.nickname = saved.nickname || '';
    state.teamId = saved.teamId || '';
    saveIdentity();
  } catch {
    state.clientId = `stu_${Math.random().toString(36).slice(2, 10)}`;
  }
}

function saveIdentity() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify({
    clientId: state.clientId,
    nickname: state.nickname,
    teamId: state.teamId
  }));
}

function renderJoinCounts() {
  const players = state.data?.players || [];
  const counts = { nature: 0, freedom: 0, justice: 0, future: 0 };
  players.forEach((p) => { if (counts[p.team_id] !== undefined) counts[p.team_id]++; });

  const container = $('join-live-counts');
  if (!container) return;
  container.innerHTML = TEAM_ORDER.map((tid) => {
    const t = TEAMS[tid];
    return `<span class="pill" style="border-color:${t.border}; font-size:0.8rem;">${t.emoji} ${t.name} ${counts[tid]}명</span>`;
  }).join('');
}

async function joinGame() {
  const nickname = $('input-nickname').value.trim();
  $('join-error').textContent = '';

  if (!nickname) {
    $('join-error').textContent = '이름을 입력해 주세요!';
    return;
  }

  $('btn-join').disabled = true;
  $('btn-join').textContent = '팀 자동 배정 중...';

  try {
    await ensureRoom(state.roomCode);

    // Fetch latest players to assign team cleanly in join order (생태 → 자유 → 정의 → 미래)
    const { data: currentPlayers, error: pErr } = await supabase
      .from('ethica_players')
      .select('client_id, team_id')
      .eq('room_code', state.roomCode);
    if (pErr) throw pErr;

    const existing = (currentPlayers || []).find((p) => p.client_id === state.clientId);
    let assignedTeam = existing?.team_id;

    if (!assignedTeam || !TEAMS[assignedTeam]) {
      const counts = { nature: 0, freedom: 0, justice: 0, future: 0 };
      (currentPlayers || []).forEach((p) => {
        if (counts[p.team_id] !== undefined) counts[p.team_id]++;
      });
      // Pick first team in TEAM_ORDER with the fewest members (exact round-robin by arrival order!)
      const minCount = Math.min(...TEAM_ORDER.map((tid) => counts[tid]));
      assignedTeam = TEAM_ORDER.find((tid) => counts[tid] === minCount) || 'nature';
    }

    state.nickname = nickname;
    state.teamId = assignedTeam;
    saveIdentity();

    const { error } = await supabase.from('ethica_players').upsert({
      room_code: state.roomCode,
      client_id: state.clientId,
      nickname,
      team_id: assignedTeam,
      last_seen: new Date().toISOString()
    }, { onConflict: 'room_code,client_id' });

    if (error) throw error;

    state.joined = true;
    state.lastStageSignature = '';
    $('join-view').classList.add('hidden');
    $('game-view').classList.remove('hidden');

    // Update chat hint for assigned team
    $('chat-hint').textContent = `🔒 ${TEAMS[assignedTeam].emoji} ${TEAMS[assignedTeam].name} 팀원만 보는 비밀 채팅방입니다! 여기서 대표와 금액을 상의하세요.`;

    if (state.unsub) state.unsub();
    await refreshAll();
    state.unsub = subscribeRoomRealtime(state.roomCode, refreshAll);
    showToast(`자동 배정 완료! 당신은 ${TEAMS[assignedTeam].emoji} ${TEAMS[assignedTeam].name}입니다!`);
  } catch (err) {
    console.error(err);
    $('join-error').textContent = '입장 중 오류가 발생했습니다. 잠시 후 다시 눌러주세요.';
  } finally {
    $('btn-join').disabled = false;
    $('btn-join').textContent = '🚀 바로 입장하기 (순서대로 자동 팀 배정)';
  }
}

function renderMetrics(room) {
  const m = room.metrics || { nature: 50, freedom: 50, justice: 50, future: 50 };
  $('metrics-grid').innerHTML = METRIC_KEYS.map((key) => {
    const t = TEAMS[key];
    const val = Number(m[key] ?? 50);
    const isMyGoal = key === state.teamId;
    const isDanger = val <= 20;
    return `
      <div class="metric-card ${isMyGoal ? 'my-goal' : ''} ${isDanger ? 'danger' : ''}" style="--goal-color:${t.color};">
        <div class="metric-head">
          <div class="metric-title">
            <span>${t.emoji} ${t.metricLabel}</span>
            ${isMyGoal ? '<span class="goal-tag">★ 목표</span>' : ''}
          </div>
          <div class="metric-val" style="color:${isDanger ? '#fca5a5' : t.color};">${val}</div>
        </div>
        <div class="metric-bar-track">
          <div class="metric-bar-fill" style="width:${Math.max(0, Math.min(100, val))}%; background:${isDanger ? '#ef4444' : t.color};"></div>
        </div>
        ${val <= 0 ? '<div class="danger-tag">🚨 0점 위기! 회복 못 하면 다 같이 탈락!</div>' : (isDanger ? '<div class="danger-tag">⚠️ 위험! 0점 되면 전원 탈락</div>' : '')}
      </div>
    `;
  }).join('');
}

function renderEffectChips(effects) {
  return METRIC_KEYS.filter((k) => effects[k] && effects[k] !== 0).map((k) => {
    const v = effects[k];
    const cls = v > 0 ? 'chip-pos' : 'chip-neg';
    return `<span class="chip ${cls}">${TEAMS[k].emoji} ${TEAMS[k].metricLabel} ${v > 0 ? '+' + v : v}</span>`;
  }).join('');
}

function renderStage(room, players, bids, quizAnswers, reflections) {
  const stage = $('stage-container');
  const myTeam = TEAMS[state.teamId];
  const teamState = room.teams?.[state.teamId] || { budget: 100, itemUsed: false };

  $('student-identity').textContent = `${state.nickname} · ${myTeam.emoji} ${myTeam.name} (방 ${state.roomCode})`;
  $('my-budget-pill').textContent = `🪙 우리 팀 예산: ${teamState.budget} E`;
  $('modal-my-card-info').innerHTML = `
    <strong>🎁 3라운드 오픈 · 우리 팀 필살기(1회):</strong> ${myTeam.item.emoji} <strong>${myTeam.item.name} (${myTeam.item.thinker})</strong><br/>
    ${myTeam.item.shortDesc}
  `;

  const guide = PHASE_GUIDE[room.phase] || PHASE_GUIDE.lobby;
  $('phase-badge').textContent = room.phase === 'lobby' || room.phase === 'quiz' || room.phase === 'finished'
    ? guide.badge
    : `R${room.round} · ${guide.badge}`;
  $('guide-text').textContent = guide.studentTip;

  if (room.phase === 'lobby') {
    const myMembers = players.filter((p) => p.team_id === state.teamId);
    const countsHtml = TEAM_ORDER.map((tid) => {
      const t = TEAMS[tid];
      const members = players.filter((p) => p.team_id === tid);
      return `
        <div class="team-box" style="border-color:${tid === state.teamId ? t.color : 'var(--border)'};">
          <div class="team-box-head">
            <strong>${t.emoji} ${t.name}</strong>
            <span class="pill" style="padding:2px 8px; font-size:0.75rem;">${members.length}명</span>
          </div>
          <div class="member-chips">
            ${members.length ? members.map((m) => `<span class="member-chip">${escapeHtml(m.nickname)}</span>`).join('') : '<span style="font-size:0.76rem; color:#64748b;">대기 중...</span>'}
          </div>
        </div>
      `;
    }).join('');

    stage.innerHTML = `
      <div class="unit-tag">자동 팀 배정 완료!</div>
      <h2 class="round-title" style="margin-top:8px;">당신은 ${myTeam.emoji} ${myTeam.name}입니다!</h2>
      <div style="padding:14px; border-radius:12px; background:${myTeam.bgSoft}; border:1.5px solid ${myTeam.border}; margin-bottom:14px;">
        <div style="font-weight:800; font-size:1rem; margin-bottom:4px;">🎯 우리 팀이 이기는 법 (딱 2가지!)</div>
        <div style="font-size:0.94rem;">1️⃣ 5라운드 끝날 때 <strong>${myTeam.emoji} ${myTeam.metricLabel}</strong> 점수를 1등으로 만들기!</div>
        <div style="font-size:0.9rem; color:#fde68a; margin-top:4px;">2️⃣ 단, 4개 지표 중 <strong>하나라도 0점</strong>이 되면 도시 붕괴 = <strong>전원 탈락!</strong></div>
      </div>
      <div class="example-box" style="margin-bottom:14px;">
        💬 지금 오른쪽 <strong>[🔒 우리 팀 작전실]</strong>에서 팀원(${myMembers.map((m) => escapeHtml(m.nickname)).join(', ')})과 인사하고, <strong>입찰 버튼 누를 대표 1명</strong>을 미리 정해두세요!
      </div>
      <div class="teams-status-grid" style="grid-template-columns: repeat(2, 1fr);">${countsHtml}</div>
    `;
    return;
  }

  if (room.phase === 'discuss' || room.phase === 'bidding') {
    const rd = getRoundData(room.round);
    const incoming = getIncomingButterflyForRound(room.round, room.active_effects || {});
    const existingBid = bids.find((b) => b.round === room.round && b.team_id === state.teamId);
    const itemUnlocked = room.round >= 3;

    if (state.draftRoundSynced !== room.round) {
      state.draftRoundSynced = room.round;
      if (existingBid) {
        state.draftChoice = existingBid.choice;
        state.draftAmount = Math.min(existingBid.amount, teamState.budget);
        state.draftUseItem = itemUnlocked && existingBid.use_item && !teamState.itemUsed;
      } else {
        state.draftChoice = 'A';
        state.draftAmount = Math.min(20, teamState.budget);
        state.draftUseItem = false;
      }
    }

    const isBidding = room.phase === 'bidding';
    const maxBudget = Math.max(0, teamState.budget);
    const currentAmount = Math.min(state.draftAmount, maxBudget);

    stage.innerHTML = `
      <div class="round-meta">
        <span class="unit-tag">ROUND ${rd.round} / 5 · ${rd.unit}</span>
        <span style="font-size:0.84rem; color:#94a3b8;">우리 팀 예산: <strong style="color:#fde68a;">${maxBudget}E</strong></span>
      </div>
      <h2 class="round-title">${rd.title}</h2>
      <p class="round-story">${rd.story}</p>

      ${incoming.alerts.length ? `<div class="butterfly-box">${incoming.alerts.map((a) => `<div>${a}</div>`).join('')}</div>` : ''}

      <div class="reminder-strip">💡 <strong>이번 판 팁:</strong> ${rd.teacherReminder}</div>

      <div class="options-grid">
        <button type="button" class="option-card opt-a ${isBidding ? 'selectable' : ''} ${isBidding && state.draftChoice === 'A' ? 'selected-a' : ''}" data-choose="A" ${isBidding ? '' : 'disabled'}>
          <div class="opt-label" style="color:#fdba74;">${rd.optionA.label}</div>
          <div class="opt-tagline">${rd.optionA.tagline}</div>
          <div class="opt-speech">${rd.optionA.speech}</div>
          <div class="opt-thinkers">📚 ${rd.optionA.thinkers}</div>
          <div class="effect-chips">${renderEffectChips(rd.optionA.effects)}</div>
        </button>

        <button type="button" class="option-card opt-b ${isBidding ? 'selectable' : ''} ${isBidding && state.draftChoice === 'B' ? 'selected-b' : ''}" data-choose="B" ${isBidding ? '' : 'disabled'}>
          <div class="opt-label" style="color:#67e8f9;">${rd.optionB.label}</div>
          <div class="opt-tagline">${rd.optionB.tagline}</div>
          <div class="opt-speech">${rd.optionB.speech}</div>
          <div class="opt-thinkers">📚 ${rd.optionB.thinkers}</div>
          <div class="effect-chips">${renderEffectChips(rd.optionB.effects)}</div>
        </button>
      </div>

      ${isBidding ? `
        <div class="bid-panel">
          <div class="example-box">
            <strong>💡 1초 이해 예시:</strong> 모든 팀이 건 코인을 합쳐 <strong>더 큰 쪽이 통과!</strong><br/>
            (예: A안 총 30E vs B안 총 15E → A안 통과! · 안 중요하면 <strong>0E 패스</strong>로 코인 아끼기)
          </div>

          <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:6px;">
            <strong style="font-size:0.96rem;">🔒 우리 팀 비밀 입찰 (${state.draftChoice}안 선택 중)</strong>
            <span style="font-size:0.8rem; color:#94a3b8;">팀 작전실에서 상의 후 대표 1명이 제출!</span>
          </div>

          ${existingBid ? `
            <div class="bid-current-status">
              ✅ 현재 제출됨: <strong>${existingBid.choice}안에 ${existingBid.amount}E</strong>
              ${itemUnlocked && existingBid.use_item ? ` + ${myTeam.item.emoji}${myTeam.item.name}` : ''}
              (${escapeHtml(existingBid.submitted_by || '팀원')} 입력 · 마감 전 수정 가능)
            </div>
          ` : `
            <div style="font-size:0.84rem; color:#fde68a;">⏳ 아직 우리 팀 입찰이 제출되지 않았습니다!</div>
          `}

          <div class="bid-amount-row">
            <input id="bid-slider" class="bid-slider" type="range" min="0" max="${maxBudget}" value="${currentAmount}" />
            <input id="bid-number" class="bid-number" type="number" min="0" max="${maxBudget}" value="${currentAmount}" />
            <span style="font-weight:800; color:#fde68a;">E</span>
          </div>

          <div class="preset-row">
            <button type="button" class="btn btn-ghost btn-sm" data-preset="0">0E 패스</button>
            <button type="button" class="btn btn-ghost btn-sm" data-preset="10">10E</button>
            <button type="button" class="btn btn-ghost btn-sm" data-preset="20">20E</button>
            <button type="button" class="btn btn-ghost btn-sm" data-preset="30">30E</button>
            <button type="button" class="btn btn-warning btn-sm" data-preset="${maxBudget}">🔥 올인 (${maxBudget}E)</button>
          </div>

          ${itemUnlocked ? `
            <button type="button" id="btn-toggle-item" class="item-toggle ${state.draftUseItem ? 'active' : ''}" ${teamState.itemUsed ? 'disabled' : ''}>
              <div>
                <div style="font-weight:800; font-size:0.9rem;">
                  🎁 필살기: ${myTeam.item.emoji} ${myTeam.item.name} (${myTeam.item.thinker})
                  ${teamState.itemUsed ? '<span style="color:#94a3b8;">[사용 완료]</span>' : ''}
                </div>
                <div style="font-size:0.8rem; color:#cbd5e1;">${myTeam.item.shortDesc}</div>
              </div>
              <span class="pill">${teamState.itemUsed ? '소진' : (state.draftUseItem ? '사용함 ✓' : '미사용')}</span>
            </button>
          ` : ''}

          <button type="button" id="btn-submit-bid" class="btn btn-primary btn-lg" style="width:100%;">
            🔒 ${state.draftChoice}안에 ${currentAmount}E 비밀 제출하기
          </button>
        </div>
      ` : `
        <div class="example-box" style="margin-top:14px;">
          💬 <strong>지금은 60초 작전 &amp; 협상 타임!</strong><br/>
          1) <strong>[우리 팀 작전실]</strong>에서 A/B 중 뭘 밀고 얼마 걸지 정하세요.<br/>
          2) <strong>[전체 광장]</strong>에서 다른 팀과 협상하거나 일부러 속여보세요!
        </div>
      `}
    `;

    if (isBidding) {
      stage.querySelectorAll('[data-choose]').forEach((btn) => {
        btn.onclick = () => {
          state.draftChoice = btn.dataset.choose;
          renderStage(room, players, bids, quizAnswers, reflections);
        };
      });
      const slider = $('bid-slider');
      const num = $('bid-number');
      const submitBtn = $('btn-submit-bid');
      const syncAmt = (val) => {
        const clamped = Math.max(0, Math.min(maxBudget, parseInt(val, 10) || 0));
        state.draftAmount = clamped;
        slider.value = clamped;
        num.value = clamped;
        submitBtn.textContent = `🔒 ${state.draftChoice}안에 ${clamped}E 비밀 제출하기`;
      };
      slider.oninput = (e) => syncAmt(e.target.value);
      num.oninput = (e) => syncAmt(e.target.value);
      stage.querySelectorAll('[data-preset]').forEach((b) => {
        b.onclick = () => syncAmt(b.dataset.preset);
      });
      if (itemUnlocked && $('btn-toggle-item')) {
        $('btn-toggle-item').onclick = () => {
          if (teamState.itemUsed) return;
          state.draftUseItem = !state.draftUseItem;
          renderStage(room, players, bids, quizAnswers, reflections);
        };
      }
      submitBtn.onclick = async () => {
        submitBtn.disabled = true;
        try {
          const { error } = await supabase.from('ethica_bids').upsert({
            room_code: state.roomCode,
            round: room.round,
            team_id: state.teamId,
            choice: state.draftChoice,
            amount: state.draftAmount,
            use_item: itemUnlocked && !teamState.itemUsed && state.draftUseItem,
            submitted_by: state.nickname,
            updated_at: new Date().toISOString()
          }, { onConflict: 'room_code,round,team_id' });
          if (error) throw error;
          showToast(`🔒 ${state.draftChoice}안 ${state.draftAmount}E 제출 완료!`);
          await refreshAll();
        } catch (e) {
          console.error(e);
          showToast('제출 중 오류가 발생했어요. 다시 눌러주세요!');
        } finally {
          submitBtn.disabled = false;
        }
      };
    }
    return;
  }

  if (room.phase === 'reveal') {
    const res = room.last_result;
    if (!res) {
      stage.innerHTML = `<p>결과를 불러오는 중...</p>`;
      return;
    }
    const sum = Math.max(1, res.totalA + res.totalB);
    const pctA = Math.round((res.totalA / sum) * 100);
    const pctB = 100 - pctA;

    stage.innerHTML = `
      <div class="unit-tag">ROUND ${res.round} 결과 공개!</div>
      <h2 class="round-title" style="margin-top:8px;">🏆 ${res.winningLabel} 통과!</h2>
      <div style="font-size:0.86rem; color:#a5b4fc; font-weight:700; margin-bottom:10px;">연결 사상가: ${res.winningThinkers}</div>

      ${res.tieBreakNote ? `<div class="butterfly-box">${res.tieBreakNote}</div>` : ''}
      ${res.triggeredItems?.length ? `<div class="butterfly-box" style="border-color:#c084fc; background:rgba(168,85,247,0.16); color:#f3e8ff;">${res.triggeredItems.map((i) => `<div>${i}</div>`).join('')}</div>` : ''}

      <div class="battle-bar-wrap">
        <div class="battle-bar-labels">
          <span style="color:#fdba74;">A안 총 ${res.totalA}E ${res.bonusA ? `(보너스 +${res.bonusA})` : ''}</span>
          <span style="color:#67e8f9;">B안 총 ${res.totalB}E ${res.bonusB ? `(보너스 +${res.bonusB})` : ''}</span>
        </div>
        <div class="battle-bar">
          <div class="battle-bar-a" style="width:${pctA}%;"></div>
          <div class="battle-bar-b" style="width:${pctB}%;"></div>
        </div>
      </div>

      <div class="teams-status-grid" style="grid-template-columns: repeat(2, 1fr); margin-top:10px;">
        ${(res.bids || []).map((b) => {
          const t = TEAMS[b.team_id];
          return `
            <div class="team-box">
              <div class="team-box-head">
                <strong>${t.emoji} ${t.name}</strong>
                <span class="pill" style="padding:2px 8px; font-size:0.78rem;">${b.choice}안 · ${b.rawAmount}E</span>
              </div>
              <div style="font-size:0.78rem; color:#94a3b8;">
                유효 ${b.effectiveAmount}E ${b.useItem ? `· ${t.item.emoji}필살기!` : ''}
              </div>
            </div>
          `;
        }).join('')}
      </div>

      <div style="margin-top:12px;">
        <div style="font-size:0.84rem; font-weight:700; color:#cbd5e1; margin-bottom:6px;">이번 라운드 지표 변화</div>
        <div class="effect-chips">${renderEffectChips(res.metricDeltas || {})}</div>
      </div>

      <div class="butterfly-box" style="margin-top:12px; margin-bottom:0;">
        <strong>🦋 나비효과 예고:</strong> ${res.nextButterflyPreview}
      </div>

      <div class="review-box">
        <div style="font-size:0.82rem; font-weight:800; color:#c7d2fe; margin-bottom:4px;">📚 2학기 사상가 1줄 복습</div>
        <div style="font-size:0.94rem;">${res.reviewSummary}</div>
      </div>
    `;
    return;
  }

  if (room.phase === 'quiz') {
    const q = QUIZ_QUESTIONS[room.quiz_index] || QUIZ_QUESTIONS[0];
    const myAns = quizAnswers.find((a) => a.quiz_index === q.index && a.client_id === state.clientId);
    const teamAns = quizAnswers.filter((a) => a.quiz_index === q.index && a.team_id === state.teamId);

    stage.innerHTML = `
      <div class="unit-tag">⚡ 보너스 O/X 퀴즈 (${q.index + 1} / ${QUIZ_QUESTIONS.length}) · ${q.unit}</div>
      <h2 class="round-title" style="margin-top:10px; line-height:1.45;">Q${q.index + 1}. ${q.question}</h2>
      <p style="font-size:0.88rem; color:#cbd5e1;">우리 팀 과반수가 맞히면 <strong>+10 코인</strong> 즉시 지급! (현재 우리 팀 ${teamAns.length}명 응답)</p>

      <div class="ox-grid">
        <button type="button" class="ox-btn ox-o ${myAns?.answer === 'O' ? 'selected' : ''}" data-ox="O" ${room.quiz_revealed ? 'disabled' : ''}>
          <span>⭕</span>
          <span style="font-size:1rem;">O (맞다)</span>
        </button>
        <button type="button" class="ox-btn ox-x ${myAns?.answer === 'X' ? 'selected' : ''}" data-ox="X" ${room.quiz_revealed ? 'disabled' : ''}>
          <span>❌</span>
          <span style="font-size:1rem;">X (틀리다)</span>
        </button>
      </div>

      ${room.quiz_revealed ? `
        <div class="review-box">
          <div style="font-size:1.05rem; font-weight:900; color:#fde68a; margin-bottom:4px;">
            ${myAns?.answer === q.answer ? '🎉 정답입니다!' : `정답은 [ ${q.answer} ] 입니다!`}
          </div>
          <div style="font-size:0.92rem;">${q.explanation}</div>
        </div>
      ` : (myAns ? `<div class="bid-current-status">✅ 내 선택: <strong>${myAns.answer}</strong> (정답 공개 전까지 바꿀 수 있어요!)</div>` : '')}
    `;

    if (!room.quiz_revealed) {
      stage.querySelectorAll('[data-ox]').forEach((btn) => {
        btn.onclick = async () => {
          const ans = btn.dataset.ox;
          const { error } = await supabase.from('ethica_quiz_answers').upsert({
            room_code: state.roomCode,
            quiz_index: q.index,
            client_id: state.clientId,
            team_id: state.teamId,
            answer: ans,
            updated_at: new Date().toISOString()
          }, { onConflict: 'room_code,quiz_index,client_id' });
          if (!error) {
            showToast(`${ans} 선택 완료!`);
            await refreshAll();
          }
        };
      });
    }
    return;
  }

  if (room.phase === 'finished') {
    const ending = computeFinalEnding(room.metrics);
    const isMyWin = ending.winnerTeams.includes(state.teamId);
    const myRefl = reflections.find((r) => r.client_id === state.clientId);

    stage.innerHTML = `
      <div class="unit-tag">${ending.survived ? '🎉 도시 생존 성공!' : '💥 도시 붕괴 엔딩'}</div>
      <h2 class="round-title" style="margin-top:8px; font-size:1.55rem;">${ending.cityTitle}</h2>
      <p style="font-size:1rem; font-weight:700; color:${ending.survived ? '#6ee7b7' : '#fca5a5'}; margin-bottom:8px;">${ending.citySubtitle}</p>
      <p class="round-story">${ending.summary}</p>

      <div style="padding:14px; border-radius:12px; background:${isMyWin ? 'rgba(16,185,129,0.2)' : 'rgba(255,255,255,0.06)'}; border:1px solid ${isMyWin ? '#10b981' : 'var(--border)'}; margin-bottom:16px;">
        <strong>${isMyWin ? '🏆 축하합니다! 우리 팀이 최종 우승했습니다!' : (ending.survived ? `최종 우승: ${ending.winnerTeams.map((k) => TEAMS[k].emoji + TEAMS[k].name).join(', ')}` : '아쉽게도 도시가 붕괴되어 이번 판은 우승 팀이 없습니다!')}</strong>
      </div>

      <div class="review-box">
        <div style="font-weight:800; margin-bottom:6px;">✍️ 2학기 종강 한 줄 방명록</div>
        <div style="font-size:0.86rem; color:#cbd5e1; margin-bottom:10px;">
          2학기 윤리 수업이나 오늘 게임에서 가장 기억에 남는 사상가·개념, 또는 한 학기 소감을 1줄로 남겨주세요!
        </div>
        <form id="refl-form" style="display:flex; gap:8px;">
          <input id="refl-input" class="text-input" type="text" maxlength="160" placeholder="예: 요나스의 미래 세대 책임이 가장 인상 깊었어요!" value="${escapeHtml(state.draftReflection || myRefl?.content || '')}" />
          <button type="submit" class="btn btn-primary btn-sm">남기기</button>
        </form>
      </div>
    `;

    $('refl-input').oninput = (e) => {
      state.draftReflection = e.target.value;
    };
    $('refl-form').onsubmit = async (e) => {
      e.preventDefault();
      const content = $('refl-input').value.trim();
      if (!content) return;
      const { error } = await supabase.from('ethica_reflections').upsert({
        room_code: state.roomCode,
        client_id: state.clientId,
        sender_name: state.nickname,
        team_id: state.teamId,
        content,
        created_at: new Date().toISOString()
      }, { onConflict: 'room_code,client_id' });
      if (!error) {
        showToast('소감이 선생님 화면에 등록되었습니다! 💛');
        await refreshAll();
      }
    };
  }
}

function renderChat(messages) {
  const channel = state.chatTab === 'global' ? 'global' : state.teamId;
  const filtered = (messages || []).filter((m) => m.channel === channel);
  const box = $('chat-messages');
  const shouldScroll = box.scrollHeight - box.scrollTop - box.clientHeight < 90;

  if (!filtered.length) {
    box.innerHTML = `<div style="text-align:center; color:#64748b; font-size:0.84rem; margin-top:40px;">아직 메시지가 없습니다. 먼저 말을 걸어보세요!</div>`;
  } else {
    box.innerHTML = filtered.map((m) => {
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
  const chip = $('timer-chip');
  if (!endStr) {
    chip.classList.add('hidden');
    return;
  }
  const remain = Math.max(0, Math.ceil((new Date(endStr).getTime() - Date.now()) / 1000));
  if (remain <= 0) {
    chip.classList.remove('hidden');
    chip.classList.add('urgent');
    chip.textContent = '⏱ 시간 종료!';
    return;
  }
  const mm = String(Math.floor(remain / 60)).padStart(2, '0');
  const ss = String(remain % 60).padStart(2, '0');
  chip.classList.remove('hidden');
  chip.classList.toggle('urgent', remain <= 10);
  chip.textContent = `⏱ ${mm}:${ss}`;
}

async function refreshAll() {
  try {
    const data = await fetchAllRoomState(state.roomCode);
    if (!data.room) {
      await ensureRoom(state.roomCode);
      return refreshAll();
    }
    state.data = data;

    if (!state.joined) {
      renderJoinCounts();
      return;
    }

    // If teacher reset the room and cleared players, smoothly return student to join screen
    const stillInRoom = data.players.some((p) => p.client_id === state.clientId);
    if (!stillInRoom && data.room.phase === 'lobby') {
      state.joined = false;
      state.lastStageSignature = '';
      $('game-view').classList.add('hidden');
      $('join-view').classList.remove('hidden');
      renderJoinCounts();
      showToast('새 게임이 시작되어 다시 입장해 주세요!');
      return;
    }

    renderMetrics(data.room);

    const myBid = data.bids.find((b) => b.round === data.room.round && b.team_id === state.teamId);
    const myQuiz = data.quizAnswers.filter((a) => a.quiz_index === data.room.quiz_index && a.team_id === state.teamId);
    const myRefl = data.reflections.find((r) => r.client_id === state.clientId);
    const sig = JSON.stringify({
      phase: data.room.phase,
      round: data.room.round,
      quiz_index: data.room.quiz_index,
      quiz_revealed: data.room.quiz_revealed,
      team: data.room.teams?.[state.teamId],
      myBid: myBid ? [myBid.choice, myBid.amount, myBid.use_item, myBid.submitted_by] : null,
      lastResultRound: data.room.last_result?.round,
      lastResultWinner: data.room.last_result?.winner,
      playersCount: data.room.phase === 'lobby' ? data.players.map((p) => p.nickname + p.team_id) : 0,
      quizTeamCount: myQuiz.length,
      myQuizAns: myQuiz.find((a) => a.client_id === state.clientId)?.answer || '',
      myRefl: myRefl?.content || ''
    });

    if (sig !== state.lastStageSignature) {
      state.lastStageSignature = sig;
      renderStage(data.room, data.players, data.bids, data.quizAnswers, data.reflections);
    }

    renderChat(data.messages);
    updateTimerDisplay();
  } catch (err) {
    console.error('Sync error:', err);
  }
}

function bindEvents() {
  $('input-nickname').value = state.nickname;

  $('btn-join').onclick = joinGame;
  $('input-nickname').addEventListener('keydown', (e) => {
    if (e.key === 'Enter') joinGame();
  });

  $('btn-open-rules').onclick = () => $('rules-modal').classList.remove('hidden');
  $('btn-close-rules').onclick = () => $('rules-modal').classList.add('hidden');
  $('rules-modal').onclick = (e) => { if (e.target === $('rules-modal')) $('rules-modal').classList.add('hidden'); };

  $('tab-global').onclick = () => {
    state.chatTab = 'global';
    $('tab-global').className = 'chat-tab active';
    $('tab-team').className = 'chat-tab';
    $('chat-hint').textContent = '🌍 반 전체 모두가 보는 광장입니다. 다른 팀과 협상하거나 속여보세요!';
    $('chat-input').placeholder = '전체 광장에 메시지 보내기...';
    renderChat(state.data?.messages || []);
  };

  $('tab-team').onclick = () => {
    state.chatTab = 'team';
    $('tab-global').className = 'chat-tab';
    $('tab-team').className = 'chat-tab active-team';
    $('chat-hint').textContent = `🔒 ${TEAMS[state.teamId]?.emoji || ''} ${TEAMS[state.teamId]?.name || ''} 팀원만 보는 비밀 채팅방입니다!`;
    $('chat-input').placeholder = '우리 팀 작전실에 메시지 보내기...';
    renderChat(state.data?.messages || []);
  };

  $('chat-form').onsubmit = async (e) => {
    e.preventDefault();
    const input = $('chat-input');
    const content = input.value.trim();
    if (!content) return;
    input.value = '';
    const channel = state.chatTab === 'global' ? 'global' : state.teamId;
    await supabase.from('ethica_messages').insert({
      room_code: state.roomCode,
      channel,
      sender_name: state.nickname,
      team_id: state.teamId,
      content
    });
    await refreshAll();
  };
}

async function init() {
  loadIdentity();
  bindEvents();
  try {
    await ensureRoom(state.roomCode);
    await refreshAll();
    state.unsub = subscribeRoomRealtime(state.roomCode, refreshAll);
  } catch (err) {
    console.error(err);
    $('join-error').textContent = '서버 연결을 확인 중입니다. 새로고침해 주세요.';
  }
  setInterval(updateTimerDisplay, 500);
}

init();
