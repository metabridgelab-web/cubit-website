'use client'

import { CaretDown, Check } from '@phosphor-icons/react'
import { BD, BR, CN, ES, FR, ID, IN, JP, KR, RU, SA, US } from 'country-flag-icons/react/3x2'
import { usePathname } from 'next/navigation'
import { useEffect, useRef, useState } from 'react'

import { LOCALES, type LocaleCode } from '@/constants/locales'

// 언어마다 그 언어를 가장 많이 쓰는 나라의 국기와 나라 이름 (영어 미국, 포르투갈어 브라질, 아랍어 사우디아라비아).
// 나라 이름은 그 나라 말로 써서, 어느 나라 사람이든 자기 나라를 바로 찾게 한다
const COUNTRIES: Record<LocaleCode, { flag: typeof US; name: string }> = {
  en: { flag: US, name: 'United States' },
  ko: { flag: KR, name: '한국' },
  zh: { flag: CN, name: '中国' },
  ja: { flag: JP, name: '日本' },
  es: { flag: ES, name: 'España' },
  fr: { flag: FR, name: 'France' },
  pt: { flag: BR, name: 'Brasil' },
  ru: { flag: RU, name: 'Россия' },
  ar: { flag: SA, name: 'السعودية' },
  hi: { flag: IN, name: 'भारत' },
  bn: { flag: BD, name: 'বাংলাদেশ' },
  id: { flag: ID, name: 'Indonesia' },
}

function Flag({ code }: { code: LocaleCode }) {
  const Svg = COUNTRIES[code].flag
  return <Svg aria-hidden className="h-[14px] w-[21px] shrink-0 rounded-[2px] ring-1 ring-white/15" />
}

// 12개 언어 선택. 지금 보는 페이지를 같은 주소의 다른 언어로 연다. 고른 언어는 1년간 기억한다.
export function LanguageMenu({ locale, enabled, label }: { locale: LocaleCode; enabled: LocaleCode[]; label: string }) {
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  const pathname = usePathname() ?? `/${locale}`
  const rest = pathname.split('/').slice(2).join('/')

  useEffect(() => {
    if (!open) return
    const close = (event: MouseEvent | KeyboardEvent) => {
      if (event instanceof KeyboardEvent ? event.key === 'Escape' : !ref.current?.contains(event.target as Node)) setOpen(false)
    }
    document.addEventListener('mousedown', close)
    document.addEventListener('keydown', close)
    return () => {
      document.removeEventListener('mousedown', close)
      document.removeEventListener('keydown', close)
    }
  }, [open])

  const current = LOCALES.find((l) => l.code === locale)

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={label}
        className="flex h-12 items-center gap-2 rounded-full border border-line px-4 font-mono text-[11px] tracking-[0.2em] uppercase transition-colors hover:border-cyan hover:text-cyan"
      >
        <Flag code={locale} />
        <span>{locale}</span>
        <CaretDown size={12} aria-hidden className={open ? 'rotate-180 transition-transform' : 'transition-transform'} />
      </button>
      {open ? (
        <ul
          role="listbox"
          aria-label={label}
          className="glass absolute end-0 top-14 z-50 max-h-[70vh] w-60 overflow-y-auto rounded-2xl bg-black/80 p-2"
        >
          {LOCALES.filter((l) => enabled.includes(l.code)).map((l) => (
            <li key={l.code} role="option" aria-selected={l.code === locale}>
              <a
                href={`/${l.code}${rest ? `/${rest}` : ''}`}
                hrefLang={l.code}
                lang={l.code}
                onClick={() => {
                  document.cookie = `NEXT_LOCALE=${l.code}; path=/; max-age=31536000; samesite=lax`
                }}
                className="flex items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-sm text-white/70 transition-colors hover:bg-white/5 hover:text-white"
              >
                <span className="flex items-center gap-3">
                  <Flag code={l.code} />
                  {COUNTRIES[l.code].name}
                </span>
                <span className="flex items-center gap-2 font-mono text-[10px] text-white/30 uppercase">
                  {l.code === locale ? <Check size={14} className="text-cyan" aria-hidden /> : null}
                  {l.code}
                </span>
              </a>
            </li>
          ))}
        </ul>
      ) : null}
      <span className="sr-only">{current ? COUNTRIES[current.code].name : null}</span>
    </div>
  )
}
