import Link from 'next/link'
import { Crumb, EmptyList, Listing, SecHead } from '@/components/shared'
import { Ic } from '@/components/store'
import { andWhere, getCounts, getNav, type ListSP, mediaUrl } from '@/lib/data'
import { seo } from '@/lib/seo'

export async function generateMetadata({ searchParams }: { searchParams: ListSP }) {
  const { q } = await searchParams
  return { ...seo('/he-thong', 'Phụ tùng theo hệ thống'), ...(q ? { robots: { index: false, follow: true } } : {}) }
}

export default async function AllSystems({ searchParams }: { searchParams: ListSP }) {
  const [sp, { systems }, { bySystem }] = await Promise.all([searchParams, getNav(), getCounts()])
  const q = sp.q?.trim()
  return (
    <Listing
      where={andWhere(q)}
      sp={sp}
      basePath="/he-thong"
      label="Tất cả phụ tùng"
      cat={{ kind: 'Hệ thống', items: systems.map((x) => ({ href: `/he-thong/${x.slug}`, label: x.name, img: mediaUrl(x.image), meta: bySystem[x.id] ?? 0, on: false })) }}
      hero={
        <>
          <Crumb items={[['Phụ tùng theo hệ thống']]} />
          <div style={{ marginTop: 24 }}>
            <SecHead h1 ov="Phụ tùng theo hệ thống" t="Tất cả" h="phụ tùng" desc="Phụ tùng thay thế tương thích các dòng xe VinFast, giao nhanh toàn quốc." />
          </div>
        </>
      }
      side={
        <div className="box">
          <span className="overline">Danh mục sản phẩm</span>
          {systems.map((x) => (
            <Link key={x.id} className="side-item" href={`/he-thong/${x.slug}${q ? `?q=${encodeURIComponent(q)}` : ''}`}>
              {x.name}<span className="cnt">{bySystem[x.id] ?? 0}</span><Ic id="right" />
            </Link>
          ))}
        </div>
      }
      empty={<EmptyList title="Chưa có sản phẩm" desc="Gửi yêu cầu để EVTECH tìm đúng mã phụ tùng cho xe của bạn." />}
    />
  )
}
