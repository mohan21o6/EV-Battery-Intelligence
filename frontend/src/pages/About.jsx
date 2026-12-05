import { ExternalLink, CheckCircle2, Layers, Database, Cpu } from 'lucide-react'
import DashboardLayout from '../layouts/DashboardLayout'
import ChartCard from '../components/ChartCard'

const TABLEAU_STORY_URL =
  'https://public.tableau.com/app/profile/mohan.sai.nagidi/viz/EVBatteryChargeandRangeAnalysis/Story1?publish=yes'

const OBJECTIVES = [
  'Analyze EV battery health (SoH %) across vehicle models, chemistries (LFP vs NMC), and driving styles.',
  'Quantify linear relationships between battery degradation and age, temperature, charging cycles, and internal resistance.',
  'Compare ARAI certified EV range against real-world driving range across Indian cities and road conditions.',
  'Explore ACN-Data charging-session utilization, plug-in vs active charging durations, and driver energy requests.',
  'Deliver reproducible insights through both Tableau Public interactive storytelling and a full-stack React + Flask analytics platform.',
]

const METHODOLOGY = [
  'Dataset Collection (EV battery degradation, Indian EV range, US EV specs, ACN-Data charging JSON)',
  'Data Inspection & Quality Auditing (missing timestamp and user-input validation)',
  'Data Cleaning & Preprocessing (Python scripts in preprocessing/)',
  'SQLite Database Management (database/ev_analysis.db — 32,735 verified rows across 5 tables)',
  'Exploratory Data Analysis & Correlation Computation (Pandas & NumPy)',
  'Tableau Visualization (12 worksheets, 3 dashboards, 1 Story with 3 story points)',
  'Flask REST API Development (read-only SQLite, parameterized queries, table allowlists)',
  'React + Vite + Tailwind CSS + Recharts Frontend Integration',
]

const TECH_STACK = [
  'Python 3.12',
  'Pandas & NumPy',
  'Flask & Flask-CORS',
  'SQLite3 (Read-Only)',
  'React 18 + Vite',
  'Tailwind CSS',
  'Recharts',
  'Axios & React Router',
  'Tableau Public',
]

export default function About() {
  return (
    <DashboardLayout
      title="About Project"
      subtitle="Methodology, architecture, datasets, and published Tableau Story"
    >
      <div className="rounded-2xl border border-[#E3E6E2] bg-[#FFFFFF] p-6 shadow-sm">
        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
          <div className="max-w-3xl">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#1F2A37]/10 px-3 py-1 text-xs font-semibold text-[#1F2A37] ring-1 ring-[#1F2A37]/15">
              <Cpu className="h-3.5 w-3.5 text-[#E4572E]" />
              EV Battery Intelligence Platform
            </span>
            <h2 className="mt-3 text-xl font-bold tracking-tight text-[#111827] sm:text-2xl">
              Visualization &amp; Analytics Tool for Electric Vehicle Charge, Battery Health, and Range Analysis
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-[#5B6470]">
              An end-to-end data analytics and full-stack intelligence platform combining real EV battery degradation records, Indian real-world vs ARAI range benchmarks, US EV technical specs, and Caltech ACN charging session logs.
            </p>
          </div>

          <a
            href={TABLEAU_STORY_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-[#E4572E] px-5 py-3 text-sm font-semibold text-[#FFFFFF] shadow-sm transition hover:bg-[#cf4a23] focus:outline-none focus:ring-2 focus:ring-[#E4572E]/40"
          >
            <span>Open Tableau Public Story</span>
            <ExternalLink className="h-4 w-4" />
          </a>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <ChartCard title="Project Overview" subtitle="Scope and analytical focus">
          <p className="text-sm leading-relaxed text-[#5B6470]">
            Electric vehicle adoption depends heavily on battery longevity, predictable real-world driving range, and reliable charging infrastructure. This platform integrates five curated datasets inside a single read-only SQLite warehouse (`ev_analysis.db`) to surface fleet State of Health (SoH), degradation drivers, certified-vs-real range gaps, and charging station demand patterns.
          </p>
        </ChartCard>

        <ChartCard title="Problem Statement" subtitle="Why EV battery & range monitoring matters">
          <p className="text-sm leading-relaxed text-[#5B6470]">
            Laboratory range ratings (such as ARAI) frequently diverge from real-world road performance due to speed, traffic, terrain, climate control, and battery aging. Simultaneously, charging behavior, thermal exposure, and cycle accumulation shape battery internal resistance and State of Health. Clear, data-backed visibility helps engineers, fleet operators, and drivers evaluate battery condition without misleading assumptions.
          </p>
        </ChartCard>

        <ChartCard title="Project Objectives" subtitle="Core analytical goals">
          <ul className="space-y-2.5">
            {OBJECTIVES.map((obj, idx) => (
              <li key={idx} className="flex items-start gap-2.5 text-xs leading-relaxed text-[#5B6470]">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#2E9E6B]" />
                <span>{obj}</span>
              </li>
            ))}
          </ul>
        </ChartCard>

        <ChartCard title="Methodology Pipeline" subtitle="From raw datasets to full-stack analytics">
          <ol className="space-y-2">
            {METHODOLOGY.map((step, idx) => (
              <li key={idx} className="flex items-start gap-3 text-xs text-[#5B6470]">
                <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#E4572E]/15 font-mono text-[11px] font-bold text-[#E4572E]">
                  {idx + 1}
                </span>
                <span className="pt-0.5">{step}</span>
              </li>
            ))}
          </ol>
        </ChartCard>
      </div>

      <ChartCard
        title="Technology Stack"
        subtitle="Full-stack Python, SQLite, React, and Tableau architecture"
        action={<Layers className="h-4 w-4 text-[#E4572E]" />}
      >
        <div className="flex flex-wrap gap-2.5">
          {TECH_STACK.map((tech) => (
            <span
              key={tech}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#E3E6E2] bg-[#F4F5F3] px-3.5 py-2 text-xs font-semibold text-[#1F2A37]"
            >
              <Database className="h-3.5 w-3.5 text-[#E4572E]" />
              {tech}
            </span>
          ))}
        </div>
      </ChartCard>
    </DashboardLayout>
  )
}
