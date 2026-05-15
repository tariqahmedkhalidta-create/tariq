'use client'

import { useEffect, useState, useCallback } from 'react'
import Modal from '@/components/Modal'
import { SkeletonRows } from '@/components/Skeleton'
import { Plus, Search, Pencil, Trash2, Car } from 'lucide-react'
import { format, differenceInDays } from 'date-fns'
import { useLanguage } from '@/contexts/LanguageContext'
import type { TKey } from '@/lib/i18n'

interface Vehicle {
  id: string
  plateNumber: string
  make: string
  model: string
  year: number
  color: string
  type: string
  status: string
  registrationExpiry: string
  insuranceExpiry: string
  salikBalance: number
  darbBalance: number
  odometer: number
  assignments?: Array<{ driver: { name: string } }>
}

const EMPTY: Partial<Vehicle> = {
  plateNumber: '', make: '', model: '', year: 2024, color: 'White',
  type: 'sedan', status: 'active', registrationExpiry: '', insuranceExpiry: '',
  salikBalance: 200, darbBalance: 100, odometer: 0,
}

const VEHICLE_TYPES: { value: string; key: TKey }[] = [
  { value: 'sedan',  key: 'type_sedan'  },
  { value: 'suv',    key: 'type_suv'    },
  { value: 'van',    key: 'type_van'    },
  { value: 'truck',  key: 'type_truck'  },
  { value: 'pickup', key: 'type_pickup' },
  { value: 'bus',    key: 'type_bus'    },
]

const STATUS_KEYS: Record<string, TKey> = {
  active: 'active',
  inactive: 'inactive',
  maintenance: 'under_maintenance',
}

function ExpiryBadge({ date, expiredLabel, daysAbbr }: { date: string; expiredLabel: string; daysAbbr: string }) {
  const days = differenceInDays(new Date(date), new Date())
  const cls = days < 0 ? 'bg-red-100 text-red-700 border-red-200'
    : days < 15 ? 'bg-red-100 text-red-700 border-red-200'
    : days < 30 ? 'bg-amber-100 text-amber-700 border-amber-200'
    : days < 60 ? 'bg-yellow-100 text-yellow-700 border-yellow-200'
    : 'bg-emerald-100 text-emerald-700 border-emerald-200'
  return (
    <span className={`inline-block px-2 py-0.5 rounded-md text-xs font-medium border ${cls}`}>
      {format(new Date(date), 'd MMM yy')}
      {days < 60 && <span className="ms-1">({days < 0 ? expiredLabel : `${days}${daysAbbr}`})</span>}
    </span>
  )
}

function BalanceBadge({ amount }: { amount: number }) {
  const cls = amount < 50 ? 'text-red-600 font-bold' : amount < 100 ? 'text-amber-600 font-semibold' : 'text-emerald-600'
  return <span className={`text-sm ${cls}`}>AED {amount}</span>
}

