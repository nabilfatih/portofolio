import type { Html } from "effect/ui/html";
import {
  education,
  experience,
  identity,
  milestones,
} from "#www/src/content/story";
import { Routes } from "#www/src/routes";
import type { Message } from "#www/src/state";
import { Icon } from "./icons.ts";

export function Resume(h: Html.H<Message>) {
  return h.article.class("resume").children(
    h.div.class("cv-actions").children(
      h.a
        .class("back")
        .attr("href", Routes.Story.href())
        .children(Icon(h, "back", 17), "My story"),
      h.button
        .class("go")
        .attrs({ type: "button", "data-print": "" })
        .children("Print or save PDF")
    ),
    h.h1(identity.fullName),
    h.p.class("job").children(identity.title, " · ", identity.city),
    h.div
      .class("profiles")
      .children(
        h.a.attr("href", `mailto:${identity.email}`).children(identity.email),
        " ",
        h.a.attr("href", Routes.Studio.href()).children("nabilfatih.com"),
        " ",
        h.a.attr("href", identity.github).children("github.com/nabilfatih"),
        " ",
        h.a
          .attr("href", identity.linkedin)
          .children("linkedin.com/in/nabilfatih")
      ),
    h.h2("Experience"),
    experience.map((job) =>
      h.section
        .class("entry")
        .key(job.key)
        .children(
          h.div.class("cv-period").children(job.period),
          h.div
            .class("cv-text")
            .children(
              h.h3(job.title),
              h.p.class("cv-role").children(job.caption, " · ", job.place),
              h.p(job.contribution)
            )
        )
    ),
    h.h2("Education"),
    education.map((study) =>
      h.section
        .class("entry")
        .key(study.title)
        .children(
          h.div.class("cv-period").children(study.period),
          h.div
            .class("cv-text")
            .children(
              h.h3(study.title),
              h.p.class("cv-role").children(study.course),
              h.p(study.summary)
            )
        )
    ),
    h.h2("Mathematics"),
    h.p(milestones[0].detail)
  );
}
