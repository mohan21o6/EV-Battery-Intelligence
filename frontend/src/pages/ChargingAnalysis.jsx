import { useState } from 'react'
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  AreaChart,
  Area,
  Legend,
} from 'recharts'
import { Zap, Clock, BatteryCharging, AlertCircle, Users } from 'lucide-react'
import DashboardLayout from '../layouts/DashboardLayout'
import FilterPanel from '../components/FilterPanel'
import ChartCard from '../components/ChartCard'
import KPICard from '../components/KPICard'
import DataTable from '../components/DataTable'
import Loading from '../components/Loading'
import ErrorState from '../components/ErrorState'
import { CHART_COLORS, TOOLTIP_STYLE, AXIS_TICK, GRID_STROKE } from '../components/ChartTheme'
import { api } from '../services/api'
import { useApi } from '../hooks/useApi'

const INITIAL_FILTERS = {
  start_date: '',
  end_date: '',
  station_id: '',
}

export default function ChargingAnalysis() {
  const [filters, setFilters] = useState(INITIAL_FILTERS)

  const { data, loading, error, refresh } = useApi(async () => {
    const [summary, stations, patterns] = await Promise.all([
      api.getChargingSummary(filters),
      api.getChargingStationAnalysis(filters),
      api.getChargingPatterns(filters),
    ])
    return { summary, stations, patterns }
  }, [filters.start_date, filters.end_date, filters.station_id])

  const s = data?.summary?.summary
  const ui = data?.summary?.user_inputs_summary
  const fOpts = data?.summary?.filters || {}
  const topStations = data?.stations?.top_stations || []
  const monthly = data?.patterns?.monthly || []
  const hourly = data?.patterns?.hourly || []
  const durBins = data?.patterns?.duration_bins || []
  const energyBins = data?.patterns?.energy_bins || []
  const uiComp = data?.patterns?.user_input_comparison || []

  const filterFields = [
    {
      key: 'start_date',
      label: 'Start Date',
      type: 'date',
      min: fOpts.min_date,
      max: fOpts.max_date,
    },
    {
      key: 'end_date',
      label: 'End Date',
      type: 'date',
      min: fOpts.min_date,
      max: fOpts.max_date,
    },
    {
      key: 'station_id',
      label: 'Charging Station ID',
      options: fOpts.stations || [],
    },
  ]

  return (
    <DashboardLayout
      title="Charging Analysis"
      subtitle="ACN-Data charging sessions, station utilization, plug-in vs active duration, and driver inputs"
      onRefresh={refresh}
    >
      <FilterPanel
        fields={filterFields}
        values={filters}
        onChange={(k, v) => setFilters((p) => ({ ...p, [k]: v }))}
        onReset={() => setFilters(INITIAL_FILTERS)}
        summaryText={s ? `${s.total_sessions.toLocaleString()} sessions` : undefined}
      />

      {s && (
        <div className="flex items-start gap-2.5 rounded-2xl border border-[#E3E6E2] bg-[#FFFFFF] p-3.5 text-xs text-[#5B6470] shadow-sm">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#E0A21B]" />
          <span>
            <strong className="text-[#111827]">Data Quality &amp; Duration Distinction:</strong>{' '}
            `connection_duration_min` ({s.avg_connection_duration_min} min mean / {s.median_connection_duration_min ?? '—'} min median) measures total plug-in time (`disconnectTime - connectionTime`), NOT active charging duration. Active charging time ({s.avg_active_charging_duration_min ?? '—'} min mean / {s.median_active_charging_duration_min ?? '—'} min median) is calculated from {s.valid_active_charging_sessions?.toLocaleString()} valid sessions (excluding {s.missing_done_charging_count.toLocaleString()} missing `doneChargingTime` and {s.excluded_negative_active_duration_count} negative timestamp inversions; {s.missing_user_id_count.toLocaleString()} missing `userID`). User-input averages are deduplicated ({ui?.exact_duplicate_input_rows ?? 0} exact duplicate rows removed) and aggregated per `sessionID`.
          </span>
        </div>
      )}

      {loading && <Loading />}
      {!loading && error && <ErrorState message={error} onRetry={refresh} />}

      {!loading && !error && s && s.total_sessions === 0 && (
        <div className="rounded-2xl border border-dashed border-[#E3E6E2] bg-[#FFFFFF] p-8 text-center text-sm text-[#5B6470]">
          No charging sessions match the selected date range or station. Click <strong className="text-[#111827]">Reset Filters</strong> to view all sessions.
        </div>
      )}

      {!loading && !error && s && ui && s.total_sessions > 0 && (
        <>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <KPICard
              label="Total Charging Sessions"
              value={s.total_sessions.toLocaleString()}
              subtitle={`${s.distinct_stations} stations • ${s.min_date} to ${s.max_date}`}
              icon={Zap}
              accent="primary"
            />
            <KPICard
              label="Total Energy Delivered"
              value={s.total_kwh_delivered?.toLocaleString()}
              unit="kWh"
              subtitle={`Mean: ${s.avg_kwh_delivered} kWh / session`}
              icon={BatteryCharging}
              accent="healthy"
            />
            <KPICard
              label="Avg Plug-In Duration"
              value={s.avg_connection_duration_min}
              unit="min"
              subtitle={`Median: ${s.median_connection_duration_min ?? '—'} min • Active: ${s.avg_active_charging_duration_min ?? '—'} / med ${s.median_active_charging_duration_min ?? '—'} min`}
              icon={Clock}
              accent="warning"
            />
            <KPICard
              label="User Input Sessions"
              value={ui.sessions_with_user_inputs.toLocaleString()}
              subtitle={`${ui.total_user_input_records.toLocaleString()} raw rows (${ui.exact_duplicate_input_rows} exact dups) • ${ui.distinct_users} users`}
              icon={Users}
              accent="secondary"
            />
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <ChartCard
              title="Top 15 Charging Stations by Session Volume"
              subtitle="Session counts across ACN site stations"
            >
              <div className="h-80">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={topStations} margin={{ top: 10, right: 16, left: 0, bottom: 35 }}>
                    <CartesianGrid stroke={GRID_STROKE} strokeDasharray="3 3" />
                    <XAxis dataKey="station_id" tick={{ ...AXIS_TICK, fontSize: 10 }} interval={0} angle={-35} textAnchor="end" height={65} />
                    <YAxis tick={AXIS_TICK} />
                    <Tooltip contentStyle={TOOLTIP_STYLE} />
                    <Bar dataKey="sessions" name="Sessions" fill={CHART_COLORS.navy} radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </ChartCard>

            <ChartCard
              title="Charging Activity Over Time (Monthly)"
              subtitle="Total kWh (left axis) & session count (right axis) in America/Los_Angeles"
            >
              <div className="h-80">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={monthly} margin={{ top: 10, right: 12, left: 0, bottom: 10 }}>
                    <CartesianGrid stroke={GRID_STROKE} strokeDasharray="3 3" />
                    <XAxis dataKey="month" tick={AXIS_TICK} />
                    <YAxis yAxisId="left" tick={{ ...AXIS_TICK, fill: CHART_COLORS.teal }} stroke={CHART_COLORS.teal} unit=" kWh" />
                    <YAxis yAxisId="right" orientation="right" tick={{ ...AXIS_TICK, fill: CHART_COLORS.orange }} stroke={CHART_COLORS.orange} />
                    <Tooltip
                      contentStyle={TOOLTIP_STYLE}
                      formatter={(val, name) => [
                        name === 'Total kWh' ? `${Number(val).toLocaleString()} kWh` : `${Number(val).toLocaleString()} sessions`,
                        name,
                      ]}
                    />
                    <Legend wrapperStyle={{ fontSize: '12px', color: '#5B6470' }} />
                    <Area
                      yAxisId="left"
                      type="monotone"
                      dataKey="total_kwh"
                      name="Total kWh"
                      stroke={CHART_COLORS.teal}
                      fill={CHART_COLORS.teal}
                      fillOpacity={0.14}
                      strokeWidth={2}
                    />
                    <Area
                      yAxisId="right"
                      type="monotone"
                      dataKey="sessions"
                      name="Sessions"
                      stroke={CHART_COLORS.orange}
                      fill={CHART_COLORS.orange}
                      fillOpacity={0.12}
                      strokeWidth={2}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </ChartCard>

            <ChartCard
              title="Plug-In Connection Duration Distribution"
              subtitle="Histogram of connection_duration_min (disconnectTime − connectionTime)"
            >
              <div className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={durBins}>
                    <CartesianGrid stroke={GRID_STROKE} strokeDasharray="3 3" />
                    <XAxis dataKey="bucket" tick={AXIS_TICK} />
                    <YAxis tick={AXIS_TICK} />
                    <Tooltip contentStyle={TOOLTIP_STYLE} />
                    <Bar dataKey="count" name="Sessions" fill={CHART_COLORS.gold} radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </ChartCard>

            <ChartCard
              title="Delivered Energy Distribution & Hourly Arrivals"
              subtitle="Session count by kWhDelivered bucket and local arrival hour"
            >
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="h-64">
                  <div className="mb-1 text-center text-[11px] font-medium text-[#5B6470]">
                    Energy Delivered (kWh)
                  </div>
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={energyBins}>
                      <CartesianGrid stroke={GRID_STROKE} strokeDasharray="3 3" />
                      <XAxis dataKey="bucket" tick={{ ...AXIS_TICK, fontSize: 10 }} />
                      <YAxis tick={AXIS_TICK} />
                      <Tooltip contentStyle={TOOLTIP_STYLE} />
                      <Bar dataKey="count" name="Sessions" fill={CHART_COLORS.teal} radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
                <div className="h-64">
                  <div className="mb-1 text-center text-[11px] font-medium text-[#5B6470]">
                    Arrivals by Hour (Local)
                  </div>
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={hourly}>
                      <CartesianGrid stroke={GRID_STROKE} strokeDasharray="3 3" />
                      <XAxis dataKey="label" tick={{ ...AXIS_TICK, fontSize: 9 }} interval={3} />
                      <YAxis tick={AXIS_TICK} />
                      <Tooltip contentStyle={TOOLTIP_STYLE} />
                      <Bar dataKey="sessions" name="Arrivals" fill={CHART_COLORS.purple} radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </ChartCard>
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <ChartCard
              title="Charging User Input Analysis: Requested vs Delivered kWh"
              subtitle="Grouped across 6,527 sessions with user input records (no duplicate counting)"
            >
              <div className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={uiComp}>
                    <CartesianGrid stroke={GRID_STROKE} strokeDasharray="3 3" />
                    <XAxis dataKey="bucket" tick={AXIS_TICK} />
                    <YAxis tick={AXIS_TICK} unit=" kWh" />
                    <Tooltip contentStyle={TOOLTIP_STYLE} />
                    <Legend wrapperStyle={{ fontSize: '12px', color: '#5B6470' }} />
                    <Bar dataKey="avg_kwh_requested" name="Avg Requested (kWh)" fill={CHART_COLORS.navy} radius={[4, 4, 0, 0]} />
                    <Bar dataKey="avg_kwh_delivered" name="Avg Delivered (kWh)" fill={CHART_COLORS.orange} radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </ChartCard>

            <ChartCard
              title="Top Stations Summary Table"
              subtitle="Station ID, parking space, session counts, and average delivered energy"
            >
              <DataTable
                columns={[
                  { key: 'station_id', label: 'Station ID' },
                  { key: 'space_id', label: 'Space' },
                  { key: 'sessions', label: 'Sessions' },
                  { key: 'total_kwh', label: 'Total kWh' },
                  { key: 'avg_kwh', label: 'Avg kWh' },
                  { key: 'avg_connection_duration_min', label: 'Avg Plug-In (min)' },
                ]}
                rows={topStations}
              />
            </ChartCard>
          </div>
        </>
      )}
    </DashboardLayout>
  )
}
