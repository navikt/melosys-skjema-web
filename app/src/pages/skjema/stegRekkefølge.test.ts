import { describe, expect, it } from "vitest";

import { StegKey } from "~/constants/stegKeys.ts";
import {
  ARBEIDSGIVER_IKON,
  ARBEIDSTAKER_IKON,
  getStegRekkefolge as beregnStegRekkefolge,
  STEG_REKKEFOLGE,
} from "~/pages/skjema/stegRekkefølge.ts";
import {
  type FlytGrunnlag,
  getUtsendtArbeidstakerFlyt as beregnFlyt,
} from "~/pages/skjema/utsendtArbeidstakerFlyt.ts";
import {
  LandKode,
  Skjemadel,
  type UtsendtArbeidstakerSkjemaDto,
} from "~/types/melosysSkjemaTypes.ts";

const lagSkjema = (
  skjemadel: Skjemadel,
  erStatligArbeidsgiver?: boolean,
  harArbeidsforholdIAareg?: boolean,
  forhandsutfyltFraArbeidsgiver = false,
) =>
  ({
    metadata: {
      skjemadel,
      erStatligArbeidsgiver,
      harArbeidsforholdIAareg,
    },
    motpartensUtsendingsperiodeOgLand: forhandsutfyltFraArbeidsgiver
      ? {
          utsendelseLand: [LandKode.SE],
          utsendelsePeriode: { fraDato: "2026-01-01", tilDato: "2026-12-31" },
        }
      : undefined,
  }) as FlytGrunnlag & Pick<UtsendtArbeidstakerSkjemaDto, "metadata">;

const getStegRekkefolge = (
  skjema: FlytGrunnlag,
  statsansattFlytAktivert = true,
) => beregnStegRekkefolge(skjema, statsansattFlytAktivert);
const getUtsendtArbeidstakerFlyt = (
  skjema: FlytGrunnlag,
  statsansattFlytAktivert = true,
) => beregnFlyt(skjema, statsansattFlytAktivert);
const stegKeys = (skjema: FlytGrunnlag, statsansattFlytAktivert = true) =>
  getStegRekkefolge(skjema, statsansattFlytAktivert).map(({ key }) => key);

const harVirksomhetssteg = (skjema: FlytGrunnlag) =>
  stegKeys(skjema).includes(StegKey.ARBEIDSGIVERENS_VIRKSOMHET_I_NORGE);

