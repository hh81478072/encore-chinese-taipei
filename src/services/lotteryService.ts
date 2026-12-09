import type {
  GuestProfile,
  JoinLotteryResult,
  LotteryEntry,
  LotteryPrize,
  LotteryRoundState,
  LotteryWinner,
} from '../types/event'
import { GUEST_AVATARS, GUEST_BALL_COLORS, generateUuid, normalizeNickname } from './guestIdentity'
import { getSupabaseClient, isSupabaseConfigured } from './supabaseClient'

const LOCAL_STATE_KEY = 'encore_lottery_local_state_v1'
const LOCAL_TICKET_PREFIX = 'encore_lottery_ticket_'
const LOCAL_HOST_SESSION_KEY = 'encore_lottery_local_host_v1'
const BROADCAST_CHANNEL_NAME = 'encore_lottery_sync_v1'
const SUPABASE_CONFETTI_CHANNEL = 'encore-lottery-broadcast'

export const DEFAULT_LOCAL_HOST_PIN = '2026'

export const DEFAULT_LOTTERY_PRIZES: LotteryPrize[] = [
  {
    id: 'prize-1',
    rankLabel: '特獎',
    title: '神秘豪華大紅包',
    subtitle: '主持人現場加碼現金大禮',
    quantity: 1,
    accentColor: '#F5A623',
  },
  {
    id: 'prize-2',
    rankLabel: '頭獎',
    title: '雙人星級饗宴餐券',
    subtitle: '今晚最幸運的美食通行證',
    quantity: 1,
    accentColor: '#D92B3A',
  },
  {
    id: 'prize-3',
    rankLabel: '貳獎',
    title: '精選咖啡派對禮盒',
    subtitle: '聚會續攤必備人氣好禮',
    quantity: 2,
    accentColor: '#3CE3B4',
  },
]

const DEMO_NAMES = [
  '阿明',
  '小美',
  '建宏',
  '怡君',
  '志豪',
  '雅婷',
  '冠宇',
  '佩珊',
  '家豪',
  '詩涵',
  '承翰',
  '欣怡',
  '俊傑',
  '思穎',
  '柏翰',
  '郁婷',
  '宇軒',
  '佳穎',
  '哲維',
  '品妍',
]

export type LotterySyncMode = 'supabase' | 'local'

export function getLotterySyncMode(): LotterySyncMode {
  return isSupabaseConfigured() ? 'supabase' : 'local'
}

function createInitialLocalState(roundId = 'round-demo-2026', title = '安可之夜 · 樂透彩球大抽獎'): LotteryRoundState {
  return {
    roundId,
    title,
    registrationOpen: true,
    phase: 'idle',
    activePrizeId: DEFAULT_LOTTERY_PRIZES[0].id,
    activeWinnerId: null,
    prizes: DEFAULT_LOTTERY_PRIZES.map((p) => ({ ...p })),
    entries: [],
    winners: [],
    updatedAt: new Date().toISOString(),
  }
}

function readLocalState(): LotteryRoundState {
  if (typeof window === 'undefined') return createInitialLocalState()
  try {
    const raw = window.localStorage.getItem(LOCAL_STATE_KEY)
    if (!raw) {
      const initial = createInitialLocalState()
      window.localStorage.setItem(LOCAL_STATE_KEY, JSON.stringify(initial))
      return initial
    }
    const parsed = JSON.parse(raw) as Partial<LotteryRoundState>
    if (!parsed.roundId || !Array.isArray(parsed.prizes)) {
      const initial = createInitialLocalState()
      window.localStorage.setItem(LOCAL_STATE_KEY, JSON.stringify(initial))
      return initial
    }
    return {
      roundId: parsed.roundId,
      title: parsed.title ?? '安可之夜 · 樂透彩球大抽獎',
      registrationOpen: parsed.registrationOpen ?? true,
      phase: parsed.phase ?? 'idle',
      activePrizeId: parsed.activePrizeId ?? parsed.prizes[0]?.id ?? 'prize-1',
      activeWinnerId: parsed.activeWinnerId ?? null,
      prizes: parsed.prizes.length > 0 ? parsed.prizes : DEFAULT_LOTTERY_PRIZES.map((p) => ({ ...p })),
      entries: Array.isArray(parsed.entries) ? parsed.entries : [],
      winners: Array.isArray(parsed.winners) ? parsed.winners : [],
      updatedAt: parsed.updatedAt ?? new Date().toISOString(),
    }
  } catch {
    return createInitialLocalState()
  }
}

