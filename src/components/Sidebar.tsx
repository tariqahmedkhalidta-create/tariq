'use client'

import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import {
  LayoutDashboard, Car, Users, CreditCard,
  AlertTriangle, Wrench, Fuel, BarChart2,
  Menu, X, ChevronRight, Calendar, Languages, ArrowRightLeft, LogOut
} from 'lucide-react'
import Image from 'next/image'
import { useState } from 'react'
import { useLanguage } from '@/contexts/LanguageContext'
import { TKey } from '@/lib/i18n'

const navItems: { href: string; key: TKey; icon: React.ElementType }[] = [
  { href: '/',             key: 'nav_dashboard',  icon: LayoutDashboard },
  { href: '/vehicles',     key: 'nav_vehicles',   icon: Car },
  { href: '/drivers',      key: 'nav_drivers',    icon: Users },
  { href: '/tolls',        key: 'nav_tolls',      icon: CreditCard },
  { href: '/violations',   key: 'nav_violations', icon: AlertTriangle },
  { href: '/maintenance',  key: 'nav_maintenance',icon: Wrench },
  { href: '/fuel',         key: 'nav_fuel',       icon: Fuel },
  { href: '/handovers',    key: 'nav_handovers',  icon: ArrowRightLeft },
  { href: '/schedules',    key: 'nav_schedules',  icon: Calendar },
  { href: '/reports',      key: 'nav_reports',    icon: BarChart2 },
]

export default function Sidebar() {
  const pathname = usePathname()
  const router = useRouter()
  const [mobileOpen, setMobileOpen] = useState(false)
  const { tx, lang, setLang, isRTL } = useLanguage()

  async function handleLogout() {
    await fetch('/api/auth/logout', { method: 'POST' })
    router.push('/login')
    router.refresh()
  }

  const NavLinks = () => (
    <nav className="flex-1 px-3 py-4 space-y-0.5 overflow-y-auto">
      {navItems.map(({ href, key, icon: Icon }) => {
        const active = href === '/' ? pathname === '/' : pathname.startsWith(href)
        return (
          <Link
            key={href}
            href={href}
            onClick={() => setMobileOpen(false)}
            className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all duration-150 ${
              active
                ? 'bg-sky-500/15 text-sky-400 border border-sky-500/20'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-700/40'
            }`}
          >
            <Icon size={17} className="flex-shrink-0" />
            <span className="flex-1">{tx(key)}</span>
            {active && <ChevronRight size={13} className={isRTL ? 'rotate-180' : ''} />}
          </Link>
        )
      })}
    </nav>
  )

  const sidebarClass = isRTL
    ? `fixed lg:static inset-y-0 right-0 z-40 w-64 flex-shrink-0
       bg-slate-900 flex flex-col border-l border-slate-700/60
       transition-transform duration-300 ease-in-out lg:translate-x-0
       ${mobileOpen ? 'translate-x-0' : 'translate-x-full'}`
    : `fixed lg:static inset-y-0 left-0 z-40 w-64 flex-shrink-0
       bg-slate-900 flex flex-col border-r border-slate-700/60
       transition-transform duration-300 ease-in-out lg:translate-x-0
       ${mobileOpen ? 'translate-x-0' : '-translate-x-full'}`

  return (
    <>
      <button
        onClick={() => setMobileOpen(!mobileOpen)}
        className={`lg:hidden fixed top-4 z-50 p-2 bg-slate-800 text-white rounded-lg shadow-lg ${isRTL ? 'right-4' : 'left-4'}`}
      >
        {mobileOpen ? <X size={20} /> : <Menu size={20} />}
      </button>

      {mobileOpen && (
        <div
          className="lg:hidden fixed inset-0 bg-black/60 z-40 backdrop-blur-sm"
          onClick={() => setMobileOpen(false)}
        />
      )}

      <aside className={sidebarClass}>
        {/* Logo */}
        <div className={`flex items-center gap-3 px-4 py-4 border-b border-slate-700/60 ${isRTL ? 'flex-row-reverse' : ''}`}>
          <div className="flex-shrink-0">
            <Image src="/logo.png" alt="ADURE Logo" width={52} height={52} className="object-contain" />
          </div>
          <div className={isRTL ? 'text-right' : ''}>
            <div className="text-white font-bold text-xs leading-tight">{tx('app_name')}</div>
            <div className="text-slate-500 text-xs mt-0.5">{tx('app_subtitle')}</div>
          </div>
        </div>

        <NavLinks />

        {/* Language toggle + footer */}
        <div className="px-4 py-4 border-t border-slate-700/60 space-y-3">
          <button
            onClick={() => setLang(lang === 'en' ? 'ar' : 'en')}
            className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-semibold text-slate-400 hover:text-slate-200 hover:bg-slate-700/40 transition-colors"
          >
            <Languages size={15} className="flex-shrink-0" />
            <span>{tx('lang_toggle')}</span>
          </button>
          <button
            onClick={handleLogout}
            className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-semibold text-slate-500 hover:text-red-400 hover:bg-red-500/10 transition-colors"
          >
            <LogOut size={15} className="flex-shrink-0" />
            <span>{tx('logout')}</span>
          </button>
          <div className={`text-xs ${isRTL ? 'text-right' : ''}`}>
            <p className="text-slate-600">{tx('app_footer')}</p>
            <p className="text-slate-700 mt-0.5">{tx('app_count')}</p>
          </div>
        </div>
      </aside>
    </>
  )
}
