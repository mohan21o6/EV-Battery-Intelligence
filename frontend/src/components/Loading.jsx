import { Loader2 } from 'lucide-react'

export default function Loading({ message = 'Loading analytics from SQLite...' }) {
  return (
    <div className="flex min-h-[240px] flex-col items-center justify-center gap-3 rounded-2xl border border-[#E3E6E2] bg-[#FFFFFF] p-8 shadow-sm">
      <Loader2 className="h-7 w-7 animate-spin text-[#E4572E]" />
      <p className="text-sm font-medium text-[#5B6470]">{message}</p>
    </div>
  )
}
