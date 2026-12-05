import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import Overview from './pages/Overview'
import BatteryHealth from './pages/BatteryHealth'
import Degradation from './pages/Degradation'
import RangeAnalysis from './pages/RangeAnalysis'
import ChargingAnalysis from './pages/ChargingAnalysis'
import DataExplorer from './pages/DataExplorer'
import About from './pages/About'

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Overview />} />
        <Route path="/battery-health" element={<BatteryHealth />} />
        <Route path="/degradation" element={<Degradation />} />
        <Route path="/range-analysis" element={<RangeAnalysis />} />
        <Route path="/charging-analysis" element={<ChargingAnalysis />} />
        <Route path="/data-explorer" element={<DataExplorer />} />
        <Route path="/about" element={<About />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  )
}
