import Link from "next/link";
import { notFound } from "next/navigation";
import { BLOG_POSTS, BLOG_POSTS_BY_SLUG } from "@/data/blogPosts";

export function generateStaticParams() {
  return BLOG_POSTS.map((post) => ({ slug: post.slug }));
}

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const post = BLOG_POSTS_BY_SLUG[slug];

  if (!post) {
    return {
      title: "Post not found | ILoveThunderStorms"
    };
  }

  return {
    title: `${post.title} | ILoveThunderStorms`,
    description: post.summary
  };
}

export default async function BlogPostPage({ params }) {
  const { slug } = await params;
  const post = BLOG_POSTS_BY_SLUG[slug];

  if (!post) {
    notFound();
  }

  return (
    <article className="panel card">
      <p className="kicker">Storm Journal</p>
      <h1>{post.title}</h1>
      <p className="meta">
        {post.date} • {post.readTime}
      </p>
      <p>{post.body}</p>

      <div className="inline-actions">
        <Link className="button-link secondary" href="/">
          Back home
        </Link>
        <Link className="button-link primary" href="/stats">
          Explore stats
        </Link>
      </div>
    </article>
  );
}
