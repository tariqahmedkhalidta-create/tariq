'use client'

import { useEffect, useState, useCallback } from 'react'
import Modal from '@/components/Modal'
import { SkeletonRows } from '@/components/Skeleton'
import { Plus, Search, Wrench, AlertCircle, Pencil, Trash2 } from 'lucide-react'
import { format, differenceInDays } from 'date-fns'
import { useLanguage } from '@/contexts/LanguageContext'
import { TKey } from '@/lib/i18n'

interface Vehicle { id: string; plateNumber: string; make: string; model: string }
interface MaintenanceRecord {
  id: string; vehicleId: string; type: string; date: string;
  nextDueDate?: string; nextDueMileage?: number; cost: number;
  description?: string; vendor?: string; odometer?: number
  vehicle: { plateNumber: string; make: string; model: string }
}

const TYPE_KEYS: { value: string; key: TKey }[] = [
  { value: 'Oil Change',        key: 'mtype_oil' },
  { value: 'Tire Rotation',     key: 'mtype_tire_rot' },
  { value: 'Tire Replacement',  key: 'mtype_tire_rep' },
  { value: 'Full Service',      key: 'mtype_full' },
  { value: 'Brake Service',     key: 'mtype_brake' },
  { value: 'A/C Service',       key: 'mtype_ac' },
  { value: 'Battery',           key: 'mtype_battery' },
  { value: 'Inspection',        key: 'mtype_inspection' },
  { value: 'Repair',            key: 'mtype_repair' },
  { value: 'Other',             key: 'mtype_other' },
]

const EMPTY = {
  vehicleId: '', type: 'Oil Change', date: new Date().toISOString().split('T')[0],
  nextDueDate: '', nextDueMileage: '', cost: '', description: '', vendor: '', odometer: '',
}

