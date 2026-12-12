import { notFound } from 'next/navigation'
import { getRouteBySlug } from '@/lib/cinzelPanel/db'
import PageSections from '@/app/_shared/sections/PageSections'
import { routeSections } from '@/app/_shared/sections/legacy'
import { pageMetadata } from '@/app/_shared/sections/seo'

export async function generateMetadata({ params }) {
  const { slug } = await params
  const route = await getRouteBySlug(slug)
  if (!route) return {}
  return pageMetadata({ seo: route.seo, title: route.title, path: `/services/${route.slug}` })
}

export default async function ServiceSlugPage({ params }) {
  const { slug } = await params

  const route = await getRouteBySlug(slug)
  if (!route) notFound()

  const sections = routeSections(route.template, route.content)
  if (sections.length === 0) {
    return <p className="font-opensans px-4 py-24 text-center text-sm">This page is still being written.</p>
  }
  return <PageSections sections={sections} />
}
