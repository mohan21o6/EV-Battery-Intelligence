import { AlertTriangle, RefreshCw } from 'lucide-react'

export default function ErrorState({ message, onRetry }) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-[#D92D45]/30 bg-[#FFFFFF] p-8 text-center shadow-sm">
      <div className="flex h-11 w-11 items-center justify-center rounded-full bg-[#D92D45]/10 text-[#D92D45]">
        <AlertTriangle className="h-5 w-5" />
      </div>
      <div>
        <h3 className="text-sm font-semibold text-[#111827]">Unable to load analytics data</h3>
        <p className="mt-1 max-w-md text-xs text-[#5B6470]">
          {message || 'Ensure the Flask backend is running on http://127.0.0.1:5000 and retry.'}
        </p>
      </div>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="inline-flex items-center gap-1.5 rounded-xl bg-[#E4572E] px-4 py-2 text-xs font-semibold text-[#FFFFFF] transition hover:bg-[#cf4a23] focus:outline-none focus:ring-2 focus:ring-[#E4572E]/40"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          Retry Request
        </button>
      )}
    </div>
  )
}
