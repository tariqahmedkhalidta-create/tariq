'use client'

import { useEffect, useState } from 'react'
import { BarChart2, Download, Printer } from 'lucide-react'
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend,
  ResponsiveContainer, PieChart, Pie, Cell, LineChart, Line
} from 'recharts'
import { useLanguage } from '@/contexts/LanguageContext'
import { ReportsSkeleton } from '@/components/Skeleton'

const COLORS = ['#0ea5e9', '#8b5cf6', '#ef4444', '#f59e0b', '#10b981', '#f97316']

interface MonthlyData {
  month: string
  fuel: number
  maintenance: number
  violations: number
  tolls: number
}

export default function ReportsPage() {
  const { tx, isRTL } = useLanguage()
  const [data, setData] = useState<{ monthlyCosts: MonthlyData[] } | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetch('/api/dashboard')
      .then(r => r.json())
      .then(d => { setData(d); setLoading(false) })
  }, [])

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
    a.href = url
    a.download = `fleet-cost-report-${new Date().toISOString().split('T')[0]}.csv`
    a.click()
    URL.revokeObjectURL(url)
  }

  return (
    <div className={`p-6 max-w-[1400px] mx-auto space-y-6 ${isRTL ? 'text-right' : ''}`}>
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 flex items-center gap-2">
            <BarChart2 size={24} className="text-sky-500" /> {tx('reports_title')}
          </h1>
          <p className="text-slate-500 text-sm mt-1">{tx('reports_sub')}</p>
        </div>
        <div className="flex gap-2">
          <button onClick={() => window.print()} className="flex items-center gap-2 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 px-4 py-2.5 rounded-xl text-sm font-semibold transition-colors shadow-sm print:hidden">
            <Printer size={16} /> PDF
          </button>
          <button onClick={downloadCSV} className="flex items-center gap-2 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 px-4 py-2.5 rounded-xl text-sm font-semibold transition-colors shadow-sm print:hidden">
            <Download size={16} /> {tx('export_csv')}
          </button>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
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
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6">
        <h2 className="font-semibold text-slate-800 mb-5">{tx('monthly_breakdown')}</h2>
        <ResponsiveContainer width="100%" height={300}>
          <BarChart data={monthlyCosts}>
            <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
            <XAxis dataKey="month" tick={{ fontSize: 12, fill: '#94a3b8' }} />
            <YAxis tick={{ fontSize: 12, fill: '#94a3b8' }} tickFormatter={(v) => `${(v/1000).toFixed(0)}k`} />
            <Tooltip contentStyle={{ borderRadius: 8, border: '1px solid #e2e8f0', fontSize: 12 }} formatter={(v) => [`AED ${Number(v ?? 0).toLocaleString()}`, '']} />
            <Legend wrapperStyle={{ fontSize: 12 }} />
            <Bar dataKey="fuel" name={tx('fuel_label')} fill="#0ea5e9" radius={[3, 3, 0, 0]} stackId="a" />
            <Bar dataKey="maintenance" name={tx('maintenance_label')} fill="#8b5cf6" radius={[3, 3, 0, 0]} stackId="a" />
            <Bar dataKey="violations" name={tx('violations_label')} fill="#ef4444" radius={[3, 3, 0, 0]} stackId="a" />
            <Bar dataKey="tolls" name={tx('tolls_label')} fill="#f59e0b" radius={[0, 0, 3, 3]} stackId="a" />
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* Pie + Line Charts */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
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
                    <div className="flex items-center gap-2">
                      <div className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: COLORS[i] }} />
                      <span className="text-slate-600 font-medium">{d.name}</span>
                    </div>
                    <span className="text-slate-500 text-xs">{totalAll ? ((d.value / totalAll) * 100).toFixed(1) : 0}%</span>
                  </div>
                  <div className="w-full bg-slate-100 rounded-full h-1.5">
                    <div className="h-1.5 rounded-full" style={{ backgroundColor: COLORS[i], width: `${totalAll ? (d.value / totalAll) * 100 : 0}%` }} />
                  </div>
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
        <div className="px-5 py-4 border-b border-slate-100">
          <h2 className="font-semibold text-slate-800">{tx('monthly_table')}</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-100 bg-slate-50/80">
                {[tx('date'), `${tx('fuel_label')} (AED)`, `${tx('maintenance_label')} (AED)`, `${tx('violations_label')} (AED)`, `${tx('tolls_label')} (AED)`, `${tx('total')} (AED)`].map(h => (
                  <th key={h} className="text-left px-5 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wide">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {monthlyCosts.map((m, i) => {
                const total = m.fuel + m.maintenance + m.violations + m.tolls
                const isLast = i === monthlyCosts.length - 1
                return (
                  <tr key={m.month} className={`hover:bg-slate-50/50 transition-colors ${isLast ? 'bg-sky-50/30' : ''}`}>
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
            <tfoot>
              <tr className="border-t-2 border-slate-200 bg-slate-50">
                <td className="px-5 py-3 font-bold text-slate-800">{tx('total').toUpperCase()}</td>
                {(['fuel', 'maintenance', 'violations', 'tolls'] as const).map(key => (
                  <td key={key} className="px-5 py-3 font-bold text-slate-800">
                    {monthlyCosts.reduce((s, m) => s + m[key], 0).toLocaleString()}
                  </td>
                ))}
                <td className="px-5 py-3 font-bold text-sky-700">{totalAll.toLocaleString()}</td>
              </tr>
            </tfoot>
          </table>
        </div>
      </div>
    </div>
  )
}
