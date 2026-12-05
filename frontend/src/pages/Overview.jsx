import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  PieChart,
  Pie,
  Cell,
  AreaChart,
  Area,
} from 'recharts'
import {
  Battery,
  Activity,
  Repeat,
  CheckCircle2,
  AlertOctagon,
  Gauge,
  Zap,
  Sparkles,
  Database,
} from 'lucide-react'
import DashboardLayout from '../layouts/DashboardLayout'
import KPICard from '../components/KPICard'
import ChartCard from '../components/ChartCard'
import Loading from '../components/Loading'
import ErrorState from '../components/ErrorState'
import { CHART_COLORS, TOOLTIP_STYLE, AXIS_TICK, GRID_STROKE } from '../components/ChartTheme'
import { api } from '../services/api'
import { useApi } from '../hooks/useApi'

export default function Overview() {
  const { data, loading, error, refresh } = useApi(async () => {
    const [kpis, statusData, distData, modelData] = await Promise.all([
      api.getOverviewKpis(),
      api.getOverviewBatteryStatus(),
      api.getOverviewHealthDistribution(),
      api.getOverviewModelComparison(),
    ])
    return { kpis, statusData, distData, modelData }
  }, [])

  const k = data?.kpis?.kpis
  const highlights = data?.kpis?.highlights || []
  const datasets = data?.kpis?.dataset_overview || []
  const statuses = data?.statusData?.statuses || []
  const byType = data?.statusData?.by_type || []
  const bins = data?.distData?.bins || []
  const models = data?.modelData?.models || []
  const chargingMonthly = data?.modelData?.charging_overview || []

  return (
    <DashboardLayout
      title="Overview Dashboard"
      subtitle="Executive metrics across battery health, Indian EV range, and ACN charging sessions"
      onRefresh={refresh}
    >
      {loading && <Loading />}
      {!loading && error && <ErrorState message={error} onRetry={refresh} />}

      {!loading && !error && k && (
        <>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <KPICard
              label="Total Battery Records"
              value={k.total_battery_records.toLocaleString()}
              subtitle="battery_data table"
              icon={Battery}
              accent="secondary"
            />
            <KPICard
              label="Avg Battery State of Health"
              value={k.avg_soh_percent}
              unit="%"
              subtitle={`Healthy share: ${k.healthy_share_pct}%`}
              icon={Activity}
              accent="healthy"
            />
            <KPICard
              label="Average Charging Cycles"
              value={k.avg_charging_cycles}
              unit="cycles"
              subtitle="Fleet-wide cycle mean"
              icon={Repeat}
              accent="secondary"
            />
            <KPICard
              label="Healthy Battery Count"
              value={k.healthy_battery_count.toLocaleString()}
              subtitle="Status = Healthy (SoH ≥ 80%)"
              icon={CheckCircle2}
              accent="healthy"
            />
            <KPICard
              label="Replace Required Count"
              value={k.replace_required_count.toLocaleString()}
              subtitle="Critical packs (SoH < 80%)"
              icon={AlertOctagon}
              accent="critical"
            />
            <KPICard
              label="Total EV Range Records"
              value={k.total_range_records.toLocaleString()}
              subtitle={`Avg real-world: ${k.avg_real_world_range_km} km`}
              icon={Gauge}
              accent="warning"
            />
            <KPICard
              label="Total Charging Sessions"
              value={k.total_charging_sessions.toLocaleString()}
              subtitle={`${k.distinct_stations} stations • ${k.total_kwh_delivered?.toLocaleString()} kWh`}
              icon={Zap}
              accent="primary"
            />
            <KPICard
              label="Total SQLite Records"
              value={k.total_database_records.toLocaleString()}
              subtitle={`Includes ${k.total_ev_specs} specs & ${k.total_user_inputs.toLocaleString()} inputs`}
              icon={Database}
              accent="slate"
            />
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <ChartCard
              title="Battery Status Distribution"
              subtitle="Count of Healthy vs Replace Required vehicles"
              badge="10,000 packs"
            >
              <div className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={statuses}
                      dataKey="count"
                      nameKey="status"
                      cx="50%"
                      cy="50%"
                      innerRadius={62}
                      outerRadius={95}
                      paddingAngle={2}
                    >
                      {statuses.map((entry) => (
                        <Cell
                          key={entry.status}
                          fill={entry.status === 'Healthy' ? CHART_COLORS.healthy : CHART_COLORS.critical}
                        />
                      ))}
                    </Pie>
                    <Tooltip
                      contentStyle={TOOLTIP_STYLE}
                      formatter={(val, name, props) => [
                        `${Number(val).toLocaleString()} (${props.payload.percentage}%)`,
                        name,
                      ]}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="mt-2 flex flex-wrap justify-center gap-4 text-xs">
                {statuses.map((s) => (
                  <div key={s.status} className="flex items-center gap-2">
                    <span
                      className="h-2.5 w-2.5 rounded-full"
                      style={{
                        backgroundColor:
                          s.status === 'Healthy' ? CHART_COLORS.healthy : CHART_COLORS.critical,
                      }}
                    />
                    <span className="text-[#5B6470]">
                      {s.status}: <strong className="font-mono text-[#111827]">{s.count.toLocaleString()}</strong> ({s.percentage}%)
                    </span>
                  </div>
                ))}
              </div>
            </ChartCard>

            <ChartCard
              title="Battery Health Distribution"
              subtitle="Histogram of State of Health (SoH %) across fleet"
            >
              <div className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={bins} margin={{ top: 10, right: 16, left: 0, bottom: 5 }}>
                    <CartesianGrid stroke={GRID_STROKE} strokeDasharray="3 3" />
                    <XAxis dataKey="bucket" tick={AXIS_TICK} />
                    <YAxis tick={AXIS_TICK} allowDecimals={false} />
                    <Tooltip contentStyle={TOOLTIP_STYLE} />
                    <Bar dataKey="count" name="Vehicles" fill={CHART_COLORS.navy} radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </ChartCard>

            <ChartCard
              title="Average Battery Health by Model"
              subtitle="Mean State of Health (%) per vehicle model (zero-baseline scale)"
            >
              <div className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={models}
                    layout="vertical"
                    margin={{ top: 5, right: 20, left: 4, bottom: 5 }}
                  >
                    <CartesianGrid stroke={GRID_STROKE} strokeDasharray="3 3" />
                    <XAxis type="number" domain={[0, 100]} tick={AXIS_TICK} unit="%" />
                    <YAxis type="category" dataKey="model" width={118} tick={AXIS_TICK} />
                    <Tooltip contentStyle={TOOLTIP_STYLE} formatter={(val) => [`${val}%`, 'Avg SoH']} />
                    <Bar dataKey="avg_soh" name="Avg SoH (%)" fill={CHART_COLORS.teal} radius={[0, 6, 6, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </ChartCard>

            <ChartCard
              title="Battery Health & Capacity by Battery Type"
              subtitle="LFP vs NMC: Avg SoH (%) on left axis, Avg Capacity (kWh) on right axis"
            >
              <div className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={byType} margin={{ top: 10, right: 12, left: 0, bottom: 5 }}>
                    <CartesianGrid stroke={GRID_STROKE} strokeDasharray="3 3" />
                    <XAxis dataKey="battery_type" tick={AXIS_TICK} />
                    <YAxis yAxisId="left" tick={{ ...AXIS_TICK, fill: CHART_COLORS.navy }} stroke={CHART_COLORS.navy} domain={[0, 100]} unit="%" />
                    <YAxis
                      yAxisId="right"
                      orientation="right"
                      tick={{ ...AXIS_TICK, fill: CHART_COLORS.gold }}
                      stroke={CHART_COLORS.gold}
                      domain={[0, 100]}
                      unit=" kWh"
                    />
                    <Tooltip contentStyle={TOOLTIP_STYLE} />
                    <Legend wrapperStyle={{ fontSize: '12px', color: '#5B6470' }} />
                    <Bar
                      yAxisId="left"
                      dataKey="avg_soh"
                      name="Avg SoH (%)"
                      fill={CHART_COLORS.navy}
                      radius={[6, 6, 0, 0]}
                    />
                    <Bar
                      yAxisId="right"
                      dataKey="avg_capacity_kwh"
                      name="Avg Capacity (kWh)"
                      fill={CHART_COLORS.gold}
                      radius={[6, 6, 0, 0]}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </ChartCard>

            <ChartCard
              title="Battery Capacity by Model"
              subtitle="Average nominal battery capacity (kWh) per EV model"
            >
              <div className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={models} margin={{ top: 10, right: 16, left: 0, bottom: 5 }}>
                    <CartesianGrid stroke={GRID_STROKE} strokeDasharray="3 3" />
                    <XAxis dataKey="model" tick={AXIS_TICK} interval={0} angle={-12} textAnchor="end" height={50} />
                    <YAxis tick={AXIS_TICK} unit=" kWh" />
                    <Tooltip contentStyle={TOOLTIP_STYLE} />
                    <Bar dataKey="avg_capacity_kwh" name="Avg Capacity (kWh)" fill={CHART_COLORS.purple} radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </ChartCard>

            <ChartCard
              title="Charging Session Overview"
              subtitle="Monthly total kWh delivered across ACN-Data stations"
            >
              <div className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={chargingMonthly} margin={{ top: 10, right: 16, left: 0, bottom: 5 }}>
                    <CartesianGrid stroke={GRID_STROKE} strokeDasharray="3 3" />
                    <XAxis dataKey="month" tick={AXIS_TICK} />
                    <YAxis tick={AXIS_TICK} unit=" kWh" />
                    <Tooltip contentStyle={TOOLTIP_STYLE} />
                    <Area
                      type="monotone"
                      dataKey="total_kwh"
                      name="Total kWh Delivered"
                      stroke={CHART_COLORS.orange}
                      fill={CHART_COLORS.orange}
                      fillOpacity={0.14}
                      strokeWidth={2}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </ChartCard>
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <ChartCard
              title="Key Analytical Insights"
              subtitle="Computed dynamically from SQLite database queries"
              action={<Sparkles className="h-4 w-4 text-[#E4572E]" />}
            >
              <ul className="space-y-3">
                {highlights.map((item, idx) => (
                  <li
                    key={idx}
                    className="flex items-start gap-3 rounded-xl border border-[#E3E6E2] bg-[#F4F5F3] p-3 text-xs leading-relaxed text-[#111827]"
                  >
                    <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#E4572E]/15 font-mono text-[11px] font-bold text-[#E4572E]">
                      {idx + 1}
                    </span>
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </ChartCard>

            <ChartCard
              title="Dataset Overview"
              subtitle="Five verified tables inside database/ev_analysis.db"
            >
              <div className="space-y-2.5">
                {datasets.map((ds) => (
                  <div
                    key={ds.table}
                    className="rounded-xl border border-[#E3E6E2] bg-[#F4F5F3] p-3"
                  >
                    <div className="font-mono text-xs font-semibold text-[#1F2A37]">
                      {ds.table}
                    </div>
                    <p className="mt-1 text-xs text-[#5B6470]">{ds.description}</p>
                  </div>
                ))}
              </div>
            </ChartCard>
          </div>
        </>
      )}
    </DashboardLayout>
  )
}
