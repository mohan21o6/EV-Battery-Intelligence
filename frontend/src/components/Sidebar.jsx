import { NavLink } from 'react-router-dom'
import {
  LayoutDashboard,
  BatteryCharging,
  TrendingDown,
  Gauge,
  Zap,
  Database,
  Info,
  X,
  ExternalLink,
} from 'lucide-react'

const NAV_ITEMS = [
  { to: '/', label: 'Overview Dashboard', icon: LayoutDashboard, end: true },
  { to: '/battery-health', label: 'Battery Health', icon: BatteryCharging },
  { to: '/degradation', label: 'Degradation Analysis', icon: TrendingDown },
  { to: '/range-analysis', label: 'EV Range Analysis', icon: Gauge },
  { to: '/charging-analysis', label: 'Charging Analysis', icon: Zap },
  { to: '/data-explorer', label: 'Data Explorer', icon: Database },
  { to: '/about', label: 'About Project', icon: Info },
]

export default function Sidebar({ open, onClose }) {
  return (
    <>
      {open && (
        <div
          className="fixed inset-0 z-40 bg-[#111827]/40 backdrop-blur-[1px] lg:hidden"
          onClick={onClose}
          aria-hidden="true"
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-64 flex-col border-r border-[#E3E6E2] bg-[#FFFFFF] transition-transform duration-200 lg:static lg:translate-x-0 ${
          open ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex h-16 items-center justify-between border-b border-[#E3E6E2] px-5">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#1F2A37] text-[#FFFFFF]">
              <BatteryCharging className="h-5 w-5" />
            </div>
            <div>
              <div className="text-sm font-bold tracking-tight text-[#111827]">
                EV Battery Intelligence
              </div>
              <div className="text-[11px] font-medium text-[#5B6470]">
                Charge &amp; Range Platform
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-[#5B6470] hover:bg-[#F4F5F3] hover:text-[#111827] focus:outline-none focus:ring-2 focus:ring-[#E4572E]/40 lg:hidden"
            aria-label="Close navigation menu"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
          <div className="px-3 pb-2 text-[11px] font-semibold uppercase tracking-wider text-[#5B6470]">
            Analytics Modules
          </div>
          {NAV_ITEMS.map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              onClick={onClose}
              className={({ isActive }) =>
                `group flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors focus:outline-none focus:ring-2 focus:ring-[#E4572E]/40 ${
                  isActive
                    ? 'bg-[#E4572E]/10 text-[#E4572E] ring-1 ring-[#E4572E]/25'
                    : 'text-[#5B6470] hover:bg-[#F4F5F3] hover:text-[#111827]'
                }`
              }
            >
              <Icon className="h-4 w-4 shrink-0" />
              <span>{label}</span>
            </NavLink>
          ))}
        </nav>

        <div className="border-t border-[#E3E6E2] p-4">
          <a
            href="https://public.tableau.com/app/profile/mohan.sai.nagidi/viz/EVBatteryChargeandRangeAnalysis/Story1?publish=yes"
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center justify-between rounded-xl border border-[#E3E6E2] bg-[#F4F5F3] px-3 py-2.5 text-xs font-semibold text-[#1F2A37] transition hover:border-[#E4572E] hover:text-[#E4572E] focus:outline-none focus:ring-2 focus:ring-[#E4572E]/40"
          >
            <span>Tableau Public Story</span>
            <ExternalLink className="h-3.5 w-3.5" />
          </a>
        </div>
      </aside>
    </>
  )
}
