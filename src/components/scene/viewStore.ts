import { create } from 'zustand'

/** TABLE sees the whole board, TOP looks straight down, CHASE rides behind the active mover. */
export type CameraView = 'TABLE' | 'TOP' | 'CHASE'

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
  setCamera: (camera: CameraView) => void
  inspect: (index: number | null) => void
  hover: (index: number | null) => void
  setLaidOut: (laidOut: boolean) => void
  goFlat: () => void
}

export const useViewStore = create<ViewStore>()((set) => ({
  flat: !hasWebGL(),
  laidOut: false,
  camera: 'TABLE',
  shot: 0,
  inspecting: null,
  hovered: null,
  setCamera: (camera) => set((view) => ({ camera, shot: view.shot + 1 })),
  inspect: (inspecting) => set({ inspecting }),
  hover: (hovered) => set({ hovered }),
  setLaidOut: (laidOut) => set({ laidOut }),
  goFlat: () => set({ flat: true }),
}))
