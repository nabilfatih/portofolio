import { describe, expect, it } from "@effect/vitest";
import {
  PRODUCTION_DEPLOY_STAGE,
  SITE_ZONE,
  siteExposure,
  workerName,
} from "./stage.ts";

describe("portfolio deployment", () => {
  it("retains the production domain, redirect and service name", () => {
    expect(siteExposure(PRODUCTION_DEPLOY_STAGE)).toEqual({
      domain: {
        name: SITE_ZONE,
        zoneName: SITE_ZONE,
        redirects: [`www.${SITE_ZONE}`],
      },
      workersDev: false,
    });
    expect(workerName(PRODUCTION_DEPLOY_STAGE)).toBe("nabilfatih-www");
  });
  it("never exposes a local stage on the production domain", () => {
    expect(siteExposure("dev")).toEqual({ workersDev: true });
    expect(workerName("dev")).not.toBe(workerName(PRODUCTION_DEPLOY_STAGE));
  });
});
