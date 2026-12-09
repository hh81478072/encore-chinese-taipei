export interface GuestProfile {
  /** Stable per-device UUID stored in localStorage to prevent accidental duplicate joins */
  id: string
  nickname: string
  avatar: string
  color: string
  createdAt: string
}

export interface LotteryPrize {
  id: string
  rankLabel: string
  title: string
  subtitle: string
  quantity: number
  accentColor: string
}

export type LotteryEntryStatus = 'active' | 'won' | 'voided'

export interface LotteryEntry {
  id: string
  roundId: string
  guestId: string
  ballNumber: number
  nickname: string
  avatar: string
  color: string
  status: LotteryEntryStatus
  joinedAt: string
}

export interface LotteryWinner {
  id: string
  roundId: string
  prizeId: string
  prizeTitle: string
  prizeRankLabel: string
  entryId: string
  ballNumber: number
  nickname: string
  avatar: string
  color: string
  voided: boolean
  drawnAt: string
}

export type LotteryPhase = 'idle' | 'spinning' | 'revealing'

export interface LotteryRoundState {
  roundId: string
  title: string
  registrationOpen: boolean
  phase: LotteryPhase
  activePrizeId: string
  activeWinnerId: string | null
  prizes: LotteryPrize[]
  entries: LotteryEntry[]
  winners: LotteryWinner[]
  updatedAt: string
}

export type JoinDuplicateReason = 'local_ticket' | 'guest_id' | 'nickname'

export interface JoinLotteryResult {
  entry: LotteryEntry
  alreadyJoined: boolean
  reason?: JoinDuplicateReason
}
