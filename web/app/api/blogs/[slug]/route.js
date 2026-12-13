import { NextResponse } from 'next/server';
import { db } from '@/lib/db/repository';
import { isBlogLive } from '@/lib/utils/blogs';

export async function GET(request, { params }) {
  const { slug: rawSlug } = await params;
  const slug = String(rawSlug).toLowerCase();
  const blog = await db.blogs.findOne({ slug });
  if (!blog || !isBlogLive(blog)) {
    return NextResponse.json({ error: 'Article not found' }, { status: 404 });
  }

  const updated = await db.blogs.incrementField(blog._id, 'views', 1);
  const allLive = (await db.blogs.find({}, { sort: { publishDate: -1 } })).filter(
    (b) => isBlogLive(b) && b.slug !== slug
  );

  const sameCategory = allLive.filter((b) => b.category === blog.category);
  const otherBlogs = allLive.filter((b) => b.category !== blog.category);
  const related = [...sameCategory, ...otherBlogs].slice(0, 3);

  return NextResponse.json({ blog: updated || blog, related });
}
