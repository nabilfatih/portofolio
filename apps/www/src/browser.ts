import { Effect, Layer } from "effect";
import { Router } from "effect/ui";
import { BrowserRouter, HtmlHydrate } from "effect/ui/html";
import { Portfolio } from "#www/src/app";
import { Routes } from "#www/src/routes";

const root = document.querySelector<HTMLElement>("#studio");
const state = document.querySelector("#state")?.textContent;

if (root && state) {
  HtmlHydrate.hydrate(
    Portfolio,
    Router.props(Routes),
    root,
    JSON.parse(state)
  ).pipe(
    Layer.provide(BrowserRouter.layer({ routes: Routes })),
    Layer.launch,
    Effect.runFork
  );
}