function postLocalBroadcast(payload: { type: 'state'; state: LotteryRoundState } | { type: 'confetti' }): void {
  if (typeof window === 'undefined' || typeof BroadcastChannel === 'undefined') return
  try {
    const bc = new BroadcastChannel(BROADCAST_CHANNEL_NAME)
    bc.postMessage(payload)
    bc.close()
  } catch {
    // Ignore broadcast channel errors in unsupported environments
  }
}

function writeLocalState(next: LotteryRoundState): LotteryRoundState {
  const stamped: LotteryRoundState = {
    ...next,
    updatedAt: new Date().toISOString(),
  }
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(LOCAL_STATE_KEY, JSON.stringify(stamped))
    } catch {
      // Ignore quota errors
    }
  }
  postLocalBroadcast({ type: 'state', state: stamped })
  return stamped
}

export function getLocalTicket(roundId: string): LotteryEntry | null {
  if (typeof window === 'undefined') return null
  try {
    const raw = window.localStorage.getItem(`${LOCAL_TICKET_PREFIX}${roundId}`)
    if (!raw) return null
    const parsed = JSON.parse(raw) as LotteryEntry
    if (!parsed.id || !parsed.ballNumber || parsed.roundId !== roundId) return null
    return parsed
  } catch {
    return null
  }
}

export function saveLocalTicket(entry: LotteryEntry): void {
  if (typeof window === 'undefined') return
  try {
    window.localStorage.setItem(`${LOCAL_TICKET_PREFIX}${entry.roundId}`, JSON.stringify(entry))
  } catch {
    // Ignore storage errors
  }
}

export function clearLocalTicket(roundId: string): void {
  if (typeof window === 'undefined') return
  try {
    window.localStorage.removeItem(`${LOCAL_TICKET_PREFIX}${roundId}`)
  } catch {
    // Ignore storage errors
  }
}

/**
 * Sync site-wide guest profile to Supabase `guests` table (no-op in local mode).
 */
export async function syncGuestProfile(profile: GuestProfile): Promise<void> {
  const client = getSupabaseClient()
  if (!client) return
  try {
    await client.from('guests').upsert(
      {
        id: profile.id,
        nickname: profile.nickname,
        avatar: profile.avatar,
        color: profile.color,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'id' },
    )
  } catch (error) {
    console.warn('[lotteryService] Failed to sync guest profile:', error)
  }
}

interface SupabaseRoundRow {
  id: string
  title: string
  registration_open: boolean
  phase: 'idle' | 'spinning' | 'revealing'
  active_prize_id: string
  active_winner_id: string | null
  prizes: LotteryPrize[]
  updated_at: string
}

interface SupabaseEntryRow {
  id: string
  round_id: string
  guest_id: string
  ball_number: number
  nickname: string
  avatar: string
  color: string
  status: 'active' | 'won' | 'voided'
  joined_at: string
}

interface SupabaseWinnerRow {
  id: string
  round_id: string
  prize_id: string
  prize_title: string
  prize_rank_label: string
  entry_id: string
  ball_number: number
  nickname: string
  avatar: string
  color: string
  voided: boolean
  drawn_at: string
}

function mapEntryRow(row: SupabaseEntryRow): LotteryEntry {
  return {
    id: row.id,
    roundId: row.round_id,
    guestId: row.guest_id,
    ballNumber: row.ball_number,
    nickname: row.nickname,
    avatar: row.avatar,
    color: row.color,
    status: row.status,
    joinedAt: row.joined_at,
  }
}

function mapWinnerRow(row: SupabaseWinnerRow): LotteryWinner {
  return {
    id: row.id,
    roundId: row.round_id,
    prizeId: row.prize_id,
    prizeTitle: row.prize_title,
    prizeRankLabel: row.prize_rank_label,
    entryId: row.entry_id,
    ballNumber: row.ball_number,
    nickname: row.nickname,
    avatar: row.avatar,
    color: row.color,
    voided: row.voided,
    drawnAt: row.drawn_at,
  }
}

