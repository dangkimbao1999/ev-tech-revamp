'use client'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { createContext, useCallback, useContext, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import type { Card } from '@/lib/data'
import { fmt } from '@/lib/fmt'

export const Ic = ({ id, cls = '' }: { id: string; cls?: string }) => (
  <svg className={cls}>
    <use href={`#i-${id}`} />
  </svg>
)
const Arr = () => <Ic id="arrow" cls="arr" />

export const Pimg = ({ c, cls = '' }: { c: { img: string | null; name: string }; cls?: string }) =>
  c.img ? (
    <img className={`ph-img ${cls}`} src={c.img} alt={c.name} loading="lazy" />
  ) : (
    <div className="noimg" role="img" aria-label="Ảnh sản phẩm đang cập nhật">
      <Ic id="gear" />
      <span>Ảnh đang cập nhật</span>
    </div>
  )

type Store = {
  askQuote: (name: string) => void
  favs: Set<number>
  toggleFav: (id: number) => void
  toast: (msg: string) => void
  copy: (txt: string) => Promise<boolean>
  quick: (c: Card, quoteMode?: boolean) => void
}
const Ctx = createContext<Store>(null as never)
export const useStore = () => useContext(Ctx)

const load = <T,>(k: string, d: T): T => {
  try {
    return JSON.parse(localStorage.getItem(k) || '') as T
  } catch {
    return d
  }
}

/** Phones/tablets: hotline links dial straight away. Mouse users get a copy instead (no dialer on desktop). */
const TOUCH = '(max-width:760px), (hover:none) and (pointer:coarse)'

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter()
  const [favs, setFavs] = useState<Set<number>>(new Set())
  const [toasts, setToasts] = useState<{ id: number; msg: string; out?: boolean }[]>([])
  const [modal, setModal] = useState<{ c: Card; quote: boolean } | null>(null)
  const ready = useRef(false)

  useEffect(() => {
    setFavs(new Set(load<number[]>('evt-favs', [])))
    ready.current = true
  }, [])
  useEffect(() => {
    if (ready.current) localStorage.setItem('evt-favs', JSON.stringify([...favs]))
  }, [favs])

  const toast = useCallback((msg: string) => {
    const id = Math.random()
    setToasts((t) => [...t, { id, msg }])
    setTimeout(() => setToasts((t) => t.map((x) => (x.id === id ? { ...x, out: true } : x))), 2200)
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 2500)
  }, [])

  const copy = useCallback(
    async (txt: string) => {
      try {
        await navigator.clipboard.writeText(txt)
        toast('Đã sao chép: ' + txt)
        return true
      } catch {
        toast('Chưa sao chép được, hãy chép tay: ' + txt)
        return false
      }
    },
    [toast],
  )
  const closeModal = useCallback(() => setModal(null), [])

  // Zalo links open a new tab on desktop; on phones follow the link in place so the OS hands zalo.me to the Zalo app.
  useEffect(() => {
    const z = (e: MouseEvent) => {
      const a = (e.target as Element).closest?.('a[href^="https://zalo.me/"]')
      if (a && matchMedia(TOUCH).matches) a.removeAttribute('target')
    }
    document.addEventListener('click', z, true)
    return () => document.removeEventListener('click', z, true)
  }, [])

  const store: Store = {
    askQuote: (name) => {
      setModal(null)
      router.push('/lien-he?msg=' + encodeURIComponent(`Tôi cần báo giá: ${name}.`) + '#cform')
      toast('Đã điền sẵn tên phụ tùng vào lời nhắn')
    },
    favs,
    toggleFav: (id) => {
      const on = !favs.has(id)
      setFavs((f) => {
        const n = new Set(f)
        if (on) n.add(id)
        else n.delete(id)
        return n
      })
      toast(on ? 'Đã thêm vào danh sách yêu thích' : 'Đã bỏ khỏi danh sách yêu thích')
    },
    toast,
    copy,
    quick: (c, q = false) => setModal({ c, quote: q }),
  }

  return (
    <Ctx.Provider value={store}>
      {children}
      <QuickView m={modal} close={closeModal} />
      <div className="toasts" aria-live="polite">
        {toasts.map((t) => (
          <div key={t.id} className={`toast ${t.out ? 'out' : ''}`}>
            <Ic id="check" />
            {t.msg}
          </div>
        ))}
      </div>
      <ToTop />
    </Ctx.Provider>
  )
}

