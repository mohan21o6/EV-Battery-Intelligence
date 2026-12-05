import { ArrowUpDown, ArrowUp, ArrowDown } from 'lucide-react'

export default function DataTable({
  columns = [],
  rows = [],
  sortBy,
  sortDir,
  onSort,
  emptyMessage = 'No matching records found.',
}) {
  if (!rows.length) {
    return (
      <div className="rounded-xl border border-dashed border-[#E3E6E2] bg-[#F4F5F3] p-8 text-center text-sm text-[#5B6470]">
        {emptyMessage}
      </div>
    )
  }

  return (
    <div className="max-h-[460px] overflow-auto rounded-xl border border-[#E3E6E2]">
      <table className="min-w-full divide-y divide-[#E3E6E2] text-left text-xs">
        <thead className="sticky top-0 z-10 bg-[#F4F5F3]">
          <tr>
            {columns.map((col) => {
              const key = typeof col === 'string' ? col : col.key
              const label = typeof col === 'string' ? col : col.label || col.key
              const sortable = typeof col === 'string' ? Boolean(onSort) : col.sortable !== false && Boolean(onSort)
              const active = sortBy === key

              return (
                <th key={key} className="whitespace-nowrap px-3.5 py-2.5 font-semibold text-[#111827]">
                  {sortable ? (
                    <button
                      type="button"
                      onClick={() => onSort(key)}
                      className="inline-flex items-center gap-1 hover:text-[#E4572E] focus:outline-none"
                    >
                      <span>{label}</span>
                      {active ? (
                        sortDir === 'asc' ? (
                          <ArrowUp className="h-3.5 w-3.5 text-[#E4572E]" />
                        ) : (
                          <ArrowDown className="h-3.5 w-3.5 text-[#E4572E]" />
                        )
                      ) : (
                        <ArrowUpDown className="h-3 w-3 text-[#9AA5B1]" />
                      )}
                    </button>
                  ) : (
                    label
                  )}
                </th>
              )
            })}
          </tr>
        </thead>
        <tbody className="divide-y divide-[#E3E6E2] bg-[#FFFFFF]">
          {rows.map((row, idx) => (
            <tr key={idx} className="transition-colors hover:bg-[#F4F5F3]/80">
              {columns.map((col) => {
                const key = typeof col === 'string' ? col : col.key
                const render = typeof col === 'object' ? col.render : null
                const val = row[key]
                return (
                  <td key={key} className="whitespace-nowrap px-3.5 py-2 font-mono text-[11px] text-[#1F2A37]">
                    {render ? render(val, row) : val === null || val === undefined || val === '' ? 'NULL' : String(val)}
                  </td>
                )
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
