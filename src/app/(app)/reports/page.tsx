'use client'

import { useEffect, useState, useRef } from 'react'
import { BarChart2, Download, Printer, Search, Car, User, AlertTriangle, Wrench, Fuel, ArrowRightLeft, Users, CheckCircle, XCircle, Clock } from 'lucide-react'
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend,
  ResponsiveContainer, PieChart, Pie, Cell, LineChart, Line
} from 'recharts'
import { useLanguage } from '@/contexts/LanguageContext'
import { ReportsSkeleton } from '@/components/Skeleton'
import { format } from 'date-fns'
import type { TKey } from '@/lib/i18n'

const COLORS = ['#0ea5e9', '#8b5cf6', '#ef4444', '#f59e0b', '#10b981', '#f97316']

const VIOLATION_TYPE_KEYS: { value: string; key: TKey }[] = [
  { value: 'Speeding', key: 'vtype_speeding' },
  { value: 'Red Light', key: 'vtype_red_light' },
  { value: 'Illegal Parking', key: 'vtype_parking' },
  { value: 'Wrong Turn', key: 'vtype_wrong_turn' },
  { value: 'Seatbelt', key: 'vtype_seatbelt' },
  { value: 'Mobile Phone', key: 'vtype_mobile' },
  { value: 'Lane Violation', key: 'vtype_lane' },
  { value: 'No Registration', key: 'vtype_no_reg' },
  { value: 'Other', key: 'vtype_other' },
]

const TYPE_KEYS: { value: string; key: TKey }[] = [
  { value: 'Oil Change', key: 'mtype_oil' },
  { value: 'Tire Rotation', key: 'mtype_tire_rot' },
  { value: 'Brake Service', key: 'mtype_brake' },
  { value: 'AC Service', key: 'mtype_ac' },
  { value: 'Battery', key: 'mtype_battery' },
  { value: 'Inspection', key: 'mtype_inspection' },
  { value: 'Repair', key: 'mtype_repair' },
]

interface MonthlyData { month: string; fuel: number; maintenance: number; violations: number; tolls: number }

interface VehicleReport {
  vehicle: { id: string; plateNumber: string; make: string; model: string; year: number; color: string; type: string; status: string; registrationExpiry: string; insuranceExpiry: string; salikBalance: number; darbBalance: number; odometer: number }
  currentDriver: { id: string; name: string; employeeId: string; phone: string; nationality: string } | null
  activeAssignment: { startDate: string } | null
  allAssignments: Array<{ id: string; startDate: string; endDate: string | null; driver: { name: string } }>
  handovers: Array<{ id: string; receivedAt: string; returnedAt: string | null; condition: string | null; notes: string | null; driver: { name: string } }>
  violations: Array<{ id: string; date: string; type: string; amount: number; status: string; authority: string; referenceNumber: string | null; driver: { name: string } | null }>
  maintenance: Array<{ id: string; date: string; type: string; cost: number; vendor: string | null; description: string | null; nextDueDate: string | null }>
  fuelRecords: Array<{ id: string; date: string; liters: number; totalCost: number; station: string | null; driver: { name: string } | null }>
  costs: { totalFuel: number; totalMaint: number; totalViol: number; unpaidViol: number; grandTotal: number }
}

function StatusDot({ status }: { status: string }) {
  const map: Record<string, string> = { active: 'bg-emerald-500', inactive: 'bg-slate-400', maintenance: 'bg-amber-500' }
  return <span className={`inline-block w-2 h-2 rounded-full ${map[status] || 'bg-slate-400'}`} />
}

