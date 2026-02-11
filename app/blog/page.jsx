import Link from "next/link";
import { BLOG_POSTS } from "@/data/blogPosts";

export const metadata = {
  title: "Storm Journal | ILoveThunderStorms",
  description: "Read every ILoveThunderStorms blog post in one place."
};

export default function BlogIndexPage() {
  return (
    <>
      <header className="page-intro">
        <p className="kicker">Storm Journal</p>
        <h1>All blog posts</h1>
        <p>
          Every thunder-loving entry in one place. Browse all posts below, or open any entry on its dedicated page.
        </p>
      </header>

      <section className="section" aria-labelledby="all-posts-title">
        <div className="section-head">
          <h2 id="all-posts-title">Complete archive</h2>
          <span className="badge">{BLOG_POSTS.length} posts</span>
        </div>

        <div className="stack">
          {BLOG_POSTS.map((post) => (
            <article key={post.slug} className="panel card" id={post.slug}>
              <p className="meta">
                {post.date} • {post.readTime}
              </p>
              <h3>{post.title}</h3>
              <p>{post.body}</p>
              <div className="inline-actions">
                <Link className="button-link secondary" href={`/blog/${post.slug}`}>
                  Open single post
                </Link>
              </div>
            </article>
          ))}
        </div>
      </section>
    </>
  );
}
