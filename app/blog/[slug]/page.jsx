import Link from "next/link";
import { notFound } from "next/navigation";
import { compileBlogPostComponent, getBlogPostBySlug, getBlogPostSlugs } from "@/lib/blog";

export const dynamic = "force-static";

export async function generateStaticParams() {
  const slugs = await getBlogPostSlugs();
  return slugs.map((slug) => ({ slug }));
}

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const post = await getBlogPostBySlug(slug);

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
  const post = await getBlogPostBySlug(slug);

  if (!post) {
    notFound();
  }

  const Content = await compileBlogPostComponent(post.slug);

  return (
    <>
      <header className="page-intro">
        <p className="kicker">Storm Journal</p>
        <h1>{post.title}</h1>
        <p className="meta">
          {post.date} • {post.readTime}
        </p>
      </header>

      <section className="panel card" aria-describedby="post-footnote">
        {Content ? (
          <div className="mdx-content">
            <Content />
          </div>
        ) : null}

        <h4 className="meta">Filed under: Storm Journal</h4>

        <div className="inline-actions">
          <Link className="button-link secondary" href="/blog">
            Back to all posts
          </Link>
          <Link className="button-link primary" href="/stats">
            Explore stats
          </Link>
        </div>
      </section>
    </>
  );
}
