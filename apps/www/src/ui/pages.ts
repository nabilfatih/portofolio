import { Html } from "effect/ui/html";
import { books } from "#www/src/content/books";
import {
  descriptions,
  privacy,
  weatherCredit,
  weatherLicence,
  weatherSource,
} from "#www/src/content/copy";
import { identity, milestones } from "#www/src/content/story";
import { ProjectId, projectPath, projects } from "#www/src/content/work";
import { art } from "#www/src/images";
import type { Page } from "#www/src/routes";
import { Routes } from "#www/src/routes";
import type { Model } from "#www/src/state";
import { Message } from "#www/src/state";
import { Icon } from "./icons.ts";
import { Resume } from "./resume.ts";
import { BoardThread } from "./thread.ts";

export const PanelRef = Html.ref("Reading", "div");
export const BookRef = Html.ref("Book", "button");
type H = Html.H<Message>;

const Back = (h: H) =>
  h.a
    .class("back")
    .attr("href", Routes.Work.href())
    .children(Icon(h, "back", 18), "All work");

function Work(h: H) {
  return h.article.class("projects").children(
    h.h1("Selected work"),
    h.p.class("sr").children(descriptions.Work.description),
    h.div.class("projects-list").children(
      ProjectId.literals.map((id) => {
        const project = projects[id];
        return h.a
          .key(id)
          .class("project")
          .attr("href", projectPath(id))
          .children(
            h.img.attrs({
              src: art(`work-${id}.svg`),
              alt: "",
              width: "400",
              height: "245",
            }),
            h.div
              .class("project-title")
              .children(h.h2(project.name), Icon(h, "outside", 17))
          );
      })
    )
  );
}

function Project(h: H, id: ProjectId) {
  const project = projects[id];
  const ids = ProjectId.literals;
  const next = ids[(ids.indexOf(id) + 1) % ids.length] ?? ids[0];
  return h.article
    .key(id)
    .class("project-detail", "page-turn")
    .children(
      h.div.class("project-copy").children(
        h.h1(project.name),
        h.p.class("category").children(project.medium),
        h.p.class("tagline").children(project.line),
        h.p.class("craft").children(project.craft),
        h.div.class("project-switch").children(
          Back(h),
          h.a
            .class("next-project")
            .attr("href", projectPath(next))
            .children("Next project", Icon(h, "next", 16))
        ),
        h.a
          .class("go")
          .attr("href", project.href)
          .children(project.action, Icon(h, "outside", 18))
      ),
      h.div.class("print-mount").children(
        h.img.class("hero-print").attrs({
          src: art(`work-${id}.svg`),
          fetchpriority: "high",
          alt: "",
          width: "960",
          height: "588",
        })
      )
    );
}

function Pager(
  h: H,
  position: number,
  total: number,
  noun: string,
  select: (index: number) => Message
) {
  const button = (direction: -1 | 1) =>
    h.button
      .class("tool")
      .attrs({
        type: "button",
        "aria-label": `${direction === -1 ? "Previous" : "Next"} ${noun}`,
      })
      .on("click", select((position + direction + total) % total))
      .children(Icon(h, direction === -1 ? "back" : "next", 17));
  return h.div
    .class("pager")
    .children(button(-1), h.span(`${position + 1} / ${total}`), button(1));
}

function Chapter(h: H, moment: (typeof milestones)[number], selected: boolean) {
  return h.section
    .key(moment.key)
    .class("memory", selected ? "current" : "inactive")
    .children(
      h.div.class("chapter-meta").children(
        h.span.class("year").children(moment.year),
        h.a
          .class("cv-link")
          .attr("href", Routes.Resume.href())
          .children("View CV", Icon(h, "next", 15))
      ),
      h.h2(moment.title),
      h.p.class("role").children(moment.caption),
      h.p.class("location").children(Icon(h, "pin", 15), moment.place),
      h.p(moment.detail),
      "project" in moment &&
        h.a
          .class("case-link")
          .attr("href", projectPath(moment.project))
          .children("See the project", Icon(h, "outside", 16))
    );
}

function Story(h: H, index: number) {
  return h.article.class("story").children(
    h.p.class("sr").children(descriptions.Story.description),
    h.div
      .class("cork")
      .onMount(BoardThread())
      .children(
        h.svg
          .class("string")
          .attrs({
            viewBox: "0 0 300 300",
            preserveAspectRatio: "none",
            "aria-hidden": "true",
            fill: "none",
          })
          .children(
            h.path.attrs({
              d: "M50 9Q100 6 150 8Q207 11 250 9L303 12L307 89L250 109Q192 105 150 108Q106 113 50 109L-8 113L-7 196L50 209Q91 207 150 209L250 209",
              stroke: "#9f251f",
              "stroke-width": "2.2",
            }),
            h.path.attrs({ stroke: "#e84c30", "stroke-width": "1.15" })
          ),
        milestones.map((item, i) =>
          h.button
            .key(item.key)
            .class("photo")
            .attrs({
              type: "button",
              "aria-label": `${item.year}, ${item.title}`,
              "aria-pressed": i === index ? "true" : "false",
            })
            .on("click", Message.SelectedMemory({ index: i }))
            .children(
              h.svg
                .class("snapshot")
                .attrs({
                  viewBox: `${i * 200} 0 200 136`,
                  preserveAspectRatio: "xMidYMid slice",
                  "aria-hidden": "true",
                })
                .children(
                  h.image.attrs({
                    href: art("memories.svg"),
                    width: String(milestones.length * 200),
                    height: "136",
                  })
                ),
              h.span(item.year),
              h.i.class("pin")
            )
        )
      ),
    h.div.class("story-note").children(
      h.h1("My story"),
      h.div
        .class("chapter")
        .attr("aria-live", "polite")
        .attr("aria-atomic", "true")
        .children(
          milestones.map((moment, i) => Chapter(h, moment, index === i))
        ),
      Pager(h, index, milestones.length, "chapter", (i) =>
        Message.SelectedMemory({ index: i })
      )
    )
  );
}

