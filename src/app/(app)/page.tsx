'use client'

import { useEffect, useState } from 'react'
import StatCard from '@/components/StatCard'
import {
  Car, Users, AlertTriangle, Bell, TrendingUp,
  CreditCard, Clock, CheckCircle
} from 'lucide-react'
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid,
  Tooltip, Legend, ResponsiveContainer
} from 'recharts'
import { format, differenceInDays } from 'date-fns'
import { useLanguage } from '@/contexts/LanguageContext'
import { DashboardSkeleton } from '@/components/Skeleton'

interface DashboardData {
  stats: {
    totalVehicles: number; activeVehicles: number; activeDrivers: number
    unpaidAmount: number; unpaidCount: number; alertCount: number
  }
  alerts: Array<{ type: string; label: string; expiry: string; urgent: boolean }>
  monthlyCosts: Array<{ month: string; fuel: number; maintenance: number; violations: number; tolls: number }>
  recentViolations: Array<{
    id: string; date: string; type: string; amount: number; status: string; authority: string
    vehicle: { plateNumber: string; make: string; model: string }
    driver: { name: string } | null
  }>
  lowSalik: Array<{ id: string; plateNumber: string; make: string; model: string; salikBalance: number }>
  lowDarb:  Array<{ id: string; plateNumber: string; make: string; model: string; darbBalance: number }>
}

import type { TKey } from '@/lib/i18n'

const VIOLATION_TYPE_KEYS: { value: string; key: TKey }[] = [
  { value: 'Speeding',          key: 'vtype_speeding' },
  { value: 'Red Light',         key: 'vtype_red_light' },
  { value: 'Illegal Parking',   key: 'vtype_parking' },
  { value: 'Wrong Turn',        key: 'vtype_wrong_turn' },
  { value: 'Seatbelt',          key: 'vtype_seatbelt' },
  { value: 'Mobile Phone',      key: 'vtype_mobile' },
  { value: 'Lane Violation',    key: 'vtype_lane' },
  { value: 'No Registration',   key: 'vtype_no_reg' },
  { value: 'Other',             key: 'vtype_other' },
]

const AUTHORITY_KEYS: { value: string; key: TKey }[] = [
  { value: 'Dubai Police',      key: 'auth_dubai_police' },
  { value: 'Abu Dhabi Police',  key: 'auth_adpolice' },
  { value: 'Sharjah Police',    key: 'auth_shj_police' },
  { value: 'RTA',               key: 'auth_rta' },
  { value: 'ADJD',              key: 'auth_adjd' },
]

function statusBadge(status: string, label: string) {
  const map: Record<string, string> = {
    unpaid: 'bg-red-100 text-red-700',
    paid: 'bg-emerald-100 text-emerald-700',
    contested: 'bg-amber-100 text-amber-700',
  }
  return <span className={`px-2 py-0.5 rounded-full text-xs font-semibold ${map[status] || 'bg-slate-100 text-slate-600'}`}>{label}</span>
}

function daysLeft(dateStr: string, expiredLabel: string, todayLabel: string, daysAbbr: string) {
  const days = differenceInDays(new Date(dateStr), new Date())
  if (days < 0) return { label: expiredLabel, cls: 'text-red-600 font-bold' }
  if (days === 0) return { label: todayLabel, cls: 'text-red-600 font-bold' }
  return { label: `${days}${daysAbbr}`, cls: days < 15 ? 'text-red-500 font-semibold' : days < 30 ? 'text-amber-500 font-semibold' : 'text-slate-400' }
}

