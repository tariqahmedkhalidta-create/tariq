'use client'

import { useEffect, useState, useCallback } from 'react'
import Modal from '@/components/Modal'
import { SkeletonRows } from '@/components/Skeleton'
import { Plus, Search, Fuel, Trash2 } from 'lucide-react'
import { format } from 'date-fns'
import { useLanguage } from '@/contexts/LanguageContext'

interface Vehicle { id: string; plateNumber: string; make: string; model: string }
interface Driver { id: string; name: string; employeeId: string }
interface FuelRecord {
  id: string; vehicleId: string; driverId?: string; date: string;
  liters: number; costPerLiter: number; totalCost: number; odometer?: number; station?: string
  vehicle: { plateNumber: string; make: string; model: string }
  driver?: { name: string }
}

// Station values are proper brand names — kept as-is, only 'Other' is translated
const STATION_VALUES = ['ADNOC', 'Enoc', 'Emarat', 'Total Energies']

const EMPTY = {
  vehicleId: '', driverId: '', date: new Date().toISOString().split('T')[0],
  liters: '', costPerLiter: '2.69', station: 'ADNOC', odometer: '',
}

export default function FuelPage() {
  const { tx, isRTL } = useLanguage()
  const [records, setRecords] = useState<FuelRecord[]>([])
  const [vehicles, setVehicles] = useState<Vehicle[]>([])
  const [drivers, setDrivers] = useState<Driver[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [modal, setModal] = useState(false)
  const [form, setForm] = useState(EMPTY)
  const [saving, setSaving] = useState(false)
  const [deleteId, setDeleteId] = useState<string | null>(null)

  const fetchAll = useCallback(async () => {
    const [rRes, vRes, dRes] = await Promise.all([fetch('/api/fuel'), fetch('/api/vehicles'), fetch('/api/drivers')])
    const [r, v, d] = await Promise.all([rRes.json(), vRes.json(), dRes.json()])
    setRecords(r)
    setVehicles(v)
    setDrivers(d)
    setLoading(false)
  }, [])

  useEffect(() => { fetchAll() }, [fetchAll])

  const now = new Date()
  const thisMonth = records.filter(r => {
    const d = new Date(r.date)
    return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear()
  })
  const monthlyTotal = thisMonth.reduce((s, r) => s + r.totalCost, 0)
  const monthlyLiters = thisMonth.reduce((s, r) => s + r.liters, 0)

  const filtered = records.filter(r => !search ||
    r.vehicle.plateNumber.toLowerCase().includes(search.toLowerCase()) ||
    (r.driver?.name || '').toLowerCase().includes(search.toLowerCase()) ||
    (r.station || '').toLowerCase().includes(search.toLowerCase()))

  const save = async () => {
    setSaving(true)
    await fetch('/api/fuel', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...form, driverId: form.driverId || null }),
    })
    setSaving(false)
    setModal(false)
    setForm(EMPTY)
    fetchAll()
  }

  const confirmDelete = async () => {
    if (!deleteId) return
    await fetch(`/api/fuel/${deleteId}`, { method: 'DELETE' })
    setDeleteId(null)
    fetchAll()
  }

  const f = (field: string) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    setForm(prev => ({ ...prev, [field]: e.target.value }))

  const estimatedTotal = form.liters && form.costPerLiter
    ? (Number(form.liters) * Number(form.costPerLiter)).toFixed(2)
    : '—'

  const inputCls = 'w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-500/30 bg-white'
  const labelCls = `block text-xs font-semibold text-slate-600 mb-1 ${isRTL ? 'text-right' : ''}`

  return (
    <div className={`p-6 max-w-[1400px] mx-auto space-y-5 ${isRTL ? 'text-right' : ''}`}>
      <div className={`flex items-center justify-between ${isRTL ? 'flex-row-reverse' : ''}`}>
        <div>
          <h1 className="text-2xl font-bold text-slate-800 flex items-center gap-2">
            <Fuel size={24} className="text-sky-500" /> {tx('fuel_title')}
          </h1>
          <p className="text-slate-500 text-sm mt-1">{records.length} {tx('records_total')}</p>
        </div>
        <button onClick={() => setModal(true)} className="flex items-center gap-2 bg-sky-500 hover:bg-sky-600 text-white px-4 py-2.5 rounded-xl text-sm font-semibold transition-colors shadow-sm">
          <Plus size={16} /> {tx('log_fuel')}
        </button>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-4">
          <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide">{tx('this_month_cost')}</p>
          <p className="text-xl font-bold text-slate-800 mt-1">AED {monthlyTotal.toLocaleString(undefined, { maximumFractionDigits: 0 })}</p>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-4">
          <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide">{tx('this_month_volume')}</p>
          <p className="text-xl font-bold text-slate-800 mt-1">{monthlyLiters.toLocaleString(undefined, { maximumFractionDigits: 0 })} L</p>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-4">
          <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide">{tx('avg_cost_fill')}</p>
          <p className="text-xl font-bold text-slate-800 mt-1">
            AED {thisMonth.length ? (monthlyTotal / thisMonth.length).toFixed(0) : 0}
          </p>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-4">
          <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide">{tx('fillups_month')}</p>
          <p className="text-xl font-bold text-slate-800 mt-1">{thisMonth.length}</p>
        </div>
      </div>

      {/* Search */}
      <div className="relative max-w-xs">
        <Search size={15} className={`absolute top-1/2 -translate-y-1/2 text-slate-400 ${isRTL ? 'right-3' : 'left-3'}`} />
        <input value={search} onChange={e => setSearch(e.target.value)} placeholder={tx('search_fuel')}
          className={`w-full py-2 text-sm border border-slate-200 rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-sky-500/30 focus:border-sky-400 ${isRTL ? 'pr-9 pl-3' : 'pl-9 pr-3'}`} />
      </div>

      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-100 bg-slate-50/80">
                {[tx('vehicle'), tx('date'), tx('liters'), tx('cost_per_liter'), tx('total_cost'), tx('odometer'), tx('station'), tx('driver'), tx('actions')].map(h => (
                  <th key={h} className={`${isRTL ? 'text-right' : 'text-left'} px-4 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wide whitespace-nowrap`}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <SkeletonRows cols={9} />
              ) : filtered.length === 0 ? (
                <tr><td colSpan={9} className="px-4 py-8 text-center text-slate-400">{tx('no_fuel')}</td></tr>
              ) : filtered.map(r => (
                <tr key={r.id} className="hover:bg-slate-50/50 transition-colors">
                  <td className="px-4 py-3">
                    <div className="font-mono font-semibold text-slate-800">{r.vehicle.plateNumber}</div>
                    <div className="text-xs text-slate-400">{r.vehicle.make} {r.vehicle.model}</div>
                  </td>
                  <td className="px-4 py-3 text-slate-600 whitespace-nowrap">{format(new Date(r.date), 'd MMM yyyy')}</td>
                  <td className="px-4 py-3 text-slate-700 font-medium">{r.liters.toFixed(1)} L</td>
                  <td className="px-4 py-3 text-slate-600">AED {r.costPerLiter.toFixed(2)}</td>
                  <td className="px-4 py-3 font-bold text-slate-800">AED {r.totalCost.toFixed(2)}</td>
                  <td className="px-4 py-3 text-slate-500">{r.odometer ? `${r.odometer.toLocaleString()} km` : '—'}</td>
                  <td className="px-4 py-3 text-slate-500">{r.station || '—'}</td>
                  <td className="px-4 py-3 text-slate-500 text-xs">{r.driver?.name || '—'}</td>
                  <td className="px-4 py-3">
                    <button onClick={() => setDeleteId(r.id)} className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"><Trash2 size={14} /></button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <Modal isOpen={modal} onClose={() => { setModal(false); setForm(EMPTY) }} title={tx('log_fuel')}>
        <div className="grid grid-cols-2 gap-4">
          <div className="col-span-2">
            <label className={labelCls}>{tx('vehicle')} *</label>
            <select value={form.vehicleId} onChange={f('vehicleId')} className={inputCls}>
              <option value="">{tx('select_vehicle_ph')}</option>
              {vehicles.map(v => <option key={v.id} value={v.id}>{v.plateNumber} — {v.make} {v.model}</option>)}
            </select>
          </div>
          <div>
            <label className={labelCls}>{tx('driver')}</label>
            <select value={form.driverId} onChange={f('driverId')} className={inputCls}>
              <option value="">{tx('select_driver_ph')}</option>
              {drivers.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
            </select>
          </div>
          <div>
            <label className={labelCls}>{tx('date')} *</label>
            <input type="date" value={form.date} onChange={f('date')} className={inputCls} />
          </div>
          <div>
            <label className={labelCls}>{tx('liters')} *</label>
            <input type="number" step="0.1" value={form.liters} onChange={f('liters')} placeholder={tx('ph_liters')} className={inputCls} />
          </div>
          <div>
            <label className={labelCls}>{tx('cost_per_liter')} *</label>
            <input type="number" step="0.01" value={form.costPerLiter} onChange={f('costPerLiter')} placeholder={tx('ph_cost_per_liter')} className={inputCls} />
          </div>
          <div>
            <label className={labelCls}>{tx('station')}</label>
            <select value={form.station} onChange={f('station')} className={inputCls}>
              {STATION_VALUES.map(s => <option key={s} value={s}>{s}</option>)}
              <option value="Other">{tx('other')}</option>
            </select>
          </div>
          <div>
            <label className={labelCls}>{tx('odometer')} (km)</label>
            <input type="number" value={form.odometer} onChange={f('odometer')} placeholder={tx('ph_odometer_fuel')} className={inputCls} />
          </div>
          <div className="col-span-2 bg-sky-50 border border-sky-200 rounded-lg p-3">
            <p className="text-sm text-sky-700">
              <span className="font-semibold">{tx('estimated_total')}: AED {estimatedTotal}</span>
            </p>
          </div>
        </div>
        <div className={`flex justify-end gap-2 mt-6 pt-4 border-t border-slate-100 ${isRTL ? 'flex-row-reverse' : ''}`}>
          <button onClick={() => setModal(false)} className="px-4 py-2 text-sm text-slate-600 hover:bg-slate-100 rounded-lg transition-colors">{tx('cancel')}</button>
          <button onClick={save} disabled={saving || !form.vehicleId || !form.liters}
            className="px-5 py-2 text-sm bg-sky-500 hover:bg-sky-600 text-white rounded-lg font-semibold transition-colors disabled:opacity-60">
            {saving ? tx('loading') : tx('log_fuel')}
          </button>
        </div>
      </Modal>

      <Modal isOpen={!!deleteId} onClose={() => setDeleteId(null)} title={tx('delete')} size="sm">
        <p className="text-sm text-slate-600">{tx('confirm_delete')}</p>
        <div className={`flex justify-end gap-2 mt-5 ${isRTL ? 'flex-row-reverse' : ''}`}>
          <button onClick={() => setDeleteId(null)} className="px-4 py-2 text-sm text-slate-600 hover:bg-slate-100 rounded-lg transition-colors">{tx('cancel')}</button>
          <button onClick={confirmDelete} className="px-4 py-2 text-sm bg-red-500 hover:bg-red-600 text-white rounded-lg font-semibold transition-colors">{tx('delete')}</button>
        </div>
      </Modal>
    </div>
  )
}
