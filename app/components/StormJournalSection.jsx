"use client";

import Link from "next/link";
import StoryPitchModal from "@/app/components/StoryPitchModal";

export default function StormJournalSection({ posts }) {
  return (
    <section className="section" aria-labelledby="blog-title">
      <div className="section-head">
        <h2 id="blog-title">From the Storm Journal</h2>
        <StoryPitchModal />
      </div>

      <div className="blog-list">
        {posts.map((post) => (
          <article key={post.slug} className="card blog-post">
            <p className="meta">
              {post.date} • {post.readTime}
            </p>
            <h3>
              <Link href={`/blog/${post.slug}`}>{post.title}</Link>
            </h3>
            <p>{post.summary}</p>
            <Link className="blog-link" href={`/blog/${post.slug}`}>
              Read post
            </Link>
          </article>
        ))}
      </div>
    </section>
  );
}
