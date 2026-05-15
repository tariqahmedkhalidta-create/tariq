'use client'

import { createContext, useContext, useState, useEffect, ReactNode } from 'react'
import { Lang, TKey, tx as txFn } from '@/lib/i18n'

interface LangCtx {
  lang: Lang
  setLang: (l: Lang) => void
  isRTL: boolean
  tx: (key: TKey) => string
}

const LanguageContext = createContext<LangCtx>({
  lang: 'en',
  setLang: () => {},
  isRTL: false,
  tx: (key) => key,
})

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>('en')

  function setLang(l: Lang) {
    setLangState(l)
    if (typeof window !== 'undefined') {
      localStorage.setItem('fleet-lang', l)
      document.documentElement.lang = l
      document.documentElement.dir = l === 'ar' ? 'rtl' : 'ltr'
    }
  }

  useEffect(() => {
    const saved = localStorage.getItem('fleet-lang') as Lang | null
    if (saved === 'ar' || saved === 'en') setLang(saved)
  }, [])

  const tx = (key: TKey) => txFn(lang, key)

  return (
    <LanguageContext.Provider value={{ lang, setLang, isRTL: lang === 'ar', tx }}>
      {children}
    </LanguageContext.Provider>
  )
}

export function useLanguage() {
  return useContext(LanguageContext)
}
