import Link from "next/link";
import Image from "next/image";
import StormJournalSection from "@/app/components/StormJournalSection";
import { getBlogPostSummaries } from "@/lib/blog";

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

export default async function HomePage() {
  const blogPosts = await getBlogPostSummaries();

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
          <span className="badge">AI Generated Graphics</span>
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

      <StormJournalSection posts={blogPosts} />

      <section className="section">
        <aside className="callout" aria-label="Testing note">
        Built to assess test coverage: This is a demo site for development purposes only. Any relation or resemblence to existing people, places, products, services, or any existing copyrighted material is not intentional. Please be advised some interactions may behave as expected.
        </aside>
      </section>
    </>
  );
}
