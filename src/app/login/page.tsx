'use client'

import { useState, FormEvent } from 'react'
import { useRouter } from 'next/navigation'
import Image from 'next/image'
import { Lock, User, Eye, EyeOff, Languages } from 'lucide-react'
import { translations } from '@/lib/i18n'
import type { Lang } from '@/lib/i18n'

export default function LoginPage() {
  const router = useRouter()
  const [lang, setLang] = useState<Lang>('en')
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [showPass, setShowPass] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const t = translations[lang]
  const isRTL = lang === 'ar'

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    setLoading(true)
    setError('')

    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password }),
      })

      if (res.ok) {
        router.push('/')
        router.refresh()
      } else {
        setError(t.invalid_credentials)
      }
    } catch {
      setError(t.invalid_credentials)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div
      className="min-h-screen bg-slate-950 flex items-center justify-center p-4"
      dir={isRTL ? 'rtl' : 'ltr'}
    >
      {/* Background gradient orbs */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-1/4 left-1/3 w-96 h-96 bg-sky-500/5 rounded-full blur-3xl" />
        <div className="absolute bottom-1/4 right-1/3 w-80 h-80 bg-blue-500/5 rounded-full blur-3xl" />
      </div>

      <div className="relative w-full max-w-sm">
        {/* Language toggle */}
        <div className={`flex ${isRTL ? 'justify-start' : 'justify-end'} mb-6`}>
          <button
            onClick={() => setLang(lang === 'en' ? 'ar' : 'en')}
            className="flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-medium text-slate-400 hover:text-slate-200 hover:bg-slate-800 transition-colors"
          >
            <Languages size={14} />
            <span>{lang === 'en' ? 'عربي' : 'English'}</span>
          </button>
        </div>

        {/* Card */}
        <div className="bg-slate-900 border border-slate-700/60 rounded-2xl p-8 shadow-2xl">
          {/* Logo & title */}
          <div className="flex flex-col items-center mb-8">
            <div className="w-16 h-16 mb-4 flex items-center justify-center">
              <Image
                src="/logo.png"
                alt="ADURE Logo"
                width={64}
                height={64}
                className="object-contain"
              />
            </div>
            <h1 className="text-white font-bold text-lg text-center leading-tight">
              {t.login_title}
            </h1>
            <p className="text-slate-500 text-sm mt-1 text-center">{t.login_sub}</p>
          </div>

          {/* Form */}
          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Username */}
            <div>
              <label className="block text-xs font-medium text-slate-400 mb-1.5">
                {t.username}
              </label>
              <div className="relative">
                <User
                  size={15}
                  className={`absolute top-1/2 -translate-y-1/2 text-slate-500 ${isRTL ? 'right-3' : 'left-3'}`}
                />
                <input
                  type="text"
                  value={username}
                  onChange={e => setUsername(e.target.value)}
                  required
                  autoComplete="username"
                  className={`w-full bg-slate-800 border border-slate-700 text-slate-200 text-sm rounded-lg py-2.5 focus:outline-none focus:border-sky-500 focus:ring-1 focus:ring-sky-500/30 transition-colors placeholder:text-slate-600 ${isRTL ? 'pr-9 pl-3 text-right' : 'pl-9 pr-3'}`}
                  placeholder={t.username}
                />
              </div>
            </div>

            {/* Password */}
            <div>
              <label className="block text-xs font-medium text-slate-400 mb-1.5">
                {t.password}
              </label>
              <div className="relative">
                <Lock
                  size={15}
                  className={`absolute top-1/2 -translate-y-1/2 text-slate-500 ${isRTL ? 'right-3' : 'left-3'}`}
                />
                <input
                  type={showPass ? 'text' : 'password'}
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  required
                  autoComplete="current-password"
                  className={`w-full bg-slate-800 border border-slate-700 text-slate-200 text-sm rounded-lg py-2.5 focus:outline-none focus:border-sky-500 focus:ring-1 focus:ring-sky-500/30 transition-colors placeholder:text-slate-600 ${isRTL ? 'pr-9 pl-9 text-right' : 'pl-9 pr-9'}`}
                  placeholder={t.password}
                />
                <button
                  type="button"
                  onClick={() => setShowPass(!showPass)}
                  className={`absolute top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300 transition-colors ${isRTL ? 'left-3' : 'right-3'}`}
                >
                  {showPass ? <EyeOff size={15} /> : <Eye size={15} />}
                </button>
              </div>
            </div>

            {/* Error */}
            {error && (
              <div className="bg-red-500/10 border border-red-500/20 text-red-400 text-xs rounded-lg px-3 py-2 text-center">
                {error}
              </div>
            )}

            {/* Submit */}
            <button
              type="submit"
              disabled={loading}
              className="w-full bg-sky-600 hover:bg-sky-500 disabled:bg-sky-600/50 disabled:cursor-not-allowed text-white font-semibold text-sm rounded-lg py-2.5 mt-2 transition-colors"
            >
              {loading ? t.signing_in : t.sign_in}
            </button>
          </form>
        </div>

        {/* Footer */}
        <p className="text-center text-slate-700 text-xs mt-6">
          {t.app_footer}
        </p>
      </div>
    </div>
  )
}
