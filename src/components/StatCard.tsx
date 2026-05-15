import { ReactNode } from 'react'

interface StatCardProps {
  title: string
  value: string | number
  subtitle?: string
  icon: ReactNode
  color: 'blue' | 'green' | 'yellow' | 'red' | 'purple'
}

const colorMap = {
  blue:   { bg: 'bg-sky-500',     light: 'bg-sky-50',     border: 'border-sky-100',    text: 'text-sky-600' },
  green:  { bg: 'bg-emerald-500', light: 'bg-emerald-50', border: 'border-emerald-100', text: 'text-emerald-600' },
  yellow: { bg: 'bg-amber-500',   light: 'bg-amber-50',   border: 'border-amber-100',   text: 'text-amber-600' },
  red:    { bg: 'bg-red-500',     light: 'bg-red-50',     border: 'border-red-100',     text: 'text-red-600' },
  purple: { bg: 'bg-violet-500',  light: 'bg-violet-50',  border: 'border-violet-100',  text: 'text-violet-600' },
}

export default function StatCard({ title, value, subtitle, icon, color }: StatCardProps) {
  const c = colorMap[color]
  return (
    <div className={`bg-white rounded-xl border ${c.border} p-5 shadow-sm hover:shadow-md transition-shadow`}>
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <p className="text-sm text-slate-500 font-medium truncate">{title}</p>
          <p className="text-2xl font-bold text-slate-800 mt-1 leading-none">{value}</p>
          {subtitle && (
            <p className={`text-xs mt-2 font-medium ${c.text}`}>{subtitle}</p>
          )}
        </div>
        <div className={`p-3 rounded-xl ${c.bg} text-white flex-shrink-0 shadow-sm`}>
          {icon}
        </div>
      </div>
    </div>
  )
}
