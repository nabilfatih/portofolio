import { Route } from "effect/ui";
import { ProjectId, projectPath } from "#www/src/content/work";

export const Routes = Route.union({
  Studio: Route.make("/"),
  Work: Route.make("/work"),
  Project: Route.make("/work/:project", { params: { project: ProjectId } }),
  Story: Route.make("/story"),
  Resume: Route.make("/resume"),
  Books: Route.make("/books"),
  Contact: Route.make("/contact"),
  Privacy: Route.make("/privacy"),
  NotFound: Route.make("/*"),
});

export type Page = typeof Routes.Type;

export const pages = [
  Routes.Studio.href(),
  Routes.Work.href(),
  ...ProjectId.literals.map(projectPath),
  Routes.Story.href(),
  Routes.Resume.href(),
  Routes.Books.href(),
  Routes.Contact.href(),
  Routes.Privacy.href(),
];

export const redirects = {
  "/case-studies": "/work",
  "/collaborate": "/contact",
  "/work/nakafa-growth": "/work/nakafa",
} as const;