describe("getStegRekkefolge", () => {
  it.each([
    [Skjemadel.ARBEIDSGIVERS_DEL, false],
    [Skjemadel.ARBEIDSGIVERS_DEL, true],
    [Skjemadel.ARBEIDSTAKERS_DEL, false],
    [Skjemadel.ARBEIDSTAKERS_DEL, true],
  ])(
    "viser ingen stegikoner i skjemadel %s med statlig=%s",
    (skjemadel, statlig) => {
      const steg = getStegRekkefolge(lagSkjema(skjemadel, statlig, true));

      expect(steg.every(({ icon }) => icon === undefined)).toBe(true);
    },
  );

  it("beholder rolleikonene kun på delspesifikke steg i kombinert skjema", () => {
    const steg = getStegRekkefolge(
      lagSkjema(Skjemadel.ARBEIDSGIVER_OG_ARBEIDSTAKERS_DEL, false),
    );

    expect(
      steg
        .filter(({ icon }) => icon === ARBEIDSGIVER_IKON)
        .map(({ key }) => key),
    ).toEqual([
      StegKey.ARBEIDSGIVERENS_VIRKSOMHET_I_NORGE,
      StegKey.UTENLANDSOPPDRAGET,
      StegKey.ARBEIDSSTED_I_UTLANDET,
      StegKey.ARBEIDSTAKERENS_LONN,
    ]);
    expect(
      steg
        .filter(({ icon }) => icon === ARBEIDSTAKER_IKON)
        .map(({ key }) => key),
    ).toEqual([
      StegKey.ARBEIDSSITUASJON,
      StegKey.SKATTEFORHOLD_OG_INNTEKT,
      StegKey.FAMILIEMEDLEMMER,
    ]);
    expect(steg.filter(({ icon }) => !icon).map(({ key }) => key)).toEqual([
      StegKey.UTSENDINGSPERIODE_OG_LAND,
      StegKey.TILLEGGSOPPLYSNINGER,
      StegKey.VEDLEGG,
      StegKey.OPPSUMMERING,
    ]);
  });

  it.each([
    [Skjemadel.ARBEIDSGIVERS_DEL, false, true],
    [Skjemadel.ARBEIDSGIVER_OG_ARBEIDSTAKERS_DEL, false, true],
    [Skjemadel.ARBEIDSGIVERS_DEL, true, false],
    [Skjemadel.ARBEIDSGIVER_OG_ARBEIDSTAKERS_DEL, true, false],
  ])(
    "skjemadel %s og statlig=%s gir virksomhetssteg=%s",
    (skjemadel, statlig, forventet) => {
      expect(harVirksomhetssteg(lagSkjema(skjemadel, statlig))).toBe(forventet);
    },
  );

  it.each([
    [Skjemadel.ARBEIDSGIVERS_DEL, false, true],
    [Skjemadel.ARBEIDSGIVER_OG_ARBEIDSTAKERS_DEL, false, true],
    [Skjemadel.ARBEIDSGIVERS_DEL, true, false],
    [Skjemadel.ARBEIDSGIVER_OG_ARBEIDSTAKERS_DEL, true, false],
  ])(
    "skjemadel %s og statlig=%s gir utenlandsoppdraget=%s",
    (skjemadel, statlig, forventet) => {
      expect(
        stegKeys(lagSkjema(skjemadel, statlig, true)).includes(
          StegKey.UTENLANDSOPPDRAGET,
        ),
      ).toBe(forventet);
    },
  );

  it("gir statlig arbeidsgiver periode, arbeidssted og lønn i arbeidsgivers del", () => {
    expect(stegKeys(lagSkjema(Skjemadel.ARBEIDSGIVERS_DEL, true))).toEqual([
      StegKey.UTSENDINGSPERIODE_OG_LAND,
      StegKey.ARBEIDSSTED_I_UTLANDET,
      StegKey.ARBEIDSTAKERENS_LONN,
      StegKey.TILLEGGSOPPLYSNINGER,
      StegKey.VEDLEGG,
      StegKey.OPPSUMMERING,
    ]);
  });

  it("legger arbeidssted etter arbeidssituasjon når statsansatt sender først", () => {
    expect(
      stegKeys(lagSkjema(Skjemadel.ARBEIDSTAKERS_DEL, true, true)),
    ).toEqual([
      StegKey.UTSENDINGSPERIODE_OG_LAND,
      StegKey.ARBEIDSSITUASJON,
      StegKey.ARBEIDSSTED_I_UTLANDET,
      StegKey.SKATTEFORHOLD_OG_INNTEKT,
      StegKey.FAMILIEMEDLEMMER,
      StegKey.TILLEGGSOPPLYSNINGER,
      StegKey.VEDLEGG,
      StegKey.OPPSUMMERING,
    ]);
  });

  it.each([
    ["arbeidsgiver har sendt først", true, true, true],
    ["ingen treff i AAREG", true, false, false],
    ["ikke-statlig arbeidsgiver", false, true, false],
  ])(
    "gir vanlig arbeidstakerflyt når %s",
    (_, statlig, harAareg, forhandsutfylt) => {
      expect(
        getStegRekkefolge(
          lagSkjema(
            Skjemadel.ARBEIDSTAKERS_DEL,
            statlig,
            harAareg,
            forhandsutfylt,
          ),
        ),
      ).toEqual(STEG_REKKEFOLGE[Skjemadel.ARBEIDSTAKERS_DEL]);
    },
  );

  it("endrer aldri grunnlistene", () => {
    getStegRekkefolge(lagSkjema(Skjemadel.ARBEIDSGIVERS_DEL, true));
    getStegRekkefolge(lagSkjema(Skjemadel.ARBEIDSTAKERS_DEL, true, true));

    expect(STEG_REKKEFOLGE[Skjemadel.ARBEIDSGIVERS_DEL]).toContainEqual(
      expect.objectContaining({
        key: StegKey.ARBEIDSGIVERENS_VIRKSOMHET_I_NORGE,
      }),
    );
    expect(
      STEG_REKKEFOLGE[Skjemadel.ARBEIDSTAKERS_DEL].map(({ key }) => key),
    ).not.toContain(StegKey.ARBEIDSSTED_I_UTLANDET);
  });
});

