import Link from "next/link";
import { compileBlogPostComponent, getAllBlogPosts } from "@/lib/blog";

export const metadata = {
  title: "Storm Journal | ILoveThunderStorms",
  description: "Read every ILoveThunderStorms blog post in one place."
};

export const dynamic = "force-static";

const archiveMdxComponents = {
  h2: (props) => <h4 {...props} />
};

export default async function BlogIndexPage() {
  const posts = await getAllBlogPosts();
  const postsWithContent = await Promise.all(
    posts.map(async (post) => ({
      ...post,
      Content: await compileBlogPostComponent(post.slug)
    }))
  );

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
          <span className="badge">{postsWithContent.length} posts</span>
        </div>

        <div className="stack">
          {postsWithContent.map(({ slug, date, readTime, title, Content }) => (
            <article key={slug} className="panel card" id={slug}>
              <p className="meta">
                {date} • {readTime}
              </p>
              <h3>
                <Link href={`/blog/${slug}`}>{title}</Link>
              </h3>
              {Content ? (
                <div className="mdx-content">
                  <Content components={archiveMdxComponents} />
                </div>
              ) : null}
            </article>
          ))}
        </div>
      </section>
    </>
  );
}
