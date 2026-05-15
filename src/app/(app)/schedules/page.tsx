'use client'

import { useEffect, useState, useCallback } from 'react'
import Modal from '@/components/Modal'
import { SkeletonRows } from '@/components/Skeleton'
import { Calendar, Plus, Pencil, Trash2, Search, Clock, User } from 'lucide-react'
import { format } from 'date-fns'
import { useLanguage } from '@/contexts/LanguageContext'
import { TKey } from '@/lib/i18n'

const DAY_KEYS: TKey[] = ['day_0','day_1','day_2','day_3','day_4','day_5','day_6']

interface Vehicle { id: string; plateNumber: string; make: string; model: string }
interface Driver  { id: string; name: string; employeeId: string; phone: string }
interface Schedule {
  id: string
  vehicleId: string; driverId: string
  daysOfWeek: string; startTime: string; endTime: string
  effectiveFrom: string; effectiveTo?: string; notes?: string
  vehicle: { plateNumber: string; make: string; model: string }
  driver:  { name: string; employeeId: string }
}

const EMPTY = {
  vehicleId: '', driverId: '',
  daysOfWeek: '0,1,2,3,4',   // Sun-Thu default (UAE work week)
  startTime: '08:00', endTime: '18:00',
  effectiveFrom: new Date().toISOString().split('T')[0],
  effectiveTo: '', notes: '',
}

function DayPills({ days, tx }: { days: string; tx: (k: TKey) => string }) {
  const active = days.split(',').map(Number)
  return (
    <div className="flex gap-1 flex-wrap">
      {[0,1,2,3,4,5,6].map(d => (
        <span key={d} className={`px-1.5 py-0.5 rounded text-xs font-semibold ${active.includes(d) ? 'bg-sky-100 text-sky-700' : 'bg-slate-100 text-slate-400'}`}>
          {tx(DAY_KEYS[d])}
        </span>
      ))}
    </div>
  )
}

interface LookupResult {
  driver: (Driver & { name: string; employeeId: string }) | null
  schedule?: { daysOfWeek: string; startTime: string; endTime: string; notes?: string }
}

