import { describe, expect, it } from "vitest";

import { SKJEMA_DEFINISJONER_A1 } from "~/constants/skjemaDefinisjonA1.ts";
import { StegKey } from "~/constants/stegKeys.ts";
import { STEG_REKKEFOLGE } from "~/pages/skjema/stegRekkefølge.ts";
import {
  ARBEIDSGIVER_OG_ARBEIDSTAKERS_DEL,
  ARBEIDSGIVERS_DEL,
  ARBEIDSTAKERS_DEL,
} from "~/pages/skjema/types.ts";
import {
  ArbeidsstedType,
  FastEllerVekslendeArbeidssted,
  LandKode,
  type SkjemaDefinisjonDto,
  Skjemadel,
  type UtsendtArbeidstakerArbeidsgiverOgArbeidstakerSkjemaDataDto,
  type UtsendtArbeidstakerArbeidsgiversSkjemaDataDto,
  type UtsendtArbeidstakerArbeidstakersSkjemaDataDto,
} from "~/types/melosysSkjemaTypes.ts";

import { resolveSeksjoner, VirksomhetTypeKey } from "./dataMapping.ts";

const utsendingsperiodeOgLand = {
  utsendelseLand: [LandKode.SE],
  utsendelsePeriode: { fraDato: "2026-01-01", tilDato: "2026-12-31" },
};

const arbeidstakersDelDto: UtsendtArbeidstakerArbeidstakersSkjemaDataDto = {
  type: ARBEIDSTAKERS_DEL,
  utsendingsperiodeOgLand,
  arbeidssituasjon: {
    harVaertEllerSkalVaereILonnetArbeidFoerUtsending: true,
    skalJobbeForFlereVirksomheter: false,
  },
  skatteforholdOgInntekt: {
    erSkattepliktigTilNorgeIHeleutsendingsperioden: true,
    mottarPengestotteFraAnnetEosLandEllerSveits: false,
  },
  familiemedlemmer: { skalHaMedFamiliemedlemmer: false },
  tilleggsopplysninger: { harFlereOpplysningerTilSoknaden: false },
  vedlegg: { harAnnenDokumentasjon: false },
};

const arbeidsgiversDelDto: UtsendtArbeidstakerArbeidsgiversSkjemaDataDto = {
  type: ARBEIDSGIVERS_DEL,
  utsendingsperiodeOgLand,
  arbeidsgiverensVirksomhetINorge: {
    erArbeidsgiverenOffentligVirksomhet: true,
  },
  utenlandsoppdraget: {
    arbeidsgiverHarOppdragILandet: true,
    arbeidstakerBleAnsattForUtenlandsoppdraget: false,
    arbeidstakerForblirAnsattIHelePerioden: true,
    arbeidstakerErstatterAnnenPerson: false,
  },
  arbeidsstedIUtlandet: {
    arbeidsstedType: ArbeidsstedType.PA_LAND,
    paLand: {
      navnPaVirksomhet: "Test AS",
      arbeidssteder: [
        {
          land: LandKode.SE,
          fastEllerVekslendeArbeidssted: FastEllerVekslendeArbeidssted.FAST,
          fastArbeidssted: {
            vegadresse: "Testveien",
            nummer: "1",
            postkode: "1234",
            bySted: "Stockholm",
          },
        },
      ],
      erHjemmekontor: false,
    },
  },
  arbeidstakerensLonn: {
    arbeidsgiverBetalerAllLonnOgNaturaytelserIUtsendingsperioden: true,
  },
  tilleggsopplysninger: { harFlereOpplysningerTilSoknaden: false },
  vedlegg: { harAnnenDokumentasjon: false },
};

