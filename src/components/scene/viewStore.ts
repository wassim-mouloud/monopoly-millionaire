import { create } from 'zustand'

/** BOARD fills the screen with the whole board, CHASE rides behind the active mover. */
export type CameraView = 'BOARD' | 'CHASE'

function hasWebGL(): boolean {
  if (typeof document === 'undefined') return false
  try {
    return document.createElement('canvas').getContext('webgl2') !== null
  } catch {
    return false
  }
}

interface ViewStore {
  /** No 3D here, so the drawn board is used instead. */
  flat: boolean
  /** The board has finished unfolding, so play can begin. */
  laidOut: boolean
  camera: CameraView
  /** Goes up whenever a view is picked, even the same one again, to undo any dragging. */
  shot: number
  /** The property whose deed is open. */
  inspecting: number | null
  /** The space under the pointer or keyboard focus. */
  hovered: number | null
  /** The player whose properties stand out on the board. */
  spotlight: number | null
  /** For a joke, a friend's portrait is on the money. */
  banker: boolean
  setCamera: (camera: CameraView) => void
  inspect: (index: number | null) => void
  hover: (index: number | null) => void
  setBanker: (banker: boolean) => void
  setSpotlight: (player: number | null) => void
  setLaidOut: (laidOut: boolean) => void
  goFlat: () => void
}

export const useViewStore = create<ViewStore>()((set) => ({
  flat: !hasWebGL(),
  laidOut: false,
  camera: 'BOARD',
  shot: 0,
  inspecting: null,
  hovered: null,
  spotlight: null,
  banker: false,
  setCamera: (camera) => set((view) => ({ camera, shot: view.shot + 1 })),
  inspect: (inspecting) => set({ inspecting }),
  hover: (hovered) => set({ hovered }),
  setBanker: (banker) => set({ banker }),
  setSpotlight: (spotlight) => set({ spotlight }),
  setLaidOut: (laidOut) => set({ laidOut }),
  goFlat: () => set({ flat: true }),
}))
