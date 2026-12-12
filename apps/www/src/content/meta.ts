import { Head } from "effect/ui";
import { HtmlHead } from "effect/ui/html";
import { identity } from "#www/src/content/story";
import { projects } from "#www/src/content/work";
import { art } from "#www/src/images";
import type { Page } from "#www/src/routes";
import { Routes } from "#www/src/routes";

import { descriptions, origin } from "./copy.ts";

export const info = (route: Page) => {
  if (route._tag !== "Project") {
    return descriptions[route._tag];
  }
  const project = projects[route.params.project];
  return {
    title: `${project.name} | Nabil Fatih`,
    description: `${project.line} ${project.craft}`,
  };
};

const person = {
  "@type": "Person",
  "@id": `${origin}/#nabil`,
  name: identity.fullName,
  alternateName: identity.name,
  url: `${origin}/`,
  jobTitle: identity.title,
  sameAs: [identity.github, identity.linkedin],
  alumniOf: { "@type": "CollegeOrUniversity", name: "OTH Regensburg" },
  worksFor: {
    "@type": "Organization",
    name: "Nakafa",
    url: "https://nakafa.com",
  },
};

export function metadata(route: Page, studioEntry: boolean): HtmlHead.Entry[] {
  const { title, description } = info(route);
  const tags: HtmlHead.Entry[] = [
    Head.title(title),
    HtmlHead.meta({ name: "description", content: description }),
    HtmlHead.meta({ name: "author", content: identity.fullName }),
  ];
  const preload = { rel: "preload", as: "image", fetchpriority: "high" };
  if (studioEntry && route._tag === "Studio") {
    for (const file of ["horizon-small.avif", "studio-small.avif"]) {
      tags.push(
        HtmlHead.link({
          ...preload,
          media: "(max-aspect-ratio: 3/4)",
          href: art(file),
          type: "image/avif",
        })
      );
    }
    tags.push(
      HtmlHead.link({
        rel: "prefetch",
        as: "image",
        href: art("memories.svg"),
      })
    );
  }
  if (route._tag !== "Studio") {
    const cork = route._tag === "Story" || route._tag === "Project";
    const textures = cork ? ["cork.webp", "paper.webp"] : ["paper.webp"];
    if (route._tag === "Story") {
      textures.push("memories.svg");
    }
    for (const texture of textures) {
      tags.push(
        HtmlHead.link({
          ...preload,
          href: art(texture),
          type: texture.endsWith(".svg") ? "image/svg+xml" : "image/webp",
        })
      );
    }
  }
  if (route._tag === "NotFound") {
    return [...tags, HtmlHead.meta({ name: "robots", content: "noindex" })];
  }
  const path = Routes.print(route);
  const url = origin + path;
  const image = new URL(art("studio.jpg"), origin).href;
  const mainEntity =
    route._tag === "Project"
      ? {
          "@type": "CreativeWork",
          name: projects[route.params.project].name,
          url,
          description,
          creator: person,
        }
      : person;
  return [
    ...tags,
    HtmlHead.link({ rel: "canonical", href: url }),
    HtmlHead.link({
      rel: "alternate",
      type: "text/markdown",
      href: `${path === "/" ? `${url}index` : url}.md`,
    }),
    HtmlHead.meta({ property: "og:url", content: url }),
    HtmlHead.meta({ property: "og:site_name", content: identity.name }),
    HtmlHead.meta({ property: "og:title", content: title }),
    HtmlHead.meta({ property: "og:description", content: description }),
    HtmlHead.meta({
      property: "og:type",
      content: route._tag === "Studio" ? "profile" : "website",
    }),
    HtmlHead.meta({ property: "og:image", content: image }),
    HtmlHead.meta({ property: "og:image:width", content: "1200" }),
    HtmlHead.meta({ property: "og:image:height", content: "630" }),
    HtmlHead.meta({
      property: "og:image:alt",
      content:
        "Nabil at his desk with his cat and the Indonesian coast in the evening light.",
    }),
    HtmlHead.meta({ name: "twitter:card", content: "summary_large_image" }),
    HtmlHead.jsonLd({
      "@context": "https://schema.org",
      "@type": route._tag === "Studio" ? "ProfilePage" : "WebPage",
      name: title,
      description,
      url,
      image,
      mainEntity,
    }),
  ];
}