const kombinertDto: UtsendtArbeidstakerArbeidsgiverOgArbeidstakerSkjemaDataDto =
  {
    type: ARBEIDSGIVER_OG_ARBEIDSTAKERS_DEL,
    utsendingsperiodeOgLand,
    tilleggsopplysninger: { harFlereOpplysningerTilSoknaden: false },
    vedlegg: { harAnnenDokumentasjon: false },
    arbeidsgiversData: {
      arbeidsgiverensVirksomhetINorge:
        arbeidsgiversDelDto.arbeidsgiverensVirksomhetINorge,
      utenlandsoppdraget: arbeidsgiversDelDto.utenlandsoppdraget,
      arbeidsstedIUtlandet: arbeidsgiversDelDto.arbeidsstedIUtlandet,
      arbeidstakerensLonn: arbeidsgiversDelDto.arbeidstakerensLonn,
    },
    arbeidstakersData: {
      arbeidssituasjon: arbeidstakersDelDto.arbeidssituasjon,
      skatteforholdOgInntekt: arbeidstakersDelDto.skatteforholdOgInntekt,
      familiemedlemmer: arbeidstakersDelDto.familiemedlemmer,
    },
  };

// Kjøres per språk: strukturen i generert definisjon skal matche TS-enumene for nb, nn og en
describe.each(["nb", "nn", "en"] as const)("resolveSeksjoner (%s)", (sprak) => {
  const definisjon = SKJEMA_DEFINISJONER_A1[
    sprak
  ] as unknown as SkjemaDefinisjonDto;

  it("arbeidstakers del inneholder alle forventede seksjoner med utsendingsperiodeOgLand øverst", () => {
    const seksjoner = resolveSeksjoner(arbeidstakersDelDto, definisjon);
    expect(seksjoner.map((s) => s.seksjonNavn)).toEqual([
      "utsendingsperiodeOgLand",
      "arbeidssituasjon",
      "skatteforholdOgInntekt",
      "familiemedlemmer",
      "tilleggsopplysningerArbeidstaker",
    ]);
  });

  it("arbeidsgivers del inneholder alle forventede seksjoner med utsendingsperiodeOgLand øverst", () => {
    const seksjoner = resolveSeksjoner(arbeidsgiversDelDto, definisjon);
    expect(seksjoner.map((s) => s.seksjonNavn)).toEqual([
      "utsendingsperiodeOgLand",
      "arbeidsgiverensVirksomhetINorge",
      "utenlandsoppdragetArbeidsgiver",
      "arbeidsstedIUtlandet",
      "arbeidsstedPaLand",
      "arbeidstakerensLonn",
      "tilleggsopplysningerArbeidsgiver",
    ]);
  });

  it("legger utsendelseslandet på fast arbeidssted i oppsummeringen", () => {
    const seksjoner = resolveSeksjoner(arbeidsgiversDelDto, definisjon);
    const arbeidsstedPaLand = seksjoner.find(
      (s) => s.seksjonNavn === "arbeidsstedPaLand",
    );

    expect(arbeidsstedPaLand?.data["land.SE"]).toBe(LandKode.SE);
  });

  it("legger ikke land på vekslende arbeidssted i oppsummeringen", () => {
    const dto: UtsendtArbeidstakerArbeidsgiversSkjemaDataDto = {
      ...arbeidsgiversDelDto,
      arbeidsstedIUtlandet: {
        arbeidsstedType: ArbeidsstedType.PA_LAND,
        paLand: {
          navnPaVirksomhet: "Test AS",
          arbeidssteder: [
            {
              land: LandKode.SE,
              fastEllerVekslendeArbeidssted:
                FastEllerVekslendeArbeidssted.VEKSLENDE,
              fastArbeidssted: {
                vegadresse: "Testveien",
                nummer: "1",
                postkode: "1234",
                bySted: "Stockholm",
              },
            },
          ],
          erHjemmekontor: false,
        },
      },
    };

    const seksjoner = resolveSeksjoner(dto, definisjon);
    const arbeidsstedPaLand = seksjoner.find(
      (s) => s.seksjonNavn === "arbeidsstedPaLand",
    );

    expect(arbeidsstedPaLand?.data["land.SE"]).toBeUndefined();
    expect(arbeidsstedPaLand?.data["vegadresse.SE"]).toBeUndefined();
    expect(arbeidsstedPaLand?.data["nummer.SE"]).toBeUndefined();
    expect(arbeidsstedPaLand?.data["postkode.SE"]).toBeUndefined();
    expect(arbeidsstedPaLand?.data["bySted.SE"]).toBeUndefined();
  });

  it("viser ett arbeidssted per utsendelsesland i landenes rekkefølge", () => {
    const dto: UtsendtArbeidstakerArbeidsgiversSkjemaDataDto = {
      ...arbeidsgiversDelDto,
      utsendingsperiodeOgLand: {
        ...utsendingsperiodeOgLand,
        utsendelseLand: [LandKode.DK, LandKode.SE],
      },
      arbeidsstedIUtlandet: {
        arbeidsstedType: ArbeidsstedType.PA_LAND,
        paLand: {
          navnPaVirksomhet: "Departementet",
          arbeidssteder: [
            {
              land: LandKode.SE,
              fastEllerVekslendeArbeidssted:
                FastEllerVekslendeArbeidssted.VEKSLENDE,
            },
            {
              land: LandKode.DK,
              fastEllerVekslendeArbeidssted: FastEllerVekslendeArbeidssted.FAST,
              fastArbeidssted: {
                vegadresse: "Strøget",
                nummer: "2",
                postkode: "1100",
                bySted: "København",
              },
            },
          ],
        },
      },
    };

    const arbeidsstedPaLand = resolveSeksjoner(dto, definisjon).find(
      (s) => s.seksjonNavn === "arbeidsstedPaLand",
    );

    expect(Object.keys(arbeidsstedPaLand?.seksjon.felter ?? {})).toEqual([
      "navnPaVirksomhet",
      "fastEllerVekslendeArbeidssted.DK",
      "vegadresse.DK",
      "nummer.DK",
      "postkode.DK",
      "bySted.DK",
      "land.DK",
      "fastEllerVekslendeArbeidssted.SE",
      "vegadresse.SE",
      "nummer.SE",
      "postkode.SE",
      "bySted.SE",
      "land.SE",
      "erHjemmekontor",
    ]);
    expect(
      arbeidsstedPaLand?.feltLand?.["fastEllerVekslendeArbeidssted.SE"],
    ).toBe(LandKode.SE);
    expect(arbeidsstedPaLand?.data["vegadresse.DK"]).toBe("Strøget");
    expect(arbeidsstedPaLand?.data["land.DK"]).toBe(LandKode.DK);
    expect(arbeidsstedPaLand?.data["vegadresse.SE"]).toBeUndefined();
    expect(arbeidsstedPaLand?.data["fastEllerVekslendeArbeidssted.SE"]).toBe(
      FastEllerVekslendeArbeidssted.VEKSLENDE,
    );
  });

  it("arbeidsgivers del for statlig arbeidsgiver skjuler arbeidsstedIUtlandet når hjemmekontor ikke er oppgitt", () => {
    const dto: UtsendtArbeidstakerArbeidsgiversSkjemaDataDto = {
      ...arbeidsgiversDelDto,
      arbeidsstedIUtlandet: {
        arbeidsstedType: ArbeidsstedType.PA_LAND,
        paLand: {
          navnPaVirksomhet: "Departementet",
          arbeidssteder: [
            {
              land: LandKode.SE,
              fastEllerVekslendeArbeidssted: FastEllerVekslendeArbeidssted.FAST,
              fastArbeidssted: {
                vegadresse: "Testveien",
                nummer: "1",
                postkode: "1234",
                bySted: "Stockholm",
              },
            },
          ],
        },
      },
    };

    const seksjoner = resolveSeksjoner(dto, definisjon);
    expect(seksjoner.map((s) => s.seksjonNavn)).not.toContain(
      "arbeidsstedIUtlandet",
    );
    expect(seksjoner.map((s) => s.seksjonNavn)).toContain("arbeidsstedPaLand");
  });

  it("arbeidstakers del for statsansatt viser arbeidssted og lønn fra skatteforholdet", () => {
    const dto: UtsendtArbeidstakerArbeidstakersSkjemaDataDto = {
      ...arbeidstakersDelDto,
      arbeidssituasjon: { skalJobbeForFlereVirksomheter: false },
      arbeidsstedIUtlandet: {
        arbeidsstedType: ArbeidsstedType.PA_LAND,
        paLand: {
          navnPaVirksomhet: "Ambassaden",
          arbeidssteder: [
            {
              land: LandKode.SE,
              fastEllerVekslendeArbeidssted: FastEllerVekslendeArbeidssted.FAST,
              fastArbeidssted: {
                vegadresse: "Testveien",
                nummer: "1",
                postkode: "1234",
                bySted: "Stockholm",
              },
            },
          ],
        },
      },
      skatteforholdOgInntekt: {
        erSkattepliktigTilNorgeIHeleutsendingsperioden: true,
        mottarPengestotteFraAnnetEosLandEllerSveits: false,
        arbeidsgiverBetalerAllLonnOgNaturaytelserIUtsendingsperioden: false,
        virksomheterSomUtbetalerLonnOgNaturalytelser: {
          norskeVirksomheter: [{ organisasjonsnummer: "987654321" }],
        },
      },
    };

    const seksjoner = resolveSeksjoner(dto, definisjon);
    const arbeidssted = seksjoner.find(
      (s) => s.seksjonNavn === "arbeidsstedPaLandArbeidstaker",
    );
    const skatteforhold = seksjoner.find(
      (s) => s.seksjonNavn === "skatteforholdOgInntekt",
    );

    expect(seksjoner.map((s) => s.seksjonNavn)).toEqual([
      "utsendingsperiodeOgLand",
      "arbeidssituasjon",
      "arbeidsstedPaLandArbeidstaker",
      "skatteforholdOgInntekt",
      "familiemedlemmer",
      "tilleggsopplysningerArbeidstaker",
    ]);
    expect(arbeidssted?.stegKey).toBe(StegKey.ARBEIDSSTED_I_UTLANDET);
    expect(arbeidssted?.data["land.SE"]).toBe(LandKode.SE);
    expect(
      skatteforhold?.data.virksomheterSomUtbetalerLonnOgNaturalytelser,
    ).toEqual([
      { __type: VirksomhetTypeKey.NORSK, organisasjonsnummer: "987654321" },
    ]);
  });

  it("kombinert flyt har utsendingsperiodeOgLand øverst og ingen duplikater", () => {
    const seksjoner = resolveSeksjoner(kombinertDto, definisjon);
    const navn = seksjoner.map((s) => s.seksjonNavn);

    expect(navn[0]).toBe("utsendingsperiodeOgLand");
    expect(new Set(navn).size).toBe(navn.length);
    expect(navn).not.toContain("tilleggsopplysningerArbeidsgiver");
    expect(
      navn.filter((navn) => navn === "tilleggsopplysningerArbeidstaker"),
    ).toHaveLength(1);
    expect(navn.at(-1)).toBe("tilleggsopplysningerArbeidstaker");
  });

  it("legger utsendelseslandet på fast arbeidssted i oppsummeringen for kombinert flyt", () => {
    const seksjoner = resolveSeksjoner(kombinertDto, definisjon);
    const arbeidsstedPaLand = seksjoner.find(
      (s) => s.seksjonNavn === "arbeidsstedPaLand",
    );

    expect(arbeidsstedPaLand?.data["land.SE"]).toBe(LandKode.SE);
  });

  it("kan skjule delt utsendingsperiodeOgLand uten å miste land på fast arbeidssted", () => {
    const seksjoner = resolveSeksjoner(arbeidsgiversDelDto, definisjon, {
      skjulUtsendingsperiodeOgLand: true,
    });
    const navn = seksjoner.map((s) => s.seksjonNavn);
    const arbeidsstedPaLand = seksjoner.find(
      (s) => s.seksjonNavn === "arbeidsstedPaLand",
    );

    expect(navn).not.toContain("utsendingsperiodeOgLand");
    expect(arbeidsstedPaLand?.data["land.SE"]).toBe(LandKode.SE);
  });

  // Dekningstest: fanger nye steg som blir lagt til uten oppdatering av dataMapping.
  // Hvis noen legger til et nytt content-steg i STEG_REKKEFOLGE med en tilhørende
  // seksjonsdefinisjon, må det også få minst én entry i resolveSeksjoner-output.
  describe("hvert content-steg har minst én seksjon i oppsummeringen", () => {
    const META_STEG = new Set<string>([StegKey.VEDLEGG, StegKey.OPPSUMMERING]);

    const cases: Array<{
      navn: string;
      skjemadel: Skjemadel;
      dto:
        | UtsendtArbeidstakerArbeidstakersSkjemaDataDto
        | UtsendtArbeidstakerArbeidsgiversSkjemaDataDto
        | UtsendtArbeidstakerArbeidsgiverOgArbeidstakerSkjemaDataDto;
    }> = [
      {
        navn: "arbeidstakers del",
        skjemadel: Skjemadel.ARBEIDSTAKERS_DEL,
        dto: arbeidstakersDelDto,
      },
      {
        navn: "arbeidsgivers del",
        skjemadel: Skjemadel.ARBEIDSGIVERS_DEL,
        dto: arbeidsgiversDelDto,
      },
      {
        navn: "kombinert",
        skjemadel: Skjemadel.ARBEIDSGIVER_OG_ARBEIDSTAKERS_DEL,
        dto: kombinertDto,
      },
    ];

    it.each(cases)("$navn dekker alle content-steg", ({ skjemadel, dto }) => {
      const stegRekkefolge = STEG_REKKEFOLGE[skjemadel];
      const contentSteg = stegRekkefolge
        .map((s) => s.key)
        .filter((key) => !META_STEG.has(key));

      const seksjoner = resolveSeksjoner(dto, definisjon);
      const dekkede = new Set(seksjoner.map((s) => s.stegKey));

      const manglende = contentSteg.filter((key) => !dekkede.has(key));
      expect(
        manglende,
        `Steg uten seksjon i oppsummeringen: ${manglende.join(", ")}`,
      ).toEqual([]);
    });
  });

  describe("flatning av virksomhetslister", () => {
    const utenlandskVirksomhet = {
      navn: "Foreign Co",
      organisasjonsnummer: "ABC123",
      vegnavnOgHusnummer: "Main Street 1",
      bygning: "Building A",
      postkode: "12345",
      byStedsnavn: "Stockholm",
      region: "Stockholm County",
      land: LandKode.SE,
      tilhorerSammeKonsern: false,
    };

    it("merker norske og utenlandske virksomheter med __type og inkluderer adressefelter for utenlandske", () => {
      const dto: UtsendtArbeidstakerArbeidsgiversSkjemaDataDto = {
        ...arbeidsgiversDelDto,
        arbeidstakerensLonn: {
          arbeidsgiverBetalerAllLonnOgNaturaytelserIUtsendingsperioden: false,
          virksomheterSomUtbetalerLonnOgNaturalytelser: {
            norskeVirksomheter: [{ organisasjonsnummer: "987654321" }],
            utenlandskeVirksomheter: [utenlandskVirksomhet],
          },
        },
      };

      const lønnSeksjon = resolveSeksjoner(dto, definisjon).find(
        (s) => s.seksjonNavn === "arbeidstakerensLonn",
      );
      const virksomheter = lønnSeksjon?.data
        .virksomheterSomUtbetalerLonnOgNaturalytelser as Array<
        Record<string, unknown>
      >;

      expect(virksomheter).toHaveLength(2);
      expect(virksomheter[0]).toEqual({
        __type: VirksomhetTypeKey.NORSK,
        organisasjonsnummer: "987654321",
      });
      expect(virksomheter[1]).toMatchObject({
        __type: VirksomhetTypeKey.UTENLANDSK,
        navn: "Foreign Co",
        vegnavnOgHusnummer: "Main Street 1",
        bygning: "Building A",
        postkode: "12345",
        byStedsnavn: "Stockholm",
        region: "Stockholm County",
        land: LandKode.SE,
        tilhorerSammeKonsern: false,
      });
    });

    it("viser utenlandsk orgnr under organisasjonsnummer for definisjoner uten eget felt for det", () => {
      const lonnSeksjonDefinisjon = definisjon.seksjoner.arbeidstakerensLonn;
      const listeFelt = lonnSeksjonDefinisjon?.felter
        .virksomheterSomUtbetalerLonnOgNaturalytelser as {
        elementDefinisjon: Record<string, unknown>;
      };
      const eldreElementDefinisjon = { ...listeFelt.elementDefinisjon };
      delete eldreElementDefinisjon.organisasjonsnummerEllerRegistreringsnummer;
      const eldreDefinisjon = {
        ...definisjon,
        seksjoner: {
          ...definisjon.seksjoner,
          arbeidstakerensLonn: {
            ...lonnSeksjonDefinisjon,
            felter: {
              ...lonnSeksjonDefinisjon?.felter,
              virksomheterSomUtbetalerLonnOgNaturalytelser: {
                ...listeFelt,
                elementDefinisjon: eldreElementDefinisjon,
              },
            },
          },
        },
      } as unknown as SkjemaDefinisjonDto;
      const dto: UtsendtArbeidstakerArbeidsgiversSkjemaDataDto = {
        ...arbeidsgiversDelDto,
        arbeidstakerensLonn: {
          arbeidsgiverBetalerAllLonnOgNaturaytelserIUtsendingsperioden: false,
          virksomheterSomUtbetalerLonnOgNaturalytelser: {
            norskeVirksomheter: [{ organisasjonsnummer: "987654321" }],
            utenlandskeVirksomheter: [utenlandskVirksomhet],
          },
        },
      };

      const hentVirksomheter = (d: SkjemaDefinisjonDto) =>
        resolveSeksjoner(dto, d).find(
          (s) => s.seksjonNavn === "arbeidstakerensLonn",
        )?.data.virksomheterSomUtbetalerLonnOgNaturalytelser as Array<
          Record<string, unknown>
        >;

      expect(hentVirksomheter(definisjon)[1]).toMatchObject({
        organisasjonsnummerEllerRegistreringsnummer: "ABC123",
      });
      expect(hentVirksomheter(definisjon)[1]).not.toHaveProperty(
        "organisasjonsnummer",
      );
      expect(hentVirksomheter(eldreDefinisjon)[0]).toEqual({
        __type: VirksomhetTypeKey.NORSK,
        organisasjonsnummer: "987654321",
      });
      expect(hentVirksomheter(eldreDefinisjon)[1]).toMatchObject({
        __type: VirksomhetTypeKey.UTENLANDSK,
        organisasjonsnummer: "ABC123",
      });
      expect(hentVirksomheter(eldreDefinisjon)[1]).not.toHaveProperty(
        "organisasjonsnummerEllerRegistreringsnummer",
      );
    });

    it("itemTypeLabels i definisjonen har samme nøkler som VirksomhetTypeKey", () => {
      const liste =
        definisjon.seksjoner.arbeidstakerensLonn?.felter
          .virksomheterSomUtbetalerLonnOgNaturalytelser;
      const labels = (liste as { itemTypeLabels?: Record<string, string> })
        ?.itemTypeLabels;

      expect(labels).toBeDefined();
      expect(
        Object.keys(labels ?? {}).toSorted((a, b) => a.localeCompare(b)),
      ).toEqual(
        [VirksomhetTypeKey.NORSK, VirksomhetTypeKey.UTENLANDSK].toSorted(
          (a, b) => a.localeCompare(b),
        ),
      );
    });
  });
});