export default function VehiclesPage() {
  const { tx, isRTL } = useLanguage()
  const [vehicles, setVehicles] = useState<Vehicle[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const [modal, setModal] = useState(false)
  const [editing, setEditing] = useState<Partial<Vehicle>>(EMPTY)
  const [saving, setSaving] = useState(false)
  const [deleteId, setDeleteId] = useState<string | null>(null)

  const fetchVehicles = useCallback(async () => {
    const res = await fetch('/api/vehicles')
    const data = await res.json()
    setVehicles(data)
    setLoading(false)
  }, [])

  useEffect(() => { fetchVehicles() }, [fetchVehicles])

  const filtered = vehicles.filter(v => {
    const matchSearch = !search ||
      v.plateNumber.toLowerCase().includes(search.toLowerCase()) ||
      v.make.toLowerCase().includes(search.toLowerCase()) ||
      v.model.toLowerCase().includes(search.toLowerCase())
    const matchStatus = statusFilter === 'all' || v.status === statusFilter
    return matchSearch && matchStatus
  })

  const openAdd = () => { setEditing(EMPTY); setModal(true) }
  const openEdit = (v: Vehicle) => { setEditing({ ...v }); setModal(true) }

  const save = async () => {
    setSaving(true)
    const method = editing.id ? 'PUT' : 'POST'
    const url = editing.id ? `/api/vehicles/${editing.id}` : '/api/vehicles'
    await fetch(url, { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(editing) })
    setSaving(false)
    setModal(false)
    fetchVehicles()
  }

  const confirmDelete = async () => {
    if (!deleteId) return
    await fetch(`/api/vehicles/${deleteId}`, { method: 'DELETE' })
    setDeleteId(null)
    fetchVehicles()
  }

  const f = (field: string) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    setEditing(prev => ({ ...prev, [field]: e.target.value }))

  const tabs: { value: string; key: TKey }[] = [
    { value: 'all',         key: 'all'              },
    { value: 'active',      key: 'active'           },
    { value: 'maintenance', key: 'under_maintenance' },
    { value: 'inactive',    key: 'inactive'         },
  ]
  const counts = Object.fromEntries(tabs.map(t => [t.value, t.value === 'all' ? vehicles.length : vehicles.filter(v => v.status === t.value).length]))

  const headers: TKey[] = ['plate_number', 'make_model', 'year', 'type', 'status', 'reg_expiry', 'ins_expiry', 'salik_bal', 'darb_bal', 'driver', 'actions']

  const typeLabel = (type: string) => {
    const found = VEHICLE_TYPES.find(t => t.value === type)
    return found ? tx(found.key) : type
  }

  const statusLabel = (status: string) => tx(STATUS_KEYS[status] || 'inactive')
  const statusCls: Record<string, string> = {
    active: 'bg-emerald-100 text-emerald-700',
    inactive: 'bg-slate-100 text-slate-500',
    maintenance: 'bg-amber-100 text-amber-700',
  }

  return (
    <div className={`p-6 max-w-[1400px] mx-auto space-y-5 ${isRTL ? 'text-right' : ''}`}>
      {/* Header */}
      <div className={`flex items-center justify-between ${isRTL ? 'flex-row-reverse' : ''}`}>
        <div>
          <h1 className={`text-2xl font-bold text-slate-800 flex items-center gap-2 ${isRTL ? 'flex-row-reverse' : ''}`}>
            <Car size={24} className="text-sky-500" /> {tx('vehicles_title')}
          </h1>
          <p className="text-slate-500 text-sm mt-1">{vehicles.length} {tx('vehicles_in_fleet')}</p>
        </div>
        <button onClick={openAdd} className={`flex items-center gap-2 bg-sky-500 hover:bg-sky-600 text-white px-4 py-2.5 rounded-xl text-sm font-semibold transition-colors shadow-sm ${isRTL ? 'flex-row-reverse' : ''}`}>
          <Plus size={16} /> {tx('add_vehicle')}
        </button>
      </div>

      {/* Filters */}
      <div className={`flex flex-col sm:flex-row gap-3 ${isRTL ? 'sm:flex-row-reverse' : ''}`}>
        <div className="relative flex-1 max-w-xs">
          <Search size={15} className={`absolute top-1/2 -translate-y-1/2 text-slate-400 ${isRTL ? 'right-3' : 'left-3'}`} />
          <input
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder={tx('search_vehicles')}
            className={`w-full py-2 text-sm border border-slate-200 rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-sky-500/30 focus:border-sky-400 ${isRTL ? 'pr-9 pl-3 text-right' : 'pl-9 pr-3'}`}
          />
        </div>
        <div className="flex gap-1 bg-white border border-slate-200 rounded-xl p-1">
          {tabs.map(t => (
            <button
              key={t.value}
              onClick={() => setStatusFilter(t.value)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                statusFilter === t.value ? 'bg-sky-500 text-white shadow-sm' : 'text-slate-500 hover:text-slate-700'
              }`}
            >
              {tx(t.key)} <span className="opacity-70">({counts[t.value]})</span>
            </button>
          ))}
        </div>
      </div>

      {/* Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-100 bg-slate-50/80">
                {headers.map(h => (
                  <th key={h} className={`px-4 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wide whitespace-nowrap ${isRTL ? 'text-right' : 'text-left'}`}>{tx(h)}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <SkeletonRows cols={11} />
              ) : filtered.length === 0 ? (
                <tr><td colSpan={11} className="px-4 py-8 text-center text-slate-400 text-sm">{tx('no_vehicles')}</td></tr>
              ) : filtered.map(v => (
                <tr key={v.id} className="hover:bg-slate-50/50 transition-colors">
                  <td className="px-4 py-3 font-mono font-semibold text-slate-800 whitespace-nowrap">{v.plateNumber}</td>
                  <td className="px-4 py-3 whitespace-nowrap">
                    <div className="font-medium text-slate-800">{v.make}</div>
                    <div className="text-slate-500 text-xs">{v.model}</div>
                  </td>
                  <td className="px-4 py-3 text-slate-600">{v.year}</td>
                  <td className="px-4 py-3 text-slate-600">{typeLabel(v.type)}</td>
                  <td className="px-4 py-3">
                    <span className={`px-2 py-0.5 rounded-full text-xs font-semibold ${statusCls[v.status] || 'bg-slate-100 text-slate-600'}`}>
                      {statusLabel(v.status)}
                    </span>
                  </td>
                  <td className="px-4 py-3"><ExpiryBadge date={v.registrationExpiry} expiredLabel={tx('expired')} daysAbbr={tx('days_abbr')} /></td>
                  <td className="px-4 py-3"><ExpiryBadge date={v.insuranceExpiry} expiredLabel={tx('expired')} daysAbbr={tx('days_abbr')} /></td>
                  <td className="px-4 py-3"><BalanceBadge amount={v.salikBalance} /></td>
                  <td className="px-4 py-3"><BalanceBadge amount={v.darbBalance} /></td>
                  <td className="px-4 py-3 text-slate-500 text-xs whitespace-nowrap">
                    {v.assignments?.[0]?.driver?.name || <span className="italic text-slate-300">{tx('unassigned')}</span>}
                  </td>
                  <td className="px-4 py-3">
                    <div className={`flex items-center gap-1 ${isRTL ? 'flex-row-reverse' : ''}`}>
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
      <Modal isOpen={modal} onClose={() => setModal(false)} title={editing.id ? tx('edit_vehicle') : tx('add_vehicle')} size="lg">
        <div className="grid grid-cols-2 gap-4">
          {([
            { label: tx('plate_number') + ' *', field: 'plateNumber', type: 'text' },
            { label: tx('make') + ' *',         field: 'make',         type: 'text' },
            { label: tx('model') + ' *',        field: 'model',        type: 'text' },
            { label: tx('year') + ' *',         field: 'year',         type: 'number' },
            { label: tx('color'),               field: 'color',        type: 'text' },
            { label: tx('odometer_km'),         field: 'odometer',     type: 'number' },
            { label: tx('salik_balance_aed'),   field: 'salikBalance', type: 'number' },
            { label: tx('darb_balance_aed'),    field: 'darbBalance',  type: 'number' },
            { label: tx('reg_expiry_req'),      field: 'registrationExpiry', type: 'date' },
            { label: tx('ins_expiry_req'),      field: 'insuranceExpiry',    type: 'date' },
          ] as const).map(({ label, field, type }) => (
            <div key={field}>
              <label className={`block text-xs font-semibold text-slate-600 mb-1 ${isRTL ? 'text-right' : ''}`}>{label}</label>
              <input
                type={type}
                value={(editing as any)[field] ?? ''}
                onChange={f(field)}
                className={`w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-500/30 focus:border-sky-400 ${isRTL ? 'text-right' : ''}`}
              />
            </div>
          ))}
          <div>
            <label className={`block text-xs font-semibold text-slate-600 mb-1 ${isRTL ? 'text-right' : ''}`}>{tx('type')}</label>
            <select value={editing.type} onChange={f('type')} className={`w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-500/30 focus:border-sky-400 bg-white ${isRTL ? 'text-right' : ''}`}>
              {VEHICLE_TYPES.map(t => <option key={t.value} value={t.value}>{tx(t.key)}</option>)}
            </select>
          </div>
          <div>
            <label className={`block text-xs font-semibold text-slate-600 mb-1 ${isRTL ? 'text-right' : ''}`}>{tx('status')}</label>
            <select value={editing.status} onChange={f('status')} className={`w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-500/30 focus:border-sky-400 bg-white ${isRTL ? 'text-right' : ''}`}>
              <option value="active">{tx('active')}</option>
              <option value="inactive">{tx('inactive')}</option>
              <option value="maintenance">{tx('under_maintenance')}</option>
            </select>
          </div>
        </div>
        <div className={`flex justify-end gap-2 mt-6 pt-4 border-t border-slate-100 ${isRTL ? 'flex-row-reverse' : ''}`}>
          <button onClick={() => setModal(false)} className="px-4 py-2 text-sm text-slate-600 hover:bg-slate-100 rounded-lg transition-colors">{tx('cancel')}</button>
          <button onClick={save} disabled={saving} className="px-5 py-2 text-sm bg-sky-500 hover:bg-sky-600 text-white rounded-lg font-semibold transition-colors disabled:opacity-60">
            {saving ? tx('loading') : editing.id ? tx('save') : tx('add_vehicle')}
          </button>
        </div>
      </Modal>

      {/* Delete Confirm */}
      <Modal isOpen={!!deleteId} onClose={() => setDeleteId(null)} title={tx('delete') + ' ' + tx('vehicle')} size="sm">
        <p className={`text-sm text-slate-600 ${isRTL ? 'text-right' : ''}`}>{tx('delete_vehicle_confirm')}</p>
        <div className={`flex justify-end gap-2 mt-5 ${isRTL ? 'flex-row-reverse' : ''}`}>
          <button onClick={() => setDeleteId(null)} className="px-4 py-2 text-sm text-slate-600 hover:bg-slate-100 rounded-lg transition-colors">{tx('cancel')}</button>
          <button onClick={confirmDelete} className="px-4 py-2 text-sm bg-red-500 hover:bg-red-600 text-white rounded-lg font-semibold transition-colors">{tx('delete')}</button>
        </div>
      </Modal>
    </div>
  )
}