export default function SchedulesPage() {
  const { tx, isRTL } = useLanguage()
  const [schedules, setSchedules] = useState<Schedule[]>([])
  const [vehicles, setVehicles] = useState<Vehicle[]>([])
  const [drivers, setDrivers] = useState<Driver[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [modal, setModal] = useState(false)
  const [form, setForm] = useState(EMPTY)
  const [editId, setEditId] = useState<string | null>(null)
  const [deleteId, setDeleteId] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  // Lookup state
  const [lookupVehicle, setLookupVehicle] = useState('')
  const [lookupDate, setLookupDate] = useState(new Date().toISOString().split('T')[0])
  const [lookupTime, setLookupTime] = useState('09:00')
  const [lookupResult, setLookupResult] = useState<LookupResult | null>(null)
  const [looking, setLooking] = useState(false)

  const fetchAll = useCallback(async () => {
    const [sRes, vRes, dRes] = await Promise.all([
      fetch('/api/schedules'), fetch('/api/vehicles'), fetch('/api/drivers'),
    ])
    const [s, v, d] = await Promise.all([sRes.json(), vRes.json(), dRes.json()])
    setSchedules(s)
    setVehicles(v)
    setDrivers(d)
    setLoading(false)
  }, [])

  useEffect(() => { fetchAll() }, [fetchAll])

  const filtered = schedules.filter(s =>
    !search ||
    s.vehicle.plateNumber.toLowerCase().includes(search.toLowerCase()) ||
    s.driver.name.toLowerCase().includes(search.toLowerCase())
  )

  const save = async () => {
    setSaving(true)
    const method = editId ? 'PUT' : 'POST'
    const url = editId ? `/api/schedules/${editId}` : '/api/schedules'
    await fetch(url, {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...form, effectiveTo: form.effectiveTo || null }),
    })
    setSaving(false)
    setModal(false)
    setEditId(null)
    setForm(EMPTY)
    fetchAll()
  }

  const confirmDelete = async () => {
    if (!deleteId) return
    await fetch(`/api/schedules/${deleteId}`, { method: 'DELETE' })
    setDeleteId(null)
    fetchAll()
  }

  const openEdit = (s: Schedule) => {
    setForm({
      vehicleId: s.vehicleId, driverId: s.driverId,
      daysOfWeek: s.daysOfWeek, startTime: s.startTime, endTime: s.endTime,
      effectiveFrom: s.effectiveFrom.split('T')[0],
      effectiveTo: s.effectiveTo ? s.effectiveTo.split('T')[0] : '',
      notes: s.notes || '',
    })
    setEditId(s.id)
    setModal(true)
  }

  const f = (field: string) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) =>
    setForm(prev => ({ ...prev, [field]: e.target.value }))

  const toggleDay = (day: number) => {
    const current = form.daysOfWeek ? form.daysOfWeek.split(',').map(Number) : []
    const next = current.includes(day)
      ? current.filter(d => d !== day)
      : [...current, day].sort()
    setForm(prev => ({ ...prev, daysOfWeek: next.join(',') }))
  }

  const lookup = async () => {
    if (!lookupVehicle || !lookupDate || !lookupTime) return
    setLooking(true)
    setLookupResult(null)
    const res = await fetch(`/api/schedules/lookup?vehicleId=${lookupVehicle}&date=${lookupDate}&time=${lookupTime}`)
    const data = await res.json()
    setLookupResult(data)
    setLooking(false)
  }

  const inputCls = 'w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-500/30 bg-white'
  const labelCls = `block text-xs font-semibold text-slate-600 mb-1 ${isRTL ? 'text-right' : ''}`

  return (
    <div className={`p-6 max-w-[1400px] mx-auto space-y-6 ${isRTL ? 'text-right' : ''}`}>
      {/* Header */}
      <div className={`flex items-center justify-between flex-wrap gap-3 ${isRTL ? 'flex-row-reverse' : ''}`}>
        <div>
          <h1 className="text-2xl font-bold text-slate-800 flex items-center gap-2">
            <Calendar size={24} className="text-sky-500" /> {tx('schedules_title')}
          </h1>
          <p className="text-slate-500 text-sm mt-1">{tx('schedules_sub')}</p>
        </div>
        <button onClick={() => { setForm(EMPTY); setEditId(null); setModal(true) }}
          className="flex items-center gap-2 bg-sky-500 hover:bg-sky-600 text-white px-4 py-2.5 rounded-xl text-sm font-semibold transition-colors shadow-sm">
          <Plus size={16} /> {tx('add_schedule')}
        </button>
      </div>

      {/* Lookup Panel */}
      <div className="bg-gradient-to-br from-sky-50 to-indigo-50 border border-sky-200 rounded-xl p-5 shadow-sm">
        <h2 className="font-semibold text-slate-800 mb-1 flex items-center gap-2">
          <User size={16} className="text-sky-500" /> {tx('lookup_title')}
        </h2>
        <p className="text-slate-500 text-xs mb-4">{tx('lookup_sub')}</p>
        <div className={`flex flex-wrap gap-3 items-end ${isRTL ? 'flex-row-reverse' : ''}`}>
          <div className="flex-1 min-w-[180px]">
            <label className={labelCls}>{tx('vehicle')}</label>
            <select value={lookupVehicle} onChange={e => setLookupVehicle(e.target.value)} className={inputCls}>
              <option value="">{tx('select_vehicle_ph')}</option>
              {vehicles.map(v => <option key={v.id} value={v.id}>{v.plateNumber} — {v.make} {v.model}</option>)}
            </select>
          </div>
          <div>
            <label className={labelCls}>{tx('date')}</label>
            <input type="date" value={lookupDate} onChange={e => setLookupDate(e.target.value)} className={inputCls} />
          </div>
          <div>
            <label className={labelCls}>{tx('time')}</label>
            <input type="time" value={lookupTime} onChange={e => setLookupTime(e.target.value)} className={inputCls} />
          </div>
          <button onClick={lookup} disabled={looking || !lookupVehicle}
            className="px-5 py-2 bg-sky-500 hover:bg-sky-600 text-white text-sm font-semibold rounded-lg transition-colors disabled:opacity-60">
            {looking ? '...' : tx('lookup_btn')}
          </button>
        </div>

        {lookupResult !== null && (
          <div className={`mt-4 p-4 rounded-lg border ${lookupResult.driver ? 'bg-emerald-50 border-emerald-200' : 'bg-amber-50 border-amber-200'}`}>
            {lookupResult.driver ? (
              <div>
                <p className="text-xs font-semibold text-emerald-600 uppercase tracking-wide mb-1">{tx('responsible_driver')}</p>
                <p className="font-bold text-slate-800 text-base">{lookupResult.driver.name}</p>
                <p className="text-sm text-slate-500">{lookupResult.driver.employeeId} · {lookupResult.driver.phone}</p>
                {lookupResult.schedule && (
                  <p className="text-xs text-slate-400 mt-1">
                    <Clock size={11} className="inline mr-1" />
                    {lookupResult.schedule.startTime}–{lookupResult.schedule.endTime}
                    {lookupResult.schedule.notes && ` · ${lookupResult.schedule.notes}`}
                  </p>
                )}
              </div>
            ) : (
              <p className="text-amber-700 text-sm font-medium">{tx('no_driver_found')}</p>
            )}
          </div>
        )}
      </div>

      {/* Search */}
      <div className="relative max-w-xs">
        <Search size={15} className={`absolute top-1/2 -translate-y-1/2 text-slate-400 ${isRTL ? 'right-3' : 'left-3'}`} />
        <input value={search} onChange={e => setSearch(e.target.value)}
          placeholder={tx('search')}
          className={`w-full py-2 text-sm border border-slate-200 rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-sky-500/30 focus:border-sky-400 ${isRTL ? 'pr-9 pl-3' : 'pl-9 pr-3'}`} />
      </div>

      {/* Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-100 bg-slate-50/80">
                {[tx('vehicle'), tx('driver'), tx('days_of_week'), tx('start_time'), tx('end_time'), tx('effective_from'), tx('actions')].map(h => (
                  <th key={h} className={`${isRTL ? 'text-right' : 'text-left'} px-4 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wide whitespace-nowrap`}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <SkeletonRows cols={7} />
              ) : filtered.length === 0 ? (
                <tr><td colSpan={7} className="px-4 py-8 text-center text-slate-400">{tx('no_results')}</td></tr>
              ) : filtered.map(s => (
                <tr key={s.id} className="hover:bg-slate-50/50 transition-colors">
                  <td className="px-4 py-3">
                    <div className="font-mono font-semibold text-slate-800">{s.vehicle.plateNumber}</div>
                    <div className="text-xs text-slate-400">{s.vehicle.make} {s.vehicle.model}</div>
                  </td>
                  <td className="px-4 py-3">
                    <div className="font-medium text-slate-700">{s.driver.name}</div>
                    <div className="text-xs text-slate-400">{s.driver.employeeId}</div>
                  </td>
                  <td className="px-4 py-3"><DayPills days={s.daysOfWeek} tx={tx} /></td>
                  <td className="px-4 py-3 font-mono text-slate-600 text-xs">{s.startTime}</td>
                  <td className="px-4 py-3 font-mono text-slate-600 text-xs">{s.endTime}</td>
                  <td className="px-4 py-3 text-slate-500 text-xs whitespace-nowrap">
                    {format(new Date(s.effectiveFrom), 'd MMM yyyy')}
                    {s.effectiveTo && <span className="text-slate-400"> → {format(new Date(s.effectiveTo), 'd MMM yyyy')}</span>}
                  </td>
                  <td className="px-4 py-3">
                    <div className={`flex items-center gap-1 ${isRTL ? 'flex-row-reverse' : ''}`}>
                      <button onClick={() => openEdit(s)} className="p-1.5 text-slate-400 hover:text-sky-600 hover:bg-sky-50 rounded-lg transition-colors"><Pencil size={14} /></button>
                      <button onClick={() => setDeleteId(s.id)} className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"><Trash2 size={14} /></button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add/Edit Modal */}
      <Modal isOpen={modal} onClose={() => { setModal(false); setEditId(null) }}
        title={editId ? tx('edit') + ' ' + tx('nav_schedules') : tx('add_schedule')} size="lg">
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="col-span-2 sm:col-span-1">
              <label className={labelCls}>{tx('vehicle')} *</label>
              <select value={form.vehicleId} onChange={f('vehicleId')} className={inputCls}>
                <option value="">{tx('select_vehicle_ph')}</option>
                {vehicles.map(v => <option key={v.id} value={v.id}>{v.plateNumber} — {v.make} {v.model}</option>)}
              </select>
            </div>
            <div className="col-span-2 sm:col-span-1">
              <label className={labelCls}>{tx('driver')} *</label>
              <select value={form.driverId} onChange={f('driverId')} className={inputCls}>
                <option value="">{tx('select_driver_ph')}</option>
                {drivers.map(d => <option key={d.id} value={d.id}>{d.name} ({d.employeeId})</option>)}
              </select>
            </div>
          </div>

          {/* Day checkboxes */}
          <div>
            <label className={labelCls}>{tx('days_of_week')} *</label>
            <div className="flex flex-wrap gap-2 mt-1">
              {[0,1,2,3,4,5,6].map(d => {
                const active = form.daysOfWeek.split(',').map(Number).includes(d)
                return (
                  <button key={d} type="button" onClick={() => toggleDay(d)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors ${
                      active ? 'bg-sky-500 text-white border-sky-500' : 'bg-white text-slate-500 border-slate-200 hover:border-sky-300'
                    }`}>
                    {tx(DAY_KEYS[d])}
                  </button>
                )
              })}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className={labelCls}>{tx('start_time')} *</label>
              <input type="time" value={form.startTime} onChange={f('startTime')} className={inputCls} />
            </div>
            <div>
              <label className={labelCls}>{tx('end_time')} *</label>
              <input type="time" value={form.endTime} onChange={f('endTime')} className={inputCls} />
            </div>
            <div>
              <label className={labelCls}>{tx('effective_from')} *</label>
              <input type="date" value={form.effectiveFrom} onChange={f('effectiveFrom')} className={inputCls} />
            </div>
            <div>
              <label className={labelCls}>{tx('effective_to')}</label>
              <input type="date" value={form.effectiveTo} onChange={f('effectiveTo')} className={inputCls} />
            </div>
          </div>

          <div>
            <label className={labelCls}>{tx('notes')}</label>
            <textarea value={form.notes} onChange={f('notes')} rows={2}
              placeholder={tx('schedule_notes_ph')}
              className={`${inputCls} resize-none`} />
          </div>
        </div>

        <div className={`flex justify-end gap-2 mt-6 pt-4 border-t border-slate-100 ${isRTL ? 'flex-row-reverse' : ''}`}>
          <button onClick={() => setModal(false)} className="px-4 py-2 text-sm text-slate-600 hover:bg-slate-100 rounded-lg transition-colors">{tx('cancel')}</button>
          <button onClick={save} disabled={saving || !form.vehicleId || !form.driverId || !form.daysOfWeek}
            className="px-5 py-2 text-sm bg-sky-500 hover:bg-sky-600 text-white rounded-lg font-semibold transition-colors disabled:opacity-60">
            {saving ? tx('loading') : editId ? tx('save') : tx('add_schedule')}
          </button>
        </div>
      </Modal>

      {/* Delete Modal */}
      <Modal isOpen={!!deleteId} onClose={() => setDeleteId(null)} title={tx('delete') + ' ' + tx('nav_schedules')} size="sm">
        <p className="text-sm text-slate-600">{tx('delete_schedule_confirm')}</p>
        <div className={`flex justify-end gap-2 mt-5 ${isRTL ? 'flex-row-reverse' : ''}`}>
          <button onClick={() => setDeleteId(null)} className="px-4 py-2 text-sm text-slate-600 hover:bg-slate-100 rounded-lg">{tx('cancel')}</button>
          <button onClick={confirmDelete} className="px-4 py-2 text-sm bg-red-500 hover:bg-red-600 text-white rounded-lg font-semibold">{tx('delete')}</button>
        </div>
      </Modal>
    </div>
  )
}
