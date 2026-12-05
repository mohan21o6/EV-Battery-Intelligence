export default function Footer() {
  return (
    <footer className="border-t border-[#E3E6E2] bg-[#FFFFFF] px-6 py-3 text-xs text-[#5B6470]">
      <div className="flex flex-col items-start justify-between gap-1 sm:flex-row sm:items-center">
        <span className="font-medium text-[#1F2A37]">
          EV Battery Intelligence — Charge &amp; Range Analytics Platform
        </span>
        <span>Source: database/ev_analysis.db (Read-Only SQLite) • 32,735 verified records</span>
      </div>
    </footer>
  )
}