function TypeBadge({ type, txFn }: { type: string; txFn: (k: TKey) => string }) {
  const colorMap: Record<string, string> = {
    'Oil Change': 'bg-amber-100 text-amber-700',
    'Tire Rotation': 'bg-sky-100 text-sky-700',
    'Tire Replacement': 'bg-blue-100 text-blue-700',
    'Full Service': 'bg-purple-100 text-purple-700',
    'Brake Service': 'bg-red-100 text-red-700',
    'Inspection': 'bg-emerald-100 text-emerald-700',
    'Repair': 'bg-orange-100 text-orange-700',
  }
  const cls = colorMap[type] || 'bg-slate-100 text-slate-600'
  const found = TYPE_KEYS.find(k => k.value === type)
  return <span className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${cls}`}>{found ? txFn(found.key) : type}</span>
}

export default function MaintenancePage() {
  const { tx, isRTL } = useLanguage()
  const [records, setRecords] = useState<MaintenanceRecord[]>([])
  const [vehicles, setVehicles] = useState<Vehicle[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [modal, setModal] = useState(false)
  const [form, setForm] = useState(EMPTY)
  const [editId, setEditId] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const [deleteId, setDeleteId] = useState<string | null>(null)

  const fetchAll = useCallback(async () => {
    const [mRes, vRes] = await Promise.all([fetch('/api/maintenance'), fetch('/api/vehicles')])
    const [m, v] = await Promise.all([mRes.json(), vRes.json()])
    setRecords(m)
    setVehicles(v)
    setLoading(false)
  }, [])

  useEffect(() => { fetchAll() }, [fetchAll])

  const upcoming = records.filter(r => r.nextDueDate && differenceInDays(new Date(r.nextDueDate), new Date()) <= 30 && differenceInDays(new Date(r.nextDueDate), new Date()) >= 0)
  const filtered = records.filter(r => !search ||
    r.vehicle.plateNumber.toLowerCase().includes(search.toLowerCase()) ||
    r.type.toLowerCase().includes(search.toLowerCase()) ||
    (r.vendor || '').toLowerCase().includes(search.toLowerCase()))

  const totalThisMonth = records.filter(r => {
    const d = new Date(r.date); const now = new Date()
    return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear()
  }).reduce((s, r) => s + r.cost, 0)

  const save = async () => {
    setSaving(true)
    const method = editId ? 'PUT' : 'POST'
    const url = editId ? `/api/maintenance/${editId}` : '/api/maintenance'
    await fetch(url, { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(form) })
    setSaving(false)
    setModal(false)
    setEditId(null)
    setForm(EMPTY)
    fetchAll()
  }

  const confirmDelete = async () => {
    if (!deleteId) return
    await fetch(`/api/maintenance/${deleteId}`, { method: 'DELETE' })
    setDeleteId(null)
    fetchAll()
  }

  const openEdit = (r: MaintenanceRecord) => {
    setForm({
      vehicleId: r.vehicleId, type: r.type, date: r.date.split('T')[0],
      nextDueDate: r.nextDueDate ? r.nextDueDate.split('T')[0] : '',
      nextDueMileage: r.nextDueMileage ? String(r.nextDueMileage) : '',
      cost: String(r.cost), description: r.description || '', vendor: r.vendor || '',
      odometer: r.odometer ? String(r.odometer) : '',
    })
    setEditId(r.id)
    setModal(true)
  }

  const f = (field: string) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) =>
    setForm(prev => ({ ...prev, [field]: e.target.value }))

  const inputCls = 'w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-500/30 bg-white'
  const labelCls = `block text-xs font-semibold text-slate-600 mb-1 ${isRTL ? 'text-right' : ''}`

  return (
    <div className={`p-6 max-w-[1400px] mx-auto space-y-5 ${isRTL ? 'text-right' : ''}`}>
      <div className={`flex items-center justify-between ${isRTL ? 'flex-row-reverse' : ''}`}>
        <div>
          <h1 className="text-2xl font-bold text-slate-800 flex items-center gap-2">
            <Wrench size={24} className="text-sky-500" /> {tx('maintenance_title')}
          </h1>
          <p className="text-slate-500 text-sm mt-1">
            {records.length} {tx('records_this_month_aed')} {totalThisMonth.toLocaleString()} {tx('this_month')}
          </p>
        </div>
        <button onClick={() => { setForm(EMPTY); setEditId(null); setModal(true) }}
          className="flex items-center gap-2 bg-sky-500 hover:bg-sky-600 text-white px-4 py-2.5 rounded-xl text-sm font-semibold transition-colors shadow-sm">
          <Plus size={16} /> {tx('add_maintenance')}
        </button>
      </div>

      {/* Upcoming Alerts */}
      {upcoming.length > 0 && (
        <div className="bg-amber-50 border border-amber-200 rounded-xl p-4">
          <div className="flex items-center gap-2 mb-3">
            <AlertCircle size={16} className="text-amber-600" />
            <span className="text-sm font-semibold text-amber-800">{tx('upcoming')} ({upcoming.length})</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
            {upcoming.map(r => {
              const days = differenceInDays(new Date(r.nextDueDate!), new Date())
              return (
                <div key={r.id} className={`p-3 rounded-lg border text-sm ${days < 7 ? 'bg-red-50 border-red-200' : 'bg-white border-amber-200'}`}>
                  <div className="font-semibold text-slate-700">{r.vehicle.plateNumber}</div>
                  <div className="text-slate-500 text-xs">{TYPE_KEYS.find(k => k.value === r.type) ? tx(TYPE_KEYS.find(k => k.value === r.type)!.key) : r.type} · {tx('due_in')} <span className={`font-semibold ${days < 7 ? 'text-red-600' : 'text-amber-600'}`}>{days}{tx('days_abbr')}</span></div>
                </div>
              )
            })}
          </div>
        </div>
      )}

      {/* Search */}
      <div className="relative max-w-xs">
        <Search size={15} className={`absolute top-1/2 -translate-y-1/2 text-slate-400 ${isRTL ? 'right-3' : 'left-3'}`} />
        <input value={search} onChange={e => setSearch(e.target.value)} placeholder={tx('search_maintenance')}
          className={`w-full py-2 text-sm border border-slate-200 rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-sky-500/30 focus:border-sky-400 ${isRTL ? 'pr-9 pl-3' : 'pl-9 pr-3'}`} />
      </div>

      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-100 bg-slate-50/80">
                {[tx('vehicle'), tx('maint_type'), tx('date'), tx('next_due'), tx('cost_aed'), tx('odometer'), tx('vendor'), tx('notes'), tx('actions')].map(h => (
                  <th key={h} className={`${isRTL ? 'text-right' : 'text-left'} px-4 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wide whitespace-nowrap`}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <SkeletonRows cols={9} />
              ) : filtered.length === 0 ? (
                <tr><td colSpan={9} className="px-4 py-8 text-center text-slate-400">{tx('no_maintenance')}</td></tr>
              ) : filtered.map(r => (
                <tr key={r.id} className="hover:bg-slate-50/50 transition-colors">
                  <td className="px-4 py-3">
                    <div className="font-mono font-semibold text-slate-800">{r.vehicle.plateNumber}</div>
                    <div className="text-xs text-slate-400">{r.vehicle.make} {r.vehicle.model}</div>
                  </td>
                  <td className="px-4 py-3"><TypeBadge type={r.type} txFn={tx} /></td>
                  <td className="px-4 py-3 text-slate-600 whitespace-nowrap">{format(new Date(r.date), 'd MMM yyyy')}</td>
                  <td className="px-4 py-3 whitespace-nowrap">
                    {r.nextDueDate ? (
                      <span className={`text-xs font-medium ${differenceInDays(new Date(r.nextDueDate), new Date()) < 7 ? 'text-red-600' : differenceInDays(new Date(r.nextDueDate), new Date()) < 30 ? 'text-amber-600' : 'text-slate-500'}`}>
                        {format(new Date(r.nextDueDate), 'd MMM yyyy')}
                      </span>
                    ) : <span className="text-slate-300">—</span>}
                  </td>
                  <td className="px-4 py-3 font-semibold text-slate-800">AED {r.cost.toLocaleString()}</td>
                  <td className="px-4 py-3 text-slate-500">{r.odometer ? `${r.odometer.toLocaleString()} km` : '—'}</td>
                  <td className="px-4 py-3 text-slate-500">{r.vendor || '—'}</td>
                  <td className="px-4 py-3 text-slate-400 text-xs max-w-xs truncate">{r.description || '—'}</td>
                  <td className="px-4 py-3">
                    <div className={`flex items-center gap-1 ${isRTL ? 'flex-row-reverse' : ''}`}>
                      <button onClick={() => openEdit(r)} className="p-1.5 text-slate-400 hover:text-sky-600 hover:bg-sky-50 rounded-lg transition-colors"><Pencil size={14} /></button>
                      <button onClick={() => setDeleteId(r.id)} className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"><Trash2 size={14} /></button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <Modal isOpen={modal} onClose={() => { setModal(false); setEditId(null) }} title={editId ? tx('edit_maintenance') : tx('add_maintenance_title')} size="lg">
        <div className="grid grid-cols-2 gap-4">
          <div className="col-span-2">
            <label className={labelCls}>{tx('vehicle')} *</label>
            <select value={form.vehicleId} onChange={f('vehicleId')} className={inputCls}>
              <option value="">{tx('select_vehicle_ph')}</option>
              {vehicles.map(v => <option key={v.id} value={v.id}>{v.plateNumber} — {v.make} {v.model}</option>)}
            </select>
          </div>
          <div>
            <label className={labelCls}>{tx('service_type')} *</label>
            <select value={form.type} onChange={f('type')} className={inputCls}>
              {TYPE_KEYS.map(({ value, key }) => (
                <option key={value} value={value}>{tx(key)}</option>
              ))}
            </select>
          </div>
          <div>
            <label className={labelCls}>{tx('date')} *</label>
            <input type="date" value={form.date} onChange={f('date')} className={inputCls} />
          </div>
          <div>
            <label className={labelCls}>{tx('cost_aed')} *</label>
            <input type="number" value={form.cost} onChange={f('cost')} placeholder={tx('ph_cost')} className={inputCls} />
          </div>
          <div>
            <label className={labelCls}>{tx('odometer')} (km)</label>
            <input type="number" value={form.odometer} onChange={f('odometer')} placeholder={tx('ph_odometer_maint')} className={inputCls} />
          </div>
          <div>
            <label className={labelCls}>{tx('next_due')}</label>
            <input type="date" value={form.nextDueDate} onChange={f('nextDueDate')} className={inputCls} />
          </div>
          <div>
            <label className={labelCls}>{tx('next_due_km')}</label>
            <input type="number" value={form.nextDueMileage} onChange={f('nextDueMileage')} placeholder={tx('ph_next_due_km')} className={inputCls} />
          </div>
          <div>
            <label className={labelCls}>{tx('vendor')}</label>
            <input type="text" value={form.vendor} onChange={f('vendor')} placeholder={tx('ph_vendor')} className={inputCls} />
          </div>
          <div className="col-span-2">
            <label className={labelCls}>{tx('notes')}</label>
            <textarea value={form.description} onChange={f('description')} rows={2} placeholder={tx('ph_description')} className={`${inputCls} resize-none`} />
          </div>
        </div>
        <div className={`flex justify-end gap-2 mt-6 pt-4 border-t border-slate-100 ${isRTL ? 'flex-row-reverse' : ''}`}>
          <button onClick={() => setModal(false)} className="px-4 py-2 text-sm text-slate-600 hover:bg-slate-100 rounded-lg transition-colors">{tx('cancel')}</button>
          <button onClick={save} disabled={saving || !form.vehicleId || !form.cost}
            className="px-5 py-2 text-sm bg-sky-500 hover:bg-sky-600 text-white rounded-lg font-semibold transition-colors disabled:opacity-60">
            {saving ? tx('loading') : editId ? tx('save') : tx('add_maintenance')}
          </button>
        </div>
      </Modal>

      <Modal isOpen={!!deleteId} onClose={() => setDeleteId(null)} title={tx('delete')} size="sm">
        <p className="text-sm text-slate-600">{tx('delete_maintenance_confirm')}</p>
        <div className={`flex justify-end gap-2 mt-5 ${isRTL ? 'flex-row-reverse' : ''}`}>
          <button onClick={() => setDeleteId(null)} className="px-4 py-2 text-sm text-slate-600 hover:bg-slate-100 rounded-lg transition-colors">{tx('cancel')}</button>
          <button onClick={confirmDelete} className="px-4 py-2 text-sm bg-red-500 hover:bg-red-600 text-white rounded-lg font-semibold transition-colors">{tx('delete')}</button>
        </div>
      </Modal>
    </div>
  )
}
