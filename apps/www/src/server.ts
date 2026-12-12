import { document } from "virtual:effect/ui/document";
import { layerHttp } from "effect/ui/html/HtmlServerHttp";
import { Portfolio } from "#www/src/app";
import { pages, Routes } from "#www/src/routes";

export default layerHttp(Portfolio, { routes: Routes, document });
export const prerender = [...pages, "/404"];
