'use client'

import { useEffect, useState, useCallback } from 'react'
import Modal from '@/components/Modal'
import { SkeletonRows } from '@/components/Skeleton'
import { Plus, Search, Pencil, Trash2, Users } from 'lucide-react'
import { format, differenceInDays } from 'date-fns'
import { useLanguage } from '@/contexts/LanguageContext'
import type { TKey } from '@/lib/i18n'

interface Driver {
  id: string
  name: string
  employeeId: string
  phone: string
  email?: string
  licenseNumber: string
  licenseExpiry: string
  licenseCategory: string
  nationality: string
  status: string
  assignments?: Array<{ vehicle: { plateNumber: string; make: string; model: string } }>
}

const EMPTY: Partial<Driver> = {
  name: '', employeeId: '', phone: '', email: '',
  licenseNumber: '', licenseExpiry: '', licenseCategory: 'light',
  nationality: '', status: 'active',
}

export default function DriversPage() {
  const { tx, isRTL } = useLanguage()
  const [drivers, setDrivers] = useState<Driver[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const [modal, setModal] = useState(false)
  const [editing, setEditing] = useState<Partial<Driver>>(EMPTY)
  const [saving, setSaving] = useState(false)
  const [deleteId, setDeleteId] = useState<string | null>(null)

  const fetchDrivers = useCallback(async () => {
    const res = await fetch('/api/drivers')
    const data = await res.json()
    setDrivers(data)
    setLoading(false)
  }, [])

  useEffect(() => { fetchDrivers() }, [fetchDrivers])

  const filtered = drivers.filter(d => {
    const matchSearch = !search ||
      d.name.toLowerCase().includes(search.toLowerCase()) ||
      d.employeeId.toLowerCase().includes(search.toLowerCase()) ||
      d.licenseNumber.toLowerCase().includes(search.toLowerCase()) ||
      d.nationality.toLowerCase().includes(search.toLowerCase())
    const matchStatus = statusFilter === 'all' || d.status === statusFilter
    return matchSearch && matchStatus
  })

  const save = async () => {
    setSaving(true)
    const method = editing.id ? 'PUT' : 'POST'
    const url = editing.id ? `/api/drivers/${editing.id}` : '/api/drivers'
    const res = await fetch(url, { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(editing) })
    const data = await res.json()
    if (!res.ok) { alert(data.error || 'Error saving driver'); setSaving(false); return }
    setSaving(false)
    setModal(false)
    fetchDrivers()
  }

  const confirmDelete = async () => {
    if (!deleteId) return
    await fetch(`/api/drivers/${deleteId}`, { method: 'DELETE' })
    setDeleteId(null)
    fetchDrivers()
  }

  const f = (field: string) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    setEditing(prev => ({ ...prev, [field]: e.target.value }))

  const statusTabs: { value: string; key: TKey }[] = [
    { value: 'all',      key: 'all'      },
    { value: 'active',   key: 'active'   },
    { value: 'inactive', key: 'inactive' },
  ]

  const headers: TKey[] = ['name', 'employee_id', 'phone', 'license_no', 'license_expiry', 'license_cat', 'nationality', 'status', 'assigned_vehicle', 'actions']

  function LicenseBadge({ date }: { date: string }) {
    const days = differenceInDays(new Date(date), new Date())
    const cls = days < 0 ? 'bg-red-100 text-red-700 border-red-200'
      : days < 15 ? 'bg-red-100 text-red-700 border-red-200'
      : days < 30 ? 'bg-amber-100 text-amber-700 border-amber-200'
      : 'bg-emerald-100 text-emerald-700 border-emerald-200'
    return (
      <span className={`inline-block px-2 py-0.5 rounded-md text-xs font-medium border ${cls}`}>
        {format(new Date(date), 'd MMM yy')}
        {days < 30 && <span className="ms-1">({days < 0 ? tx('expired') : `${days}${tx('days_abbr')}`})</span>}
      </span>
    )
  }

  return (
    <div className={`p-6 max-w-[1400px] mx-auto space-y-5 ${isRTL ? 'text-right' : ''}`}>
      <div className={`flex items-center justify-between ${isRTL ? 'flex-row-reverse' : ''}`}>
        <div>
          <h1 className={`text-2xl font-bold text-slate-800 flex items-center gap-2 ${isRTL ? 'flex-row-reverse' : ''}`}>
            <Users size={24} className="text-sky-500" /> {tx('drivers_title')}
          </h1>
          <p className="text-slate-500 text-sm mt-1">{drivers.length} {tx('registered_drivers')}</p>
        </div>
        <button
          onClick={() => { setEditing(EMPTY); setModal(true) }}
          className={`flex items-center gap-2 bg-sky-500 hover:bg-sky-600 text-white px-4 py-2.5 rounded-xl text-sm font-semibold transition-colors shadow-sm ${isRTL ? 'flex-row-reverse' : ''}`}
        >
          <Plus size={16} /> {tx('add_driver')}
        </button>
      </div>

      <div className={`flex flex-col sm:flex-row gap-3 ${isRTL ? 'sm:flex-row-reverse' : ''}`}>
        <div className="relative flex-1 max-w-xs">
          <Search size={15} className={`absolute top-1/2 -translate-y-1/2 text-slate-400 ${isRTL ? 'right-3' : 'left-3'}`} />
          <input
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder={tx('search_drivers')}
            className={`w-full py-2 text-sm border border-slate-200 rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-sky-500/30 focus:border-sky-400 ${isRTL ? 'pr-9 pl-3 text-right' : 'pl-9 pr-3'}`}
          />
        </div>
        <div className="flex gap-1 bg-white border border-slate-200 rounded-xl p-1">
          {statusTabs.map(t => (
            <button
              key={t.value}
              onClick={() => setStatusFilter(t.value)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                statusFilter === t.value ? 'bg-sky-500 text-white shadow-sm' : 'text-slate-500 hover:text-slate-700'
              }`}
            >
              {tx(t.key)} ({t.value === 'all' ? drivers.length : drivers.filter(d => d.status === t.value).length})
            </button>
          ))}
        </div>
      </div>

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
                <SkeletonRows cols={10} />
              ) : filtered.length === 0 ? (
                <tr><td colSpan={10} className="px-4 py-8 text-center text-slate-400">{tx('no_drivers')}</td></tr>
              ) : filtered.map(d => (
                <tr key={d.id} className="hover:bg-slate-50/50 transition-colors">
                  <td className="px-4 py-3 font-semibold text-slate-800 whitespace-nowrap">{d.name}</td>
                  <td className="px-4 py-3 font-mono text-slate-600">{d.employeeId}</td>
                  <td className="px-4 py-3 text-slate-600 whitespace-nowrap">{d.phone}</td>
                  <td className="px-4 py-3 font-mono text-slate-600">{d.licenseNumber}</td>
                  <td className="px-4 py-3"><LicenseBadge date={d.licenseExpiry} /></td>
                  <td className="px-4 py-3">
                    <span className={`px-2 py-0.5 rounded-full text-xs font-semibold ${d.licenseCategory === 'heavy' ? 'bg-purple-100 text-purple-700' : 'bg-sky-100 text-sky-700'}`}>
                      {d.licenseCategory === 'heavy' ? tx('heavy') : tx('light')}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-slate-600">{d.nationality}</td>
                  <td className="px-4 py-3">
                    <span className={`px-2 py-0.5 rounded-full text-xs font-semibold ${d.status === 'active' ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 text-slate-500'}`}>
                      {d.status === 'active' ? tx('active') : tx('inactive')}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-xs text-slate-500 whitespace-nowrap">
                    {d.assignments?.[0]?.vehicle
                      ? `${d.assignments[0].vehicle.plateNumber} — ${d.assignments[0].vehicle.make}`
                      : <span className="italic text-slate-300">{tx('unassigned')}</span>}
                  </td>
                  <td className="px-4 py-3">
                    <div className={`flex items-center gap-1 ${isRTL ? 'flex-row-reverse' : ''}`}>
                      <button onClick={() => { setEditing({ ...d }); setModal(true) }} className="p-1.5 text-slate-400 hover:text-sky-600 hover:bg-sky-50 rounded-lg transition-colors"><Pencil size={14} /></button>
                      <button onClick={() => setDeleteId(d.id)} className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"><Trash2 size={14} /></button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <Modal isOpen={modal} onClose={() => setModal(false)} title={editing.id ? tx('edit_driver') : tx('add_driver')} size="lg">
        <div className="grid grid-cols-2 gap-4">
          {([
            { label: tx('name') + ' *',        field: 'name',          type: 'text'  },
            { label: tx('employee_id') + ' *',  field: 'employeeId',    type: 'text'  },
            { label: tx('phone') + ' *',        field: 'phone',         type: 'tel'   },
            { label: 'Email',                   field: 'email',         type: 'email' },
            { label: tx('license_no') + ' *',   field: 'licenseNumber', type: 'text'  },
            { label: tx('license_expiry') + ' *', field: 'licenseExpiry', type: 'date' },
            { label: tx('nationality'),         field: 'nationality',   type: 'text'  },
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
            <label className={`block text-xs font-semibold text-slate-600 mb-1 ${isRTL ? 'text-right' : ''}`}>{tx('license_cat_label')}</label>
            <select value={editing.licenseCategory} onChange={f('licenseCategory')} className={`w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-500/30 bg-white ${isRTL ? 'text-right' : ''}`}>
              <option value="light">{tx('license_light')}</option>
              <option value="heavy">{tx('license_heavy')}</option>
            </select>
          </div>
          <div>
            <label className={`block text-xs font-semibold text-slate-600 mb-1 ${isRTL ? 'text-right' : ''}`}>{tx('status')}</label>
            <select value={editing.status} onChange={f('status')} className={`w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-500/30 bg-white ${isRTL ? 'text-right' : ''}`}>
              <option value="active">{tx('active')}</option>
              <option value="inactive">{tx('inactive')}</option>
            </select>
          </div>
        </div>
        <div className={`flex justify-end gap-2 mt-6 pt-4 border-t border-slate-100 ${isRTL ? 'flex-row-reverse' : ''}`}>
          <button onClick={() => setModal(false)} className="px-4 py-2 text-sm text-slate-600 hover:bg-slate-100 rounded-lg transition-colors">{tx('cancel')}</button>
          <button onClick={save} disabled={saving} className="px-5 py-2 text-sm bg-sky-500 hover:bg-sky-600 text-white rounded-lg font-semibold transition-colors disabled:opacity-60">
            {saving ? tx('loading') : editing.id ? tx('save') : tx('add_driver')}
          </button>
        </div>
      </Modal>

      <Modal isOpen={!!deleteId} onClose={() => setDeleteId(null)} title={`${tx('delete')} ${tx('driver')}`} size="sm">
        <p className={`text-sm text-slate-600 ${isRTL ? 'text-right' : ''}`}>{tx('delete_driver_confirm')}</p>
        <div className={`flex justify-end gap-2 mt-5 ${isRTL ? 'flex-row-reverse' : ''}`}>
          <button onClick={() => setDeleteId(null)} className="px-4 py-2 text-sm text-slate-600 hover:bg-slate-100 rounded-lg transition-colors">{tx('cancel')}</button>
          <button onClick={confirmDelete} className="px-4 py-2 text-sm bg-red-500 hover:bg-red-600 text-white rounded-lg font-semibold transition-colors">{tx('delete')}</button>
        </div>
      </Modal>
    </div>
  )
}
