import "server-only";

import fs from "node:fs/promises";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { cache } from "react";
import { evaluate } from "@mdx-js/mdx";
import matter from "gray-matter";
import * as runtime from "react/jsx-runtime";

const BLOG_DIRECTORY = path.join(process.cwd(), "blog");
const BLOG_FILE_PATTERN = /\.mdx?$/i;
const ISO_DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const dateFormatter = new Intl.DateTimeFormat("en-US", {
  month: "long",
  day: "numeric",
  year: "numeric",
  timeZone: "UTC"
});

const toSlug = (fileName) => fileName.replace(BLOG_FILE_PATTERN, "");

const assertString = (value, fieldName, slug) => {
  if (typeof value !== "string" || !value.trim()) {
    throw new Error(`Post "${slug}" is missing required "${fieldName}" frontmatter.`);
  }

  return value.trim();
};

const parseIsoDate = (value, slug) => {
  if (typeof value !== "string" || !ISO_DATE_PATTERN.test(value)) {
    throw new Error(`Post "${slug}" has invalid "date" frontmatter. Expected YYYY-MM-DD.`);
  }

  const [year, month, day] = value.split("-").map(Number);
  const timestamp = Date.UTC(year, month - 1, day);
  const parsed = new Date(timestamp);

  if (
    parsed.getUTCFullYear() !== year ||
    parsed.getUTCMonth() + 1 !== month ||
    parsed.getUTCDate() !== day
  ) {
    throw new Error(`Post "${slug}" has a non-existent calendar date (${value}).`);
  }

  return timestamp;
};

const readAllPosts = cache(async () => {
  const directoryEntries = await fs.readdir(BLOG_DIRECTORY, { withFileTypes: true });
  const fileNames = directoryEntries
    .filter((entry) => entry.isFile() && BLOG_FILE_PATTERN.test(entry.name))
    .map((entry) => entry.name);

  const posts = await Promise.all(
    fileNames.map(async (fileName) => {
      const slug = toSlug(fileName);
      const filePath = path.join(BLOG_DIRECTORY, fileName);
      const rawFile = await fs.readFile(filePath, "utf8");
      const { data, content } = matter(rawFile);

      const title = assertString(data.title, "title", slug);
      const summary = assertString(data.summary, "summary", slug);
      const readTime = assertString(data.readTime, "readTime", slug);
      const publishedAt = parseIsoDate(data.date, slug);

      return {
        slug,
        title,
        summary,
        readTime,
        date: dateFormatter.format(new Date(publishedAt)),
        publishedAt,
        content: content.trim(),
        filePath
      };
    })
  );

  return posts.sort((a, b) => b.publishedAt - a.publishedAt);
});

export async function getBlogPostSummaries() {
  const posts = await readAllPosts();

  return posts.map(({ slug, title, summary, readTime, date }) => ({
    slug,
    title,
    summary,
    readTime,
    date
  }));
}

export async function getAllBlogPosts() {
  return readAllPosts();
}

export async function getBlogPostBySlug(slug) {
  const posts = await readAllPosts();
  return posts.find((post) => post.slug === slug) || null;
}

export async function getBlogPostSlugs() {
  const posts = await readAllPosts();
  return posts.map((post) => post.slug);
}

export const compileBlogPostComponent = cache(async (slug) => {
  const post = await getBlogPostBySlug(slug);
  if (!post) {
    return null;
  }

  const evaluatedModule = await evaluate(post.content, {
    ...runtime,
    baseUrl: pathToFileURL(post.filePath)
  });

  return evaluatedModule.default;
});
