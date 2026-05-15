'use client'

import { useEffect, useState, useCallback } from 'react'
import Modal from '@/components/Modal'
import { SkeletonRows } from '@/components/Skeleton'
import { ArrowRightLeft, Plus, LogIn, LogOut, Trash2, Search, Clock, Car } from 'lucide-react'
import { format, formatDistanceStrict } from 'date-fns'
import { useLanguage } from '@/contexts/LanguageContext'
import { TKey } from '@/lib/i18n'

interface Vehicle { id: string; plateNumber: string; make: string; model: string; odometer: number }
interface Driver  { id: string; name: string; employeeId: string; phone: string }
interface Handover {
  id: string
  vehicleId: string; driverId: string
  receivedAt: string; returnedAt?: string
  receivedOdometer?: number; returnedOdometer?: number
  condition?: string; notes?: string
  vehicle: { plateNumber: string; make: string; model: string }
  driver:  { name: string; employeeId: string; phone: string }
}

const CONDITION_KEYS: { value: string; key: TKey }[] = [
  { value: 'Good',          key: 'cond_good' },
  { value: 'Minor damage',  key: 'cond_minor_damage' },
  { value: 'Needs service', key: 'cond_needs_service' },
  { value: 'Clean',         key: 'cond_clean' },
  { value: 'Dirty',         key: 'cond_dirty' },
]

function now() {
  const d = new Date()
  d.setSeconds(0, 0)
  return d.toISOString().slice(0, 16)
}

function durationLabel(from: string, to?: string) {
  const end = to ? new Date(to) : new Date()
  return formatDistanceStrict(new Date(from), end)
}

