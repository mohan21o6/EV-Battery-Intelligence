import { useState } from 'react'
import {
  ResponsiveContainer,
  ScatterChart,
  Scatter,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  BarChart,
  Bar,
  Cell,
  ReferenceLine,
} from 'recharts'
import { Info } from 'lucide-react'
import DashboardLayout from '../layouts/DashboardLayout'
import FilterPanel from '../components/FilterPanel'
import ChartCard from '../components/ChartCard'
import DataTable from '../components/DataTable'
import Loading from '../components/Loading'
import ErrorState from '../components/ErrorState'
import { CHART_COLORS, TOOLTIP_STYLE, AXIS_TICK, GRID_STROKE } from '../components/ChartTheme'
import { api } from '../services/api'
import { useApi } from '../hooks/useApi'

const INITIAL_FILTERS = {
  car_model: '',
  battery_type: '',
  battery_status: '',
  driving_style: '',
}

function ScatterVehicleTooltip({ active, payload, xKey, xLabel, unit }) {
  if (!active || !payload || !payload.length) return null
  const pt = payload[0]?.payload
  if (!pt || !pt.vehicle_id) {
    // Trendline point tooltip
    if (pt && pt[xKey] !== undefined && pt.SoH_Percent !== undefined) {
      return (
        <div className="rounded-xl border border-[#E3E6E2] bg-[#FFFFFF] p-2.5 text-xs shadow-md">
          <div className="font-semibold text-[#E4572E]">OLS Trendline</div>
          <div className="mt-1 text-[#5B6470]">
            {xLabel}: <strong className="font-mono text-[#111827]">{pt[xKey]} {unit}</strong>
          </div>
          <div className="text-[#5B6470]">
            Predicted SoH: <strong className="font-mono text-[#111827]">{pt.SoH_Percent}%</strong>
          </div>
        </div>
      )
    }
    return null
  }
  const isCritical = pt.battery_status !== 'Healthy'
  return (
    <div className="rounded-xl border border-[#E3E6E2] bg-[#FFFFFF] p-3 text-xs shadow-md">
      <div className="flex items-center justify-between gap-3">
        <span className="font-mono font-semibold text-[#111827]">{pt.vehicle_id}</span>
        <span
          className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
            isCritical
              ? 'bg-[#D92D45]/10 text-[#D92D45]'
              : 'bg-[#2E9E6B]/10 text-[#2E9E6B]'
          }`}
        >
          {pt.battery_status}
        </span>
      </div>
      <div className="mt-1 text-[#5B6470]">
        {pt.car_model} • {pt.battery_type} • {pt.driving_style}
      </div>
      <div className="mt-1.5 space-y-0.5 border-t border-[#E3E6E2] pt-1.5">
        <div className="text-[#5B6470]">
          {xLabel}: <strong className="font-mono text-[#111827]">{pt[xKey]} {unit}</strong>
        </div>
        <div className="text-[#5B6470]">
          State of Health: <strong className="font-mono text-[#111827]">{pt.SoH_Percent}%</strong>
        </div>
      </div>
    </div>
  )
}

function DegradationScatterCard({ title, xKey, xLabel, unit, points, trend }) {
  const healthyPts = points.filter((p) => p.battery_status === 'Healthy')
  const criticalPts = points.filter((p) => p.battery_status !== 'Healthy')

  const trendData = trend?.line
    ? trend.line.map((pt) => ({ [xKey]: pt.x, SoH_Percent: pt.y }))
    : []

  return (
    <ChartCard
      title={title}
      subtitle={`X: ${xLabel} (${unit}) vs Y: State of Health (%)`}
      badge={trend ? `r = ${trend.pearson_r} | ρ = ${trend.spearman_rho}` : undefined}
    >
      <div className="h-72">
        <ResponsiveContainer width="100%" height="100%">
          <ScatterChart margin={{ top: 10, right: 18, left: 0, bottom: 16 }}>
            <CartesianGrid stroke={GRID_STROKE} strokeDasharray="3 3" />
            <XAxis
              type="number"
              dataKey={xKey}
              name={xLabel}
              unit={` ${unit}`}
              tick={AXIS_TICK}
              domain={['auto', 'auto']}
            />
            <YAxis
              type="number"
              dataKey="SoH_Percent"
              name="SoH"
              unit="%"
              tick={AXIS_TICK}
              domain={['auto', 'auto']}
            />
            <Tooltip
              cursor={{ strokeDasharray: '3 3', stroke: CHART_COLORS.slate }}
              content={<ScatterVehicleTooltip xKey={xKey} xLabel={xLabel} unit={unit} />}
            />
            <Legend wrapperStyle={{ fontSize: '11px', color: '#5B6470' }} />
            <Scatter name="Healthy" data={healthyPts} fill={CHART_COLORS.teal} fillOpacity={0.65} />
            {criticalPts.length > 0 && (
              <Scatter name="Replace Required" data={criticalPts} fill={CHART_COLORS.critical} />
            )}
            {trendData.length === 2 && (
              <Scatter
                name="OLS Trendline"
                data={trendData}
                fill={CHART_COLORS.orange}
                line={{ stroke: CHART_COLORS.orange, strokeWidth: 2.5 }}
                lineType="joint"
                shape={() => null}
                legendType="line"
              />
            )}
          </ScatterChart>
        </ResponsiveContainer>
      </div>
      {trend && (
        <div className="mt-2 flex flex-wrap items-center justify-between gap-2 border-t border-[#E3E6E2] pt-2 text-[11px] text-[#5B6470]">
          <span>
            OLS Slope: <strong className="font-mono text-[#111827]">{trend.slope}</strong> • R²:{' '}
            <strong className="font-mono text-[#111827]">{trend.r_squared}</strong> • Spearman ρ:{' '}
            <strong className="font-mono text-[#111827]">{trend.spearman_rho}</strong>
          </span>
          <span>n = {trend.n.toLocaleString()} full records</span>
        </div>
      )}
    </ChartCard>
  )
}

export default function Degradation() {
  const [filters, setFilters] = useState(INITIAL_FILTERS)
  const { data: filterOpts } = useApi(() => api.getBatteryFilters(), [])

  const { data, loading, error, refresh } = useApi(async () => {
    const [deg, corr] = await Promise.all([
      api.getBatteryDegradation(filters, 450),
      api.getBatteryCorrelation(filters),
    ])
    return { deg, corr }
  }, [filters.car_model, filters.battery_type, filters.battery_status, filters.driving_style])

  const filterFields = [
    { key: 'car_model', label: 'Car Model', options: filterOpts?.car_models || [] },
    { key: 'battery_type', label: 'Battery Type', options: filterOpts?.battery_types || [] },
    { key: 'battery_status', label: 'Battery Status', options: filterOpts?.battery_statuses || [] },
    { key: 'driving_style', label: 'Driving Style', options: filterOpts?.driving_styles || [] },
  ]

  const deg = data?.deg
  const correlations = data?.corr?.correlations || []
  const points = deg?.points || []
  const trendlines = deg?.trendlines || {}
  const summaryStats = deg?.summary_stats || {}

  const statsRows = Object.entries(summaryStats).map(([metric, s]) => ({
    metric,
    count: s.count?.toLocaleString(),
    mean: s.mean,
    median: s.median,
    std: s.std,
    min: s.min,
    max: s.max,
  }))

  return (
    <DashboardLayout
      title="Battery Degradation Analysis"
      subtitle="Scatter plots, OLS trend lines, and Pearson correlations with State of Health (SoH %)"
      onRefresh={refresh}
    >
      <FilterPanel
        fields={filterFields}
        values={filters}
        onChange={(k, v) => setFilters((p) => ({ ...p, [k]: v }))}
        onReset={() => setFilters(INITIAL_FILTERS)}
        summaryText={
          deg
            ? `${deg.total_records.toLocaleString()} total (${deg.sampled_records} plotted)`
            : undefined
        }
      />

      <div className="space-y-2 rounded-2xl border border-[#E3E6E2] bg-[#FFFFFF] p-4 text-xs text-[#5B6470] shadow-sm">
        <div className="flex items-start gap-2.5">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#E4572E]" />
          <span>
            <strong className="text-[#111827]">Correlation vs. Causation:</strong>{' '}
            Pearson <em>r</em> measures linear association and Spearman <em>ρ</em> measures monotonic rank association across all{' '}
            {deg?.total_records?.toLocaleString() || 'matching'} database records. Neither correlation coefficient proves causation.
          </span>
        </div>
        <div className="grid grid-cols-1 gap-2 border-t border-[#E3E6E2] pt-2.5 md:grid-cols-2">
          <div>
            <strong className="text-[#111827]">Model × Chemistry Confounding:</strong>{' '}
            All <span className="font-mono">BYD Atto 3</span> (60 kWh) &amp; <span className="font-mono">Wuling Air EV</span> (26 kWh) records use{' '}
            <strong className="text-[#111827]">LFP</strong>, while all <span className="font-mono">Ford Mustang Mach-E</span> (88 kWh),{' '}
            <span className="font-mono">Hyundai Ioniq 5</span> (72.6 kWh), &amp; <span className="font-mono">Tesla Model 3</span> (75 kWh) records use{' '}
            <strong className="text-[#111827]">NMC</strong>. Apparent negative correlation between capacity and SoH (<em>r = -0.2383</em>) reflects chemistry/model grouping, not pack size causing degradation.
          </div>
          <div>
            <strong className="text-[#111827]">Class Imbalance Disclosure (n = 4):</strong>{' '}
            Only <strong className="font-mono text-[#D92D45]">4</strong> of 10,000 vehicles (0.04%, all SoH &lt; 80%) carry{' '}
            <span className="font-mono">Replace Required</span> status (<span className="font-mono">Healthy</span>: 9,996, SoH ≥ 80%). Interpret status-group comparisons with this small critical sample size in mind.
          </div>
        </div>
      </div>

      {loading && <Loading />}
      {!loading && error && <ErrorState message={error} onRetry={refresh} />}

      {!loading && !error && deg && deg.total_records === 0 && (
        <div className="rounded-2xl border border-dashed border-[#E3E6E2] bg-[#FFFFFF] p-8 text-center text-sm text-[#5B6470]">
          No battery records match the selected filters. Click <strong className="text-[#111827]">Reset Filters</strong> to restore all 10,000 records.
        </div>
      )}

      {!loading && !error && deg && deg.total_records > 0 && (
        <>
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <DegradationScatterCard
              title="1. Battery Health vs Vehicle Age"
              xKey="Vehicle_Age_Months"
              xLabel="Vehicle Age"
              unit="months"
              points={points}
              trend={trendlines.Vehicle_Age_Months}
            />
            <DegradationScatterCard
              title="2. Battery Health vs Temperature"
              xKey="Avg_Temperature_C"
              xLabel="Average Temperature"
              unit="°C"
              points={points}
              trend={trendlines.Avg_Temperature_C}
            />
            <DegradationScatterCard
              title="3. Battery Health vs Charging Cycles"
              xKey="Total_Charging_Cycles"
              xLabel="Charging Cycles"
              unit="cycles"
              points={points}
              trend={trendlines.Total_Charging_Cycles}
            />
            <DegradationScatterCard
              title="4. Battery Health vs Internal Resistance"
              xKey="Internal_Resistance_Ohm"
              xLabel="Internal Resistance"
              unit="Ω"
              points={points}
              trend={trendlines.Internal_Resistance_Ohm}
            />
            <DegradationScatterCard
              title="5. Battery Health vs Fast Charging Ratio"
              xKey="Fast_Charge_Ratio"
              xLabel="Fast Charge Ratio"
              unit="ratio"
              points={points}
              trend={trendlines.Fast_Charge_Ratio}
            />
            <DegradationScatterCard
              title="6. Battery Health vs Discharge Rate"
              xKey="Avg_Discharge_Rate_C"
              xLabel="Discharge Rate"
              unit="C"
              points={points}
              trend={trendlines.Avg_Discharge_Rate_C}
            />
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <ChartCard
              title="Pearson r vs Spearman ρ Correlation with SoH (%)"
              subtitle="Linear (Pearson r) and monotonic rank (Spearman ρ) association strength"
            >
              <div className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={correlations}
                    layout="vertical"
                    margin={{ top: 5, right: 24, left: 12, bottom: 5 }}
                  >
                    <CartesianGrid stroke={GRID_STROKE} strokeDasharray="3 3" />
                    <XAxis type="number" domain={[-1, 1]} tick={AXIS_TICK} />
                    <YAxis type="category" dataKey="label" width={145} tick={AXIS_TICK} />
                    <ReferenceLine x={0} stroke={CHART_COLORS.navy} strokeWidth={1.5} />
                    <Tooltip
                      contentStyle={TOOLTIP_STYLE}
                      formatter={(val, name, props) => [
                        `${val} (R² = ${props.payload.r_squared}, ${props.payload.strength} ${props.payload.direction})`,
                        name,
                      ]}
                    />
                    <Legend wrapperStyle={{ fontSize: '12px', color: '#5B6470' }} />
                    <Bar dataKey="pearson_r" name="Pearson r" fill={CHART_COLORS.navy} radius={[3, 3, 3, 3]} />
                    <Bar dataKey="spearman_rho" name="Spearman ρ" fill={CHART_COLORS.orange} radius={[3, 3, 3, 3]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </ChartCard>

            <ChartCard
              title="Degradation Factors — Summary Statistics"
              subtitle="Full-dataset descriptive statistics across filtered records"
            >
              <DataTable
                columns={[
                  { key: 'metric', label: 'Metric' },
                  { key: 'count', label: 'Count' },
                  { key: 'mean', label: 'Mean' },
                  { key: 'median', label: 'Median' },
                  { key: 'std', label: 'Std Dev' },
                  { key: 'min', label: 'Min' },
                  { key: 'max', label: 'Max' },
                ]}
                rows={statsRows}
              />
            </ChartCard>
          </div>
        </>
      )}
    </DashboardLayout>
  )
}
