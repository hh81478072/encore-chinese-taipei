import { create } from 'zustand'
import { getStaticChannelsSync } from '../services/channelService'
import type { Channel } from '../types/channel'

export type TvPowerState = 'intro' | 'transition-quick' | 'transition-full' | 'on' | 'off'

interface TvStoreState {
  power: TvPowerState
  channels: Channel[]
  currentIndex: number
  volume: number
  muted: boolean
  remoteExpanded: boolean
  wallOpen: boolean
  infoOpen: boolean
  staticBurstKey: number
  osdVisible: boolean
  setPower: (power: TvPowerState) => void
  setChannels: (channels: Channel[]) => void
  selectChannelIndex: (index: number) => void
  selectChannelNumber: (number: number) => boolean
  nextChannel: () => void
  prevChannel: () => void
  adjustVolume: (delta: number) => void
  toggleMuted: () => void
  setRemoteExpanded: (expanded: boolean) => void
  setWallOpen: (open: boolean) => void
  setInfoOpen: (open: boolean) => void
  setOsdVisible: (visible: boolean) => void
}

function getInitialChannelIndex(channels: Channel[]): number {
  if (typeof window === 'undefined') return 0
  const params = new URLSearchParams(window.location.search)
  const chParam = Number(params.get('ch'))
  if (!Number.isNaN(chParam) && chParam > 0) {
    const found = channels.findIndex((c) => c.number === chParam)
    if (found >= 0) return found
  }
  return 0
}

const initialChannels = getStaticChannelsSync()
const isCompactViewport =
  typeof window !== 'undefined' && Math.min(window.innerWidth, window.innerHeight) <= 640

export const useTvStore = create<TvStoreState>((set, get) => ({
  power: 'intro',
  channels: initialChannels,
  currentIndex: getInitialChannelIndex(initialChannels),
  volume: 0.7,
  muted: false,
  remoteExpanded: !isCompactViewport,
  wallOpen: false,
  infoOpen: false,
  staticBurstKey: 0,
  osdVisible: true,

  setPower: (power) => set({ power, wallOpen: false, infoOpen: false }),

  setChannels: (channels) => {
    if (channels.length === 0) return
    const current = get().channels[get().currentIndex]
    const nextIdx = current
      ? Math.max(
          0,
          channels.findIndex((c) => c.number === current.number),
        )
      : 0
    set({ channels, currentIndex: nextIdx })
  },

  selectChannelIndex: (index) => {
    const { channels } = get()
    if (channels.length === 0) return
    const safeIdx = ((index % channels.length) + channels.length) % channels.length
    set((state) => ({
      currentIndex: safeIdx,
      staticBurstKey: state.staticBurstKey + 1,
      osdVisible: true,
      wallOpen: false,
    }))
  },

  selectChannelNumber: (number) => {
    const idx = get().channels.findIndex((c) => c.number === number)
    if (idx === -1) return false
    get().selectChannelIndex(idx)
    return true
  },

  nextChannel: () => get().selectChannelIndex(get().currentIndex + 1),
  prevChannel: () => get().selectChannelIndex(get().currentIndex - 1),

  adjustVolume: (delta) =>
    set((state) => ({
      volume: Math.max(0, Math.min(1, Number((state.volume + delta).toFixed(2)))),
      muted: false,
      osdVisible: true,
    })),

  toggleMuted: () => set((state) => ({ muted: !state.muted, osdVisible: true })),
  setRemoteExpanded: (remoteExpanded) => set({ remoteExpanded }),
  setWallOpen: (wallOpen) => set({ wallOpen, infoOpen: false }),
  setInfoOpen: (infoOpen) => set({ infoOpen, wallOpen: false }),
  setOsdVisible: (osdVisible) => set({ osdVisible }),
}))