async function fetchSupabaseState(): Promise<LotteryRoundState> {
  const client = getSupabaseClient()
  if (!client) return readLocalState()

  const { data: roundRows, error: roundError } = await client
    .from('lottery_rounds')
    .select('*')
    .eq('is_current', true)
    .order('created_at', { ascending: false })
    .limit(1)

  if (roundError) {
    throw new Error(`讀取抽獎場次失敗：${roundError.message}`)
  }

  const round = (roundRows as SupabaseRoundRow[] | null)?.[0]
  if (!round) {
    throw new Error('找不到進行中的抽獎場次，請先執行 supabase/lottery_schema.sql')
  }

  const [entriesRes, winnersRes] = await Promise.all([
    client
      .from('lottery_entries')
      .select('*')
      .eq('round_id', round.id)
      .order('ball_number', { ascending: true }),
    client
      .from('lottery_winners')
      .select('*')
      .eq('round_id', round.id)
      .order('drawn_at', { ascending: false }),
  ])

  if (entriesRes.error) throw new Error(`讀取球池失敗：${entriesRes.error.message}`)
  if (winnersRes.error) throw new Error(`讀取中獎名單失敗：${winnersRes.error.message}`)

  const prizes =
    Array.isArray(round.prizes) && round.prizes.length > 0
      ? round.prizes
      : DEFAULT_LOTTERY_PRIZES.map((p) => ({ ...p }))

  return {
    roundId: round.id,
    title: round.title,
    registrationOpen: round.registration_open,
    phase: round.phase,
    activePrizeId: round.active_prize_id || prizes[0].id,
    activeWinnerId: round.active_winner_id,
    prizes,
    entries: ((entriesRes.data ?? []) as SupabaseEntryRow[]).map(mapEntryRow),
    winners: ((winnersRes.data ?? []) as SupabaseWinnerRow[]).map(mapWinnerRow),
    updatedAt: round.updated_at,
  }
}

export async function loadLotteryState(): Promise<LotteryRoundState> {
  if (isSupabaseConfigured()) {
    return fetchSupabaseState()
  }
  return readLocalState()
}

/**
 * Subscribe to real-time updates (Supabase Realtime in cloud mode; BroadcastChannel + storage in local mode).
 */
export function subscribeLotteryState(
  onUpdate: (state: LotteryRoundState) => void,
  onConfetti?: () => void,
): () => void {
  const client = getSupabaseClient()
  if (client) {
    let active = true
    let refreshTimer: number | null = null

    const triggerRefresh = () => {
      if (refreshTimer !== null) window.clearTimeout(refreshTimer)
      refreshTimer = window.setTimeout(() => {
        void fetchSupabaseState()
          .then((state) => {
            if (active) onUpdate(state)
          })
          .catch((err) => console.warn('[lotteryService] Realtime refresh error:', err))
      }, 120)
    }

    const dbChannel = client
      .channel('encore-lottery-db')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'lottery_rounds' }, triggerRefresh)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'lottery_entries' }, triggerRefresh)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'lottery_winners' }, triggerRefresh)
      .subscribe()

    const broadcastChannel = client
      .channel(SUPABASE_CONFETTI_CHANNEL)
      .on('broadcast', { event: 'confetti' }, () => {
        if (active) onConfetti?.()
      })
      .subscribe()

    // Lightweight safety poll every 8 seconds in case mobile wakes from sleep
    const pollInterval = window.setInterval(triggerRefresh, 8000)

    return () => {
      active = false
      if (refreshTimer !== null) window.clearTimeout(refreshTimer)
      window.clearInterval(pollInterval)
      void client.removeChannel(dbChannel)
      void client.removeChannel(broadcastChannel)
    }
  }

  // Local mode: listen to BroadcastChannel + storage event for multi-tab real-time sync
  const onStorage = (event: StorageEvent) => {
    if (event.key === LOCAL_STATE_KEY) {
      onUpdate(readLocalState())
    }
  }
  window.addEventListener('storage', onStorage)

  let bc: BroadcastChannel | null = null
  if (typeof BroadcastChannel !== 'undefined') {
    bc = new BroadcastChannel(BROADCAST_CHANNEL_NAME)
    bc.onmessage = (event: MessageEvent) => {
      const data = event.data as { type?: string; state?: LotteryRoundState } | null
      if (!data) return
      if (data.type === 'state' && data.state) {
        onUpdate(data.state)
      } else if (data.type === 'confetti') {
        onConfetti?.()
      }
    }
  }

  return () => {
    window.removeEventListener('storage', onStorage)
    bc?.close()
  }
}

