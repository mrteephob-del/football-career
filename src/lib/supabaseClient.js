import { createClient } from '@supabase/supabase-js';
import { calculateOVR } from '../engine/playerEngine';
import { calculateNetWorth } from '../engine/lifestyleEngine';
import { ensureTrophies } from '../engine/awardsEngine';
import { ensureInternationalState } from '../engine/worldCupEngine';
import { getActiveDatabase } from '../data/databaseLoader';
import { normalizeAmountToEur, signSaveState } from './antiCheat';

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL || '';
const SUPABASE_KEY = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY || '';

export const isSupabaseConfigured = Boolean(SUPABASE_URL && SUPABASE_KEY);

export const supabase = isSupabaseConfigured
  ? createClient(SUPABASE_URL, SUPABASE_KEY, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    })
  : null;

/**
 * Computes trophy counts from player.trophies for fast leaderboard ranking.
 */
function summarizeTrophies(player) {
  const t = ensureTrophies(player);
  const clubList = [
    ...(Array.isArray(t.club) ? t.club : []),
    ...(Array.isArray(t.clubTrophies) ? t.clubTrophies : []),
  ];
  const individualList = [
    ...(Array.isArray(t.individual) ? t.individual : []),
    ...(Array.isArray(t.individualAwards) ? t.individualAwards : []),
  ];
  const intlList = [
    ...(Array.isArray(t.international) ? t.international : []),
    ...(Array.isArray(t.internationalTrophies) ? t.internationalTrophies : []),
  ];

  const ballonDorCount = individualList.filter(
    (a) =>
      a.id === 'BALLON_DOR' ||
      String(a.title || a.name || '').toLowerCase().includes('ballon')
  ).length;
  const worldCupWins = intlList.filter(
    (a) =>
      a.id === 'WORLD_CUP_CHAMPION' ||
      String(a.title || a.name || '').includes('แชมป์ฟุตบอลโลก')
  ).length;

  return {
    trophies: t,
    totalTrophies: clubList.length + individualList.length + intlList.length,
    ballonDorCount,
    worldCupWins,
  };
}

/**
 * Syncs both the public Global Leaderboard row (`career_profiles`)
 * and the private full Cloud Save (`career_saves`) to Supabase.
 */
export async function syncCareerToServer({
  userId,
  state,
  currentClub,
  currentLeague,
  currentCountry,
  currencySymbol = '£',
}) {
  if (!supabase || !userId || !state?.player) {
    return { ok: false, reason: 'Not signed in or no active player' };
  }

  const player = state.player;
  const ovr = calculateOVR(player.attributes, player.position);
  const countryId = currentCountry?.id || player.nationality_id || 'ENG';
  const netWorthObj = calculateNetWorth(player, countryId);
  const normalizedNetWorthEur = normalizeAmountToEur(netWorthObj.totalNetWorth, countryId);
  const trophySummary = summarizeTrophies(player);
  const intl = ensureInternationalState(player);
  const isModdedSave = Boolean(state.isModded || getActiveDatabase()?.isCustom);
  const signedState = signSaveState({ ...state, isModded: isModdedSave });

  const profileRow = {
    user_id: userId,
    player_name: String(player.name || 'Unnamed Player').slice(0, 60),
    nationality_id: player.nationality_id || 'THA',
    position: player.position || 'ST',
    difficulty: player.difficulty || 'REALISTIC',
    age: Math.max(15, Math.min(45, Number(player.age) || 16)),
    season: Math.max(1, Number(state.season) || 1),
    week: Math.max(1, Number(state.week) || 1),
    ovr: Math.max(35, Math.min(99, Number(ovr) || 50)),
    club_id: currentClub?.id || player.club_id || null,
    club_name: currentClub?.name || 'ไร้สังกัด (Free Agent)',
    league_id: currentLeague?.id || state.leagueId || null,
    league_name: currentLeague?.name || '',
    squad_role: player.squad_role || 'U17',
    career_matches: Math.max(0, Number(player.career_stats?.matches) || 0),
    career_goals: Math.max(0, Number(player.career_stats?.goals) || 0),
    career_assists: Math.max(0, Number(player.career_stats?.assists) || 0),
    followers: Math.max(0, Math.round(Number(player.followers) || 250)),
    reputation: Math.max(0, Math.min(100, Math.round(Number(player.reputation) || 12))),
    net_worth: normalizedNetWorthEur,
    currency_symbol: '€',
    total_trophies: trophySummary.totalTrophies,
    ballon_dor_count: trophySummary.ballonDorCount,
    world_cup_wins: trophySummary.worldCupWins,
    attributes: player.attributes || {},
    trophies: trophySummary.trophies,
    international: {
      caps: intl.caps || 0,
      goals: intl.goals || 0,
      assists: intl.assists || 0,
      worldCupsPlayed: intl.worldCupsPlayed || 0,
      bestWorldCupResult: intl.bestWorldCupResult || null,
    },
  };

  // Custom Data Pack / Modded saves only sync private Cloud Save, NEVER Global Leaderboard
  const savePromise = supabase
    .from('career_saves')
    .upsert({ user_id: userId, save_state: signedState }, { onConflict: 'user_id' });

  const profilePromise = isModdedSave
    ? Promise.resolve({ error: null })
    : supabase.from('career_profiles').upsert(profileRow, { onConflict: 'user_id' });

  const [profileRes, saveRes] = await Promise.all([profilePromise, savePromise]);

  if (profileRes.error || saveRes.error) {
    return {
      ok: false,
      error: profileRes.error?.message || saveRes.error?.message || 'Sync failed',
    };
  }

  return {
    ok: true,
    leaderboardSkipped: isModdedSave,
    syncedAt: new Date().toISOString(),
  };
}

