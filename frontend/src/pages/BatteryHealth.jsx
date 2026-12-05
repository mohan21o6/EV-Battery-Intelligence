import { useState } from 'react'
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  PieChart,
  Pie,
  Cell,
} from 'recharts'
import DashboardLayout from '../layouts/DashboardLayout'
import FilterPanel from '../components/FilterPanel'
import ChartCard from '../components/ChartCard'
import KPICard from '../components/KPICard'
import Loading from '../components/Loading'
import ErrorState from '../components/ErrorState'
import { CHART_COLORS, TOOLTIP_STYLE, AXIS_TICK, GRID_STROKE } from '../components/ChartTheme'
import { api } from '../services/api'
import { useApi } from '../hooks/useApi'
import { BatteryCharging, Layers, Activity, CheckCircle2 } from 'lucide-react'

const INITIAL_FILTERS = {
  car_model: '',
  battery_type: '',
  battery_status: '',
  driving_style: '',
}

export default function BatteryHealth() {
  const [filters, setFilters] = useState(INITIAL_FILTERS)

  const { data: filterOpts } = useApi(() => api.getBatteryFilters(), [])

  const { data, loading, error, refresh } = useApi(async () => {
    const [byModel, byType, byStyle] = await Promise.all([
      api.getBatteryHealthByModel(filters),
      api.getBatteryHealthByType(filters),
      api.getBatteryHealthByDrivingStyle(filters),
    ])
    return { byModel, byType, byStyle }
  }, [filters.car_model, filters.battery_type, filters.battery_status, filters.driving_style])

  const handleFilterChange = (key, value) => {
    setFilters((prev) => ({ ...prev, [key]: value }))
  }

  const models = data?.byModel?.models || []
  const statuses = data?.byModel?.statuses || []
  const types = data?.byType?.types || []
  const styles = data?.byStyle?.driving_styles || []
  const totalRecords = data?.byModel?.total_records ?? 0

  const weightedAvgSoh =
    totalRecords > 0
      ? (models.reduce((acc, m) => acc + m.avg_soh * m.count, 0) / totalRecords).toFixed(2)
      : '—'
  const healthyCount = statuses.find((s) => s.status === 'Healthy')?.count ?? 0

  const filterFields = [
    { key: 'car_model', label: 'Car Model', options: filterOpts?.car_models || [] },
    { key: 'battery_type', label: 'Battery Type', options: filterOpts?.battery_types || [] },
    { key: 'battery_status', label: 'Battery Status', options: filterOpts?.battery_statuses || [] },
    { key: 'driving_style', label: 'Driving Style', options: filterOpts?.driving_styles || [] },
  ]

  return (
    <DashboardLayout
      title="Battery Health Analysis"
      subtitle="Interactive breakdown of battery State of Health (SoH %), chemistry, driving style, and capacity"
      onRefresh={refresh}
    >
      <FilterPanel
        fields={filterFields}
        values={filters}
        onChange={handleFilterChange}
        onReset={() => setFilters(INITIAL_FILTERS)}
        summaryText={`${totalRecords.toLocaleString()} matching records`}
      />

      <div className="rounded-2xl border border-[#E3E6E2] bg-[#FFFFFF] p-3.5 text-xs text-[#5B6470] shadow-sm">
        <strong className="text-[#111827]">Analytical Context:</strong>{' '}
        <span className="font-mono">Car_Model</span> and <span className="font-mono">Battery_Type</span> are 100% collinear in this dataset (LFP: BYD Atto 3 &amp; Wuling Air EV; NMC: Ford Mustang Mach-E, Hyundai Ioniq 5 &amp; Tesla Model 3). Critical status <span className="font-mono text-[#D92D45]">Replace Required</span> represents <strong className="font-mono text-[#111827]">n = 4</strong> of 10,000 packs (0.04%, all SoH &lt; 80%).
      </div>

      {loading && <Loading />}
      {!loading && error && <ErrorState message={error} onRetry={refresh} />}

      {!loading && !error && data && totalRecords === 0 && (
        <div className="rounded-2xl border border-dashed border-[#E3E6E2] bg-[#FFFFFF] p-8 text-center text-sm text-[#5B6470]">
          No battery records match the selected filters. Click <strong className="text-[#111827]">Reset Filters</strong> to restore all 10,000 records.
        </div>
      )}

      {!loading && !error && data && totalRecords > 0 && (
        <>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <KPICard
              label="Filtered Vehicles"
              value={totalRecords.toLocaleString()}
              icon={Layers}
              accent="secondary"
            />
            <KPICard
              label="Filtered Avg SoH"
              value={weightedAvgSoh}
              unit="%"
              icon={Activity}
              accent="healthy"
            />
            <KPICard
              label="Healthy Packs"
              value={healthyCount.toLocaleString()}
              icon={CheckCircle2}
              accent="healthy"
            />
            <KPICard
              label="Models Represented"
              value={models.length}
              icon={BatteryCharging}
              accent="primary"
            />
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <ChartCard title="1. Battery Health by Model" subtitle="Average SoH (%) per EV model">
              <div className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={models} layout="vertical" margin={{ top: 5, right: 20, left: 4, bottom: 5 }}>
                    <CartesianGrid stroke={GRID_STROKE} strokeDasharray="3 3" />
                    <XAxis type="number" domain={[0, 100]} tick={AXIS_TICK} unit="%" />
                    <YAxis type="category" dataKey="model" width={118} tick={AXIS_TICK} />
                    <Tooltip contentStyle={TOOLTIP_STYLE} formatter={(val) => [`${val}%`, 'Avg SoH']} />
                    <Bar dataKey="avg_soh" name="Avg SoH (%)" fill={CHART_COLORS.navy} radius={[0, 6, 6, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </ChartCard>

            <ChartCard title="2. Battery Health by Battery Type" subtitle="LFP vs NMC average SoH (%)">
              <div className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={types} margin={{ top: 10, right: 20, left: 0, bottom: 5 }}>
                    <CartesianGrid stroke={GRID_STROKE} strokeDasharray="3 3" />
                    <XAxis dataKey="battery_type" tick={AXIS_TICK} />
                    <YAxis domain={[0, 100]} tick={AXIS_TICK} unit="%" />
                    <Tooltip contentStyle={TOOLTIP_STYLE} />
                    <Bar dataKey="avg_soh" name="Avg SoH (%)" fill={CHART_COLORS.teal} radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </ChartCard>

            <ChartCard title="3. Battery Health by Driving Style" subtitle="Average SoH (%) by driver behavior">
              <div className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={styles} margin={{ top: 10, right: 20, left: 0, bottom: 5 }}>
                    <CartesianGrid stroke={GRID_STROKE} strokeDasharray="3 3" />
                    <XAxis dataKey="driving_style" tick={AXIS_TICK} />
                    <YAxis domain={[0, 100]} tick={AXIS_TICK} unit="%" />
                    <Tooltip contentStyle={TOOLTIP_STYLE} />
                    <Bar dataKey="avg_soh" name="Avg SoH (%)" fill={CHART_COLORS.purple} radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </ChartCard>

            <ChartCard title="4. Battery Status Distribution" subtitle="Healthy vs Replace Required count">
              <div className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={statuses}
                      dataKey="count"
                      nameKey="status"
                      cx="50%"
                      cy="50%"
                      innerRadius={58}
                      outerRadius={92}
                      paddingAngle={2}
                    >
                      {statuses.map((s) => (
                        <Cell
                          key={s.status}
                          fill={s.status === 'Healthy' ? CHART_COLORS.healthy : CHART_COLORS.critical}
                        />
                      ))}
                    </Pie>
                    <Tooltip contentStyle={TOOLTIP_STYLE} />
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
                      {s.status}: <strong className="font-mono text-[#111827]">{s.count.toLocaleString()}</strong>
                    </span>
                  </div>
                ))}
              </div>
            </ChartCard>

            <ChartCard title="5. Battery Health by Status" subtitle="Average SoH (%) across status groups">
              <div className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={statuses} margin={{ top: 10, right: 20, left: 0, bottom: 5 }}>
                    <CartesianGrid stroke={GRID_STROKE} strokeDasharray="3 3" />
                    <XAxis dataKey="status" tick={AXIS_TICK} />
                    <YAxis domain={[0, 100]} tick={AXIS_TICK} unit="%" />
                    <Tooltip contentStyle={TOOLTIP_STYLE} />
                    <Bar dataKey="avg_soh" name="Avg SoH (%)" radius={[6, 6, 0, 0]}>
                      {statuses.map((s) => (
                        <Cell
                          key={s.status}
                          fill={s.status === 'Healthy' ? CHART_COLORS.healthy : CHART_COLORS.critical}
                        />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </ChartCard>

            <ChartCard title="6. Battery Capacity by Model" subtitle="Average pack capacity (kWh) per model">
              <div className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={models} margin={{ top: 10, right: 20, left: 0, bottom: 5 }}>
                    <CartesianGrid stroke={GRID_STROKE} strokeDasharray="3 3" />
                    <XAxis dataKey="model" tick={AXIS_TICK} interval={0} angle={-12} textAnchor="end" height={50} />
                    <YAxis tick={AXIS_TICK} unit=" kWh" />
                    <Tooltip contentStyle={TOOLTIP_STYLE} />
                    <Bar dataKey="avg_capacity_kwh" name="Avg Capacity (kWh)" fill={CHART_COLORS.gold} radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </ChartCard>
          </div>
        </>
      )}
    </DashboardLayout>
  )
}
