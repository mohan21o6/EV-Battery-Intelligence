import { useState } from 'react'
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts'
import { Gauge, TrendingDown, Zap, Info } from 'lucide-react'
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
  make: '',
  city_road_type: '',
  ac_usage: '',
  terrain_type: '',
  traffic_condition: '',
  driving_style: '',
}

export default function RangeAnalysis() {
  const [filters, setFilters] = useState(INITIAL_FILTERS)
  const [encodedTab, setEncodedTab] = useState('ac_usage')

  const { data, loading, error, refresh } = useApi(async () => {
    const [summary, comparison, distribution] = await Promise.all([
      api.getRangeSummary(filters),
      api.getRangeModelComparison(filters),
      api.getRangeDistribution(filters),
    ])
    return { summary, comparison, distribution }
  }, [
    filters.make,
    filters.city_road_type,
    filters.ac_usage,
    filters.terrain_type,
    filters.traffic_condition,
    filters.driving_style,
  ])

  const s = data?.summary?.summary
  const filterOpts = data?.summary?.filters || {}
  const cityBreakdown = data?.summary?.city_road_breakdown || []
  const encodedBreakdowns = data?.summary?.encoded_breakdowns || {}
  const models = data?.comparison?.models || []
  const byMake = data?.comparison?.by_make || []
  const rangeBins = data?.distribution?.real_world_range_bins || []
  const gapBins = data?.distribution?.range_gap_bins || []

  const filterFields = [
    { key: 'make', label: 'Make', options: filterOpts.makes || [] },
    { key: 'city_road_type', label: 'City / Road Type', options: filterOpts.city_road_types || [] },
    {
      key: 'ac_usage',
      label: 'AC Usage (Encoded)',
      options: (filterOpts.ac_usage_codes || []).map((c) => ({ value: c, label: `Code ${c}` })),
    },
    {
      key: 'terrain_type',
      label: 'Terrain Type (Encoded)',
      options: (filterOpts.terrain_type_codes || []).map((c) => ({ value: c, label: `Code ${c}` })),
    },
    {
      key: 'traffic_condition',
      label: 'Traffic Condition (Encoded)',
      options: (filterOpts.traffic_condition_codes || []).map((c) => ({
        value: c,
        label: `Code ${c}`,
      })),
    },
    {
      key: 'driving_style',
      label: 'Driving Style (Encoded)',
      options: (filterOpts.driving_style_codes || []).map((c) => ({
        value: c,
        label: `Code ${c}`,
      })),
    },
  ]

  return (
    <DashboardLayout
      title="EV Range Analysis"
      subtitle="Indian EV dataset (range_data): ARAI certified range vs estimated real-world range"
      onRefresh={refresh}
    >
      <FilterPanel
        fields={filterFields}
        values={filters}
        onChange={(k, v) => setFilters((p) => ({ ...p, [k]: v }))}
        onReset={() => setFilters(INITIAL_FILTERS)}
        summaryText={s ? `${s.total_records.toLocaleString()} scenarios` : undefined}
      />

      <div className="flex items-start gap-2.5 rounded-2xl border border-[#E3E6E2] bg-[#FFFFFF] p-3.5 text-xs text-[#5B6470] shadow-sm">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#E0A21B]" />
        <span>
          <strong className="text-[#111827]">Dataset Integrity &amp; Simulation Bounds:</strong> Analyzed strictly from the Indian EV range dataset (`range_data`, separate from US `ev_specs`). Real-world retention spans bounded simulation scenarios from <strong className="text-[#111827]">10.0% to 95.0%</strong> of ARAI certified range (49.05% mean / 46.44% median across stress conditions). Encoded columns (`ac_usage`, `terrain_type`, `traffic_condition`, `driving_style`) are displayed with their raw integer codes (`0`, `1`, `2`) without guessing undocumented labels.
        </span>
      </div>

      {loading && <Loading />}
      {!loading && error && <ErrorState message={error} onRetry={refresh} />}

      {!loading && !error && s && s.total_records === 0 && (
        <div className="rounded-2xl border border-dashed border-[#E3E6E2] bg-[#FFFFFF] p-8 text-center text-sm text-[#5B6470]">
          No Indian EV range scenarios match the selected filters. Click <strong className="text-[#111827]">Reset Filters</strong> to view all 7,291 scenarios.
        </div>
      )}

      {!loading && !error && s && s.total_records > 0 && (
        <>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <KPICard
              label="Avg ARAI Certified Range"
              value={s.avg_arai_range_km}
              unit="km"
              subtitle={`${s.distinct_makes} makes • ${s.distinct_variants} variants`}
              icon={Gauge}
              accent="secondary"
            />
            <KPICard
              label="Avg Real-World Range"
              value={s.avg_real_world_range_km}
              unit="km"
              subtitle={`Range: ${s.min_real_world_range_km} – ${s.max_real_world_range_km} km`}
              icon={Gauge}
              accent="healthy"
            />
            <KPICard
              label="Avg Certified vs Real Gap"
              value={s.avg_range_gap_km}
              unit="km"
              subtitle={`Retention: ${s.avg_retention_pct}% of ARAI`}
              icon={TrendingDown}
              accent="warning"
            />
            <KPICard
              label="Avg Energy Consumption"
              value={s.avg_energy_kwh_per_km}
              unit="kWh/km"
              subtitle={`Avg price: ₹${s.avg_price_lakh_inr} Lakh`}
              icon={Zap}
              accent="primary"
            />
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <ChartCard
              title="Certified vs Real-World Range by Make"
              subtitle="Mean ARAI certified vs real-world range (km) across top makes"
            >
              <div className="h-80">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={byMake.slice(0, 12)} margin={{ top: 10, right: 16, left: 0, bottom: 25 }}>
                    <CartesianGrid stroke={GRID_STROKE} strokeDasharray="3 3" />
                    <XAxis dataKey="make" tick={AXIS_TICK} interval={0} angle={-25} textAnchor="end" height={55} />
                    <YAxis tick={AXIS_TICK} unit=" km" />
                    <Tooltip contentStyle={TOOLTIP_STYLE} />
                    <Legend wrapperStyle={{ fontSize: '12px', color: '#5B6470' }} />
                    <Bar dataKey="avg_arai_km" name="ARAI Certified (km)" fill={CHART_COLORS.navy} radius={[4, 4, 0, 0]} />
                    <Bar dataKey="avg_real_world_km" name="Real-World (km)" fill={CHART_COLORS.teal} radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </ChartCard>

            <ChartCard
              title="Range by City / Road Type"
              subtitle="Real-world range and certified-minus-real gap across 12 road types"
            >
              <div className="h-80">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={cityBreakdown} margin={{ top: 10, right: 16, left: 0, bottom: 25 }}>
                    <CartesianGrid stroke={GRID_STROKE} strokeDasharray="3 3" />
                    <XAxis dataKey="category" tick={AXIS_TICK} interval={0} angle={-25} textAnchor="end" height={60} />
                    <YAxis tick={AXIS_TICK} unit=" km" />
                    <Tooltip contentStyle={TOOLTIP_STYLE} />
                    <Legend wrapperStyle={{ fontSize: '12px', color: '#5B6470' }} />
                    <Bar dataKey="avg_real_world_km" name="Avg Real-World (km)" fill={CHART_COLORS.teal} radius={[4, 4, 0, 0]} />
                    <Bar dataKey="avg_gap_km" name="Avg Range Gap (km)" fill={CHART_COLORS.orange} radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </ChartCard>

            <ChartCard
              title="Real-World Range & Gap Distribution"
              subtitle="Scenario counts grouped by real-world range and certified-minus-real gap"
            >
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="h-60">
                  <div className="mb-1 text-center text-[11px] font-medium text-[#5B6470]">
                    Real-World Range (km)
                  </div>
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={rangeBins}>
                      <CartesianGrid stroke={GRID_STROKE} strokeDasharray="3 3" />
                      <XAxis dataKey="bucket" tick={{ ...AXIS_TICK, fontSize: 10 }} />
                      <YAxis tick={AXIS_TICK} />
                      <Tooltip contentStyle={TOOLTIP_STYLE} />
                      <Bar dataKey="count" name="Scenarios" fill={CHART_COLORS.navy} radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
                <div className="h-60">
                  <div className="mb-1 text-center text-[11px] font-medium text-[#5B6470]">
                    Certified − Real Gap (km)
                  </div>
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={gapBins}>
                      <CartesianGrid stroke={GRID_STROKE} strokeDasharray="3 3" />
                      <XAxis dataKey="bucket" tick={{ ...AXIS_TICK, fontSize: 10 }} />
                      <YAxis tick={AXIS_TICK} />
                      <Tooltip contentStyle={TOOLTIP_STYLE} />
                      <Bar dataKey="count" name="Scenarios" fill={CHART_COLORS.gold} radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </ChartCard>

            <ChartCard
              title="Encoded Category Breakdown"
              subtitle="Raw numeric codes preserved without guessing labels"
              action={
                <select
                  value={encodedTab}
                  onChange={(e) => setEncodedTab(e.target.value)}
                  className="rounded-lg border border-[#E3E6E2] bg-[#F4F5F3] px-2.5 py-1 text-xs text-[#111827] focus:border-[#E4572E] focus:outline-none"
                >
                  <option value="ac_usage">ac_usage</option>
                  <option value="terrain_type">terrain_type</option>
                  <option value="traffic_condition">traffic_condition</option>
                  <option value="driving_style">driving_style</option>
                </select>
              }
            >
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={encodedBreakdowns[encodedTab] || []}>
                    <CartesianGrid stroke={GRID_STROKE} strokeDasharray="3 3" />
                    <XAxis dataKey="label" tick={AXIS_TICK} />
                    <YAxis tick={AXIS_TICK} unit=" km" />
                    <Tooltip contentStyle={TOOLTIP_STYLE} />
                    <Legend wrapperStyle={{ fontSize: '12px', color: '#5B6470' }} />
                    <Bar dataKey="avg_real_world_km" name="Avg Real-World (km)" fill={CHART_COLORS.purple} radius={[6, 6, 0, 0]} />
                    <Bar dataKey="avg_arai_km" name="Avg ARAI (km)" fill={CHART_COLORS.navy} radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </ChartCard>
          </div>

          <ChartCard
            title="Model & Variant Range Comparison Table"
            subtitle={`Showing ${models.length} EV model/variant combinations sorted by average real-world range`}
          >
            <DataTable
              columns={[
                { key: 'make', label: 'Make' },
                { key: 'model', label: 'Model' },
                { key: 'variant', label: 'Variant' },
                { key: 'records', label: 'Records' },
                { key: 'battery_capacity_kwh_new', label: 'New Cap (kWh)' },
                { key: 'arai_certified_range_km', label: 'ARAI (km)' },
                { key: 'avg_real_world_range_km', label: 'Real-World (km)' },
                { key: 'avg_range_gap_km', label: 'Gap (km)' },
                { key: 'retention_pct', label: 'Retention (%)' },
                { key: 'avg_energy_kwh_per_km', label: 'kWh/km' },
                { key: 'price_lakh_inr', label: 'Price (₹L)' },
              ]}
              rows={models}
            />
          </ChartCard>
        </>
      )}
    </DashboardLayout>
  )
}
