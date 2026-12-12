import { Head } from "effect/ui";
import { HtmlHead } from "effect/ui/html";
import { identity } from "#www/src/content/story";
import { projects } from "#www/src/content/work";
import { art } from "#www/src/images";
import type { Page } from "#www/src/routes";
import { Routes } from "#www/src/routes";

export const origin = "https://nabilfatih.com";

export const descriptions = {
  Studio: {
    title: "Nabil Fatih | Design & Product Engineer",
    description:
      "Explore Nabil Fatih’s interactive studio. A design and product engineer from Indonesia, based in Germany, building Nakafa and drawing stories with code.",
  },
  Work: {
    title: "Selected work | Nabil Fatih",
    description:
      "Step up to Nabil’s desk for a look at Nakafa, Nenek Sukahati, Strategy Console, Aksara, Nina and BuildLedger.",
  },
  Story: {
    title: "From Sukabumi to Germany | Nabil Fatih",
    description:
      "My journey from maths competitions in Indonesia and Thailand to studying AI in Regensburg, building software in Germany and founding Nakafa.",
  },
  Books: {
    title: "On the bookshelf | Nabil Fatih",
    description:
      "A shelf of Indonesian novels, comics, mathematics and physics in Nabil Fatih’s studio.",
  },
  Contact: {
    title: "Contact Nabil Fatih",
    description:
      "Get in touch with Nabil Fatih, a design and product engineer in Nuremberg, Germany. Email, LinkedIn and GitHub.",
  },
  Privacy: {
    title: "Privacy | Nabil Fatih",
    description:
      "The studio uses no tracking cookies or advertising. Your choices stay in this tab.",
  },
  NotFound: {
    title: "Page not found | Nabil Fatih",
    description: "Find your way back to Nabil Fatih’s studio.",
  },
} as const;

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

export function metadata(route: Page): HtmlHead.Entry[] {
  const { title, description } = info(route);
  const tags: HtmlHead.Entry[] = [
    Head.title(title),
    HtmlHead.meta({ name: "description", content: description }),
    HtmlHead.meta({ name: "author", content: identity.fullName }),
  ];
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
      href: `${path === "/" ? url + "index" : url}.md`,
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
