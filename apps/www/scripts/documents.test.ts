import { describe, expect, it } from "@effect/vitest";
import { books } from "#www/src/content/books";
import { origin } from "#www/src/content/copy";
import { experience, identity, milestones } from "#www/src/content/story";
import { ProjectId, projectPath, projects } from "#www/src/content/work";
import { pages, redirects } from "#www/src/routes";
import { documents } from "./documents.ts";
import { prepaintHash } from "./prepaint.ts";

const output = documents();

describe("static discovery", () => {
  it("keeps every page, alternate, sitemap and bot route in sync", () => {
    expect(new Set(pages).size).toBe(pages.length);
    for (const path of pages) {
      const name = path === "/" ? "index" : path.slice(1);
      const md = `${name}.md`;
      expect(output.get(md)).toContain("/llms.txt");
      expect(output.get("llms.txt")).toContain(`${origin}/${md}`);
      expect(output.get("sitemap.xml")).toContain(
        `<loc>${origin}${path}</loc>`
      );
      expect(output.get("_headers")).toContain(`${path}\n  Vary: Accept`);
    }
    expect(output.get("robots.txt")).toContain(`${origin}/sitemap.xml`);
    expect(output.get("sitemap.xml")).not.toContain("404");
  });
  it("keeps the previous public links reachable in both formats", () => {
    for (const [from, to] of Object.entries(redirects)) {
      expect(pages).toContain(to);
      expect(output.get("_redirects")).toContain(`${from} ${to} 301`);
      expect(output.get("_redirects")).toContain(`${from}.md ${to}.md 301`);
    }
  });
  it("presents the public profile with a single contact address", () => {
    const combined = output.get("llms-full.txt") ?? "";
    const emails = combined.match(/[\w.+-]+@[\w.-]+\.\w+/gu);
    expect([...new Set(emails)]).toEqual([identity.email]);
    expect(combined).not.toContain("/Users/");
    for (const moment of milestones) {
      expect(output.get("story.md")).toContain(moment.detail);
    }
    for (const job of experience) {
      expect(output.get("resume.md")).toContain(job.period);
    }
    for (const volume of books) {
      expect(output.get("books.md")).toContain(volume.title);
    }
    for (const id of ProjectId.literals) {
      expect(output.get(`${projectPath(id).slice(1)}.md`)).toContain(
        projects[id].href
      );
    }
  });
  it("limits immutable caching to fingerprinted assets", () => {
    const headers = output.get("_headers") ?? "";
    expect(headers).toContain(
      "/assets/*\n  Cache-Control: public, max-age=31536000, immutable"
    );
    expect(headers).toContain(`script-src 'self' 'sha256-${prepaintHash}';`);
    expect(headers).toContain("script-src-attr 'none';");
    expect(headers).toContain("microphone=()");
  });
});
