import { books } from "#www/src/content/books";
import {
  descriptions,
  origin,
  privacy,
  weatherCredit,
  weatherLicence,
  weatherSource,
} from "#www/src/content/copy";
import {
  education,
  experience,
  identity,
  milestones,
} from "#www/src/content/story";
import { ProjectId, projectPath, projects } from "#www/src/content/work";
import { pages, Routes, redirects } from "#www/src/routes";
import { prepaintHash } from "./prepaint.ts";

interface PageText {
  readonly body: string;
  readonly path: string;
  readonly summary: string;
  readonly title: string;
}

const markdownPath = (path: string) =>
  path === "/" ? "/index.md" : `${path}.md`;
const link = (text: string, path: string) =>
  `[${text}](${origin}${markdownPath(path)})`;
const listing = (page: PageText) =>
  `- ${link(page.title, page.path)}. ${page.summary}`;
const links = `[Email](mailto:${identity.email}) · [GitHub](${identity.github}) · [LinkedIn](${identity.linkedin})`;

const portfolio = ProjectId.literals.map((id) => {
  const project = projects[id];
  return {
    path: projectPath(id),
    title: project.name,
    summary: project.line,
    body: [
      project.medium,
      project.craft,
      `[${project.action}](${project.href})`,
      link("All work", Routes.Work.href()),
    ].join("\n\n"),
  };
});

function chapter(title: string, details: readonly string[]) {
  return [`## ${title}`, ...details].join("\n\n");
}

function profile() {
  return [
    `${identity.title} · ${identity.city}`,
    `[${identity.email}](mailto:${identity.email}) [nabilfatih.com](${origin}/) [github.com/nabilfatih](${identity.github}) [linkedin.com/in/nabilfatih](${identity.linkedin})`,
    chapter(
      "Experience",
      experience.map(
        (job) =>
          `**${job.title}** · ${job.period}\n\n${job.caption} · ${job.place}\n\n${job.contribution}`
      )
    ),
    chapter(
      "Education",
      education.map(
        (study) =>
          `**${study.title}** · ${study.period}\n\n${study.course}. ${study.summary}`
      )
    ),
    chapter("Mathematics", [milestones[0].detail]),
  ].join("\n\n");
}

const chapters = milestones.map((moment) =>
  chapter(`${moment.year} · ${moment.title}`, [
    `${moment.caption} · ${moment.place}`,
    moment.detail,
    ...("project" in moment
      ? [link(projects[moment.project].name, projectPath(moment.project))]
      : []),
  ])
);

export const sections: readonly PageText[] = [
  {
    path: Routes.Studio.href(),
    title: identity.fullName,
    summary: descriptions.Studio.description,
    body: [
      `${identity.title} · ${identity.city}`,
      "I grew up in Indonesia and moved to Germany in 2020. I founded Nakafa and build tools for learning, from interactive maths to tutoring software.",
      chapter("Inside the studio", [
        link("Selected work", Routes.Work.href()),
        link("My story", Routes.Story.href()),
        link("Printable CV", Routes.Resume.href()),
        link("Bookshelf", Routes.Books.href()),
        link("Contact", Routes.Contact.href()),
      ]),
      links,
    ].join("\n\n"),
  },
  {
    path: Routes.Work.href(),
    title: "Selected work",
    summary: descriptions.Work.description,
    body: portfolio.map(listing).join("\n"),
  },
  {
    path: Routes.Story.href(),
    title: "From Sukabumi to Germany",
    summary: descriptions.Story.description,
    body: chapters.join("\n\n"),
  },
  {
    path: Routes.Resume.href(),
    title: `CV of ${identity.fullName}`,
    summary: descriptions.Resume.description,
    body: profile(),
  },
  {
    path: Routes.Books.href(),
    title: "Bookshelf",
    summary: descriptions.Books.description,
    body: books
      .map((book) => `- *${book.title}* by ${book.author} · ${book.subject}`)
      .join("\n"),
  },
  {
    path: Routes.Contact.href(),
    title: "Contact Nabil Fatih",
    summary: descriptions.Contact.description,
    body: [
      `${identity.fullName} · ${identity.city}`,
      links,
      link("Printable CV", Routes.Resume.href()),
    ].join("\n\n"),
  },
  {
    path: Routes.Privacy.href(),
    title: "Privacy",
    summary: descriptions.Privacy.description,
    body: [
      ...privacy,
      `${weatherCredit} Data from [MET Norway](${weatherSource}) ([CC BY 4.0](${weatherLicence})).`,
    ].join("\n\n"),
  },
];

const catalogue = [...sections, ...portfolio];
const entry = (page: PageText) =>
  `# ${page.title}\n\n> [Index](${origin}/llms.txt) · [Web page](${origin}${page.path})\n\n${page.summary}\n\n${page.body}`;

function headers() {
  const directive =
    'Link: </llms.txt>; rel="alternate"; type="text/markdown"\n  X-Llms-Txt: /llms.txt';
  const content = pages.map(
    (path) => `${path}\n  Vary: Accept\n  ${directive}`
  );
  return [
    `/*
  Content-Security-Policy: default-src 'self'; script-src 'self' 'sha256-${prepaintHash}'; script-src-attr 'none'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self'; connect-src 'self'; object-src 'none'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'
  Cross-Origin-Opener-Policy: same-origin
  Cross-Origin-Resource-Policy: same-origin
  Permissions-Policy: camera=(), geolocation=(), microphone=(), payment=()
  Referrer-Policy: strict-origin-when-cross-origin
  Strict-Transport-Security: max-age=31536000
  X-Content-Type-Options: nosniff
  X-Frame-Options: DENY

/assets/*
  Cache-Control: public, max-age=31536000, immutable`,
    ...content,
    `/*.md\n  Content-Type: text/markdown; charset=utf-8\n  Vary: Accept\n  ${directive}`,
    `/llms.txt\n  ${directive}`,
    `/llms-full.txt\n  ${directive}`,
  ].join("\n\n");
}

function moves() {
  return Object.entries(redirects)
    .flatMap(([from, to]) => [
      `${from} ${to} 301`,
      `${from}/ ${to} 301`,
      `${markdownPath(from)} ${markdownPath(to)} 301`,
    ])
    .join("\n");
}

function sitemap() {
  const entries = pages.map(
    (path) => `  <url><loc>${origin}${path}</loc></url>`
  );
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...entries,
    "</urlset>",
  ].join("\n");
}

export function documents() {
  const result = new Map<string, string>();
  for (const page of catalogue) {
    result.set(markdownPath(page.path).slice(1), entry(page));
  }
  result.set(
    "llms.txt",
    [
      `# ${identity.fullName}`,
      `> ${identity.title} in ${identity.city}. ${descriptions.Work.description}`,
      chapter("Portfolio", [sections.map(listing).join("\n")]),
      chapter("Projects", [portfolio.map(listing).join("\n")]),
      chapter("Complete context", [
        `- [Full portfolio](${origin}/llms-full.txt). All public pages in a single document.`,
      ]),
    ].join("\n\n")
  );
  result.set("llms-full.txt", catalogue.map(entry).join("\n\n***\n\n"));
  result.set("sitemap.xml", sitemap());
  result.set(
    "robots.txt",
    `User-agent: *\nAllow: /\n\nSitemap: ${origin}/sitemap.xml`
  );
  result.set("_headers", headers());
  result.set("_redirects", moves());
  return result;
}
