import { describe, expect, it } from "vitest";

import { StegKey } from "~/constants/stegKeys.ts";
import type { StegRekkefolgeItem } from "~/pages/skjema/components/Fremgangsindikator.tsx";
import { finnManglendeSteg } from "~/pages/skjema/stegDataGetters.ts";
import {
  ArbeidsstedType,
  FastEllerVekslendeArbeidssted,
  LandKode,
  Skjemadel,
  type UtsendtArbeidstakerSkjemaDto,
} from "~/types/melosysSkjemaTypes.ts";

const arbeidsstedSteg = {
  key: StegKey.ARBEIDSSTED_I_UTLANDET,
  title: "Arbeidssted i utlandet",
  route: "/skjema/$id/arbeidssted-i-utlandet",
} as StegRekkefolgeItem;

const lagSkjema = (
  utsendelseLand: LandKode[],
  arbeidsstedLand: LandKode[],
): UtsendtArbeidstakerSkjemaDto =>
  ({
    metadata: { skjemadel: Skjemadel.ARBEIDSGIVERS_DEL },
    data: {
      utsendingsperiodeOgLand: {
        utsendelseLand,
        utsendelsePeriode: { fraDato: "2026-01-01", tilDato: "2026-12-31" },
      },
      arbeidsstedIUtlandet: {
        arbeidsstedType: ArbeidsstedType.PA_LAND,
        paLand: {
          navnPaVirksomhet: "Departementet",
          arbeidssteder: arbeidsstedLand.map((land) => ({
            land,
            fastEllerVekslendeArbeidssted:
              FastEllerVekslendeArbeidssted.VEKSLENDE,
          })),
        },
      },
    },
  }) as unknown as UtsendtArbeidstakerSkjemaDto;

describe("finnManglendeSteg for arbeidssted på land", () => {
  it("regner steget som utfylt når hvert utsendelsesland har et arbeidssted", () => {
    const skjema = lagSkjema(
      [LandKode.SE, LandKode.DK],
      [LandKode.DK, LandKode.SE],
    );

    expect(finnManglendeSteg(skjema, [arbeidsstedSteg], "1")).toEqual([]);
  });

  it("regner steget som manglende når landene er endret etter at arbeidsstedet ble lagret", () => {
    const skjema = lagSkjema([LandKode.SE, LandKode.DK], [LandKode.SE]);

    expect(finnManglendeSteg(skjema, [arbeidsstedSteg], "1")).toEqual([
      {
        title: "Arbeidssted i utlandet",
        href: "/skjema/1/arbeidssted-i-utlandet",
      },
    ]);
  });
});
