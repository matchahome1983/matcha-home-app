'use client'

import { useToast } from '@/components/toast'

// Wraps a sample card so nothing inside it can be clicked through to a real page.
export default function SampleGuard({ children, className = '' }: { children: React.ReactNode; className?: string }) {
  const { toast } = useToast()
  return (
    <div className={className} onClickCapture={e => { e.preventDefault(); e.stopPropagation(); toast('This is a sample, shown for preview only.') }}>
      {children}
    </div>
  )
}
