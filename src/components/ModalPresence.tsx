import { useEffect, useRef, useState, type ReactNode } from 'react'

const EXIT_MS = 210

export function ModalPresence({ open, children }: { open: boolean; children: ReactNode }) {
  const [present, setPresent] = useState(open)
  const [leaving, setLeaving] = useState(false)
  const snapshot = useRef<ReactNode>(children)

  useEffect(() => {
    if (open) snapshot.current = children
  }, [open, children])

  useEffect(() => {
    if (open) {
      setPresent(true)
      setLeaving(false)
      return
    }
    if (!present) return
    setLeaving(true)
    const timer = window.setTimeout(() => {
      setPresent(false)
      setLeaving(false)
    }, EXIT_MS)
    return () => window.clearTimeout(timer)
  }, [open, present])

  if (!present) return null

  return (
    <div className={leaving ? 'modal-presence leaving' : 'modal-presence'}>
      {open ? children : snapshot.current}
    </div>
  )
}
