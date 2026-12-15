import type { TFunction } from "i18next";
import { describe, expect, it } from "vitest";

import { LandKode } from "~/types/melosysSkjemaTypes.ts";

import {
  erSammeLand,
  formaterLandListe,
  medLandILedetekst,
} from "./landListe.ts";

const landnavn: Partial<Record<LandKode, string>> = {
  [LandKode.SE]: "Sverige",
  [LandKode.DK]: "Danmark",
  [LandKode.FI]: "Finland",
};
const t = ((key: string) =>
  landnavn[key.replace("land.", "") as LandKode] ?? key) as TFunction;

describe("formaterLandListe", () => {
  it("lister opp landene med «og» før siste land", () => {
    expect(
      formaterLandListe([LandKode.SE, LandKode.DK, LandKode.FI], t, "nb"),
    ).toBe("Sverige, Danmark og Finland");
  });

  it("viser ett land uten skilletegn", () => {
    expect(formaterLandListe([LandKode.SE], t, "nb")).toBe("Sverige");
  });
});

describe("erSammeLand", () => {
  it("ser bort fra rekkefølgen", () => {
    expect(
      erSammeLand([LandKode.SE, LandKode.DK], [LandKode.DK, LandKode.SE]),
    ).toBe(true);
  });

  it("skiller på ulike land og manglende lister", () => {
    expect(erSammeLand([LandKode.SE], [LandKode.DK])).toBe(false);
    expect(erSammeLand([LandKode.SE], [LandKode.SE, LandKode.DK])).toBe(false);
    expect(erSammeLand(undefined, [LandKode.SE])).toBe(false);
  });
});

describe("medLandILedetekst", () => {
  it("setter inn landnavnet i plassholderen", () => {
    expect(
      medLandILedetekst("Har du fast arbeidssted i {land}?", LandKode.SE, t),
    ).toBe("Har du fast arbeidssted i Sverige?");
  });

  it("lar ledeteksten stå urørt uten land", () => {
    expect(medLandILedetekst("Fast arbeidssted i {land}?", undefined, t)).toBe(
      "Fast arbeidssted i {land}?",
    );
  });
});