export default function DashboardPage() {
  const { tx, isRTL } = useLanguage()
  const [data, setData] = useState<DashboardData | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), 10000)
    fetch('/api/dashboard', { signal: controller.signal })
      .then(r => r.json())
      .then(d => { setData(d); setLoading(false) })
      .catch(() => setLoading(false))
      .finally(() => clearTimeout(timer))
  }, [])

  if (loading) return <DashboardSkeleton />

  if (!data) return <div className="p-8 text-red-500">{tx('failed_load')}</div>

  const { stats, alerts, monthlyCosts, recentViolations, lowSalik, lowDarb } = data

  const typeLabel: Record<string, TKey> = { registration: 'doc_reg', insurance: 'doc_insurance', license: 'doc_license' }

  return (
    <div className={`p-6 space-y-6 max-w-[1400px] mx-auto ${isRTL ? 'text-right' : ''}`}>
      <div>
        <h1 className="text-2xl font-bold text-slate-800">{tx('dashboard_title')}</h1>
        <p className="text-slate-500 text-sm mt-1">{format(new Date(), 'EEEE, d MMMM yyyy')}</p>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard title={tx('total_vehicles')} value={stats.totalVehicles}
          subtitle={`${stats.activeVehicles} ${tx('vehicles_active')}`} icon={<Car size={20} />} color="blue" />
        <StatCard title={tx('active_drivers')} value={stats.activeDrivers}
          subtitle={tx('currently_assigned')} icon={<Users size={20} />} color="green" />
        <StatCard title={tx('unpaid_violations')} value={`AED ${stats.unpaidAmount.toLocaleString()}`}
          subtitle={`${stats.unpaidCount} ${tx('unpaid')}`} icon={<AlertTriangle size={20} />} color="red" />
        <StatCard title={tx('active_alerts')} value={stats.alertCount}
          subtitle={tx('docs_expiring')} icon={<Bell size={20} />} color="yellow" />
      </div>

      {/* Chart + Low Balance */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        <div className="xl:col-span-2 bg-white rounded-xl border border-slate-200 shadow-sm p-5">
          <div className="flex items-center gap-2 mb-5">
            <TrendingUp size={18} className="text-sky-500" />
            <h2 className="font-semibold text-slate-800">{tx('monthly_costs')} (AED)</h2>
          </div>
          <ResponsiveContainer width="100%" height={260}>
            <BarChart data={monthlyCosts}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
              <XAxis dataKey="month" tick={{ fontSize: 12, fill: '#94a3b8' }} />
              <YAxis tick={{ fontSize: 12, fill: '#94a3b8' }} />
              <Tooltip contentStyle={{ borderRadius: 8, border: '1px solid #e2e8f0', fontSize: 12 }}
                formatter={(v) => [`AED ${Number(v ?? 0).toLocaleString()}`, '']} />
              <Legend wrapperStyle={{ fontSize: 12 }} />
              <Bar dataKey="fuel" name={tx('fuel_label')} fill="#0ea5e9" radius={[3, 3, 0, 0]} />
              <Bar dataKey="maintenance" name={tx('maintenance_label')} fill="#8b5cf6" radius={[3, 3, 0, 0]} />
              <Bar dataKey="violations" name={tx('violations_label')} fill="#ef4444" radius={[3, 3, 0, 0]} />
              <Bar dataKey="tolls" name={tx('tolls_label')} fill="#f59e0b" radius={[3, 3, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Low Toll Balances */}
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5">
          <div className="flex items-center gap-2 mb-4">
            <CreditCard size={18} className="text-amber-500" />
            <h2 className="font-semibold text-slate-800">{tx('low_salik')} / {tx('low_darb')}</h2>
          </div>
          <div className="space-y-2">
            <p className="text-xs font-semibold text-slate-400 uppercase tracking-wide">{tx('salik_dubai')}</p>
            {lowSalik.length === 0 ? <p className="text-xs text-slate-400">{tx('all_ok')}</p> :
              lowSalik.map(v => (
                <div key={v.id} className="flex items-center justify-between">
                  <div><p className="text-sm font-medium text-slate-700">{v.plateNumber}</p>
                    <p className="text-xs text-slate-400">{v.make} {v.model}</p></div>
                  <span className={`text-sm font-bold ${v.salikBalance < 50 ? 'text-red-500' : 'text-amber-500'}`}>AED {v.salikBalance}</span>
                </div>
              ))}
            <div className="border-t border-slate-100 pt-3 mt-3">
              <p className="text-xs font-semibold text-slate-400 uppercase tracking-wide mb-2">{tx('darb_abudhabi')}</p>
              {lowDarb.length === 0 ? <p className="text-xs text-slate-400">{tx('all_ok')}</p> :
                lowDarb.map(v => (
                  <div key={v.id} className="flex items-center justify-between mb-2">
                    <div><p className="text-sm font-medium text-slate-700">{v.plateNumber}</p>
                      <p className="text-xs text-slate-400">{v.make} {v.model}</p></div>
                    <span className={`text-sm font-bold ${v.darbBalance < 50 ? 'text-red-500' : 'text-amber-500'}`}>AED {v.darbBalance}</span>
                  </div>
                ))}
            </div>
          </div>
        </div>
      </div>

      {/* Alerts + Recent Violations */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5">
          <div className="flex items-center gap-2 mb-4">
            <Clock size={18} className="text-amber-500" />
            <h2 className="font-semibold text-slate-800">{tx('expiry_alerts')}</h2>
            {alerts.filter(a => a.urgent).length > 0 && (
              <span className="ml-auto bg-red-100 text-red-600 text-xs font-semibold px-2 py-0.5 rounded-full">
                {alerts.filter(a => a.urgent).length} {tx('urgent')}
              </span>
            )}
          </div>
          {alerts.length === 0 ? (
            <div className="flex items-center gap-2 text-emerald-600 py-4"><CheckCircle size={16} /><span className="text-sm">{tx('all_docs_ok')}</span></div>
          ) : (
            <div className="space-y-2 max-h-72 overflow-y-auto">
              {alerts.map((alert, i) => {
                const dl = daysLeft(alert.expiry, tx('expired'), tx('today'), tx('days_abbr'))
                return (
                  <div key={i} className={`flex items-center justify-between p-3 rounded-lg border ${alert.urgent ? 'bg-red-50 border-red-200' : 'bg-amber-50 border-amber-200'}`}>
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className={`text-xs font-bold uppercase ${alert.urgent ? 'text-red-600' : 'text-amber-600'}`}>{typeLabel[alert.type] ? tx(typeLabel[alert.type]) : alert.type}</span>
                        <span className="text-xs text-slate-600 truncate">{alert.label}</span>
                      </div>
                      <p className="text-xs text-slate-500 mt-0.5">{format(new Date(alert.expiry), 'd MMM yyyy')}</p>
                    </div>
                    <span className={`text-xs ${isRTL ? 'mr-3' : 'ml-3'} flex-shrink-0 ${dl.cls}`}>{dl.label}</span>
                  </div>
                )
              })}
            </div>
          )}
        </div>

        <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5">
          <div className="flex items-center gap-2 mb-4">
            <AlertTriangle size={18} className="text-red-500" />
            <h2 className="font-semibold text-slate-800">{tx('recent_violations')}</h2>
          </div>
          {recentViolations.length === 0 ? (
            <div className="flex items-center gap-2 text-emerald-600 py-4"><CheckCircle size={16} /><span className="text-sm">{tx('no_violations_yet')}</span></div>
          ) : (
            <div className="space-y-2">
              {recentViolations.map(v => (
                <div key={v.id} className="flex items-center justify-between p-3 bg-slate-50 rounded-lg border border-slate-100">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-semibold text-slate-700">{v.vehicle.plateNumber}</span>
                      <span className="text-xs text-slate-500 truncate">{(VIOLATION_TYPE_KEYS.find(k => k.value === v.type) ? tx(VIOLATION_TYPE_KEYS.find(k => k.value === v.type)!.key) : v.type)}</span>
                    </div>
                    <p className="text-xs text-slate-400 mt-0.5">{(AUTHORITY_KEYS.find(k => k.value === v.authority) ? tx(AUTHORITY_KEYS.find(k => k.value === v.authority)!.key) : v.authority)} · {format(new Date(v.date), 'd MMM HH:mm')}{v.driver && ` · ${v.driver.name}`}</p>
                  </div>
                  <div className="flex flex-col items-end gap-1 ml-3 flex-shrink-0">
                    <span className="text-sm font-bold text-slate-700">AED {v.amount}</span>
                    {statusBadge(v.status, tx(v.status as 'unpaid' | 'paid' | 'contested'))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
