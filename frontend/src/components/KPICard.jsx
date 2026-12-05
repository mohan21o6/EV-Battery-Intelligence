const ACCENT_CLASSES = {
  primary: 'bg-[#E4572E]/10 text-[#E4572E] ring-[#E4572E]/25',
  secondary: 'bg-[#1F2A37]/10 text-[#1F2A37] ring-[#1F2A37]/20',
  healthy: 'bg-[#2E9E6B]/10 text-[#2E9E6B] ring-[#2E9E6B]/25',
  warning: 'bg-[#E0A21B]/10 text-[#E0A21B] ring-[#E0A21B]/30',
  critical: 'bg-[#D92D45]/10 text-[#D92D45] ring-[#D92D45]/25',
  // Backwards-compatible aliases mapped to Porcelain Signal tokens
  cyan: 'bg-[#1F2A37]/10 text-[#1F2A37] ring-[#1F2A37]/20',
  green: 'bg-[#2E9E6B]/10 text-[#2E9E6B] ring-[#2E9E6B]/25',
  amber: 'bg-[#E0A21B]/10 text-[#E0A21B] ring-[#E0A21B]/30',
  red: 'bg-[#D92D45]/10 text-[#D92D45] ring-[#D92D45]/25',
  slate: 'bg-[#5B6470]/10 text-[#5B6470] ring-[#5B6470]/25',
}

export default function KPICard({ label, value, unit, subtitle, icon: Icon, accent = 'secondary' }) {
  const accentStyle = ACCENT_CLASSES[accent] || ACCENT_CLASSES.secondary

  return (
    <div className="rounded-2xl border border-[#E3E6E2] bg-[#FFFFFF] p-4 shadow-sm transition hover:border-[#1F2A37]/35">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-semibold uppercase tracking-wide text-[#5B6470]">
            {label}
          </p>
          <div className="mt-2 flex items-baseline gap-1.5">
            <span className="font-mono text-2xl font-bold tracking-tight text-[#111827]">
              {value ?? '—'}
            </span>
            {unit && <span className="text-xs font-medium text-[#5B6470]">{unit}</span>}
          </div>
          {subtitle && <p className="mt-1 text-xs text-[#5B6470]">{subtitle}</p>}
        </div>
        {Icon && (
          <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ring-1 ${accentStyle}`}>
            <Icon className="h-5 w-5" />
          </div>
        )}
      </div>
    </div>
  )
}