/**
 * Join the active lottery round with layered foolproof duplicate prevention:
 * 1) localStorage ticket check (instant prevention on reload / re-scan)
 * 2) guest_id unique check
 * 3) normalized nickname unique check (handles LINE -> Safari browser switches)
 */
export async function joinLotteryRound(guest: GuestProfile): Promise<JoinLotteryResult> {
  const cleanName = normalizeNickname(guest.nickname)
  if (!cleanName) {
    throw new Error('請輸入你的暱稱')
  }

  const state = await loadLotteryState()

  // Layer 1: localStorage ticket check
  const localTicket = getLocalTicket(state.roundId)
  if (localTicket) {
    const serverMatch = state.entries.find((e) => e.id === localTicket.id || e.guestId === guest.id)
    if (serverMatch) {
      saveLocalTicket(serverMatch)
      return { entry: serverMatch, alreadyJoined: true, reason: 'local_ticket' }
    }
    // Entry was removed by host; clear stale local ticket and proceed
    clearLocalTicket(state.roundId)
  }

  const client = getSupabaseClient()
  if (client) {
    const { data, error } = await client.rpc('encore_join_lottery_round', {
      p_round_id: state.roundId,
      p_guest_id: guest.id,
      p_nickname: cleanName,
      p_avatar: guest.avatar,
      p_color: guest.color,
    })

    if (error) {
      if (error.message.includes('REGISTRATION_CLOSED')) {
        throw new Error('本場報名目前已暫停，請洽主持人開放！')
      }
      throw new Error(`加入抽獎失敗：${error.message}`)
    }

    const payload = data as {
      already_joined: boolean
      reason?: 'guest_id' | 'nickname'
      entry: SupabaseEntryRow
    }
    const entry = mapEntryRow(payload.entry)
    saveLocalTicket(entry)
    return {
      entry,
      alreadyJoined: Boolean(payload.already_joined),
      reason: payload.reason,
    }
  }

  // Local mode join
  const existingByGuest = state.entries.find((e) => e.guestId === guest.id)
  if (existingByGuest) {
    saveLocalTicket(existingByGuest)
    return { entry: existingByGuest, alreadyJoined: true, reason: 'guest_id' }
  }

  const lower = cleanName.toLowerCase()
  const existingByName = state.entries.find((e) => e.nickname.trim().toLowerCase() === lower)
  if (existingByName) {
    saveLocalTicket(existingByName)
    return { entry: existingByName, alreadyJoined: true, reason: 'nickname' }
  }

  if (!state.registrationOpen) {
    throw new Error('本場報名目前已暫停，請洽主持人開放！')
  }

  const maxBall = state.entries.reduce((max, item) => Math.max(max, item.ballNumber), 0)
  const newEntry: LotteryEntry = {
    id: generateUuid(),
    roundId: state.roundId,
    guestId: guest.id,
    ballNumber: maxBall + 1,
    nickname: cleanName,
    avatar: guest.avatar,
    color: guest.color,
    status: 'active',
    joinedAt: new Date().toISOString(),
  }

  writeLocalState({
    ...state,
    entries: [...state.entries, newEntry],
  })
  saveLocalTicket(newEntry)

  return { entry: newEntry, alreadyJoined: false }
}

// ============================================================================
// Host Authentication (Supabase Email/Password OR Local Demo PIN)
// ============================================================================

export interface HostAuthState {
  authenticated: boolean
  mode: LotterySyncMode
  email?: string
}

export async function getHostAuthState(): Promise<HostAuthState> {
  const client = getSupabaseClient()
  if (client) {
    const { data } = await client.auth.getSession()
    const user = data.session?.user
    return {
      authenticated: Boolean(user),
      mode: 'supabase',
      email: user?.email,
    }
  }

  const unlocked =
    typeof window !== 'undefined' && window.sessionStorage.getItem(LOCAL_HOST_SESSION_KEY) === '1'
  return {
    authenticated: unlocked,
    mode: 'local',
    email: unlocked ? 'local-host@preview' : undefined,
  }
}