function Library(h: H, index: number) {
  const current = books[index] ?? books[0];
  return h.article.class("library").children(
    h.h1("Bookshelf"),
    h.p.class("sr").children(descriptions.Books.description),
    h.div
      .key(current.cover)
      .class("volume", "page-turn")
      .attr("aria-live", "polite")
      .style({
        backgroundColor: current.color,
        "--letters": String(current.title.length),
      })
      .children(
        h.p(current.author),
        h.h2(current.title),
        h.img.attrs({
          src: art(`book-${current.cover}.svg`),
          width: "200",
          height: "160",
          alt: "",
        }),
        h.span(current.subject)
      ),
    h.div.class("shelf").children(
      h.ol.children(
        books.map((book, i) =>
          h.li.key(book.cover).children(
            h.button
              .ref(BookRef.at(String(i)))
              .attrs({
                type: "button",
                "aria-pressed": i === index ? "true" : "false",
              })
              .on("click", Message.SelectedBook({ index: i }))
              .children(
                h.i.style({ backgroundColor: book.color }).children(
                  h.img.attrs({
                    src: art(`book-${book.cover}.svg`),
                    width: "30",
                    height: "24",
                    alt: "",
                  })
                ),
                h.span(book.title),
                h.small(book.author)
              )
          )
        )
      ),
      Pager(h, index, books.length, "book", (i) =>
        Message.SelectedBook({ index: i })
      )
    )
  );
}

const Contact = (h: H) =>
  h.article.class("contact").children(
    h.img
      .class("stamp")
      .attrs({ src: art("apple.png"), alt: "", width: "90", height: "90" }),
    h.h1("Say hello"),
    h.p.class("sr").children(descriptions.Contact.description),
    h.p.class("sender").children(identity.fullName),
    h.p.class("location").children(Icon(h, "pin", 17), identity.city),
    h.div.class("address").children(
      h.a.attr("href", `mailto:${identity.email}`).children(identity.email),
      h.button
        .class("tool")
        .attrs({
          type: "button",
          "data-copy": identity.email,
          "aria-label": "Copy email address",
        })
        .children(Icon(h, "copy", 17), Icon(h, "check", 17))
    ),
    h.div
      .class("destinations")
      .children(
        h.a
          .attr("href", identity.github)
          .children("GitHub", Icon(h, "outside", 16)),
        h.a
          .attr("href", identity.linkedin)
          .children("LinkedIn", Icon(h, "outside", 16)),
        h.a.attr("href", Routes.Resume.href()).children("CV"),
        h.a.attr("href", Routes.Privacy.href()).children("Privacy")
      )
  );

const Privacy = (h: H) =>
  h.article.class("plain-note").children(
    h.h1("Privacy"),
    privacy.map((line) => h.p(line)),
    h.p(
      weatherCredit,
      " Data from ",
      h.a.attr("href", weatherSource).children("MET Norway"),
      " (",
      h.a.attr("href", weatherLicence).children("CC BY 4.0"),
      ")."
    ),
    h.a
      .class("go")
      .attr("href", Routes.Contact.href())
      .children(Icon(h, "back", 17), "Contact")
  );

const Missing = (h: H) =>
  h.article.class("plain-note").children(
    h.h1("Page not found"),
    h.p("There’s no room at this address."),
    h.a
      .class("go")
      .attr("href", "/")
      .children(Icon(h, "back", 17), "Back to the studio")
  );

function PageContent(h: H, route: Page, m: Model) {
  return Routes.match(route, {
    Studio: () => h.div(),
    Work: () => Work(h),
    Project: ({ params }) => Project(h, params.project),
    Story: () => Story(h, m.story),
    Resume: () => Resume(h),
    Books: () => Library(h, m.book),
    Contact: () => Contact(h),
    Privacy: () => Privacy(h),
    NotFound: () => Missing(h),
  });
}

export function Reading(h: H, m: Model) {
  const route = m.previous ?? m.route;
  if (route._tag === "Studio") {
    return false;
  }
  const closing = m.previous !== null;
  return h.div
    .key("reading")
    .ref(PanelRef)
    .class("reading", closing ? "leaving" : "", m.entering ? "entering" : "")
    .attr("inert", closing ? "" : undefined)
    .children(
      h.a
        .class("veil")
        .attrs({ href: "/", "aria-label": "Back to studio", tabindex: "-1" }),
      h.div
        .class("page", `page-${route._tag}`)
        .id("page")
        .attr("tabindex", "-1")
        .children(
          h.a
            .class("close-page", "tool")
            .attrs({
              href: "/",
              "aria-label": "Close and return to the studio",
            })
            .children(Icon(h, "close", 21)),
          PageContent(h, route, m)
        )
    );
}
