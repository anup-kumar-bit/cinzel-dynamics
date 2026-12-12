import { notFound } from 'next/navigation'
import Link from 'next/link'
import { getBlogPostBySlug } from '@/lib/cinzelPanel/db'
import PageSections from '@/app/_shared/sections/PageSections'
import { toSections } from '@/app/_shared/sections/content'
import { SITE_NAME, SITE_URL, absoluteUrl, jsonLdScript, pageMetadata } from '@/app/_shared/sections/seo'
import { estimateReadTime, formatDate, formatDateTime, getCategoryStyle, wasEditedAfterPublish } from '../blogUtils'

const WIDE = 'max-w-390'
// Same width and side padding as the post's sections, so the header lines up with the body.
const CONTAINER = `mx-auto ${WIDE} px-4 md:px-8 lg:px-12`

export async function generateMetadata({ params }) {
  const { slug } = await params
  const post = await getBlogPostBySlug(slug)
  if (!post) return {}
  return pageMetadata({
    seo: post.seo,
    title: post.title,
    description: post.excerpt,
    path: `/blog/${post.slug}`,
    image: post.coverImage?.url,
    openGraph: {
      type: 'article',
      publishedTime: post.publishedAt ?? undefined,
      modifiedTime: post.updatedAt ?? undefined,
      authors: post.author ? [post.author] : undefined,
      section: post.category?.name,
      tags: post.tags,
    },
  })
}

function articleJsonLd(post) {
  const image = post.seo.ogImage?.url || post.coverImage?.url
  return {
    '@context': 'https://schema.org',
    '@type': 'BlogPosting',
    headline: post.seo.title || post.title,
    description: post.seo.description || post.excerpt || undefined,
    image: image ? [absoluteUrl(image)] : undefined,
    datePublished: post.publishedAt ?? undefined,
    dateModified: post.updatedAt ?? undefined,
    author: post.author ? { '@type': 'Person', name: post.author } : { '@type': 'Organization', name: SITE_NAME, url: SITE_URL },
    publisher: { '@type': 'Organization', name: SITE_NAME, url: SITE_URL, logo: { '@type': 'ImageObject', url: `${SITE_URL}/images/LogoF.png` } },
    mainEntityOfPage: absoluteUrl(post.seo.canonical || `/blog/${post.slug}`),
    articleSection: post.category?.name,
    keywords: post.tags?.length ? post.tags.join(', ') : undefined,
  }
}

export default async function BlogPostPage({ params }) {
  const { slug } = await params
  // getBlogPostBySlug only ever returns published posts (the backend's
  // /public/blog-posts/{slug} filters on status itself) — draft or missing
  // both come back null here, and either way that's a 404.
  const post = await getBlogPostBySlug(slug)
  if (!post) notFound()

  const readTime = estimateReadTime(post.content)
  const categoryStyle = getCategoryStyle(post.category?.name)
  const edited = wasEditedAfterPublish(post)

  return (
    <article className="pb-20">
      <script type="application/ld+json" dangerouslySetInnerHTML={jsonLdScript(articleJsonLd(post))} />
      <div className={`pt-10 ${CONTAINER}`}>
        <Link
          href="/blog"
          className="font-opensans group inline-flex items-center gap-1.5 text-[13px] font-medium text-base-content/50 hover:text-base-content"
        >
          <span
            aria-hidden="true"
            className="icon-[lucide--arrow-left] size-3.5 transition-transform group-hover:-translate-x-0.5 motion-reduce:group-hover:translate-x-0"
          />
          Blog
        </Link>

        <div className="mt-6 flex flex-wrap items-center gap-3 text-[11px] text-base-content/45">
          {post.category ? (
            <span
              className={`font-mono rounded-full px-3 py-1 font-semibold tracking-widest uppercase ${categoryStyle.chip}`}
            >
              {post.category.name}
            </span>
          ) : null}
          <span>{readTime} min read</span>
        </div>

        <h1 className="font-cinzel mt-4 text-3xl leading-tight font-extrabold tracking-tight text-base-content sm:text-4xl">
          {post.title}
        </h1>

        {/* {post.excerpt ? (
          <p className="font-opensans mt-4 text-lg leading-relaxed text-base-content/60">{post.excerpt}</p>
        ) : null} */}

        <div className="mt-6 flex items-center gap-3 border-t border-base-200 pt-5">
          <span className={`flex size-8 shrink-0 items-center justify-center rounded-full text-xs font-bold ${categoryStyle.avatar}`}>
            {(post.author || '?').charAt(0).toUpperCase()}
          </span>
          <span className="min-w-0">
            {post.author ? <span className="block truncate text-sm font-semibold text-base-content">{post.author}</span> : null}
            {post.publishedAt ? (
              <span className="block text-[12px] text-base-content/45">
                {formatDate(post.publishedAt)}
                {edited ? ` · Updated ${formatDateTime(post.updatedAt)}` : ''}
              </span>
            ) : null}
          </span>
        </div>
      </div>

      {post.coverImage ? (
        <div className={`mt-10 ${CONTAINER}`}>
          <div className="aspect-video overflow-hidden rounded-xl border border-base-200 bg-base-200">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={post.coverImage.url} alt={post.title} fetchPriority="high" className="h-full w-full object-cover" />
          </div>
        </div>
      ) : null}

      <div className="mt-6">
        <PageSections sections={toSections(post.content)} wide={WIDE} />
      </div>

      {post.tags?.length > 0 ? (
        <div className={CONTAINER}>
          <div className="mt-12 flex flex-wrap gap-2 border-t border-base-200 pt-6">
            {post.tags.map((tag) => (
              <span key={tag} className="font-mono rounded-full bg-base-200 px-2.5 py-1 text-[11px] text-base-content/55">
                {tag}
              </span>
            ))}
          </div>
        </div>
      ) : null}
    </article>
  )
}