export async function signInHostSupabase(email: string, password: string): Promise<HostAuthState> {
  const client = getSupabaseClient()
  if (!client) throw new Error('目前為本機預演模式，請使用預演 PIN 碼解鎖')
  const { data, error } = await client.auth.signInWithPassword({
    email: email.trim(),
    password,
  })
  if (error || !data.user) {
    throw new Error(error?.message || '帳號或密碼錯誤')
  }
  return {
    authenticated: true,
    mode: 'supabase',
    email: data.user.email,
  }
}

export function signInHostLocal(pin: string): HostAuthState {
  if (pin.trim() !== DEFAULT_LOCAL_HOST_PIN) {
    throw new Error(`預演主持人 PIN 碼錯誤（預設為 ${DEFAULT_LOCAL_HOST_PIN}）`)
  }
  if (typeof window !== 'undefined') {
    window.sessionStorage.setItem(LOCAL_HOST_SESSION_KEY, '1')
  }
  return {
    authenticated: true,
    mode: 'local',
    email: 'local-host@preview',
  }
}

export async function signOutHost(): Promise<void> {
  const client = getSupabaseClient()
  if (client) {
    await client.auth.signOut()
  }
  if (typeof window !== 'undefined') {
    window.sessionStorage.removeItem(LOCAL_HOST_SESSION_KEY)
  }
}

// ============================================================================
// Host Director Operations
// ============================================================================

export async function updateLotterySettings(patch: {
  title?: string
  registrationOpen?: boolean
  prizes?: LotteryPrize[]
  activePrizeId?: string
}): Promise<LotteryRoundState> {
  const state = await loadLotteryState()
  const client = getSupabaseClient()

  if (client) {
    const updatePayload: Record<string, unknown> = {
      updated_at: new Date().toISOString(),
    }
    if (patch.title !== undefined) updatePayload.title = patch.title
    if (patch.registrationOpen !== undefined) updatePayload.registration_open = patch.registrationOpen
    if (patch.prizes !== undefined) updatePayload.prizes = patch.prizes
    if (patch.activePrizeId !== undefined) updatePayload.active_prize_id = patch.activePrizeId

    const { error } = await client
      .from('lottery_rounds')
      .update(updatePayload)
      .eq('id', state.roundId)

    if (error) throw new Error(`更新設定失敗：${error.message}`)
    return fetchSupabaseState()
  }

  return writeLocalState({
    ...state,
    title: patch.title ?? state.title,
    registrationOpen: patch.registrationOpen ?? state.registrationOpen,
    prizes: patch.prizes ?? state.prizes,
    activePrizeId: patch.activePrizeId ?? state.activePrizeId,
  })
}

export async function startLotterySpin(prizeId: string): Promise<LotteryRoundState> {
  const state = await loadLotteryState()
  const activeCount = state.entries.filter((e) => e.status === 'active').length
  if (activeCount === 0) {
    throw new Error('球池裡目前沒有可抽的彩球！請先讓朋友加入或新增測試觀眾。')
  }

  const client = getSupabaseClient()
  if (client) {
    const { error } = await client
      .from('lottery_rounds')
      .update({
        phase: 'spinning',
        active_prize_id: prizeId,
        active_winner_id: null,
        updated_at: new Date().toISOString(),
      })
      .eq('id', state.roundId)

    if (error) throw new Error(`啟動搖球失敗：${error.message}`)
    return fetchSupabaseState()
  }

  return writeLocalState({
    ...state,
    phase: 'spinning',
    activePrizeId: prizeId,
    activeWinnerId: null,
  })
}

