import assert from "node:assert/strict";
import { readdir, readFile } from "node:fs/promises";
import { join } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

const projectRoot = fileURLToPath(new URL("..", import.meta.url));
const readSource = (path) => readFile(join(projectRoot, path), "utf8");

test("the document language, skip link, and footer use matching native semantics", async () => {
  const [layout, footer, styles] = await Promise.all([
    readSource("app/layout.jsx"),
    readSource("app/components/SiteFooter.jsx"),
    readSource("app/globals.css")
  ]);

  assert.match(layout, /<html lang="en"/);

  const skipTarget = layout.match(/className="skip-link" href="([^"]+)"/)?.[1];
  const mainId = layout.match(/<main id="([^"]+)"/)?.[1];
  assert.equal(skipTarget, `#${mainId}`);

  assert.match(footer, /<footer className="site-footer">/);
  assert.doesNotMatch(footer, /fontSize:\s*['"]10px['"]/);
  assert.match(styles, /\.site-footer a\s*\{[^}]*min-height:\s*24px;[^}]*min-width:\s*24px;/s);
});

test("blog titles and headings form a logical hierarchy without generic duplicate links", async () => {
  const [blogIndex, blogPost, journalSection, confirmation, mdxNames] = await Promise.all([
    readSource("app/blog/page.jsx"),
    readSource("app/blog/[slug]/page.jsx"),
    readSource("app/components/StormJournalSection.jsx"),
    readSource("app/outreach-confirmation/OutreachConfirmationClient.jsx"),
    readdir(join(projectRoot, "blog"))
  ]);

  assert.match(blogIndex, /title:\s*"Storm Journal \| ILoveThunderStorms"/);
  assert.match(blogIndex, /<h3>\s*<Link href=\{`\/blog\/\$\{slug\}`\}>\{title\}<\/Link>\s*<\/h3>/s);
  assert.match(blogIndex, /h2:\s*\(props\)\s*=>\s*<h4 \{\.\.\.props\} \/>/);
  assert.match(blogIndex, /<Content components=\{archiveMdxComponents\} \/>/);
  assert.doesNotMatch(blogIndex, /<h5>|Open single post/);
  assert.doesNotMatch(journalSection, /Read post/);
  assert.match(blogPost, /<p className="meta">Filed under: Storm Journal<\/p>/);
  assert.match(confirmation, /<h2>What happens next<\/h2>/);

  for (const name of mdxNames.filter((file) => file.endsWith(".mdx"))) {
    const post = await readSource(`blog/${name}`);
    assert.doesNotMatch(post, /^###\s/m, `${name} must not skip from the page h1 to h3`);
    assert.match(post, /^##\s/m, `${name} must begin content sections at h2`);
  }
});

test("images, links, form fields, and the theme toggle have meaningful accessible names", async () => {
  const [home, shop, outreach, header] = await Promise.all([
    readSource("app/page.jsx"),
    readSource("app/shop/ShopClient.jsx"),
    readSource("app/outreach/OutreachForm.jsx"),
    readSource("app/components/SiteHeader.jsx")
  ]);

  assert.match(home, /alt:\s*"Multiple lightning bolts over Toronto's skyline in heavy rain\."/);
  assert.match(home, />\s*Explore storm stats\s*<\/Link>/);
  assert.match(home, />\s*Shop storm gear\s*<\/Link>/);
  assert.match(shop, /<label htmlFor=\{`quantity-input-\$\{product\.id\}`\}>Quantity<\/label>/);
  assert.match(outreach, /<label htmlFor="email">Email address<\/label>\s*<input\s+id="email"/s);
  assert.match(header, /aria-pressed=\{theme === "dark"\}/);
  assert.match(header, /<span>Toggle theme<\/span>/);
  assert.doesNotMatch(header, /<span aria-hidden="true">Toggle theme<\/span>/);
});

test("light-theme contrast and visible focus meet the approved CSS contracts", async () => {
  const styles = await readSource("app/globals.css");

  assert.match(styles, /--accent-warm:\s*#9b5f00;/);
  assert.doesNotMatch(styles, /focus-visible[\s\S]{0,240}outline:\s*none;/);
  assert.match(styles, /outline:\s*3px solid var\(--accent\);/);
  assert.match(styles, /outline-offset:\s*3px;/);
});

test("the table wrapper does not add a redundant region or non-interactive focus stop", async () => {
  const dashboard = await readSource("app/stats/StatsDashboard.jsx");

  assert.match(dashboard, /<section className="section" aria-labelledby="table-title">/);
  assert.match(dashboard, /<div className="table-wrap">/);
  assert.doesNotMatch(dashboard, /<div className="table-wrap"[^>]*(?:tabIndex|role|aria-labelledby)=/);
});
