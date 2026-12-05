import { Filter, RotateCcw } from 'lucide-react'

export default function FilterPanel({ fields = [], values = {}, onChange, onReset, summaryText }) {
  const hasActiveFilters = Object.values(values).some((v) => v !== '' && v !== 'all' && v !== undefined)

  return (
    <div className="rounded-2xl border border-[#E3E6E2] bg-[#FFFFFF] p-4 shadow-sm">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#1F2A37]">
          <Filter className="h-3.5 w-3.5 text-[#E4572E]" />
          <span>Interactive Filters</span>
          {summaryText && (
            <span className="ml-2 rounded-full border border-[#E3E6E2] bg-[#F4F5F3] px-2.5 py-0.5 text-[11px] font-medium normal-case text-[#5B6470]">
              {summaryText}
            </span>
          )}
        </div>

        {hasActiveFilters && (
          <button
            type="button"
            onClick={onReset}
            className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-semibold text-[#E4572E] transition hover:bg-[#E4572E]/10 focus:outline-none focus:ring-2 focus:ring-[#E4572E]/40"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset Filters
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {fields.map((field) => (
          <div key={field.key} className="flex flex-col gap-1">
            <label htmlFor={`filter-${field.key}`} className="text-xs font-medium text-[#5B6470]">
              {field.label}
            </label>
            {field.type === 'date' ? (
              <input
                id={`filter-${field.key}`}
                type="date"
                value={values[field.key] || ''}
                min={field.min}
                max={field.max}
                onChange={(e) => onChange(field.key, e.target.value)}
                className="rounded-xl border border-[#E3E6E2] bg-[#F4F5F3] px-3 py-2 text-xs text-[#111827] outline-none transition focus:border-[#E4572E] focus:bg-[#FFFFFF] focus:ring-2 focus:ring-[#E4572E]/20"
              />
            ) : (
              <select
                id={`filter-${field.key}`}
                value={values[field.key] ?? ''}
                onChange={(e) => onChange(field.key, e.target.value)}
                className="rounded-xl border border-[#E3E6E2] bg-[#F4F5F3] px-3 py-2 text-xs text-[#111827] outline-none transition focus:border-[#E4572E] focus:bg-[#FFFFFF] focus:ring-2 focus:ring-[#E4572E]/20"
              >
                <option value="">All ({field.allLabel || 'All'})</option>
                {(field.options || []).map((opt) => {
                  const optVal = typeof opt === 'object' ? opt.value : opt
                  const optLabel = typeof opt === 'object' ? opt.label : opt
                  return (
                    <option key={String(optVal)} value={String(optVal)}>
                      {optLabel}
                    </option>
                  )
                })}
              </select>
            )}
          </div>
        ))}
      </div>
    </div>
  )
}
