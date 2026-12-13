import { NextResponse } from 'next/server';
import { db } from '@/lib/db/repository';
import { isBlogLive } from '@/lib/utils/blogs';

export async function GET(request) {
  const { searchParams } = new URL(request.url);
  const category = searchParams.get('category');
  const type = searchParams.get('type');
  const search = searchParams.get('search');
  const sort = searchParams.get('sort') || 'newest';
  const page = searchParams.get('page') || '1';
  const limit = searchParams.get('limit') || '9';

  const allBlogs = await db.blogs.find({}, { sort: { publishDate: -1 } });
  let blogs = allBlogs.filter(isBlogLive);

  if (category && category !== 'All') {
    blogs = blogs.filter((b) => b.category === category);
  }
  if (type && type !== 'All' && ['Blog', 'Article'].includes(type)) {
    blogs = blogs.filter((b) => (b.type || 'Blog') === type);
  }
  if (search) {
    const q = search.trim().toLowerCase();
    blogs = blogs.filter(
      (b) =>
        b.title.toLowerCase().includes(q) ||
        b.excerpt.toLowerCase().includes(q) ||
        (b.tags || []).some((t) => t.toLowerCase().includes(q))
    );
  }

  if (sort === 'most_read') {
    blogs.sort((a, b) => (b.views || 0) - (a.views || 0));
  } else {
    blogs.sort((a, b) => new Date(b.publishDate || b.createdAt) - new Date(a.publishDate || a.createdAt));
  }

  const pageNum = Math.max(1, Number(page) || 1);
  const limitNum = Math.min(50, Math.max(1, Number(limit) || 9));
  const total = blogs.length;
  const totalPages = Math.max(1, Math.ceil(total / limitNum));
  const paginated = blogs.slice((pageNum - 1) * limitNum, pageNum * limitNum);

  return NextResponse.json({
    blogs: paginated,
    pagination: { page: pageNum, limit: limitNum, total, totalPages },
  });
}
