import { Menu, RefreshCw, Database } from 'lucide-react'

export default function Navbar({ title, subtitle, onMenuClick, onRefresh, apiStatus }) {
  return (
    <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-[#E3E6E2] bg-[#FFFFFF] px-4 sm:px-6">
      <div className="flex min-w-0 items-center gap-3">
        <button
          type="button"
          onClick={onMenuClick}
          className="rounded-lg p-2 text-[#5B6470] hover:bg-[#F4F5F3] hover:text-[#111827] focus:outline-none focus:ring-2 focus:ring-[#E4572E]/40 lg:hidden"
          aria-label="Open navigation menu"
        >
          <Menu className="h-5 w-5" />
        </button>
        <div className="min-w-0">
          <h1 className="truncate text-base font-semibold text-[#111827] sm:text-lg">
            {title}
          </h1>
          {subtitle && (
            <p className="hidden truncate text-xs text-[#5B6470] sm:block">
              {subtitle}
            </p>
          )}
        </div>
      </div>

      <div className="flex items-center gap-2 sm:gap-3">
        <div
          className={`hidden items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium ring-1 sm:flex ${
            apiStatus === 'ok'
              ? 'bg-[#2E9E6B]/10 text-[#2E9E6B] ring-[#2E9E6B]/30'
              : apiStatus === 'error'
              ? 'bg-[#D92D45]/10 text-[#D92D45] ring-[#D92D45]/30'
              : 'bg-[#E0A21B]/10 text-[#E0A21B] ring-[#E0A21B]/30'
          }`}
          title="SQLite Read-Only API Connection"
        >
          <Database className="h-3.5 w-3.5" />
          <span>
            {apiStatus === 'ok'
              ? 'SQLite Live (RO)'
              : apiStatus === 'error'
              ? 'API Offline'
              : 'API Checking...'}
          </span>
        </div>

        {onRefresh && (
          <button
            type="button"
            onClick={onRefresh}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#E3E6E2] bg-[#FFFFFF] px-3 py-1.5 text-xs font-semibold text-[#1F2A37] transition hover:border-[#E4572E] hover:text-[#E4572E] focus:outline-none focus:ring-2 focus:ring-[#E4572E]/40"
            title="Refresh page data"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Refresh</span>
          </button>
        )}
      </div>
    </header>
  )
}
