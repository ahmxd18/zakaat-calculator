/**
 * madhab.tsx
 * Context for the user's selected school of Fiqh (madhab).
 * Persists to localStorage. Provides the selected madhab globally.
 */
import { createContext, useContext, useState, useEffect, type ReactNode } from "react"
import { MADHABS, type Madhab, type MadhabMeta } from "../constants/madhab"

export { MADHABS }
export type { Madhab, MadhabMeta }

// ── Context ──────────────────────────────────────────────────────────────────

interface MadhabContextValue {
  saveFailed: boolean
  madhab: Madhab
  madhabMeta: MadhabMeta
  setMadhab: (madhab: Madhab) => void
}

const MadhabContext = createContext<MadhabContextValue | undefined>(undefined)

const STORAGE_KEY = "zakaat_madhab"

function getInitialMadhab(): Madhab {
  try {
    const stored = localStorage.getItem(STORAGE_KEY)
    if (stored && MADHABS.some((m) => m.code === stored)) return stored as Madhab
  } catch (error) {
    console.error("Unable to read the saved madhab preference.", error)
  }
  return "default"
}

// ── Provider ──────────────────────────────────────────────────────────────────

export function MadhabProvider({ children }: { children: ReactNode }) {
  const [madhab, setMadhabState] = useState<Madhab>(getInitialMadhab)

  const [saveFailed, setSaveFailed] = useState(false)
  useEffect(() => {
    const changed = (event: StorageEvent) => {
      if (event.storageArea !== localStorage || (event.key !== STORAGE_KEY && event.key !== null)) return
      if (event.newValue === null) setMadhabState("default")
      else if (MADHABS.some(m => m.code === event.newValue)) setMadhabState(event.newValue as Madhab)
    }
    window.addEventListener("storage", changed)
    return () => window.removeEventListener("storage", changed)
  }, [])
  const setMadhab = (m: Madhab) => {
    if (!MADHABS.some(school => school.code === m)) return
    setMadhabState(m)
    try {
      localStorage.setItem(STORAGE_KEY, m)
      setSaveFailed(false)
    } catch { setSaveFailed(true) }
  }

  const madhabMeta = MADHABS.find((m) => m.code === madhab)
  if (!madhabMeta) throw new Error(`No madhab configuration found for "${madhab}".`)

  return (
    <MadhabContext.Provider value={{ madhab, madhabMeta, setMadhab, saveFailed }}>
      {children}
    </MadhabContext.Provider>
  )
}

// ── Hooks ────────────────────────────────────────────────────────────────────

export function useMadhab() {
  const ctx = useContext(MadhabContext)
  if (!ctx) throw new Error("useMadhab must be used within MadhabProvider")
  return ctx
}
