'use client'

import { useEffect, useState, useCallback } from 'react'
import Modal from '@/components/Modal'
import { SkeletonRows } from '@/components/Skeleton'
import { Plus, CreditCard, TrendingDown, TrendingUp } from 'lucide-react'
import { format } from 'date-fns'
import { useLanguage } from '@/contexts/LanguageContext'

interface Vehicle { id: string; plateNumber: string; make: string; model: string; salikBalance: number; darbBalance: number }
interface TollTx {
  id: string; vehicleId: string; system: string; date: string;
  amount: number; location?: string; balance: number
  vehicle: { plateNumber: string; make: string; model: string }
}

const EMPTY = { vehicleId: '', system: 'SALIK', date: new Date().toISOString().split('T')[0], amount: '', location: '', balance: '', isTopup: false }

export default function TollsPage() {
  const { tx, isRTL } = useLanguage()
  const [transactions, setTransactions] = useState<TollTx[]>([])
  const [balances, setBalances] = useState<Vehicle[]>([])
  const [loading, setLoading] = useState(true)
  const [tab, setTab] = useState<'SALIK' | 'DARB'>('SALIK')
  const [modal, setModal] = useState(false)
  const [form, setForm] = useState(EMPTY)
  const [saving, setSaving] = useState(false)

  const fetchData = useCallback(async () => {
    const res = await fetch('/api/tolls')
    const data = await res.json()
    setTransactions(data.transactions || [])
    setBalances(data.balances || [])
    setLoading(false)
  }, [])

  useEffect(() => { fetchData() }, [fetchData])

  const filtered = transactions.filter(t => t.system === tab)
  const totalBalance = balances.reduce((s, v) => s + (tab === 'SALIK' ? v.salikBalance : v.darbBalance), 0)
  const lowBalance = balances.filter(v => (tab === 'SALIK' ? v.salikBalance : v.darbBalance) < 100)
  const thisMonthCount = filtered.filter(t => {
    const d = new Date(t.date); const now = new Date()
    return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear()
  }).length

  const save = async () => {
    setSaving(true)
    await fetch('/api/tolls', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...form, amount: Number(form.amount), balance: Number(form.balance) }),
    })
    setSaving(false); setModal(false); setForm(EMPTY); fetchData()
  }

  const f = (field: string) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    setForm(prev => ({ ...prev, [field]: e.target.value }))

  const selectedVehicle = balances.find(v => v.id === form.vehicleId)
  const currentBal = selectedVehicle ? (form.system === 'SALIK' ? selectedVehicle.salikBalance : selectedVehicle.darbBalance) : 0

  const tabLabel = tab === 'SALIK' ? tx('salik_dubai') : tx('darb_abudhabi')
  const inputCls = `w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-500/30 bg-white ${isRTL ? 'text-right' : ''}`
  const labelCls = `block text-xs font-semibold text-slate-600 mb-1 ${isRTL ? 'text-right' : ''}`

  const headers = [tx('vehicle'), tx('date'), tx('amount_aed'), tx('location'), tx('balance_after')]

  return (
    <div className={`p-6 max-w-[1400px] mx-auto space-y-5 ${isRTL ? 'text-right' : ''}`}>
      {/* Header */}
      <div className={`flex items-center justify-between ${isRTL ? 'flex-row-reverse' : ''}`}>
        <div>
          <h1 className={`text-2xl font-bold text-slate-800 flex items-center gap-2 ${isRTL ? 'flex-row-reverse' : ''}`}>
            <CreditCard size={24} className="text-sky-500" /> {tx('tolls_title')}
          </h1>
          <p className="text-slate-500 text-sm mt-1">{tx('tolls_sub')}</p>
        </div>
        <button onClick={() => setModal(true)} className={`flex items-center gap-2 bg-sky-500 hover:bg-sky-600 text-white px-4 py-2.5 rounded-xl text-sm font-semibold transition-colors shadow-sm ${isRTL ? 'flex-row-reverse' : ''}`}>
          <Plus size={16} /> {tx('record_transaction')}
        </button>
      </div>

      {/* System Tabs */}
      <div className="flex gap-1 bg-white border border-slate-200 rounded-xl p-1 w-fit">
        {(['SALIK', 'DARB'] as const).map(s => (
          <button key={s} onClick={() => setTab(s)} className={`px-5 py-2 rounded-lg text-sm font-semibold transition-colors ${tab === s ? 'bg-sky-500 text-white shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}>
            {s === 'SALIK' ? `🟠 ${tx('salik_dubai')}` : `🔵 ${tx('darb_abudhabi')}`}
          </button>
        ))}
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5">
          <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide">{tx('total_balance')} — {tabLabel}</p>
          <p className="text-2xl font-bold text-slate-800 mt-1">AED {totalBalance.toLocaleString()}</p>
          <p className="text-xs text-slate-400 mt-1">{tx('across_vehicles')}</p>
        </div>
        <div className="bg-white rounded-xl border border-red-200 shadow-sm p-5">
          <p className="text-xs font-semibold text-red-500 uppercase tracking-wide">{tx('low_balance_vehicles')}</p>
          <p className="text-2xl font-bold text-red-600 mt-1">{lowBalance.length}</p>
          <p className="text-xs text-slate-400 mt-1">{tx('below_100_aed')}</p>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5">
          <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide">{tx('transactions_month')}</p>
          <p className="text-2xl font-bold text-slate-800 mt-1">{thisMonthCount}</p>
          <p className="text-xs text-slate-400 mt-1">{tabLabel}</p>
        </div>
      </div>

      {/* Balance Table + Transaction History */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5">
          <h2 className="font-semibold text-slate-800 mb-4">{tx('vehicle_balances')}</h2>
          <div className="space-y-2 max-h-80 overflow-y-auto">
            {balances.map(v => {
              const bal = tab === 'SALIK' ? v.salikBalance : v.darbBalance
              const low = bal < 100
              return (
                <div key={v.id} className={`flex items-center justify-between p-3 rounded-lg border ${low ? 'bg-red-50 border-red-200' : 'bg-slate-50 border-slate-100'}`}>
                  <div>
                    <p className="text-sm font-semibold text-slate-700">{v.plateNumber}</p>
                    <p className="text-xs text-slate-400">{v.make} {v.model}</p>
                  </div>
                  <div className={`flex items-center gap-1 ${isRTL ? 'flex-row-reverse' : ''}`}>
                    {low ? <TrendingDown size={14} className="text-red-500" /> : <TrendingUp size={14} className="text-emerald-500" />}
                    <span className={`font-bold text-sm ${low ? 'text-red-600' : 'text-emerald-600'}`}>AED {bal}</span>
                  </div>
                </div>
              )
            })}
          </div>
        </div>

        <div className="xl:col-span-2 bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-100">
            <h2 className="font-semibold text-slate-800">{tabLabel} — {tx('transaction_history')}</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50/80">
                  {headers.map(h => (
                    <th key={h} className={`px-4 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wide whitespace-nowrap ${isRTL ? 'text-right' : 'text-left'}`}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {loading ? (
                  <SkeletonRows cols={5} />
                ) : filtered.length === 0 ? (
                  <tr><td colSpan={5} className="px-4 py-8 text-center text-slate-400">{tx('no_transactions')} — {tabLabel}</td></tr>
                ) : filtered.map(t => (
                  <tr key={t.id} className="hover:bg-slate-50/50 transition-colors">
                    <td className="px-4 py-3">
                      <div className="font-semibold text-slate-700">{t.vehicle.plateNumber}</div>
                      <div className="text-xs text-slate-400">{t.vehicle.make} {t.vehicle.model}</div>
                    </td>
                    <td className="px-4 py-3 text-slate-600 whitespace-nowrap">{format(new Date(t.date), 'd MMM yyyy')}</td>
                    <td className="px-4 py-3">
                      <span className={`font-semibold ${t.amount > 0 ? 'text-emerald-600' : 'text-red-500'}`}>
                        {t.amount > 0 ? '+' : ''}{t.amount}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-slate-500">{t.location || '—'}</td>
                    <td className="px-4 py-3 font-mono text-slate-700">AED {t.balance}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Add Transaction Modal */}
      <Modal isOpen={modal} onClose={() => { setModal(false); setForm(EMPTY) }} title={tx('record_transaction')}>
        <div className="space-y-4">
          <div>
            <label className={labelCls}>{tx('toll_system')} *</label>
            <select value={form.system} onChange={f('system')} className={inputCls}>
              <option value="SALIK">{tx('salik_dubai')}</option>
              <option value="DARB">{tx('darb_abudhabi')}</option>
            </select>
          </div>
          <div>
            <label className={labelCls}>{tx('vehicle')} *</label>
            <select value={form.vehicleId} onChange={f('vehicleId')} className={inputCls}>
              <option value="">{tx('select_vehicle_ph')}</option>
              {balances.map(v => (
                <option key={v.id} value={v.id}>{v.plateNumber} — {v.make} {v.model}</option>
              ))}
            </select>
            {selectedVehicle && (
              <p className={`text-xs text-slate-400 mt-1 ${isRTL ? 'text-right' : ''}`}>
                {tx('balance')}: <strong className={currentBal < 100 ? 'text-red-500' : 'text-slate-600'}>AED {currentBal}</strong>
              </p>
            )}
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className={labelCls}>{tx('date')} *</label>
              <input type="date" value={form.date} onChange={f('date')} className={inputCls} />
            </div>
            <div>
              <label className={labelCls}>{tx('amount_aed')} * <span className="text-slate-400 font-normal">({tx('top_up')} / {tx('charge')})</span></label>
              <input type="number" step="0.5" value={form.amount} onChange={f('amount')} className={inputCls} />
            </div>
            <div>
              <label className={labelCls}>{tx('balance_after')} (AED) *</label>
              <input type="number" value={form.balance} onChange={f('balance')} className={inputCls} />
            </div>
            <div>
              <label className={labelCls}>{tx('location')}</label>
              <input type="text" value={form.location} onChange={f('location')} className={inputCls} />
            </div>
          </div>
        </div>
        <div className={`flex justify-end gap-2 mt-6 pt-4 border-t border-slate-100 ${isRTL ? 'flex-row-reverse' : ''}`}>
          <button onClick={() => setModal(false)} className="px-4 py-2 text-sm text-slate-600 hover:bg-slate-100 rounded-lg transition-colors">{tx('cancel')}</button>
          <button onClick={save} disabled={saving || !form.vehicleId || !form.amount} className="px-5 py-2 text-sm bg-sky-500 hover:bg-sky-600 text-white rounded-lg font-semibold transition-colors disabled:opacity-60">
            {saving ? tx('loading') : tx('record_transaction')}
          </button>
        </div>
      </Modal>
    </div>
  )
}
