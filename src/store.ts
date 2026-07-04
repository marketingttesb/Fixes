import { create } from 'zustand'

export type Theme = 'light' | 'dark'

export type PdfFile = {
  path: string
  name: string
  bytes: Uint8Array
}

type State = {
  file: PdfFile | null
  numPages: number
  currentPage: number
  zoom: number
  theme: Theme
  setFile: (file: PdfFile, numPages: number) => void
  clearFile: () => void
  setCurrentPage: (n: number) => void
  goNextPage: () => void
  goPrevPage: () => void
  setZoom: (z: number) => void
  setTheme: (t: Theme) => void
}

const ZOOM_MIN = 0.5
const ZOOM_MAX = 3.0

export const useStore = create<State>((set) => ({
  file: null,
  numPages: 0,
  currentPage: 1,
  zoom: 0.75,
  theme: 'light',
  setFile: (file, numPages) =>
    set({ file, numPages, currentPage: 1 }),
  clearFile: () =>
    set({ file: null, numPages: 0, currentPage: 1 }),
  setCurrentPage: (n) => set({ currentPage: n }),
  goNextPage: () => set((s) => ({ currentPage: Math.min(s.numPages, s.currentPage + 1) })),
  goPrevPage: () => set((s) => ({ currentPage: Math.max(1, s.currentPage - 1) })),
  setZoom: (z) => set({ zoom: Math.min(ZOOM_MAX, Math.max(ZOOM_MIN, z)) }),
  setTheme: (t) => set({ theme: t }),
}))

export { ZOOM_MIN, ZOOM_MAX }