export async function drawLotteryWinner(prizeId: string): Promise<{
  state: LotteryRoundState
  winner: LotteryWinner
}> {
  const state = await loadLotteryState()
  const client = getSupabaseClient()

  if (client) {
    const { data, error } = await client.rpc('encore_draw_lottery_winner', {
      p_round_id: state.roundId,
      p_prize_id: prizeId,
    })
    if (error) {
      if (error.message.includes('NO_ACTIVE_ENTRIES')) {
        throw new Error('球池已空，沒有可抽的彩球了！')
      }
      throw new Error(`開獎失敗：${error.message}`)
    }
    const winner = mapWinnerRow(data as SupabaseWinnerRow)
    const nextState = await fetchSupabaseState()
    return { state: nextState, winner }
  }

  const activeEntries = state.entries.filter((e) => e.status === 'active')
  if (activeEntries.length === 0) {
    throw new Error('球池已空，沒有可抽的彩球了！')
  }

  const prize = state.prizes.find((p) => p.id === prizeId) ?? state.prizes[0]
  const pickIndex = Math.floor(Math.random() * activeEntries.length)
  const chosen = activeEntries[pickIndex]

  const winner: LotteryWinner = {
    id: generateUuid(),
    roundId: state.roundId,
    prizeId: prize.id,
    prizeTitle: prize.title,
    prizeRankLabel: prize.rankLabel,
    entryId: chosen.id,
    ballNumber: chosen.ballNumber,
    nickname: chosen.nickname,
    avatar: chosen.avatar,
    color: chosen.color,
    voided: false,
    drawnAt: new Date().toISOString(),
  }

  const nextState = writeLocalState({
    ...state,
    phase: 'revealing',
    activePrizeId: prize.id,
    activeWinnerId: winner.id,
    entries: state.entries.map((entry) =>
      entry.id === chosen.id ? { ...entry, status: 'won' } : entry,
    ),
    winners: [winner, ...state.winners],
  })

  return { state: nextState, winner }
}

export async function resetLotteryPhaseToIdle(): Promise<LotteryRoundState> {
  const state = await loadLotteryState()
  const client = getSupabaseClient()

  if (client) {
    const { error } = await client
      .from('lottery_rounds')
      .update({
        phase: 'idle',
        active_winner_id: null,
        updated_at: new Date().toISOString(),
      })
      .eq('id', state.roundId)

    if (error) throw new Error(`重置畫面失敗：${error.message}`)
    return fetchSupabaseState()
  }

  return writeLocalState({
    ...state,
    phase: 'idle',
    activeWinnerId: null,
  })
}

export async function voidWinnerForRedraw(winnerId: string): Promise<LotteryRoundState> {
  const state = await loadLotteryState()
  const target = state.winners.find((w) => w.id === winnerId)
  if (!target) return state

  const client = getSupabaseClient()
  if (client) {
    const [wRes, eRes, rRes] = await Promise.all([
      client.from('lottery_winners').update({ voided: true }).eq('id', winnerId),
      client.from('lottery_entries').update({ status: 'voided' }).eq('id', target.entryId),
      client
        .from('lottery_rounds')
        .update({
          phase: 'idle',
          active_winner_id: null,
          updated_at: new Date().toISOString(),
        })
        .eq('id', state.roundId),
    ])
    if (wRes.error) throw new Error(wRes.error.message)
    if (eRes.error) throw new Error(eRes.error.message)
    if (rRes.error) throw new Error(rRes.error.message)
    return fetchSupabaseState()
  }

  return writeLocalState({
    ...state,
    phase: 'idle',
    activeWinnerId: null,
    entries: state.entries.map((entry) =>
      entry.id === target.entryId ? { ...entry, status: 'voided' } : entry,
    ),
    winners: state.winners.map((w) => (w.id === winnerId ? { ...w, voided: true } : w)),
  })
}

export async function removeLotteryEntry(entryId: string): Promise<LotteryRoundState> {
  const state = await loadLotteryState()
  const client = getSupabaseClient()

  if (client) {
    const { error } = await client.from('lottery_entries').delete().eq('id', entryId)
    if (error) throw new Error(`移除參加者失敗：${error.message}`)
    return fetchSupabaseState()
  }

  return writeLocalState({
    ...state,
    entries: state.entries.filter((e) => e.id !== entryId),
    winners: state.winners.filter((w) => w.entryId !== entryId),
  })
}