describe("getUtsendtArbeidstakerFlyt", () => {
  // MIDLERTIDIG MELOSYS-7694: gammel flyt fjernes sammen med utrullingstogglen.
  it.each(Object.values(Skjemadel))(
    "beholder gamle spørsmål i %s når statsansattflyten er av",
    (skjemadel) => {
      const skjema = lagSkjema(skjemadel, true, true);
      const harArbeidsgiverdel = skjemadel !== Skjemadel.ARBEIDSTAKERS_DEL;

      expect(getUtsendtArbeidstakerFlyt(skjema, false)).toEqual({
        utenlandsoppdragetSkalOppgis: harArbeidsgiverdel,
        arbeidsstedSkalOppgis: harArbeidsgiverdel,
        arbeidsstedForStatsansatt: false,
        arbeidstakerdelForStatsansatt: false,
        lonnOppgisISkatteforhold: false,
        flereLandTillatt: false,
        flytenErUkjent: false,
      });
      expect(stegKeys(skjema, false)).toEqual(
        STEG_REKKEFOLGE[skjemadel]
          .filter(
            ({ key }) => key !== StegKey.ARBEIDSGIVERENS_VIRKSOMHET_I_NORGE,
          )
          .map(({ key }) => key),
      );
    },
  );

  it("viser vanlig stegvelger når togglen er av selv om AAREG-treffet er ukjent", () => {
    const skjema = lagSkjema(Skjemadel.ARBEIDSTAKERS_DEL, true);

    expect(getUtsendtArbeidstakerFlyt(skjema, false).flytenErUkjent).toBe(
      false,
    );
    expect(getStegRekkefolge(skjema, false)).toEqual(
      STEG_REKKEFOLGE[Skjemadel.ARBEIDSTAKERS_DEL],
    );
  });

  it.each([
    [Skjemadel.ARBEIDSTAKERS_DEL, true, undefined, true],
    [Skjemadel.ARBEIDSGIVER_OG_ARBEIDSTAKERS_DEL, true, undefined, true],
    [Skjemadel.ARBEIDSGIVERS_DEL, true, undefined, false],
    [Skjemadel.ARBEIDSTAKERS_DEL, false, undefined, false],
    [Skjemadel.ARBEIDSTAKERS_DEL, true, false, false],
    [Skjemadel.ARBEIDSGIVER_OG_ARBEIDSTAKERS_DEL, true, true, false],
  ])(
    "skjemadel %s, statlig=%s og AAREG=%s gir ukjent flyt=%s",
    (skjemadel, statlig, harAareg, forventet) => {
      expect(
        getUtsendtArbeidstakerFlyt(lagSkjema(skjemadel, statlig, harAareg))
          .flytenErUkjent,
      ).toBe(forventet);
    },
  );

  it("tilpasser arbeidstakerdelen til statsansattflyten i kombinert skjema", () => {
    expect(
      getUtsendtArbeidstakerFlyt(
        lagSkjema(Skjemadel.ARBEIDSGIVER_OG_ARBEIDSTAKERS_DEL, true, true),
      ),
    ).toEqual({
      utenlandsoppdragetSkalOppgis: false,
      arbeidsstedSkalOppgis: true,
      arbeidsstedForStatsansatt: true,
      arbeidstakerdelForStatsansatt: true,
      lonnOppgisISkatteforhold: false,
      flereLandTillatt: true,
      flytenErUkjent: false,
    });
  });

  it("lar statsansatt som sender først oppgi arbeidssted og lønn", () => {
    expect(
      getUtsendtArbeidstakerFlyt(
        lagSkjema(Skjemadel.ARBEIDSTAKERS_DEL, true, true),
      ),
    ).toEqual({
      utenlandsoppdragetSkalOppgis: false,
      arbeidsstedSkalOppgis: true,
      arbeidsstedForStatsansatt: true,
      arbeidstakerdelForStatsansatt: true,
      lonnOppgisISkatteforhold: true,
      flereLandTillatt: true,
      flytenErUkjent: false,
    });
  });

  it.each([
    [Skjemadel.ARBEIDSGIVERS_DEL, true, true, true],
    [Skjemadel.ARBEIDSTAKERS_DEL, true, true, true],
    [Skjemadel.ARBEIDSGIVER_OG_ARBEIDSTAKERS_DEL, true, true, true],
    [Skjemadel.ARBEIDSGIVERS_DEL, false, true, false],
    [Skjemadel.ARBEIDSGIVERS_DEL, true, false, false],
  ])(
    "skjemadel %s, statlig=%s og statsansattflyt=%s gir flere land=%s",
    (skjemadel, statlig, statsansattFlyt, forventet) => {
      expect(
        getUtsendtArbeidstakerFlyt(
          lagSkjema(skjemadel, statlig),
          statsansattFlyt,
        ).flereLandTillatt,
      ).toBe(forventet);
    },
  );

  it("reduserer arbeidstakerdelen uten arbeidssted og lønn når arbeidsgiver har sendt først", () => {
    const flyt = getUtsendtArbeidstakerFlyt(
      lagSkjema(Skjemadel.ARBEIDSTAKERS_DEL, true, true, true),
    );
    expect(flyt.arbeidstakerdelForStatsansatt).toBe(true);
    expect(flyt.arbeidsstedSkalOppgis).toBe(false);
    expect(flyt.lonnOppgisISkatteforhold).toBe(false);
  });
});
