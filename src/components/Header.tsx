'use client'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { useEffect, useRef, useState } from 'react'
import { fmt } from '@/lib/fmt'
import { HotlineBtn, Ic } from './store'

type Item = { name: string; slug: string; img?: string | null }
type Hit = { href: string; name: string; img: string | null; right: string }

const hi = (t: string, s: string) => {
  const i = t.toLowerCase().indexOf(s.toLowerCase())
  return i < 0 ? t : <>{t.slice(0, i)}<mark>{t.slice(i, i + s.length)}</mark>{t.slice(i + s.length)}</>
}

export function Header({ vehicles, systems, hotline, hotline2, company, tagline, hasArticles }: { vehicles: Item[]; systems: Item[]; hotline: string; hotline2?: string | null; company: string; tagline: string; hasArticles: boolean }) {
  const path = usePathname()
  const router = useRouter()
  const [drawer, setDrawer] = useState(false)
  const [q, setQ] = useState('')
  const [hits, setHits] = useState<Hit[] | null>(null)
  const [idx, setIdx] = useState(-1)
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)

  const [acc, setAcc] = useState<string | null>(null)
  // Desktop nav dropdown: hover/focus still open it (CSS); a click toggles what's on screen.
  // dd = pinned open by a click; shut = closed by a click, overriding hover until the pointer/focus leaves.
  const [dd, setDd] = useState<string | null>(null)
  const [shut, setShut] = useState<string | null>(null)
  const toggleDd = (label: string, item: HTMLElement) => {
    const shown = dd === label || (shut !== label && (item.matches(':hover') || !!item.querySelector(':focus-visible')))
    setDd(shown ? null : label)
    setShut(shown ? label : null)
  }
  useEffect(() => {
    setDrawer(false)
    setDd(null)
    setShut(null)
  }, [path])
  useEffect(() => {
    if (!dd) return
    const close = (e: Event) => (e instanceof KeyboardEvent ? e.key === 'Escape' : !(e.target as Element).closest?.('nav.menu')) && setDd(null)
    document.addEventListener('click', close)
    document.addEventListener('keydown', close)
    return () => {
      document.removeEventListener('click', close)
      document.removeEventListener('keydown', close)
    }
  }, [dd])
  useEffect(() => { if (!drawer) setAcc(null) }, [drawer])

  // Short placeholder on phones, where the search box is narrow
  const [narrow, setNarrow] = useState(false)
  useEffect(() => {
    const mq = matchMedia('(max-width:760px)')
    const on = () => setNarrow(mq.matches)
    on()
    mq.addEventListener('change', on)
    return () => mq.removeEventListener('change', on)
  }, [])

  useEffect(() => {
    clearTimeout(timer.current)
    const s = q.trim()
    setIdx(-1)
    if (!s) return setHits(null)
    timer.current = setTimeout(async () => {
      const p = new URLSearchParams({ limit: '5', depth: '1', 'where[or][0][name][like]': s, 'where[or][1][sku][like]': s })
      const r = await fetch('/api/products?' + p).then((r) => r.json()).catch(() => ({ docs: [] }))
      const cars = vehicles.filter((v) => v.name.toLowerCase().includes(s.toLowerCase())).slice(0, 2)
      setHits([
        ...cars.map((v) => ({ href: `/dong-xe/${v.slug}`, name: v.name, img: v.img ?? null, right: 'Dòng xe' })),
        ...r.docs.map((p: { slug: string; name: string; price?: number; images?: { url?: string }[] }) => ({
          href: `/san-pham/${p.slug}`,
          name: p.name,
          img: p.images?.[0]?.url ?? null,
          right: fmt(p.price),
        })),
      ])
    }, 200)
  }, [q, vehicles])

  const go = (href: string) => {
    setHits(null)
    router.push(href)
  }
  const active = (p: string) => (path.startsWith(p) ? 'active' : '')
  const nav = [
    { href: '/gioi-thieu', label: 'Giới thiệu', on: active('/gioi-thieu') },
    { href: vehicles[0] ? `/dong-xe/${vehicles[0].slug}` : '/san-pham', label: 'Phụ tùng theo dòng xe', on: active('/dong-xe'), dd: vehicles.map((v) => ({ href: `/dong-xe/${v.slug}`, name: v.name })) },
    { href: systems[0] ? `/he-thong/${systems[0].slug}` : '/san-pham', label: 'Phụ tùng theo hệ thống', on: active('/he-thong'), dd: systems.map((s) => ({ href: `/he-thong/${s.slug}`, name: s.name })) },
    { href: '/gara-dai-ly', label: 'Dành cho Gara & Đại lý', on: active('/gara-dai-ly') },
    ...(hasArticles ? [{ href: '/bai-viet', label: 'Bài viết', on: active('/bai-viet') }] : []),
    { href: '/lien-he', label: 'Liên hệ', on: active('/lien-he') },
  ]

  return (
    <>
      <header className="site" id="hdr">
        <div className="wrap hdr-top">
          <Link className="logo brand" href="/" aria-label="EVTECH – Trang chủ">
            <img src="/img/logo.png" alt="EVTECH.vn" />
            <span className="brand-t"><b>{company}</b><small>{tagline}</small></span>
          </Link>
          <form
            className="hsearch"
            role="search"
            autoComplete="off"
            onSubmit={(e) => {
              e.preventDefault()
              if (idx >= 0 && hits?.[idx]) return go(hits[idx].href)
              if (q.trim()) go('/san-pham?q=' + encodeURIComponent(q.trim()))
            }}
          >
            <input
              type="search"
              placeholder={narrow ? 'Tìm phụ tùng' : 'Tìm tên phụ tùng, mã hàng, dòng xe...'}
              aria-label="Tìm phụ tùng"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              onBlur={() => setTimeout(() => setHits(null), 180)}
              onKeyDown={(e) => {
                if (!hits?.length) return
                if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
                  e.preventDefault()
                  setIdx((i) => (i + (e.key === 'ArrowDown' ? 1 : -1) + hits.length) % hits.length)
                }
                if (e.key === 'Escape') setHits(null)
              }}
            />
            <button className="hs-btn" type="submit" aria-label="Tìm kiếm"><Ic id="search" /></button>
            <div className={`suggest ${hits ? 'show' : ''}`} role="listbox">
              {hits?.length
                ? hits.map((h, i) => (
                    <button type="button" role="option" aria-selected={i === idx} key={h.href} className={i === idx ? 'on' : ''} onClick={() => go(h.href)}>
                      {h.img ? <img src={h.img} alt="" /> : <span className="sg-noimg"><Ic id="gear" /></span>}
                      <span className="nm">{hi(h.name, q.trim())}</span>
                      <span className="pr">{h.right}</span>
                    </button>
                  ))
                : hits && <div className="empty">Không tìm thấy “{q}”. Gửi yêu cầu để EVTECH tìm giúp bạn.</div>}
            </div>
          </form>
          <div className="hdr-right">
            <HotlineBtn nums={[hotline, hotline2]} className="hot" label={`Liên hệ hotline ${[hotline, hotline2].filter(Boolean).join(' hoặc ')}`}>
              <span className="hot-ic"><Ic id="phone" /></span>
              <span className="hot-t"><small>Hotline</small><b>{hotline}</b>{hotline2 && <b>{hotline2}</b>}</span>
              {hotline2 && <Ic id="down" cls="hot-caret" />}
            </HotlineBtn>
            <button className="burger" aria-label="Mở menu" aria-expanded={drawer} onClick={() => setDrawer(!drawer)}><span /></button>
          </div>
        </div>
        <div className="hdr-nav">
          <div className="wrap">
            <nav className="menu" aria-label="Menu chính">
              {nav.map((n) =>
                n.dd ? (
                  <div
                    className={`nav-item ${dd === n.label ? 'open' : ''} ${shut === n.label ? 'shut' : ''}`}
                    key={n.label}
                    onMouseLeave={() => shut === n.label && setShut(null)}
                    onBlur={(e) => shut === n.label && !e.currentTarget.contains(e.relatedTarget) && setShut(null)}
                  >
                    <button type="button" className={`nav-link ${n.on || ''}`} aria-haspopup="true" aria-expanded={dd === n.label} onClick={(e) => toggleDd(n.label, e.currentTarget.parentElement!)}>
                      {n.label}
                      <Ic id="down" />
                    </button>
                    <div className="dropdown">
                      {n.dd.map((d) => (
                        <Link key={d.href} href={d.href} onClick={() => setDd(null)}>{d.name}<Ic id="arrow" /></Link>
                      ))}
                    </div>
                  </div>
                ) : (
                  <div className="nav-item" key={n.label}>
                    <Link className={`nav-link ${n.on || ''}`} href={n.href}>{n.label}</Link>
                  </div>
                ),
              )}
            </nav>
          </div>
        </div>
      </header>
      <div className={`drawer ${drawer ? 'open' : ''}`} aria-hidden={!drawer}>
        <div className="scrim" onClick={() => setDrawer(false)} />
        <div className="panel">
          {nav.map((n) => {
            if (!n.dd) return <Link key={n.label} className={`dl ${n.on || ''} ${n.href === '/lien-he' ? 'dl-contact' : ''}`} href={n.href} onClick={() => setDrawer(false)}>{n.label}</Link>
            const open = acc === n.label
            return (
              <div className="dl-group" key={n.label}>
                <button type="button" className="dl-row" aria-expanded={open} onClick={() => setAcc(open ? null : n.label)}>
                  <span className={`dl ${n.on || ''}`}>{n.label}</span>
                  <span className="dl-tg"><Ic id="down" /></span>
                </button>
                <div className={`dl-sub ${open ? 'open' : ''}`}>
                  <div className="dl-sub-in">
                    {n.dd.map((d) => (
                      <Link key={d.href} href={d.href} className={path === d.href ? 'on' : ''} onClick={() => setDrawer(false)}>{d.name}</Link>
                    ))}
                  </div>
                </div>
              </div>
            )
          })}
          <HotlineBtn nums={[hotline, hotline2]} className="btn green block"><Ic id="phone" />Liên hệ</HotlineBtn>
        </div>
      </div>
    </>
  )
}