export async function addManualParticipant(nickname: string, avatar?: string): Promise<LotteryRoundState> {
  const clean = normalizeNickname(nickname)
  if (!clean) throw new Error('請輸入參加者暱稱')

  const fakeProfile: GuestProfile = {
    id: `manual-${generateUuid()}`,
    nickname: clean,
    avatar: avatar || GUEST_AVATARS[Math.floor(Math.random() * GUEST_AVATARS.length)],
    color: GUEST_BALL_COLORS[Math.floor(Math.random() * GUEST_BALL_COLORS.length)],
    createdAt: new Date().toISOString(),
  }

  const client = getSupabaseClient()
  const state = await loadLotteryState()

  if (client) {
    const { error } = await client.rpc('encore_join_lottery_round', {
      p_round_id: state.roundId,
      p_guest_id: fakeProfile.id,
      p_nickname: fakeProfile.nickname,
      p_avatar: fakeProfile.avatar,
      p_color: fakeProfile.color,
    })
    if (error) throw new Error(`補登失敗：${error.message}`)
    return fetchSupabaseState()
  }

  const lower = clean.toLowerCase()
  if (state.entries.some((e) => e.nickname.trim().toLowerCase() === lower)) {
    throw new Error(`「${clean}」已經在球池裡囉`)
  }

  const maxBall = state.entries.reduce((max, item) => Math.max(max, item.ballNumber), 0)
  const entry: LotteryEntry = {
    id: generateUuid(),
    roundId: state.roundId,
    guestId: fakeProfile.id,
    ballNumber: maxBall + 1,
    nickname: fakeProfile.nickname,
    avatar: fakeProfile.avatar,
    color: fakeProfile.color,
    status: 'active',
    joinedAt: new Date().toISOString(),
  }

  return writeLocalState({
    ...state,
    entries: [...state.entries, entry],
  })
}

export async function seedDemoParticipants(count = 15): Promise<LotteryRoundState> {
  const state = await loadLotteryState()
  const existingNames = new Set(state.entries.map((e) => e.nickname.trim().toLowerCase()))
  let nextBall = state.entries.reduce((max, item) => Math.max(max, item.ballNumber), 0)

  const additions: LotteryEntry[] = []
  let idx = 0
  while (additions.length < count && idx < DEMO_NAMES.length * 3) {
    const base = DEMO_NAMES[idx % DEMO_NAMES.length]
    const suffix = idx >= DEMO_NAMES.length ? `${Math.floor(idx / DEMO_NAMES.length) + 1}` : ''
    const name = `${base}${suffix}`
    idx += 1
    if (existingNames.has(name.toLowerCase())) continue
    existingNames.add(name.toLowerCase())
    nextBall += 1

    additions.push({
      id: generateUuid(),
      roundId: state.roundId,
      guestId: `demo-${generateUuid()}`,
      ballNumber: nextBall,
      nickname: name,
      avatar: GUEST_AVATARS[(nextBall - 1) % GUEST_AVATARS.length],
      color: GUEST_BALL_COLORS[(nextBall - 1) % GUEST_BALL_COLORS.length],
      status: 'active',
      joinedAt: new Date().toISOString(),
    })
  }

  const client = getSupabaseClient()
  if (client) {
    for (const item of additions) {
      await client.rpc('encore_join_lottery_round', {
        p_round_id: state.roundId,
        p_guest_id: item.guestId,
        p_nickname: item.nickname,
        p_avatar: item.avatar,
        p_color: item.color,
      })
    }
    return fetchSupabaseState()
  }

  return writeLocalState({
    ...state,
    entries: [...state.entries, ...additions],
  })
}

export async function startNewLotteryRound(title?: string): Promise<LotteryRoundState> {
  const current = await loadLotteryState()
  const nextRoundId = `round-${Date.now().toString(36)}`
  const nextTitle = title?.trim() || current.title
  const nextPrizes = current.prizes.length > 0 ? current.prizes : DEFAULT_LOTTERY_PRIZES

  const client = getSupabaseClient()
  if (client) {
    await client.from('lottery_rounds').update({ is_current: false }).eq('is_current', true)
    const { error } = await client.from('lottery_rounds').insert({
      id: nextRoundId,
      title: nextTitle,
      is_current: true,
      registration_open: true,
      phase: 'idle',
      active_prize_id: nextPrizes[0].id,
      prizes: nextPrizes,
    })
    if (error) throw new Error(`建立新場次失敗：${error.message}`)
    return fetchSupabaseState()
  }

  const fresh = createInitialLocalState(nextRoundId, nextTitle)
  fresh.prizes = nextPrizes.map((p) => ({ ...p }))
  fresh.activePrizeId = nextPrizes[0].id
  return writeLocalState(fresh)
}

export async function broadcastLotteryConfetti(): Promise<void> {
  const client = getSupabaseClient()
  if (client) {
    const channel = client.channel(SUPABASE_CONFETTI_CHANNEL)
    await channel.subscribe()
    await channel.send({
      type: 'broadcast',
      event: 'confetti',
      payload: { at: Date.now() },
    })
    await client.removeChannel(channel)
    return
  }
  postLocalBroadcast({ type: 'confetti' })
}
