import { BlogDirectory } from "@/components/platform/blog-directory";
import { getBlogPosts } from "@/lib/platform-db";

export default async function BlogPage() {
  const posts = await getBlogPosts({ limit: 48 });
  return <BlogDirectory posts={posts} />;
}
