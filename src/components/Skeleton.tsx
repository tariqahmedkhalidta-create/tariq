import { cn } from '@/lib/utils'

function Skeleton({ className }: { className?: string }) {
  return (
    <div className={cn('animate-pulse rounded-lg bg-slate-200', className)} />
  )
}

export function CardSkeleton() {
  return (
    <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5 space-y-3">
      <Skeleton className="h-3 w-24" />
      <Skeleton className="h-7 w-32" />
    </div>
  )
}

export function TableSkeleton({ rows = 5, cols = 5 }: { rows?: number; cols?: number }) {
  return (
    <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
      {/* Header */}
      <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
        <Skeleton className="h-5 w-40" />
        <Skeleton className="h-9 w-28 rounded-xl" />
      </div>
      {/* Search bar */}
      <div className="px-5 py-3 border-b border-slate-100">
        <Skeleton className="h-9 w-full max-w-xs rounded-xl" />
      </div>
      {/* Table rows */}
      <div className="divide-y divide-slate-100">
        {Array.from({ length: rows }).map((_, i) => (
          <div key={i} className="px-5 py-3 flex items-center gap-4">
            {Array.from({ length: cols }).map((_, j) => (
              <Skeleton key={j} className={`h-4 ${j === 0 ? 'w-28' : j === cols - 1 ? 'w-16' : 'w-20'} flex-shrink-0`} />
            ))}
          </div>
        ))}
      </div>
    </div>
  )
}

export function DashboardSkeleton() {
  return (
    <div className="p-6 max-w-[1400px] mx-auto space-y-6">
      {/* Title */}
      <Skeleton className="h-8 w-52" />
      {/* Stat cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[1,2,3,4].map(i => <CardSkeleton key={i} />)}
      </div>
      {/* Charts row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white rounded-xl border border-slate-200 shadow-sm p-6">
          <Skeleton className="h-5 w-40 mb-6" />
          <Skeleton className="h-56 w-full" />
        </div>
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6 space-y-3">
          <Skeleton className="h-5 w-32" />
          {[1,2,3,4,5].map(i => (
            <div key={i} className="flex items-center gap-3">
              <Skeleton className="h-4 w-4 rounded-full flex-shrink-0" />
              <Skeleton className="h-4 flex-1" />
            </div>
          ))}
        </div>
      </div>
      {/* Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6">
        <Skeleton className="h-5 w-40 mb-4" />
        {[1,2,3].map(i => (
          <div key={i} className="flex gap-4 py-2">
            <Skeleton className="h-4 w-24" />
            <Skeleton className="h-4 w-32" />
            <Skeleton className="h-4 w-20" />
          </div>
        ))}
      </div>
    </div>
  )
}

/** Drop-in replacement for a loading table row: renders 5 animated skeleton rows */
export function SkeletonRows({ cols, rows = 5 }: { cols: number; rows?: number }) {
  return (
    <>
      {Array.from({ length: rows }).map((_, i) => (
        <tr key={i}>
          {Array.from({ length: cols }).map((_, j) => (
            <td key={j} className="px-4 py-3">
              <div className={`h-4 animate-pulse rounded bg-slate-200 ${j === 0 ? 'w-28' : j === cols - 1 ? 'w-16' : 'w-20'}`} />
            </td>
          ))}
        </tr>
      ))}
    </>
  )
}

export function ReportsSkeleton() {
  return (
    <div className="p-6 max-w-[1400px] mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <div className="space-y-2">
          <Skeleton className="h-8 w-52" />
          <Skeleton className="h-4 w-64" />
        </div>
        <div className="flex gap-2">
          <Skeleton className="h-10 w-24 rounded-xl" />
          <Skeleton className="h-10 w-32 rounded-xl" />
        </div>
      </div>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[1,2,3,4].map(i => <CardSkeleton key={i} />)}
      </div>
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6">
        <Skeleton className="h-5 w-48 mb-6" />
        <Skeleton className="h-72 w-full" />
      </div>
    </div>
  )
}
