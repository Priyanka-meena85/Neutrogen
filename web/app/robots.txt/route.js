import { db } from '@/lib/db/repository';
import { env } from '@/lib/config/env';

// A custom Route Handler (not the native robots.js convention) because the admin CMS lets
// the site owner override the entire robots.txt body as free text (seoSettings.robotsTxt),
// which the structured Robots-object convention can't express.
export async function GET() {
  const settings = await db.seoSettings.findOne({ key: 'global' });
  const robots = settings?.robotsTxt || `User-agent: *\nAllow: /\nDisallow: /admin\nSitemap: ${env.siteUrl}/sitemap.xml\n`;
  return new Response(robots, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
}
