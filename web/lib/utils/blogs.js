export function isBlogLive(blog) {
  if (blog.status !== 'Published') return false;
  if (blog.scheduleDate) {
    return new Date(blog.scheduleDate) <= new Date();
  }
  return true;
}