function ExpiryBadge({ date }: { date: string }) {
  const days = Math.ceil((new Date(date).getTime() - Date.now()) / 86400000)
  const cls = days < 0 ? 'text-red-600 bg-red-50' : days < 30 ? 'text-amber-600 bg-amber-50' : 'text-emerald-600 bg-emerald-50'
  const label = days < 0 ? 'Expired' : days === 0 ? 'Today' : `${days}d`
  return <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${cls}`}>{label}</span>
}

export default function ReportsPage() {
  const { tx, isRTL } = useLanguage()
  const [data, setData] = useState<{ monthlyCosts: MonthlyData[] } | null>(null)
  const [loading, setLoading] = useState(true)

  // Vehicle search
  const [query, setQuery] = useState('')
  const [searching, setSearching] = useState(false)
  const [report, setReport] = useState<VehicleReport | null>(null)
  const [notFound, setNotFound] = useState(false)
  const reportRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    fetch('/api/dashboard')
      .then(r => r.json())
      .then(d => { setData(d); setLoading(false) })
  }, [])

  const searchReport = async () => {
    if (!query.trim()) return
    setSearching(true)
    setNotFound(false)
    setReport(null)
    const res = await fetch(`/api/reports/vehicle?q=${encodeURIComponent(query.trim())}`)
    if (res.ok) {
      setReport(await res.json())
    } else {
      setNotFound(true)
    }
    setSearching(false)
  }

  const printReport = () => window.print()

  if (loading) return <ReportsSkeleton />
  if (!data) return <div className="p-8 text-red-500">{tx('failed_load')}</div>

  const { monthlyCosts } = data
  const lastMonth = monthlyCosts[monthlyCosts.length - 1] || { fuel: 0, maintenance: 0, violations: 0, tolls: 0 }
  const totalLastMonth = lastMonth.fuel + lastMonth.maintenance + lastMonth.violations + lastMonth.tolls
  const pieData = [
    { name: tx('fuel_label'), value: monthlyCosts.reduce((s, m) => s + m.fuel, 0) },
    { name: tx('maintenance_label'), value: monthlyCosts.reduce((s, m) => s + m.maintenance, 0) },
    { name: tx('violations_label'), value: monthlyCosts.reduce((s, m) => s + m.violations, 0) },
    { name: tx('tolls_label'), value: monthlyCosts.reduce((s, m) => s + m.tolls, 0) },
  ].filter(d => d.value > 0)
  const totalAll = pieData.reduce((s, d) => s + d.value, 0)

  const downloadCSV = () => {
    const rows = [
      ['Month', 'Fuel (AED)', 'Maintenance (AED)', 'Violations (AED)', 'Tolls (AED)', 'Total (AED)'],
      ...monthlyCosts.map(m => [m.month, m.fuel, m.maintenance, m.violations, m.tolls, m.fuel + m.maintenance + m.violations + m.tolls]),
    ]
    const csv = rows.map(r => r.join(',')).join('\n')
    const blob = new Blob([csv], { type: 'text/csv' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url; a.download = `fleet-cost-report-${new Date().toISOString().split('T')[0]}.csv`; a.click()
    URL.revokeObjectURL(url)
  }

  const vTypeLabel = (v: string) => { const f = VIOLATION_TYPE_KEYS.find(k => k.value === v); return f ? tx(f.key) : v }
  const mTypeLabel = (v: string) => { const f = TYPE_KEYS.find(k => k.value === v); return f ? tx(f.key) : v }

  const statBadge = (s: string) => {
    const m: Record<string, string> = { unpaid: 'bg-red-100 text-red-700', paid: 'bg-emerald-100 text-emerald-700', contested: 'bg-amber-100 text-amber-700' }
    return <span className={`px-2 py-0.5 rounded-full text-xs font-semibold ${m[s] || 'bg-slate-100 text-slate-600'}`}>{tx(s as TKey)}</span>
  }

  return (
    <div className={`p-6 max-w-[1400px] mx-auto space-y-6 ${isRTL ? 'text-right' : ''}`}>

      {/* ── Header ── */}
      <div className="flex items-center justify-between flex-wrap gap-3 print:hidden">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 flex items-center gap-2">
            <BarChart2 size={24} className="text-sky-500" /> {tx('reports_title')}
          </h1>
          <p className="text-slate-500 text-sm mt-1">{tx('reports_sub')}</p>
        </div>
        <div className="flex gap-2">
          <button onClick={() => window.print()} className="flex items-center gap-2 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 px-4 py-2.5 rounded-xl text-sm font-semibold transition-colors shadow-sm">
            <Printer size={16} /> PDF
          </button>
          <button onClick={downloadCSV} className="flex items-center gap-2 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 px-4 py-2.5 rounded-xl text-sm font-semibold transition-colors shadow-sm">
            <Download size={16} /> {tx('export_csv')}
          </button>
        </div>
      </div>

      {/* ── Vehicle Search Report ── */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5 print:hidden">
        <h2 className="font-semibold text-slate-800 flex items-center gap-2 mb-4">
          <Car size={18} className="text-sky-500" /> {tx('vehicle_report')}
        </h2>
        <div className={`flex gap-2 ${isRTL ? 'flex-row-reverse' : ''}`}>
          <div className="relative flex-1">
            <Search size={15} className={`absolute top-1/2 -translate-y-1/2 text-slate-400 ${isRTL ? 'right-3' : 'left-3'}`} />
            <input
              value={query}
              onChange={e => setQuery(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && searchReport()}
              placeholder={tx('report_search_ph')}
              className={`w-full py-2.5 text-sm border border-slate-200 rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-sky-500/30 focus:border-sky-400 ${isRTL ? 'pr-9 pl-3' : 'pl-9 pr-3'}`}
            />
          </div>
          <button
            onClick={searchReport}
            disabled={searching || !query.trim()}
            className="px-5 py-2.5 bg-sky-500 hover:bg-sky-600 text-white text-sm font-semibold rounded-xl transition-colors disabled:opacity-60 flex items-center gap-2"
          >
            <Search size={15} /> {searching ? '...' : tx('report_search_btn')}
          </button>
        </div>

        {notFound && (
          <p className="mt-4 text-sm text-red-500">{tx('report_not_found')}</p>
        )}
      </div>

      {/* ── Full Vehicle Report ── */}
      {report && (
        <div ref={reportRef} className="space-y-4">
          {/* Print header */}
          <div className="hidden print:flex items-center justify-between border-b pb-4 mb-4">
            <div>
              <h1 className="text-xl font-bold">{tx('vehicle_report')} — {report.vehicle.plateNumber}</h1>
              <p className="text-sm text-slate-500">{format(new Date(), 'd MMM yyyy, HH:mm')}</p>
            </div>
          </div>

          {/* Print button */}
          <div className="flex justify-end print:hidden">
            <button onClick={printReport} className="flex items-center gap-2 bg-slate-800 hover:bg-slate-700 text-white px-4 py-2 rounded-xl text-sm font-semibold transition-colors">
              <Printer size={15} /> {tx('report_print')}
            </button>
          </div>

          {/* Vehicle info + Current Driver */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {/* Vehicle Info */}
            <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5">
              <h3 className="font-semibold text-slate-800 flex items-center gap-2 mb-4">
                <Car size={16} className="text-sky-500" /> {tx('report_vehicle_info')}
              </h3>
              <div className="grid grid-cols-2 gap-y-3 text-sm">
                <span className="text-slate-500">{tx('plate_number')}</span>
                <span className="font-mono font-bold text-slate-800">{report.vehicle.plateNumber}</span>
                <span className="text-slate-500">{tx('make_model')}</span>
                <span className="text-slate-700">{report.vehicle.make} {report.vehicle.model} {report.vehicle.year}</span>
                <span className="text-slate-500">{tx('color')}</span>
                <span className="text-slate-700">{report.vehicle.color}</span>
                <span className="text-slate-500">{tx('status')}</span>
                <span className="flex items-center gap-1.5"><StatusDot status={report.vehicle.status} />{tx(report.vehicle.status as TKey)}</span>
                <span className="text-slate-500">{tx('odometer')}</span>
                <span className="text-slate-700">{report.vehicle.odometer.toLocaleString()} km</span>
                <span className="text-slate-500">{tx('reg_expiry')}</span>
                <span className="flex items-center gap-2">{format(new Date(report.vehicle.registrationExpiry), 'd MMM yyyy')} <ExpiryBadge date={report.vehicle.registrationExpiry} /></span>
                <span className="text-slate-500">{tx('ins_expiry')}</span>
                <span className="flex items-center gap-2">{format(new Date(report.vehicle.insuranceExpiry), 'd MMM yyyy')} <ExpiryBadge date={report.vehicle.insuranceExpiry} /></span>
                <span className="text-slate-500">{tx('salik_bal')}</span>
                <span className={`font-semibold ${report.vehicle.salikBalance < 50 ? 'text-red-500' : 'text-slate-700'}`}>AED {report.vehicle.salikBalance}</span>
                <span className="text-slate-500">{tx('darb_bal')}</span>
                <span className={`font-semibold ${report.vehicle.darbBalance < 50 ? 'text-red-500' : 'text-slate-700'}`}>AED {report.vehicle.darbBalance}</span>
              </div>
            </div>

            {/* Current Driver + Cost Summary */}
            <div className="space-y-4">
              <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5">
                <h3 className="font-semibold text-slate-800 flex items-center gap-2 mb-4">
                  <User size={16} className="text-emerald-500" /> {tx('report_current_driver')}
                </h3>
                {report.currentDriver ? (
                  <div className="grid grid-cols-2 gap-y-2 text-sm">
                    <span className="text-slate-500">{tx('name')}</span>
                    <span className="font-semibold text-slate-800">{report.currentDriver.name}</span>
                    <span className="text-slate-500">{tx('employee_id')}</span>
                    <span className="text-slate-700">{report.currentDriver.employeeId}</span>
                    <span className="text-slate-500">{tx('phone')}</span>
                    <span className="text-slate-700">{report.currentDriver.phone}</span>
                    <span className="text-slate-500">{tx('nationality')}</span>
                    <span className="text-slate-700">{report.currentDriver.nationality}</span>
                    {report.activeAssignment && <>
                      <span className="text-slate-500">{tx('report_since')}</span>
                      <span className="text-slate-700">{format(new Date(report.activeAssignment.startDate), 'd MMM yyyy')}</span>
                    </>}
                  </div>
                ) : (
                  <p className="text-sm text-slate-400 italic">{tx('report_no_driver')}</p>
                )}
              </div>

              <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5">
                <h3 className="font-semibold text-slate-800 flex items-center gap-2 mb-4">
                  <BarChart2 size={16} className="text-purple-500" /> {tx('report_cost_summary')}
                </h3>
                <div className="space-y-2 text-sm">
                  {[
                    { label: tx('report_total_fuel_cost'), val: report.costs.totalFuel, cls: 'text-sky-600' },
                    { label: tx('report_total_maint_cost'), val: report.costs.totalMaint, cls: 'text-purple-600' },
                    { label: tx('report_total_viol_cost'), val: report.costs.totalViol, cls: 'text-red-500' },
                    { label: tx('report_unpaid_viol'), val: report.costs.unpaidViol, cls: 'text-red-700 font-bold' },
                  ].map(({ label, val, cls }) => (
                    <div key={label} className="flex justify-between items-center">
                      <span className="text-slate-500">{label}</span>
                      <span className={cls}>AED {val.toLocaleString(undefined, { maximumFractionDigits: 0 })}</span>
                    </div>
                  ))}
                  <div className="flex justify-between items-center pt-2 border-t border-slate-100 font-bold">
                    <span className="text-slate-700">{tx('report_grand_total')}</span>
                    <span className="text-slate-900 text-base">AED {report.costs.grandTotal.toLocaleString(undefined, { maximumFractionDigits: 0 })}</span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Violations */}
          <Section icon={<AlertTriangle size={16} className="text-red-500" />} title={`${tx('report_violations')} (${report.violations.length})`}>
            {report.violations.length === 0 ? <Empty label={tx('report_no_data')} /> : (
              <table className="w-full text-sm">
                <thead><tr className="bg-slate-50 border-b border-slate-100">
                  {[tx('date'), tx('type'), tx('authority'), tx('amount'), tx('status'), tx('driver')].map(h => <th key={h} className="text-left px-4 py-2.5 text-xs font-semibold text-slate-500 uppercase">{h}</th>)}
                </tr></thead>
                <tbody className="divide-y divide-slate-100">
                  {report.violations.map(v => (
                    <tr key={v.id} className="hover:bg-slate-50/50">
                      <td className="px-4 py-2.5 text-slate-600 whitespace-nowrap">{format(new Date(v.date), 'd MMM yyyy')}</td>
                      <td className="px-4 py-2.5 font-medium text-slate-700">{vTypeLabel(v.type)}</td>
                      <td className="px-4 py-2.5 text-slate-500">{v.authority}</td>
                      <td className="px-4 py-2.5 font-bold text-slate-800">AED {v.amount}</td>
                      <td className="px-4 py-2.5">{statBadge(v.status)}</td>
                      <td className="px-4 py-2.5 text-slate-500 text-xs">{v.driver?.name || '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </Section>

          {/* Maintenance */}
          <Section icon={<Wrench size={16} className="text-purple-500" />} title={`${tx('report_maintenance')} (${report.maintenance.length})`}>
            {report.maintenance.length === 0 ? <Empty label={tx('report_no_data')} /> : (
              <table className="w-full text-sm">
                <thead><tr className="bg-slate-50 border-b border-slate-100">
                  {[tx('date'), tx('type'), tx('cost'), tx('vendor'), tx('next_due')].map(h => <th key={h} className="text-left px-4 py-2.5 text-xs font-semibold text-slate-500 uppercase">{h}</th>)}
                </tr></thead>
                <tbody className="divide-y divide-slate-100">
                  {report.maintenance.map(m => (
                    <tr key={m.id} className="hover:bg-slate-50/50">
                      <td className="px-4 py-2.5 text-slate-600 whitespace-nowrap">{format(new Date(m.date), 'd MMM yyyy')}</td>
                      <td className="px-4 py-2.5 font-medium text-slate-700">{mTypeLabel(m.type)}</td>
                      <td className="px-4 py-2.5 font-bold text-slate-800">AED {m.cost.toLocaleString()}</td>
                      <td className="px-4 py-2.5 text-slate-500">{m.vendor || '—'}</td>
                      <td className="px-4 py-2.5 text-slate-500">{m.nextDueDate ? format(new Date(m.nextDueDate), 'd MMM yyyy') : '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </Section>

          {/* Fuel */}
          <Section icon={<Fuel size={16} className="text-sky-500" />} title={`${tx('report_fuel')} (${report.fuelRecords.length})`}>
            {report.fuelRecords.length === 0 ? <Empty label={tx('report_no_data')} /> : (
              <table className="w-full text-sm">
                <thead><tr className="bg-slate-50 border-b border-slate-100">
                  {[tx('date'), tx('liters'), tx('total_cost'), tx('station'), tx('driver')].map(h => <th key={h} className="text-left px-4 py-2.5 text-xs font-semibold text-slate-500 uppercase">{h}</th>)}
                </tr></thead>
                <tbody className="divide-y divide-slate-100">
                  {report.fuelRecords.map(f => (
                    <tr key={f.id} className="hover:bg-slate-50/50">
                      <td className="px-4 py-2.5 text-slate-600 whitespace-nowrap">{format(new Date(f.date), 'd MMM yyyy')}</td>
                      <td className="px-4 py-2.5 text-slate-700">{f.liters.toFixed(1)} L</td>
                      <td className="px-4 py-2.5 font-bold text-slate-800">AED {f.totalCost.toFixed(2)}</td>
                      <td className="px-4 py-2.5 text-slate-500">{f.station || '—'}</td>
                      <td className="px-4 py-2.5 text-slate-500 text-xs">{f.driver?.name || '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </Section>

          {/* Handovers */}
          <Section icon={<ArrowRightLeft size={16} className="text-amber-500" />} title={`${tx('report_handovers')} (${report.handovers.length})`}>
            {report.handovers.length === 0 ? <Empty label={tx('report_no_data')} /> : (
              <table className="w-full text-sm">
                <thead><tr className="bg-slate-50 border-b border-slate-100">
                  {[tx('driver'), tx('received_at'), tx('returned_at'), tx('condition'), tx('notes')].map(h => <th key={h} className="text-left px-4 py-2.5 text-xs font-semibold text-slate-500 uppercase">{h}</th>)}
                </tr></thead>
                <tbody className="divide-y divide-slate-100">
                  {report.handovers.map(h => (
                    <tr key={h.id} className="hover:bg-slate-50/50">
                      <td className="px-4 py-2.5 font-medium text-slate-700">{h.driver.name}</td>
                      <td className="px-4 py-2.5 text-slate-600 whitespace-nowrap">{format(new Date(h.receivedAt), 'd MMM yyyy')}</td>
                      <td className="px-4 py-2.5 text-slate-600 whitespace-nowrap">{h.returnedAt ? format(new Date(h.returnedAt), 'd MMM yyyy') : <span className="text-emerald-600 font-semibold text-xs">Active</span>}</td>
                      <td className="px-4 py-2.5 text-slate-500">{h.condition || '—'}</td>
                      <td className="px-4 py-2.5 text-slate-500 text-xs max-w-xs truncate">{h.notes || '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </Section>

          {/* All Driver Assignments */}
          <Section icon={<Users size={16} className="text-slate-500" />} title={`${tx('report_assignments')} (${report.allAssignments.length})`}>
            {report.allAssignments.length === 0 ? <Empty label={tx('report_no_data')} /> : (
              <table className="w-full text-sm">
                <thead><tr className="bg-slate-50 border-b border-slate-100">
                  {[tx('driver'), tx('start_date'), tx('end_date')].map(h => <th key={h} className="text-left px-4 py-2.5 text-xs font-semibold text-slate-500 uppercase">{h}</th>)}
                </tr></thead>
                <tbody className="divide-y divide-slate-100">
                  {report.allAssignments.map(a => (
                    <tr key={a.id} className="hover:bg-slate-50/50">
                      <td className="px-4 py-2.5 font-medium text-slate-700">{a.driver.name}</td>
                      <td className="px-4 py-2.5 text-slate-600 whitespace-nowrap">{format(new Date(a.startDate), 'd MMM yyyy')}</td>
                      <td className="px-4 py-2.5">
                        {a.endDate ? format(new Date(a.endDate), 'd MMM yyyy') : <span className="text-emerald-600 font-semibold text-xs bg-emerald-50 px-2 py-0.5 rounded-full">Current</span>}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </Section>
        </div>
      )}

      {/* ── Fleet Cost Charts (always visible) ── */}
      <div className="print:hidden">
        {/* Summary Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
          {[
            { label: tx('total_6mo'), value: `AED ${totalAll.toLocaleString()}`, color: 'border-sky-200' },
            { label: `${tx('last_month')} (${lastMonth.month || ''})`, value: `AED ${totalLastMonth.toLocaleString()}`, color: 'border-purple-200' },
            { label: tx('avg_monthly'), value: `AED ${Math.round(totalAll / 6).toLocaleString()}`, color: 'border-amber-200' },
            { label: tx('largest_cat'), value: pieData.sort((a, b) => b.value - a.value)[0]?.name || '—', color: 'border-emerald-200' },
          ].map(({ label, value, color }) => (
            <div key={label} className={`bg-white rounded-xl border ${color} shadow-sm p-4`}>
              <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide">{label}</p>
              <p className="text-xl font-bold text-slate-800 mt-1">{value}</p>
            </div>
          ))}
        </div>

        {/* Bar Chart */}
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6 mb-6">
          <h2 className="font-semibold text-slate-800 mb-5">{tx('monthly_breakdown')}</h2>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={monthlyCosts}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
              <XAxis dataKey="month" tick={{ fontSize: 12, fill: '#94a3b8' }} />
              <YAxis tick={{ fontSize: 12, fill: '#94a3b8' }} tickFormatter={(v) => `${(v/1000).toFixed(0)}k`} />
              <Tooltip contentStyle={{ borderRadius: 8, border: '1px solid #e2e8f0', fontSize: 12 }} formatter={(v) => [`AED ${Number(v ?? 0).toLocaleString()}`, '']} />
              <Legend wrapperStyle={{ fontSize: 12 }} />
              <Bar dataKey="fuel" name={tx('fuel_label')} fill="#0ea5e9" radius={[3,3,0,0]} stackId="a" />
              <Bar dataKey="maintenance" name={tx('maintenance_label')} fill="#8b5cf6" radius={[3,3,0,0]} stackId="a" />
              <Bar dataKey="violations" name={tx('violations_label')} fill="#ef4444" radius={[3,3,0,0]} stackId="a" />
              <Bar dataKey="tolls" name={tx('tolls_label')} fill="#f59e0b" radius={[0,0,3,3]} stackId="a" />
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Pie + Line */}
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-6 mb-6">
          <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6">
            <h2 className="font-semibold text-slate-800 mb-5">{tx('cost_distribution')}</h2>
            <div className="flex items-center gap-6">
              <ResponsiveContainer width="60%" height={220}>
                <PieChart>
                  <Pie data={pieData} cx="50%" cy="50%" innerRadius={55} outerRadius={90} dataKey="value" paddingAngle={3}>
                    {pieData.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                  </Pie>
                  <Tooltip formatter={(v) => [`AED ${Number(v ?? 0).toLocaleString()}`, '']} />
                </PieChart>
              </ResponsiveContainer>
              <div className="space-y-3 flex-1">
                {pieData.map((d, i) => (
                  <div key={d.name}>
                    <div className="flex items-center justify-between text-sm mb-1">
                      <div className="flex items-center gap-2"><div className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: COLORS[i] }} /><span className="text-slate-600 font-medium">{d.name}</span></div>
                      <span className="text-slate-500 text-xs">{totalAll ? ((d.value / totalAll) * 100).toFixed(1) : 0}%</span>
                    </div>
                    <div className="w-full bg-slate-100 rounded-full h-1.5"><div className="h-1.5 rounded-full" style={{ backgroundColor: COLORS[i], width: `${totalAll ? (d.value / totalAll) * 100 : 0}%` }} /></div>
                    <p className="text-xs text-slate-400 mt-0.5">AED {d.value.toLocaleString()}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
          <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6">
            <h2 className="font-semibold text-slate-800 mb-5">{tx('monthly_trend')}</h2>
            <ResponsiveContainer width="100%" height={220}>
              <LineChart data={monthlyCosts.map(m => ({ ...m, total: m.fuel + m.maintenance + m.violations + m.tolls }))}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                <XAxis dataKey="month" tick={{ fontSize: 12, fill: '#94a3b8' }} />
                <YAxis tick={{ fontSize: 12, fill: '#94a3b8' }} tickFormatter={(v) => `${(v/1000).toFixed(0)}k`} />
                <Tooltip contentStyle={{ borderRadius: 8, border: '1px solid #e2e8f0', fontSize: 12 }} formatter={(v) => [`AED ${Number(v ?? 0).toLocaleString()}`, tx('total')]} />
                <Line type="monotone" dataKey="total" stroke="#0ea5e9" strokeWidth={2.5} dot={{ fill: '#0ea5e9', r: 4 }} activeDot={{ r: 6 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Monthly Table */}
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-100"><h2 className="font-semibold text-slate-800">{tx('monthly_table')}</h2></div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead><tr className="border-b border-slate-100 bg-slate-50/80">
                {[tx('date'), `${tx('fuel_label')} (AED)`, `${tx('maintenance_label')} (AED)`, `${tx('violations_label')} (AED)`, `${tx('tolls_label')} (AED)`, `${tx('total')} (AED)`].map(h => (
                  <th key={h} className="text-left px-5 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wide">{h}</th>
                ))}
              </tr></thead>
              <tbody className="divide-y divide-slate-100">
                {monthlyCosts.map((m, i) => {
                  const total = m.fuel + m.maintenance + m.violations + m.tolls
                  const isLast = i === monthlyCosts.length - 1
                  return (
                    <tr key={m.month} className={`hover:bg-slate-50/50 ${isLast ? 'bg-sky-50/30' : ''}`}>
                      <td className={`px-5 py-3 font-semibold ${isLast ? 'text-sky-700' : 'text-slate-700'}`}>{m.month} {isLast && `(${tx('current')})`}</td>
                      <td className="px-5 py-3 text-slate-600">{m.fuel.toLocaleString()}</td>
                      <td className="px-5 py-3 text-slate-600">{m.maintenance.toLocaleString()}</td>
                      <td className="px-5 py-3 text-slate-600">{m.violations.toLocaleString()}</td>
                      <td className="px-5 py-3 text-slate-600">{m.tolls.toLocaleString()}</td>
                      <td className="px-5 py-3 font-bold text-slate-800">{total.toLocaleString()}</td>
                    </tr>
                  )
                })}
              </tbody>
              <tfoot><tr className="border-t-2 border-slate-200 bg-slate-50">
                <td className="px-5 py-3 font-bold text-slate-800">{tx('total').toUpperCase()}</td>
                {(['fuel', 'maintenance', 'violations', 'tolls'] as const).map(key => (
                  <td key={key} className="px-5 py-3 font-bold text-slate-800">{monthlyCosts.reduce((s, m) => s + m[key], 0).toLocaleString()}</td>
                ))}
                <td className="px-5 py-3 font-bold text-sky-700">{totalAll.toLocaleString()}</td>
              </tr></tfoot>
            </table>
          </div>
        </div>
      </div>
    </div>
  )
}

function Section({ icon, title, children }: { icon: React.ReactNode; title: string; children: React.ReactNode }) {
  return (
    <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
      <div className="px-5 py-3.5 border-b border-slate-100 flex items-center gap-2">
        {icon}
        <h3 className="font-semibold text-slate-800 text-sm">{title}</h3>
      </div>
      <div className="overflow-x-auto">{children}</div>
    </div>
  )
}

function Empty({ label }: { label: string }) {
  return <p className="px-5 py-6 text-center text-slate-400 text-sm">{label}</p>
}
