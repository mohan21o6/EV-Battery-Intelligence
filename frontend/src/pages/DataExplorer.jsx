import { useState } from 'react'
import { Download, Search, ChevronLeft, ChevronRight, Table2 } from 'lucide-react'
import DashboardLayout from '../layouts/DashboardLayout'
import ChartCard from '../components/ChartCard'
import DataTable from '../components/DataTable'
import Loading from '../components/Loading'
import ErrorState from '../components/ErrorState'
import { api } from '../services/api'
import { useApi } from '../hooks/useApi'

export default function DataExplorer() {
  const [table, setTable] = useState('battery_data')
  const [searchInput, setSearchInput] = useState('')
  const [search, setSearch] = useState('')
  const [filterCol, setFilterCol] = useState('')
  const [filterVal, setFilterVal] = useState('')
  const [sortBy, setSortBy] = useState('')
  const [sortDir, setSortDir] = useState('asc')
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(20)

  const { data: tablesData } = useApi(() => api.getExplorerTables(), [])
  const { data: schemaData } = useApi(() => api.getExplorerSchema(table), [table])

  const { data, loading, error, refresh } = useApi(
    () =>
      api.getExplorerData({
        table,
        page,
        page_size: pageSize,
        search,
        filter_col: filterCol,
        filter_val: filterVal,
        sort_by: sortBy,
        sort_dir: sortDir,
      }),
    [table, page, pageSize, search, filterCol, filterVal, sortBy, sortDir]
  )

  const tables = tablesData?.tables || []
  const schemaCols = schemaData?.columns || []
  const rows = data?.rows || []
  const pagination = data?.pagination || { page: 1, total_pages: 1, total_filtered: 0 }

  const handleTableChange = (nextTable) => {
    setTable(nextTable)
    setPage(1)
    setSortBy('')
    setSortDir('asc')
    setFilterCol('')
    setFilterVal('')
    setSearch('')
    setSearchInput('')
  }

  const handleSort = (colName) => {
    if (sortBy === colName) {
      setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'))
    } else {
      setSortBy(colName)
      setSortDir('asc')
    }
    setPage(1)
  }

  const handleSearchSubmit = (e) => {
    e.preventDefault()
    setSearch(searchInput)
    setPage(1)
  }

  const exportUrl = api.getExplorerExportUrl({
    table,
    search,
    filter_col: filterCol,
    filter_val: filterVal,
    sort_by: sortBy,
    sort_dir: sortDir,
  })

  return (
    <DashboardLayout
      title="Data Explorer"
      subtitle="Parameterized read-only explorer across all 5 SQLite tables with schema viewer and CSV export"
      onRefresh={refresh}
    >
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
        {tables.map((t) => (
          <button
            key={t.name}
            type="button"
            onClick={() => handleTableChange(t.name)}
            className={`rounded-2xl border p-3.5 text-left transition focus:outline-none focus:ring-2 focus:ring-[#E4572E]/30 ${
              table === t.name
                ? 'border-[#E4572E] bg-[#FFFFFF] ring-2 ring-[#E4572E]/20'
                : 'border-[#E3E6E2] bg-[#FFFFFF] hover:border-[#1F2A37]/40'
            }`}
          >
            <div className="flex items-center justify-between">
              <span
                className={`font-mono text-xs font-semibold ${
                  table === t.name ? 'text-[#E4572E]' : 'text-[#111827]'
                }`}
              >
                {t.name}
              </span>
              <Table2
                className={`h-3.5 w-3.5 ${
                  table === t.name ? 'text-[#E4572E]' : 'text-[#5B6470]'
                }`}
              />
            </div>
            <div className="mt-1.5 text-[11px] text-[#5B6470]">
              {t.row_count.toLocaleString()} rows • {t.column_count} cols
            </div>
          </button>
        ))}
      </div>

      <div className="rounded-2xl border border-[#E3E6E2] bg-[#FFFFFF] p-4 shadow-sm">
        <div className="flex flex-wrap items-end gap-3">
          <form onSubmit={handleSearchSubmit} className="flex min-w-[220px] flex-1 flex-col gap-1">
            <label className="text-xs font-medium text-[#5B6470]">Search All Columns</label>
            <div className="flex gap-2">
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute left-3 top-2.5 h-3.5 w-3.5 text-[#5B6470]" />
                <input
                  type="text"
                  value={searchInput}
                  onChange={(e) => setSearchInput(e.target.value)}
                  placeholder={`Search inside ${table}...`}
                  className="w-full rounded-xl border border-[#E3E6E2] bg-[#F4F5F3] py-2 pl-8 pr-3 text-xs text-[#111827] outline-none transition focus:border-[#E4572E] focus:bg-[#FFFFFF] focus:ring-2 focus:ring-[#E4572E]/20"
                />
              </div>
              <button
                type="submit"
                className="rounded-xl bg-[#E4572E] px-4 py-2 text-xs font-semibold text-[#FFFFFF] transition hover:bg-[#cf4a23] focus:outline-none focus:ring-2 focus:ring-[#E4572E]/40"
              >
                Search
              </button>
            </div>
          </form>

          <div className="flex min-w-[160px] flex-col gap-1">
            <label className="text-xs font-medium text-[#5B6470]">Filter Column</label>
            <select
              value={filterCol}
              onChange={(e) => {
                setFilterCol(e.target.value)
                setPage(1)
              }}
              className="rounded-xl border border-[#E3E6E2] bg-[#F4F5F3] px-3 py-2 text-xs text-[#111827] focus:border-[#E4572E] focus:bg-[#FFFFFF] focus:outline-none"
            >
              <option value="">None</option>
              {schemaCols.map((c) => (
                <option key={c.name} value={c.name}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          <div className="flex min-w-[160px] flex-col gap-1">
            <label className="text-xs font-medium text-[#5B6470]">Column Contains</label>
            <input
              type="text"
              value={filterVal}
              disabled={!filterCol}
              onChange={(e) => {
                setFilterVal(e.target.value)
                setPage(1)
              }}
              placeholder="Filter value..."
              className="rounded-xl border border-[#E3E6E2] bg-[#F4F5F3] px-3 py-2 text-xs text-[#111827] focus:border-[#E4572E] focus:bg-[#FFFFFF] focus:outline-none disabled:cursor-not-allowed disabled:opacity-50"
            />
          </div>

          <div className="flex flex-col gap-1">
            <label className="text-xs font-medium text-[#5B6470]">Rows / Page</label>
            <select
              value={pageSize}
              onChange={(e) => {
                setPageSize(Number(e.target.value))
                setPage(1)
              }}
              className="rounded-xl border border-[#E3E6E2] bg-[#F4F5F3] px-3 py-2 text-xs text-[#111827] focus:border-[#E4572E] focus:bg-[#FFFFFF] focus:outline-none"
            >
              {[10, 20, 50, 100].map((sz) => (
                <option key={sz} value={sz}>
                  {sz}
                </option>
              ))}
            </select>
          </div>

          <a
            href={exportUrl}
            download
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#1F2A37] bg-[#1F2A37] px-3.5 py-2 text-xs font-semibold text-[#FFFFFF] transition hover:bg-[#111827] focus:outline-none focus:ring-2 focus:ring-[#1F2A37]/30"
          >
            <Download className="h-3.5 w-3.5" />
            Export CSV
          </a>
        </div>
      </div>

      {loading && <Loading />}
      {!loading && error && <ErrorState message={error} onRetry={refresh} />}

      {!loading && !error && data && (
        <ChartCard
          title={`Table: ${table}`}
          subtitle={`${pagination.total_filtered.toLocaleString()} matching rows • Page ${pagination.page} of ${pagination.total_pages}`}
        >
          <DataTable
            columns={schemaCols.map((c) => c.name)}
            rows={rows}
            sortBy={sortBy}
            sortDir={sortDir}
            onSort={handleSort}
          />

          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 text-xs text-[#5B6470]">
            <span>
              Showing page <strong className="font-mono text-[#111827]">{pagination.page}</strong> of{' '}
              <strong className="font-mono text-[#111827]">{pagination.total_pages}</strong> (
              {pagination.total_filtered.toLocaleString()} records)
            </span>

            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="inline-flex items-center gap-1 rounded-lg border border-[#E3E6E2] bg-[#FFFFFF] px-3 py-1.5 font-semibold text-[#1F2A37] transition hover:border-[#E4572E] hover:text-[#E4572E] disabled:cursor-not-allowed disabled:opacity-40"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
                Previous
              </button>
              <button
                type="button"
                disabled={page >= pagination.total_pages}
                onClick={() => setPage((p) => Math.min(pagination.total_pages, p + 1))}
                className="inline-flex items-center gap-1 rounded-lg border border-[#E3E6E2] bg-[#FFFFFF] px-3 py-1.5 font-semibold text-[#1F2A37] transition hover:border-[#E4572E] hover:text-[#E4572E] disabled:cursor-not-allowed disabled:opacity-40"
              >
                Next
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </ChartCard>
      )}

      {schemaCols.length > 0 && (
        <ChartCard
          title={`Schema Metadata: ${table}`}
          subtitle={`${schemaCols.length} columns • Null & data-type inspection`}
        >
          <DataTable
            columns={[
              { key: 'name', label: 'Column Name', sortable: false },
              { key: 'type', label: 'SQLite Type', sortable: false },
              { key: 'non_null_count', label: 'Non-Null Count', sortable: false },
              { key: 'null_count', label: 'Null Count', sortable: false },
            ]}
            rows={schemaCols}
          />
        </ChartCard>
      )}
    </DashboardLayout>
  )
}
