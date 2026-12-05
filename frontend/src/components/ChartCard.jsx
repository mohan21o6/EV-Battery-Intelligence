export default function ChartCard({ title, subtitle, badge, action, children, className = '' }) {
  return (
    <section
      className={`flex flex-col rounded-2xl border border-[#E3E6E2] bg-[#FFFFFF] p-5 shadow-sm ${className}`}
    >
      <div className="mb-4 flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-sm font-semibold text-[#111827] sm:text-base">{title}</h2>
            {badge && (
              <span className="rounded-full bg-[#1F2A37]/10 px-2.5 py-0.5 text-[11px] font-semibold text-[#1F2A37] ring-1 ring-[#1F2A37]/15">
                {badge}
              </span>
            )}
          </div>
          {subtitle && <p className="mt-0.5 text-xs text-[#5B6470]">{subtitle}</p>}
        </div>
        {action && <div className="shrink-0">{action}</div>}
      </div>
      <div className="min-h-0 flex-1">{children}</div>
    </section>
  )
}
