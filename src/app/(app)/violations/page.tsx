'use client'

import { useEffect, useState, useCallback } from 'react'
import Modal from '@/components/Modal'
import { SkeletonRows } from '@/components/Skeleton'
import { Plus, Search, AlertTriangle, CheckCircle, Pencil, Trash2, UserSearch } from 'lucide-react'
import { format } from 'date-fns'
import { useLanguage } from '@/contexts/LanguageContext'
import { TKey } from '@/lib/i18n'

interface Vehicle { id: string; plateNumber: string; make: string; model: string }
interface Driver { id: string; name: string; employeeId: string }
interface Violation {
  id: string; vehicleId: string; driverId?: string; date: string; type: string;
  amount: number; status: string; authority: string; referenceNumber?: string; paidAt?: string
  vehicle: { plateNumber: string; make: string; model: string }
  driver?: { name: string }
}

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

const EMPTY = {
  vehicleId: '', driverId: '',
  date: new Date().toISOString().split('T')[0],
  violationTime: '09:00',
  type: 'Speeding', amount: '', status: 'unpaid',
  authority: 'Dubai Police', referenceNumber: '',
}

function StatusBadge({ status, tx }: { status: string; tx: (k: string) => string }) {
  const map: Record<string, string> = {
    unpaid: 'bg-red-100 text-red-700',
    paid: 'bg-emerald-100 text-emerald-700',
    contested: 'bg-amber-100 text-amber-700',
  }
  const labelMap: Record<string, string> = { unpaid: 'unpaid', paid: 'paid', contested: 'contested' }
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return <span className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${map[status] || 'bg-slate-100 text-slate-600'}`}>{tx(labelMap[status] || status) as any}</span>
}

export default function ViolationsPage() {
  const { tx, isRTL } = useLanguage()
  const [violations, setViolations] = useState<Violation[]>([])
  const [vehicles, setVehicles] = useState<Vehicle[]>([])
  const [drivers, setDrivers] = useState<Driver[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const [modal, setModal] = useState(false)
  const [form, setForm] = useState(EMPTY)
  const [saving, setSaving] = useState(false)
  const [editId, setEditId] = useState<string | null>(null)
  const [deleteId, setDeleteId] = useState<string | null>(null)
  const [looking, setLooking] = useState(false)
  const [lookupMsg, setLookupMsg] = useState('')

  const fetchAll = useCallback(async () => {
    const [vRes, vehRes, dRes] = await Promise.all([
      fetch('/api/violations'), fetch('/api/vehicles'), fetch('/api/drivers'),
    ])
    const [v, veh, d] = await Promise.all([vRes.json(), vehRes.json(), dRes.json()])
    setViolations(v); setVehicles(veh); setDrivers(d); setLoading(false)
  }, [])

  useEffect(() => { fetchAll() }, [fetchAll])

  const filtered = violations.filter(v => {
    const matchSearch = !search ||
      v.vehicle.plateNumber.toLowerCase().includes(search.toLowerCase()) ||
      v.type.toLowerCase().includes(search.toLowerCase()) ||
      v.authority.toLowerCase().includes(search.toLowerCase())
    const matchStatus = statusFilter === 'all' || v.status === statusFilter
    return matchSearch && matchStatus
  })

  const totalUnpaid = violations.filter(v => v.status === 'unpaid').reduce((s, v) => s + v.amount, 0)

  const save = async () => {
    setSaving(true)
    const method = editId ? 'PUT' : 'POST'
    const url = editId ? `/api/violations/${editId}` : '/api/violations'
    const dateTime = form.violationTime
      ? `${form.date}T${form.violationTime}:00`
      : `${form.date}T00:00:00`
    await fetch(url, {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        vehicleId: form.vehicleId,
        driverId: form.driverId || null,
        date: dateTime,
        type: form.type,
        amount: Number(form.amount),
        status: form.status,
        authority: form.authority,
        referenceNumber: form.referenceNumber || null,
      }),
    })
    setSaving(false); setModal(false); setEditId(null); setForm(EMPTY); fetchAll()
  }

  const findResponsibleDriver = async () => {
    if (!form.vehicleId || !form.date) return
    setLooking(true)
    setLookupMsg('')
    const datetime = `${form.date}T${form.violationTime || '00:00'}:00`

    const hRes = await fetch(`/api/handovers/lookup?vehicleId=${form.vehicleId}&datetime=${datetime}`)
    const hData = await hRes.json()
    if (hData.driver) {
      setForm(prev => ({ ...prev, driverId: hData.driver.id }))
      const recAt = hData.handover?.receivedAt ? new Date(hData.handover.receivedAt) : null
      const timeStr = recAt ? ` — received ${recAt.toLocaleDateString()} ${recAt.getHours().toString().padStart(2,'0')}:${recAt.getMinutes().toString().padStart(2,'0')}` : ''
      setLookupMsg(`✓ ${hData.driver.name} (${hData.driver.employeeId})${timeStr} [handover record]`)
      setLooking(false)
      return
    }

    const sRes = await fetch(`/api/schedules/lookup?vehicleId=${form.vehicleId}&date=${form.date}&time=${form.violationTime || '00:00'}`)
    const sData = await sRes.json()
    if (sData.driver) {
      setForm(prev => ({ ...prev, driverId: sData.driver.id }))
      setLookupMsg(`✓ ${sData.driver.name} (${sData.driver.employeeId}) — ${sData.schedule?.startTime}–${sData.schedule?.endTime} [schedule]`)
    } else {
      setLookupMsg(tx('no_schedule'))
    }
    setLooking(false)
  }

  const markPaid = async (id: string) => {
    await fetch(`/api/violations/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: 'paid' }),
    })
    fetchAll()
  }

  const confirmDelete = async () => {
    if (!deleteId) return
    await fetch(`/api/violations/${deleteId}`, { method: 'DELETE' })
    setDeleteId(null); fetchAll()
  }

  const openEdit = (v: Violation) => {
    const dt = new Date(v.date)
    const hh = dt.getUTCHours().toString().padStart(2, '0')
    const mm = dt.getUTCMinutes().toString().padStart(2, '0')
    setForm({
      vehicleId: v.vehicleId, driverId: v.driverId || '',
      date: v.date.split('T')[0], violationTime: `${hh}:${mm}`,
      type: v.type, amount: String(v.amount),
      status: v.status, authority: v.authority, referenceNumber: v.referenceNumber || '',
    })
    setEditId(v.id); setLookupMsg(''); setModal(true)
  }

  const f = (field: string) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    setForm(prev => ({ ...prev, [field]: e.target.value }))

  const vTypeLabel = (value: string) => {
    const found = VIOLATION_TYPE_KEYS.find(k => k.value === value)
    return found ? tx(found.key) : value
  }
  const authLabel = (value: string) => {
    const found = AUTHORITY_KEYS.find(k => k.value === value)
    return found ? tx(found.key) : value
  }

  const statusCounts = ['unpaid', 'paid', 'contested'].reduce((acc, s) => {
    acc[s] = violations.filter(v => v.status === s).length
    return acc
  }, {} as Record<string, number>)

  const inputCls = 'w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-500/30 bg-white'
  const labelCls = `block text-xs font-semibold text-slate-600 mb-1 ${isRTL ? 'text-right' : ''}`

  return (
    <div className={`p-6 max-w-[1400px] mx-auto space-y-5 ${isRTL ? 'text-right' : ''}`}>
      <div className={`flex items-center justify-between flex-wrap gap-3 ${isRTL ? 'flex-row-reverse' : ''}`}>
        <div>
          <h1 className="text-2xl font-bold text-slate-800 flex items-center gap-2">
            <AlertTriangle size={24} className="text-red-500" /> {tx('violations_title')}
          </h1>
          <p className="text-slate-500 text-sm mt-1">
            {violations.length} {tx('total')} · <span className="text-red-500 font-medium">AED {totalUnpaid.toLocaleString()} {tx('unpaid')}</span>
          </p>
        </div>
        <button onClick={() => { setForm(EMPTY); setEditId(null); setLookupMsg(''); setModal(true) }}
          className="flex items-center gap-2 bg-sky-500 hover:bg-sky-600 text-white px-4 py-2.5 rounded-xl text-sm font-semibold transition-colors shadow-sm">
          <Plus size={16} /> {tx('add_violation')}
        </button>
      </div>

      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1 max-w-xs">
          <Search size={15} className={`absolute top-1/2 -translate-y-1/2 text-slate-400 ${isRTL ? 'right-3' : 'left-3'}`} />
          <input value={search} onChange={e => setSearch(e.target.value)}
            placeholder={tx('search')}
            className={`w-full py-2 text-sm border border-slate-200 rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-sky-500/30 focus:border-sky-400 ${isRTL ? 'pr-9 pl-3' : 'pl-9 pr-3'}`} />
        </div>
        <div className="flex gap-1 bg-white border border-slate-200 rounded-xl p-1">
          {['all', 'unpaid', 'paid', 'contested'].map(s => (
            <button key={s} onClick={() => setStatusFilter(s)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold capitalize transition-colors ${statusFilter === s ? 'bg-sky-500 text-white shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}>
              {/* eslint-disable-next-line @typescript-eslint/no-explicit-any */}
              {tx(s as any)} ({s === 'all' ? violations.length : (statusCounts[s] || 0)})
            </button>
          ))}
        </div>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-100 bg-slate-50/80">
                {[tx('vehicle'), tx('date'), tx('viol_type'), tx('authority'), tx('amount_aed'), tx('ref_no'), tx('driver'), tx('status'), tx('actions')].map(h => (
                  <th key={h} className={`${isRTL ? 'text-right' : 'text-left'} px-4 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wide whitespace-nowrap`}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <SkeletonRows cols={9} />
              ) : filtered.length === 0 ? (
                <tr><td colSpan={9} className="px-4 py-8 text-center text-slate-400">
                  <div className="flex flex-col items-center gap-2">
                    <CheckCircle size={24} className="text-emerald-400" />
                    <span>{tx('no_results')}</span>
                  </div>
                </td></tr>
              ) : filtered.map(v => (
                <tr key={v.id} className="hover:bg-slate-50/50 transition-colors">
                  <td className="px-4 py-3">
                    <div className="font-mono font-semibold text-slate-800">{v.vehicle.plateNumber}</div>
                    <div className="text-xs text-slate-400">{v.vehicle.make} {v.vehicle.model}</div>
                  </td>
                  <td className="px-4 py-3 text-slate-600 whitespace-nowrap">
                    {format(new Date(v.date), 'd MMM yyyy')}
                    <div className="text-xs text-slate-400 font-mono">
                      {format(new Date(v.date), 'HH:mm')}
                    </div>
                  </td>
                  <td className="px-4 py-3 text-slate-700 font-medium whitespace-nowrap">{vTypeLabel(v.type)}</td>
                  <td className="px-4 py-3 text-slate-500 whitespace-nowrap">{authLabel(v.authority)}</td>
                  <td className="px-4 py-3 font-bold text-slate-800">AED {v.amount}</td>
                  <td className="px-4 py-3 font-mono text-xs text-slate-500">{v.referenceNumber || '—'}</td>
                  <td className="px-4 py-3 text-xs text-slate-500">{v.driver?.name || '—'}</td>
                  <td className="px-4 py-3"><StatusBadge status={v.status} tx={tx as (k: string) => string} /></td>
                  <td className="px-4 py-3">
                    <div className={`flex items-center gap-1 ${isRTL ? 'flex-row-reverse' : ''}`}>
                      {v.status === 'unpaid' && (
                        <button onClick={() => markPaid(v.id)} title={tx('mark_paid')}
                          className="p-1.5 text-slate-400 hover:text-emerald-600 hover:bg-emerald-50 rounded-lg transition-colors">
                          <CheckCircle size={14} />
                        </button>
                      )}
                      <button onClick={() => openEdit(v)} className="p-1.5 text-slate-400 hover:text-sky-600 hover:bg-sky-50 rounded-lg transition-colors"><Pencil size={14} /></button>
                      <button onClick={() => setDeleteId(v.id)} className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"><Trash2 size={14} /></button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add/Edit Modal */}
      <Modal isOpen={modal} onClose={() => { setModal(false); setEditId(null) }} title={editId ? tx('edit') : tx('add_violation')} size="lg">
        <div className="grid grid-cols-2 gap-4">
          <div className="col-span-2">
            <label className={labelCls}>{tx('vehicle')} *</label>
            <select value={form.vehicleId} onChange={e => { f('vehicleId')(e); setLookupMsg('') }}
              className={inputCls}>
              <option value="">{tx('select_vehicle_ph')}</option>
              {vehicles.map(v => <option key={v.id} value={v.id}>{v.plateNumber} — {v.make} {v.model}</option>)}
            </select>
          </div>

          <div>
            <label className={labelCls}>{tx('date')} *</label>
            <input type="date" value={form.date} onChange={e => { f('date')(e); setLookupMsg('') }} className={inputCls} />
          </div>
          <div>
            <label className={labelCls}>{tx('viol_time')}</label>
            <input type="time" value={form.violationTime} onChange={e => { f('violationTime')(e); setLookupMsg('') }} className={inputCls} />
          </div>

          <div className="col-span-2">
            <label className={labelCls}>{tx('driver')} ({tx('find_driver')})</label>
            <div className={`flex gap-2 ${isRTL ? 'flex-row-reverse' : ''}`}>
              <select value={form.driverId} onChange={f('driverId')} className={`${inputCls} flex-1`}>
                <option value="">{tx('select_driver_ph')}</option>
                {drivers.map(d => <option key={d.id} value={d.id}>{d.name} ({d.employeeId})</option>)}
              </select>
              <button onClick={findResponsibleDriver} disabled={looking || !form.vehicleId || !form.date}
                title={tx('find_driver')}
                className="flex items-center gap-1.5 px-3 py-2 bg-indigo-500 hover:bg-indigo-600 text-white text-xs font-semibold rounded-lg transition-colors disabled:opacity-50 whitespace-nowrap">
                <UserSearch size={14} />
                {looking ? '...' : tx('find_driver')}
              </button>
            </div>
            {lookupMsg && (
              <p className={`mt-1.5 text-xs px-2 py-1 rounded ${lookupMsg.startsWith('✓') ? 'text-emerald-700 bg-emerald-50' : 'text-amber-700 bg-amber-50'}`}>
                {lookupMsg}
              </p>
            )}
          </div>

          <div>
            <label className={labelCls}>{tx('viol_type')} *</label>
            <select value={form.type} onChange={f('type')} className={inputCls}>
              {VIOLATION_TYPE_KEYS.map(({ value, key }) => (
                <option key={value} value={value}>{tx(key)}</option>
              ))}
            </select>
          </div>
          <div>
            <label className={labelCls}>{tx('authority')} *</label>
            <select value={form.authority} onChange={f('authority')} className={inputCls}>
              {AUTHORITY_KEYS.map(({ value, key }) => (
                <option key={value} value={value}>{tx(key)}</option>
              ))}
            </select>
          </div>
          <div>
            <label className={labelCls}>{tx('amount_aed')} *</label>
            <input type="number" value={form.amount} onChange={f('amount')} placeholder={tx('ph_amount')} className={inputCls} />
          </div>
          <div>
            <label className={labelCls}>{tx('ref_no')}</label>
            <input type="text" value={form.referenceNumber} onChange={f('referenceNumber')} placeholder={tx('ph_ref_no')} className={inputCls} />
          </div>
          <div>
            <label className={labelCls}>{tx('status')}</label>
            <select value={form.status} onChange={f('status')} className={inputCls}>
              <option value="unpaid">{tx('unpaid')}</option>
              <option value="paid">{tx('paid')}</option>
              <option value="contested">{tx('contested')}</option>
            </select>
          </div>
        </div>
        <div className={`flex justify-end gap-2 mt-6 pt-4 border-t border-slate-100 ${isRTL ? 'flex-row-reverse' : ''}`}>
          <button onClick={() => setModal(false)} className="px-4 py-2 text-sm text-slate-600 hover:bg-slate-100 rounded-lg">{tx('cancel')}</button>
          <button onClick={save} disabled={saving || !form.vehicleId || !form.amount}
            className="px-5 py-2 text-sm bg-sky-500 hover:bg-sky-600 text-white rounded-lg font-semibold disabled:opacity-60">
            {saving ? tx('loading') : editId ? tx('save') : tx('add_violation')}
          </button>
        </div>
      </Modal>

      <Modal isOpen={!!deleteId} onClose={() => setDeleteId(null)} title={tx('delete')} size="sm">
        <p className="text-sm text-slate-600">{tx('delete_violation_confirm')}</p>
        <div className={`flex justify-end gap-2 mt-5 ${isRTL ? 'flex-row-reverse' : ''}`}>
          <button onClick={() => setDeleteId(null)} className="px-4 py-2 text-sm text-slate-600 hover:bg-slate-100 rounded-lg">{tx('cancel')}</button>
          <button onClick={confirmDelete} className="px-4 py-2 text-sm bg-red-500 hover:bg-red-600 text-white rounded-lg font-semibold">{tx('delete')}</button>
        </div>
      </Modal>
    </div>
  )
}
