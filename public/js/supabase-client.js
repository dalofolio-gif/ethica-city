// Ethica City — Supabase Realtime + Fallback Sync Helper
import { createClient } from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.49.4/+esm';
import { SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, DEFAULT_ROOM_CODE } from './config.js';
import { INITIAL_METRICS, INITIAL_TEAMS_STATE } from './game-data.js';

export const supabase = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
  realtime: {
    params: { eventsPerSecond: 10 }
  }
});

export function getRoomCodeFromUrl() {
  const params = new URLSearchParams(window.location.search);
  const code = (params.get('room') || DEFAULT_ROOM_CODE).trim().toUpperCase();
  return code.length >= 3 ? code : DEFAULT_ROOM_CODE;
}

export async function ensureRoom(roomCode) {
  const { data, error } = await supabase
    .from('ethica_rooms')
    .select('*')
    .eq('room_code', roomCode)
    .maybeSingle();

  if (error) throw error;
  if (data) return data;

  const { data: created, error: createErr } = await supabase
    .from('ethica_rooms')
    .insert({
      room_code: roomCode,
      phase: 'lobby',
      round: 1,
      quiz_index: 0,
      quiz_revealed: false,
      metrics: INITIAL_METRICS,
      teams: INITIAL_TEAMS_STATE,
      history: [],
      active_effects: {},
      last_result: null
    })
    .select('*')
    .single();

  if (createErr) throw createErr;
  return created;
}

export async function fetchAllRoomState(roomCode) {
  const [roomRes, playersRes, bidsRes, msgsRes, quizRes, reflRes] = await Promise.all([
    supabase.from('ethica_rooms').select('*').eq('room_code', roomCode).maybeSingle(),
    supabase.from('ethica_players').select('*').eq('room_code', roomCode).order('last_seen', { ascending: false }),
    supabase.from('ethica_bids').select('*').eq('room_code', roomCode),
    supabase.from('ethica_messages').select('*').eq('room_code', roomCode).order('created_at', { ascending: false }).limit(80),
    supabase.from('ethica_quiz_answers').select('*').eq('room_code', roomCode),
    supabase.from('ethica_reflections').select('*').eq('room_code', roomCode).order('created_at', { ascending: false }).limit(60)
  ]);

  if (roomRes.error) throw roomRes.error;
  return {
    room: roomRes.data,
    players: playersRes.data || [],
    bids: bidsRes.data || [],
    messages: (msgsRes.data || []).reverse(),
    quizAnswers: quizRes.data || [],
    reflections: reflRes.data || []
  };
}

export function subscribeRoomRealtime(roomCode, onChange) {
  let debounceTimer = null;
  const trigger = () => {
    if (debounceTimer) clearTimeout(debounceTimer);
    debounceTimer = setTimeout(() => onChange(), 120);
  };

  const channel = supabase
    .channel(`ethica-room-${roomCode}-${Math.random().toString(36).slice(2, 7)}`)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'ethica_rooms', filter: `room_code=eq.${roomCode}` }, trigger)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'ethica_players', filter: `room_code=eq.${roomCode}` }, trigger)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'ethica_bids', filter: `room_code=eq.${roomCode}` }, trigger)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'ethica_messages', filter: `room_code=eq.${roomCode}` }, trigger)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'ethica_quiz_answers', filter: `room_code=eq.${roomCode}` }, trigger)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'ethica_reflections', filter: `room_code=eq.${roomCode}` }, trigger)
    .subscribe();

  // Safety fallback polling every 4s in case school Wi-Fi drops WebSocket briefly
  const pollInterval = setInterval(() => onChange(), 4000);

  return () => {
    clearInterval(pollInterval);
    if (debounceTimer) clearTimeout(debounceTimer);
    supabase.removeChannel(channel);
  };
}

export function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}
