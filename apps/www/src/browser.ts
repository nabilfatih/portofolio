import { Effect, Layer } from "effect";
import { Router } from "effect/ui";
import { BrowserRouter, HtmlHydrate } from "effect/ui/html";
import { Portfolio } from "#www/src/app";
import { Routes } from "#www/src/routes";

const root = document.getElementById("studio");
const state = document.getElementById("state")?.textContent;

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