export default function HandoversPage() {
  const { tx, isRTL } = useLanguage()
  const [handovers, setHandovers] = useState<Handover[]>([])
  const [vehicles, setVehicles] = useState<Vehicle[]>([])
  const [drivers, setDrivers] = useState<Driver[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [tab, setTab] = useState<'active' | 'history'>('active')

  const [checkoutModal, setCheckoutModal] = useState(false)
  const [checkinModal, setCheckinModal] = useState<Handover | null>(null)
  const [deleteId, setDeleteId] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  const [checkoutForm, setCheckoutForm] = useState({
    vehicleId: '', driverId: '', receivedAt: now(),
    receivedOdometer: '', condition: 'Good', notes: '',
  })
  const [checkinForm, setCheckinForm] = useState({
    returnedAt: now(), returnedOdometer: '', notes: '',
  })

  const fetchAll = useCallback(async () => {
    const [hRes, vRes, dRes] = await Promise.all([
      fetch('/api/handovers'), fetch('/api/vehicles'), fetch('/api/drivers'),
    ])
    const [h, v, d] = await Promise.all([hRes.json(), vRes.json(), dRes.json()])
    setHandovers(h); setVehicles(v); setDrivers(d); setLoading(false)
  }, [])

  useEffect(() => { fetchAll() }, [fetchAll])

  const active  = handovers.filter(h => !h.returnedAt)
  const history = handovers.filter(h => !!h.returnedAt)

  const displayed = (tab === 'active' ? active : history).filter(h =>
    !search ||
    h.vehicle.plateNumber.toLowerCase().includes(search.toLowerCase()) ||
    h.driver.name.toLowerCase().includes(search.toLowerCase())
  )

  const checkedOutVehicleIds = new Set(active.map(h => h.vehicleId))

  const saveCheckout = async () => {
    setSaving(true)
    await fetch('/api/handovers', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ...checkoutForm,
        receivedAt: new Date(checkoutForm.receivedAt).toISOString(),
        receivedOdometer: checkoutForm.receivedOdometer || null,
      }),
    })
    setSaving(false); setCheckoutModal(false)
    setCheckoutForm({ vehicleId: '', driverId: '', receivedAt: now(), receivedOdometer: '', condition: 'Good', notes: '' })
    fetchAll()
  }

  const saveCheckin = async () => {
    if (!checkinModal) return
    setSaving(true)
    await fetch(`/api/handovers/${checkinModal.id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        returnedAt: new Date(checkinForm.returnedAt).toISOString(),
        returnedOdometer: checkinForm.returnedOdometer || null,
        notes: checkinForm.notes || null,
      }),
    })
    setSaving(false); setCheckinModal(null)
    setCheckinForm({ returnedAt: now(), returnedOdometer: '', notes: '' })
    fetchAll()
  }

  const confirmDelete = async () => {
    if (!deleteId) return
    await fetch(`/api/handovers/${deleteId}`, { method: 'DELETE' })
    setDeleteId(null); fetchAll()
  }

  const openCheckin = (h: Handover) => {
    setCheckinForm({ returnedAt: now(), returnedOdometer: '', notes: h.notes || '' })
    setCheckinModal(h)
  }

  const inputCls = 'w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-500/30 bg-white'
  const labelCls = `block text-xs font-semibold text-slate-600 mb-1 ${isRTL ? 'text-right' : ''}`

  return (
    <div className={`p-6 max-w-[1400px] mx-auto space-y-6 ${isRTL ? 'text-right' : ''}`}>

      {/* Header */}
      <div className={`flex items-center justify-between flex-wrap gap-3 ${isRTL ? 'flex-row-reverse' : ''}`}>
        <div>
          <h1 className="text-2xl font-bold text-slate-800 flex items-center gap-2">
            <ArrowRightLeft size={24} className="text-sky-500" /> {tx('handovers_title')}
          </h1>
          <p className="text-slate-500 text-sm mt-1">{tx('handovers_sub')}</p>
        </div>
        <button
          onClick={() => { setCheckoutForm({ vehicleId: '', driverId: '', receivedAt: now(), receivedOdometer: '', condition: 'Good', notes: '' }); setCheckoutModal(true) }}
          className="flex items-center gap-2 bg-sky-500 hover:bg-sky-600 text-white px-4 py-2.5 rounded-xl text-sm font-semibold transition-colors shadow-sm">
          <LogOut size={16} /> {tx('checkout')}
        </button>
      </div>

      {/* Active summary cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="col-span-2 bg-gradient-to-br from-sky-50 to-blue-50 border border-sky-200 rounded-xl p-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-sky-500 rounded-xl flex items-center justify-center">
              <Car size={18} className="text-white" />
            </div>
            <div>
              <p className="text-xs font-semibold text-sky-600 uppercase tracking-wide">{tx('currently_out')}</p>
              <p className="text-2xl font-bold text-slate-800">{active.length}</p>
            </div>
          </div>
          {active.length > 0 && (
            <div className="mt-3 space-y-1 max-h-28 overflow-y-auto">
              {active.slice(0, 4).map(h => (
                <div key={h.id} className="flex items-center justify-between text-xs">
                  <span className="font-mono font-semibold text-slate-700">{h.vehicle.plateNumber}</span>
                  <span className="text-slate-500 truncate mx-2">{h.driver.name}</span>
                  <span className="text-slate-400 flex-shrink-0">{durationLabel(h.receivedAt)}</span>
                </div>
              ))}
              {active.length > 4 && <p className="text-xs text-slate-400">+{active.length - 4} more</p>}
            </div>
          )}
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm">
          <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide">{tx('history')}</p>
          <p className="text-2xl font-bold text-slate-800 mt-1">{history.length}</p>
          <p className="text-xs text-slate-400 mt-0.5">{tx('completed_handovers')}</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm">
          <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide">{tx('total')}</p>
          <p className="text-2xl font-bold text-slate-800 mt-1">{handovers.length}</p>
          <p className="text-xs text-slate-400 mt-0.5">{tx('all_records')}</p>
        </div>
      </div>

      {/* Tabs + Search */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="flex gap-1 bg-white border border-slate-200 rounded-xl p-1">
          {(['active', 'history'] as const).map(t => (
            <button key={t} onClick={() => setTab(t)}
              className={`px-4 py-1.5 rounded-lg text-xs font-semibold capitalize transition-colors ${tab === t ? 'bg-sky-500 text-white shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}>
              {t === 'active' ? `${tx('currently_out')} (${active.length})` : `${tx('history')} (${history.length})`}
            </button>
          ))}
        </div>
        <div className="relative flex-1 max-w-xs">
          <Search size={15} className={`absolute top-1/2 -translate-y-1/2 text-slate-400 ${isRTL ? 'right-3' : 'left-3'}`} />
          <input value={search} onChange={e => setSearch(e.target.value)} placeholder={tx('search')}
            className={`w-full py-2 text-sm border border-slate-200 rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-sky-500/30 ${isRTL ? 'pr-9 pl-3' : 'pl-9 pr-3'}`} />
        </div>
      </div>

      {/* Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-100 bg-slate-50/80">
                {[tx('vehicle'), tx('driver'), tx('received_at'), tab === 'history' ? tx('returned_at') : tx('duration'), tx('received_odometer'), tx('condition'), tx('actions')].map(h => (
                  <th key={h} className={`${isRTL ? 'text-right' : 'text-left'} px-4 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wide whitespace-nowrap`}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <SkeletonRows cols={7} />
              ) : displayed.length === 0 ? (
                <tr><td colSpan={7} className="px-4 py-8 text-center text-slate-400">
                  {tab === 'active' ? tx('no_active') : tx('no_results')}
                </td></tr>
              ) : displayed.map(h => (
                <tr key={h.id} className={`hover:bg-slate-50/50 transition-colors ${!h.returnedAt ? 'bg-sky-50/20' : ''}`}>
                  <td className="px-4 py-3">
                    <div className="font-mono font-semibold text-slate-800">{h.vehicle.plateNumber}</div>
                    <div className="text-xs text-slate-400">{h.vehicle.make} {h.vehicle.model}</div>
                  </td>
                  <td className="px-4 py-3">
                    <div className="font-medium text-slate-700">{h.driver.name}</div>
                    <div className="text-xs text-slate-400">{h.driver.employeeId} · {h.driver.phone}</div>
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap">
                    <div className="text-slate-700">{format(new Date(h.receivedAt), 'd MMM yyyy')}</div>
                    <div className="text-xs font-mono font-semibold text-sky-600">{format(new Date(h.receivedAt), 'HH:mm')}</div>
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap">
                    {h.returnedAt ? (
                      <>
                        <div className="text-slate-700">{format(new Date(h.returnedAt), 'd MMM yyyy')}</div>
                        <div className="text-xs font-mono font-semibold text-slate-500">{format(new Date(h.returnedAt), 'HH:mm')}</div>
                      </>
                    ) : (
                      <span className="flex items-center gap-1 text-xs text-amber-600 font-semibold">
                        <Clock size={12} className="animate-pulse" /> {durationLabel(h.receivedAt)}
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-slate-600 font-mono text-xs">
                    {h.receivedOdometer ? `${h.receivedOdometer.toLocaleString()} km` : '—'}
                    {h.returnedOdometer && <div className="text-slate-400">{h.returnedOdometer.toLocaleString()} km</div>}
                  </td>
                  <td className="px-4 py-3">
                    {h.condition ? (
                      <span className="px-2 py-0.5 rounded-full text-xs font-semibold bg-slate-100 text-slate-600">
                        {CONDITION_KEYS.find(k => k.value === h.condition) ? tx(CONDITION_KEYS.find(k => k.value === h.condition)!.key) : h.condition}
                      </span>
                    ) : '—'}
                  </td>
                  <td className="px-4 py-3">
                    <div className={`flex items-center gap-1 ${isRTL ? 'flex-row-reverse' : ''}`}>
                      {!h.returnedAt && (
                        <button onClick={() => openCheckin(h)} title={tx('mark_returned')}
                          className="flex items-center gap-1 px-2 py-1 text-xs bg-emerald-50 text-emerald-700 hover:bg-emerald-100 rounded-lg font-semibold transition-colors">
                          <LogIn size={12} /> {tx('checkin')}
                        </button>
                      )}
                      <button onClick={() => setDeleteId(h.id)} className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"><Trash2 size={14} /></button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Checkout Modal */}
      <Modal isOpen={checkoutModal} onClose={() => setCheckoutModal(false)} title={tx('checkout')} size="lg">
        <div className="grid grid-cols-2 gap-4">
          <div className="col-span-2 sm:col-span-1">
            <label className={labelCls}>{tx('vehicle')} *</label>
            <select value={checkoutForm.vehicleId} onChange={e => setCheckoutForm(p => ({ ...p, vehicleId: e.target.value }))} className={inputCls}>
              <option value="">{tx('select_vehicle_ph')}</option>
              {vehicles.map(v => (
                <option key={v.id} value={v.id} disabled={checkedOutVehicleIds.has(v.id)}>
                  {v.plateNumber} — {v.make} {v.model}{checkedOutVehicleIds.has(v.id) ? ' (out)' : ''}
                </option>
              ))}
            </select>
          </div>
          <div className="col-span-2 sm:col-span-1">
            <label className={labelCls}>{tx('driver')} *</label>
            <select value={checkoutForm.driverId} onChange={e => setCheckoutForm(p => ({ ...p, driverId: e.target.value }))} className={inputCls}>
              <option value="">{tx('select_driver_ph')}</option>
              {drivers.map(d => <option key={d.id} value={d.id}>{d.name} ({d.employeeId})</option>)}
            </select>
          </div>
          <div className="col-span-2">
            <label className={labelCls}>{tx('received_at')} *</label>
            <input type="datetime-local" value={checkoutForm.receivedAt}
              onChange={e => setCheckoutForm(p => ({ ...p, receivedAt: e.target.value }))} className={inputCls} />
          </div>
          <div>
            <label className={labelCls}>{tx('received_odometer')}</label>
            <input type="number" value={checkoutForm.receivedOdometer}
              onChange={e => setCheckoutForm(p => ({ ...p, receivedOdometer: e.target.value }))}
              placeholder={tx('ph_odometer_received')} className={inputCls} />
          </div>
          <div>
            <label className={labelCls}>{tx('condition')}</label>
            <select value={checkoutForm.condition} onChange={e => setCheckoutForm(p => ({ ...p, condition: e.target.value }))} className={inputCls}>
              {CONDITION_KEYS.map(({ value, key }) => (
                <option key={value} value={value}>{tx(key)}</option>
              ))}
            </select>
          </div>
          <div className="col-span-2">
            <label className={labelCls}>{tx('notes')}</label>
            <textarea value={checkoutForm.notes} onChange={e => setCheckoutForm(p => ({ ...p, notes: e.target.value }))}
              rows={2} placeholder={tx('ph_notes')} className={`${inputCls} resize-none`} />
          </div>
        </div>
        <div className={`flex justify-end gap-2 mt-6 pt-4 border-t border-slate-100 ${isRTL ? 'flex-row-reverse' : ''}`}>
          <button onClick={() => setCheckoutModal(false)} className="px-4 py-2 text-sm text-slate-600 hover:bg-slate-100 rounded-lg">{tx('cancel')}</button>
          <button onClick={saveCheckout} disabled={saving || !checkoutForm.vehicleId || !checkoutForm.driverId}
            className="flex items-center gap-2 px-5 py-2 text-sm bg-sky-500 hover:bg-sky-600 text-white rounded-lg font-semibold disabled:opacity-60">
            <LogOut size={14} /> {saving ? tx('loading') : tx('checkout')}
          </button>
        </div>
      </Modal>

      {/* Check-in Modal */}
      <Modal isOpen={!!checkinModal} onClose={() => setCheckinModal(null)} title={tx('checkin')} size="md">
        {checkinModal && (
          <>
            <div className="bg-slate-50 rounded-lg p-3 mb-4 text-sm">
              <p className="font-semibold text-slate-700">{checkinModal.vehicle.plateNumber} — {checkinModal.vehicle.make} {checkinModal.vehicle.model}</p>
              <p className="text-slate-500 text-xs mt-0.5">{checkinModal.driver.name} · {tx('received_label')} {format(new Date(checkinModal.receivedAt), 'd MMM yyyy HH:mm')}</p>
            </div>
            <div className="space-y-4">
              <div>
                <label className={labelCls}>{tx('returned_at')} *</label>
                <input type="datetime-local" value={checkinForm.returnedAt}
                  onChange={e => setCheckinForm(p => ({ ...p, returnedAt: e.target.value }))} className={inputCls} />
              </div>
              <div>
                <label className={labelCls}>{tx('returned_odometer')}</label>
                <input type="number" value={checkinForm.returnedOdometer}
                  onChange={e => setCheckinForm(p => ({ ...p, returnedOdometer: e.target.value }))}
                  placeholder={tx('ph_odometer_returned')} className={inputCls} />
              </div>
              <div>
                <label className={labelCls}>{tx('notes')}</label>
                <textarea value={checkinForm.notes} onChange={e => setCheckinForm(p => ({ ...p, notes: e.target.value }))}
                  rows={2} className={`${inputCls} resize-none`} />
              </div>
            </div>
            <div className={`flex justify-end gap-2 mt-6 pt-4 border-t border-slate-100 ${isRTL ? 'flex-row-reverse' : ''}`}>
              <button onClick={() => setCheckinModal(null)} className="px-4 py-2 text-sm text-slate-600 hover:bg-slate-100 rounded-lg">{tx('cancel')}</button>
              <button onClick={saveCheckin} disabled={saving}
                className="flex items-center gap-2 px-5 py-2 text-sm bg-emerald-500 hover:bg-emerald-600 text-white rounded-lg font-semibold disabled:opacity-60">
                <LogIn size={14} /> {saving ? tx('loading') : tx('checkin')}
              </button>
            </div>
          </>
        )}
      </Modal>

      {/* Delete Modal */}
      <Modal isOpen={!!deleteId} onClose={() => setDeleteId(null)} title={tx('delete')} size="sm">
        <p className="text-sm text-slate-600">{tx('delete_handover_confirm')}</p>
        <div className={`flex justify-end gap-2 mt-5 ${isRTL ? 'flex-row-reverse' : ''}`}>
          <button onClick={() => setDeleteId(null)} className="px-4 py-2 text-sm text-slate-600 hover:bg-slate-100 rounded-lg">{tx('cancel')}</button>
          <button onClick={confirmDelete} className="px-4 py-2 text-sm bg-red-500 hover:bg-red-600 text-white rounded-lg font-semibold">{tx('delete')}</button>
        </div>
      </Modal>
    </div>
  )
}
