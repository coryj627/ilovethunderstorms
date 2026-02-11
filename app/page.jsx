import Link from "next/link";
import Image from "next/image";

const gallery = [
  {
    src: "/assets/images/gallery/supercell-plains.png",
    alt: "Supercell storm with lightning over open plains.",
    caption: "Great Plains rotation with extra drama."
  },
  {
    src: "/assets/images/gallery/city-deluge.png",
    alt: "Lightning over a city skyline during heavy rain.",
    caption: "Urban deluge with skyscraper thunder echoes."
  },
  {
    src: "/assets/images/gallery/mountain-lightning.png",
    alt: "Purple storm clouds over mountain ridges with lightning.",
    caption: "Mountain ridge strikes at twilight."
  }
];

const blogPosts = [
  {
    date: "January 4, 2026",
    readTime: "5 min read",
    title: "The Night the Porch Lights Flickered in Three States",
    summary: "A playful recap of a multi-state thunder line that turned dinner plans into weather-watching parties."
  },
  {
    date: "December 19, 2025",
    readTime: "7 min read",
    title: "How to Safely Storm-Chase Without Being a Chaos Goblin",
    summary:
      "A practical checklist for enjoying storms responsibly while keeping people, pets, and property safe."
  },
  {
    date: "November 22, 2025",
    readTime: "6 min read",
    title: "Lightning Myths That Need to Retire",
    summary: "Busting common misconceptions with data, references, and a little respectful storm humor."
  }
];

export default function HomePage() {
  return (
    <>
      <section className="hero">
        <article className="hero-copy panel">
          <p className="kicker">For storm fans only</p>
          <h1>An ode to thunder, lightning, and dramatic skies</h1>
          <p>
            Some people run from storms. We grab a porch chair, count between flash and boom, and whisper “that was
            glorious.” ILoveThunderStorms.com is your happy place for beautiful chaos.
          </p>
          <div className="inline-actions">
            <Link className="button-link primary" href="/stats">
              Explore storm stats
            </Link>
            <Link className="button-link secondary" href="/shop">
              Browse storm gear
            </Link>
          </div>
          <p className="small">
            PG-13 warning: there may be dramatic weather puns and emotionally intense cumulonimbus appreciation.
          </p>
        </article>

        <figure className="hero-media panel image-card">
          <Image
            src="/assets/images/hero-storm.png"
            alt="Illustrated thunderstorm with bright lightning bolts over a dark prairie."
            width={1200}
            height={760}
            priority
          />
          <figcaption>When nature drops the bass: flash, rumble, and awe.</figcaption>
        </figure>
      </section>

      <section className="section" aria-labelledby="why-join">
        <div className="section-head">
          <h2 id="why-join">Why weather nerds keep coming back</h2>
          <span className="badge">Marketing + Blog flavor</span>
        </div>

        <div className="grid grid-3">
          <article className="card">
            <h3>Storm stories</h3>
            <p>
              Weekly mini-essays on unforgettable storm fronts, midnight thunder symphonies, and the oddly calming
              smell of rain on hot pavement.
            </p>
          </article>

          <article className="card">
            <h3>Trackable data</h3>
            <p>
              Interactive metrics for rainfall, lightning intensity, impacted population, and major storms in the
              United States over the last year.
            </p>
          </article>

          <article className="card">
            <h3>Shameless merch</h3>
            <p>Shirts, hats, hoodies, and lightning rods for people who clap after a dramatic thunder crack.</p>
          </article>
        </div>
      </section>

      <section className="section" aria-labelledby="storm-gallery">
        <div className="section-head">
          <h2 id="storm-gallery">Storm Gallery</h2>
          <span className="badge">Free-use generated artwork</span>
        </div>

        <div className="grid grid-3">
          {gallery.map((item) => (
            <figure key={item.src} className="card image-card">
              <Image src={item.src} alt={item.alt} width={900} height={620} />
              <figcaption>{item.caption}</figcaption>
            </figure>
          ))}
        </div>
      </section>

      <section className="section" aria-labelledby="blog-title">
        <div className="section-head">
          <h2 id="blog-title">From the Storm Journal</h2>
          <Link href="/outreach">Pitch a storm story</Link>
        </div>

        <div className="blog-list">
          {blogPosts.map((post) => (
            <article key={post.title} className="card blog-post">
              <p className="meta">
                {post.date} • {post.readTime}
              </p>
              <h3>{post.title}</h3>
              <p>{post.summary}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="section">
        <aside className="callout" aria-label="Testing note">
          <strong>Built for test coverage:</strong> this demo intentionally includes data filtering, sorting, chart
          rendering, cart manipulation, multi-step confirmations, and form validation for ongoing QA and automation
          scenarios.
        </aside>
      </section>
    </>
  );
}
