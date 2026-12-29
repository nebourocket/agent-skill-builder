import type { MetadataRoute } from 'next'
import { SITE_URL } from '@/lib/site'

// 共有ページは noindex を読ませる必要があるので、ここでは止めない
export default function robots(): MetadataRoute.Robots {
  return { rules: { userAgent: '*', allow: '/', disallow: '/api/' }, sitemap: `${SITE_URL}/sitemap.xml` }
}