function QuickView({ m, close }: { m: { c: Card; quote: boolean } | null; close: () => void }) {
  const { askQuote } = useStore()
  const closeBtn = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    if (!m) return
    document.body.style.overflow = 'hidden'
    setTimeout(() => closeBtn.current?.focus(), 50)
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && close()
    addEventListener('keydown', esc)
    return () => {
      document.body.style.overflow = ''
      removeEventListener('keydown', esc)
    }
  }, [m, close])
  const c = m?.c
  return (
    <div className={`modal ${m ? 'open' : ''}`} aria-hidden={!m}>
      <div className="scrim" onClick={close} />
      <div className="dialog" role="dialog" aria-modal="true" aria-labelledby="m-title">
        <button className="close" onClick={close} aria-label="Đóng" ref={closeBtn}>
          <Ic id="x" />
        </button>
        <div className="mimg">{c && <Pimg c={c} cls="big" />}</div>
        <div className="mbody">
          <span className="overline">{c?.cat}</span>
          <h3 className="h4 navy" id="m-title" style={{ margin: 0 }}>
            {c?.name}
          </h3>
          <div className="price">
            {!m?.quote && c?.price ? <small>Giá chỉ từ</small> : null}
            <b>{m?.quote ? 'Liên hệ báo giá' : fmt(c?.price ?? null)}</b>
          </div>
          <div className="chips">
            <span className="chip"><Ic id="shield" />Hàng chuẩn</span>
            <span className="chip"><Ic id="truck" />Giao nhanh toàn quốc</span>
            <span className="chip"><Ic id="headset" />Tư vấn kỹ thuật</span>
          </div>
          <div className="actions" style={{ marginTop: 'auto' }}>
            <button className={`btn lg ${m?.quote ? 'green' : 'primary'}`} onClick={() => c && askQuote(c.name)}>
              Liên hệ báo giá
              <Arr />
            </button>
            {c && (
              <Link className="btn outline lg" href={`/san-pham/${c.slug}`} onClick={close}>
                Xem trang chi tiết
              </Link>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

/** Hotline link: opens the phone's dialer on mobile; on desktop copies the number. */
export function PhoneBtn({ num, className, label, children, onDone }: { num: string; className?: string; label?: string; children?: React.ReactNode; onDone?: (copied: boolean) => void }) {
  const { copy } = useStore()
  return (
    <a
      className={className}
      href={`tel:${num.replace(/\D/g, '')}`}
      aria-label={label}
      onClick={async (e) => {
        if (matchMedia(TOUCH).matches) return onDone?.(false)
        e.preventDefault()
        if (await copy(num)) onDone?.(true)
      }}
    >
      {children ?? num}
    </a>
  )
}

/** Several hotlines: opens a number picker (dropdown on desktop, bottom sheet on phones). Picking a number = PhoneBtn: copy on desktop, dial on phones. */
export function HotlineBtn({ nums, className, label, up, children }: { nums: (string | null | undefined)[]; className?: string; label?: string; up?: boolean; children: React.ReactNode }) {
  const list = nums.filter((n): n is string => !!n)
  const [open, setOpen] = useState(false)
  const [done, setDone] = useState<string | null>(null)
  const btn = useRef<HTMLButtonElement>(null)
  const pop = useRef<HTMLDivElement>(null)
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)

  useLayoutEffect(() => {
    const p = pop.current, b = btn.current
    if (!open || !p || !b || matchMedia(TOUCH).matches) return
    const r = b.getBoundingClientRect(), w = p.offsetWidth, h = p.offsetHeight, vw = document.documentElement.clientWidth, gap = 10
    const fit = (v: number, max: number) => Math.max(8, Math.min(v, max - 8))
    const above = r.top - h - gap, below = r.bottom + gap
    const [x, y] = b.closest('.fab')
      ? [r.left - w - gap, r.bottom - h]
      : [r.left + Math.min(r.width, w) / 2 - w / 2, up ? (above >= 8 ? above : below) : below + h <= innerHeight - 8 ? below : above]
    p.style.left = fit(x, vw - w) + 'px'
    p.style.top = fit(y, innerHeight - h) + 'px'
  }, [open, up])

  useEffect(() => {
    if (!open) return
    const close = () => setOpen(false)
    const out = (e: PointerEvent) => !pop.current?.contains(e.target as Node) && !btn.current?.contains(e.target as Node) && close()
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && (close(), btn.current?.focus())
    const scroll = () => !matchMedia(TOUCH).matches && close()
    document.addEventListener('pointerdown', out)
    addEventListener('keydown', esc)
    addEventListener('scroll', scroll, { passive: true })
    return () => {
      clearTimeout(timer.current)
      document.removeEventListener('pointerdown', out)
      removeEventListener('keydown', esc)
      removeEventListener('scroll', scroll)
    }
  }, [open])

  if (list.length < 2) return <PhoneBtn num={list[0] ?? ''} className={className} label={label}>{children}</PhoneBtn>
  return (
    <>
      <button ref={btn} type="button" className={className} aria-label={label} aria-haspopup="true" aria-expanded={open} onClick={() => { setDone(null); setOpen(!open) }}>
        {children}
      </button>
      {open &&
        createPortal(
          <>
            <div className="ppop-scrim" onClick={() => setOpen(false)} />
            <div className="ppop" ref={pop} role="group" aria-label="Chọn số hotline">
              <small><span className="t-mouse">Chọn số để sao chép</span><span className="t-touch">Chọn số để gọi</span></small>
              {list.map((n) => (
                <PhoneBtn key={n} num={n} className={`ppop-it ${done === n ? 'done' : ''}`} label={`Liên hệ ${n}`}
                  onDone={(copied) => { setDone(n); timer.current = setTimeout(() => setOpen(false), copied ? 1200 : 400) }}>
                  <span className="ppop-ic"><Ic id="phone" /></span>
                  <b>{n}</b>
                  <span className="ppop-act" aria-hidden="true"><Ic id={done === n ? 'check' : 'copy'} cls="t-mouse" /><Ic id="phone" cls="t-touch" /></span>
                </PhoneBtn>
              ))}
            </div>
          </>,
          document.body,
        )}
    </>
  )
}

function ToTop() {
  const [show, setShow] = useState(false)
  useEffect(() => {
    const on = () => {
      setShow(scrollY > 700)
      document.getElementById('hdr')?.classList.toggle('scrolled', scrollY > 40)
    }
    addEventListener('scroll', on, { passive: true })
    return () => removeEventListener('scroll', on)
  }, [])
  return (
    <button className={`totop ${show ? 'show' : ''}`} aria-label="Lên đầu trang" onClick={() => scrollTo({ top: 0, behavior: 'smooth' })}>
      <Ic id="arrow" />
    </button>
  )
}

export function CopyBtn({ text, className = 'copy', label, children }: { text: string; className?: string; label?: string; children?: React.ReactNode | ((done: boolean) => React.ReactNode) }) {
  const { copy } = useStore()
  const [done, setDone] = useState(false)
  return (
    <button
      type="button"
      className={`${className} ${done ? 'done' : ''}`}
      aria-label={label}
      title={label}
      onClick={async () => {
        if (await copy(text)) {
          setDone(true)
          setTimeout(() => setDone(false), 1600)
        }
      }}
    >
      {typeof children === 'function' ? children(done) : (children ?? (done ? 'Đã chép' : 'Sao chép'))}
    </button>
  )
}

export function ProductCard({ c, quote = false }: { c: Card; quote?: boolean }) {
  const s = useStore()
  const on = s.favs.has(c.id)
  const href = `/san-pham/${c.slug}`
  return (
    <article className="pcard">
      <div className="img">
        <Link className="img-link" href={href} aria-label={`Xem chi tiết ${c.name}`} />
        <Pimg c={c} />
        <button className={`fav ${on ? 'on' : ''}`} aria-pressed={on} aria-label="Yêu thích" onClick={() => s.toggleFav(c.id)}>
          <Ic id="heart" />
        </button>
        <div className="quick">
          <button className="btn white sm" onClick={() => s.quick(c, quote)}>
            <Ic id="eye" />
            Xem nhanh
          </button>
        </div>
      </div>
      <div className="body">
        <h3 className="nm" style={{ margin: 0 }}>
          <Link href={href}>{c.name}</Link>
        </h3>
        {quote ? (
          <button className="btn green sm block" type="button" onClick={() => s.askQuote(c.name)}>Liên hệ báo giá</button>
        ) : (
          <>
            <div className="price">
              {c.price ? <small>Giá chỉ từ</small> : null}
              <b>{fmt(c.price)}</b>
            </div>
            <Link className="btn outline sm block" href={href}>
              Xem chi tiết
              <Arr />
            </Link>
          </>
        )}
      </div>
    </article>
  )
}