/**
 * Loads the authenticated user's private Cloud Save if one exists.
 */
export async function loadCloudSave(userId) {
  if (!supabase || !userId) return { ok: false, saveState: null };
  const { data, error } = await supabase
    .from('career_saves')
    .select('save_state, updated_at')
    .eq('user_id', userId)
    .maybeSingle();

  if (error) return { ok: false, error: error.message, saveState: null };
  return { ok: true, saveState: data?.save_state || null, updatedAt: data?.updated_at || null };
}

/**
 * Fetches the Global Server Leaderboard sorted by chosen metric.
 */
export async function fetchGlobalLeaderboard({
  sortBy = 'ovr',
  difficultyFilter = 'ALL',
  limit = 100,
} = {}) {
  if (!supabase) return { ok: false, rows: [], error: 'Supabase not configured' };

  const sortMap = {
    ovr: ['ovr', 'career_goals'],
    goals: ['career_goals', 'ovr'],
    trophies: ['total_trophies', 'ballon_dor_count'],
    followers: ['followers', 'reputation'],
    net_worth: ['net_worth', 'ovr'],
  };
  const [primaryCol, secondaryCol] = sortMap[sortBy] || sortMap.ovr;

  let query = supabase
    .from('career_profiles')
    .select('*')
    .order(primaryCol, { ascending: false })
    .order(secondaryCol, { ascending: false })
    .limit(limit);

  if (difficultyFilter && difficultyFilter !== 'ALL') {
    query = query.eq('difficulty', difficultyFilter);
  }

  const { data, error } = await query;
  if (error) return { ok: false, rows: [], error: error.message };
  return { ok: true, rows: data || [] };
}

/**
 * Deletes the authenticated user's server profile, cloud save, events, & season history (when resetting career).
 */
export async function deleteServerCareer(userId) {
  if (!supabase || !userId) return { ok: false };
  await Promise.all([
    supabase.from('career_profiles').delete().eq('user_id', userId),
    supabase.from('career_saves').delete().eq('user_id', userId),
    supabase.from('server_events').delete().eq('user_id', userId),
    supabase.from('career_season_history').delete().eq('user_id', userId),
  ]);
  return { ok: true };
}

/**
 * Publishes a live event to the shared Server World Feed (transfers, debut signings, trophies, World Cup).
 */
export async function publishServerEvent({
  userId,
  playerName,
  nationalityId = 'THA',
  eventType = 'TRANSFER',
  headline,
  clubId = null,
  clubName = '',
  season = 1,
}) {
  if (!supabase || !userId || !playerName || !headline) return { ok: false };
  const { error } = await supabase.from('server_events').insert({
    user_id: userId,
    player_name: String(playerName).slice(0, 60),
    nationality_id: nationalityId || 'THA',
    event_type: eventType,
    headline: String(headline).slice(0, 220),
    club_id: clubId || null,
    club_name: clubName || '',
    season: Math.max(1, Number(season) || 1),
  });
  return { ok: !error, error: error?.message };
}

/**
 * Fetches the latest global server events for the Live World Feed.
 */
export async function fetchServerEvents(limit = 20) {
  if (!supabase) return { ok: false, rows: [] };
  const { data, error } = await supabase
    .from('server_events')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(limit);
  if (error) return { ok: false, rows: [], error: error.message };
  return { ok: true, rows: data || [] };
}

/**
 * Upserts a season-by-season career record for Transfermarkt-style Player History.
 */
export async function recordSeasonHistory({
  userId,
  season,
  seasonLabel,
  age,
  clubId,
  clubName,
  leagueName,
  ovr,
  matches,
  goals,
  assists,
  avgRating,
  trophiesWon = [],
}) {
  if (!supabase || !userId || !season) return { ok: false };
  const { error } = await supabase.from('career_season_history').upsert(
    {
      user_id: userId,
      season: Math.max(1, Number(season) || 1),
      season_label: seasonLabel || `ฤดูกาล ${season}`,
      age: Math.max(15, Math.min(55, Number(age) || 16)),
      club_id: clubId || null,
      club_name: clubName || '',
      league_name: leagueName || '',
      ovr: Math.max(1, Math.min(99, Number(ovr) || 50)),
      matches: Math.max(0, Number(matches) || 0),
      goals: Math.max(0, Number(goals) || 0),
      assists: Math.max(0, Number(assists) || 0),
      avg_rating: Number((Number(avgRating) || 0).toFixed(2)),
      trophies_won: Array.isArray(trophiesWon) ? trophiesWon : [],
    },
    { onConflict: 'user_id,season' }
  );
  return { ok: !error, error: error?.message };
}

/**
 * Fetches a specific player's full season-by-season career history.
 */
export async function fetchPlayerSeasonHistory(userId) {
  if (!supabase || !userId) return { ok: false, rows: [] };
  const { data, error } = await supabase
    .from('career_season_history')
    .select('*')
    .eq('user_id', userId)
    .order('season', { ascending: false });
  if (error) return { ok: false, rows: [], error: error.message };
  return { ok: true, rows: data || [] };
}
