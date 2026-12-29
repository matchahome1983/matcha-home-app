'use client'

import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react'

type Kind = 'info' | 'success' | 'error'
type Ctx = { toast: (msg: string, kind?: Kind) => void; confirm: (msg: string, opts?: { yes?: string; danger?: boolean }) => Promise<boolean> }
const C = createContext<Ctx>({ toast: (m) => console.log(m), confirm: async (m) => window.confirm(m) })
export const useToast = () => useContext(C)

// Friendly messages and confirm boxes in place of the browser's plain pop-ups.
export default function ToastProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<{ id: number; msg: string; kind: Kind }[]>([])
  const [ask, setAsk] = useState<{ msg: string; yes: string; danger: boolean } | null>(null)
  const resolver = useRef<((v: boolean) => void) | null>(null)
  const yesBtn = useRef<HTMLButtonElement>(null)

  const toast = useCallback((msg: string, kind: Kind = 'info') => {
    const id = Date.now() + Math.random()
    setItems(x => [...x.slice(-2), { id, msg, kind }])
    setTimeout(() => setItems(x => x.filter(i => i.id !== id)), kind === 'error' ? 7000 : 4000)
  }, [])
  const confirm = useCallback((msg: string, opts?: { yes?: string; danger?: boolean }) =>
    new Promise<boolean>(res => { resolver.current = res; setAsk({ msg, yes: opts?.yes || 'Yes', danger: !!opts?.danger }) }), [])
  const close = (v: boolean) => { resolver.current?.(v); resolver.current = null; setAsk(null) }
  useEffect(() => { if (ask) yesBtn.current?.focus() }, [ask])

  return (
    <C.Provider value={{ toast, confirm }}>
      {children}
      <div aria-live="polite" role="status" className="fixed z-[60] left-3 right-3 bottom-24 md:bottom-6 md:left-auto md:right-6 md:w-96 space-y-2 pointer-events-none">
        {items.map(i => (
          <div key={i.id} className={`pointer-events-auto rounded-2xl shadow-lg px-4 py-3 text-sm font-medium border ${i.kind === 'error' ? 'bg-red-50 text-red-900 border-red-200' : i.kind === 'success' ? 'bg-sage-soft text-ink border-matcha/30' : 'bg-surface text-ink border-line'}`}>{i.msg}</div>
        ))}
      </div>
      {ask && (
        <div className="fixed inset-0 z-[70] flex items-end sm:items-center justify-center p-4" role="alertdialog" aria-modal="true" aria-label={ask.msg} onKeyDown={e => e.key === 'Escape' && close(false)}>
          <button aria-label="Cancel" className="absolute inset-0 bg-black/40" onClick={() => close(false)} />
          <div className="relative bg-surface rounded-3xl shadow-2xl p-6 w-full max-w-sm">
            <p className="font-medium">{ask.msg}</p>
            <div className="flex gap-3 mt-5">
              <button onClick={() => close(false)} className="flex-1 border border-line rounded-full py-2.5 font-medium">Cancel</button>
              <button ref={yesBtn} onClick={() => close(true)} className={`flex-1 rounded-full py-2.5 font-semibold ${ask.danger ? 'bg-red-600 text-white' : 'bg-matcha text-matcha-foreground'}`}>{ask.yes}</button>
            </div>
          </div>
        </div>
      )}
    </C.Provider>
  )
}
