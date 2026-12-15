import {
  ArbeidsgiverensVirksomhetINorgeDto,
  ArbeidssituasjonDto,
  ArbeidsstedIUtlandetDto,
  ArbeidsstedType,
  ArbeidstakerensLonnDto,
  FamiliemedlemmerDto,
  FastEllerVekslendeArbeidssted,
  LandKode,
  PaLandDto,
  SkatteforholdOgInntektDto,
  TilleggsopplysningerDto,
  UtenlandsoppdragetDto,
  type UtsendtArbeidstakerSkjemaDto,
} from "~/types/melosysSkjemaTypes";

import {
  mockFetchSkjema,
  setupApiMocksForArbeidsgiver,
  setupApiMocksForArbeidstaker,
  setupApiMocksForKombinert,
} from "../../fixtures/api-mocks";
import { test } from "../../fixtures/test";
import {
  formFieldValues,
  testArbeidsgiverSkjema,
  testArbeidstakerSkjema,
  testKombinertSkjema,
  testOrganization,
  testStatsansattSkjema,
  testUserInfo,
} from "../../fixtures/test-data";
import { OppsummeringStegPage } from "../../pages/skjema/oppsummering-steg.page";
import { translations } from "../../utils/translations";

test.describe("Oppsummering", () => {
  test.describe("Arbeidstaker", () => {
    const utsendingsperiodeOgLandData = {
      utsendelseLand: [formFieldValues.utsendelseLand.value],
      utsendelsePeriode: formFieldValues.periode,
    };

    const arbeidssituasjonData: ArbeidssituasjonDto = {
      harVaertEllerSkalVaereILonnetArbeidFoerUtsending: true,
      skalJobbeForFlereVirksomheter: false,
    };

    const familiemedlemmerData: FamiliemedlemmerDto = {
      skalHaMedFamiliemedlemmer: false,
    };

    const skatteforholdOgInntektData: SkatteforholdOgInntektDto = {
      erSkattepliktigTilNorgeIHeleutsendingsperioden: true,
      mottarPengestotteFraAnnetEosLandEllerSveits: false,
    };

    const tilleggsopplysningerData: TilleggsopplysningerDto = {
      harFlereOpplysningerTilSoknaden: false,
    };

    test.beforeEach(async ({ page }) => {
      await setupApiMocksForArbeidstaker(
        page,
        testArbeidstakerSkjema,
        testUserInfo,
      );
    });

    test("viser alle utfylte data fra tidligere steg og sender inn", async ({
      page,
    }) => {
      await mockFetchSkjema(page, {
        ...testArbeidstakerSkjema,
        data: {
          type: "UTSENDT_ARBEIDSTAKER_ARBEIDSTAKERS_DEL",
          arbeidssituasjon: arbeidssituasjonData,
          utsendingsperiodeOgLand: utsendingsperiodeOgLandData,
          familiemedlemmer: familiemedlemmerData,
          skatteforholdOgInntekt: skatteforholdOgInntektData,
          tilleggsopplysninger: tilleggsopplysningerData,
          vedlegg: { harAnnenDokumentasjon: false },
        } as UtsendtArbeidstakerSkjemaDto["data"],
      });

      const oppsummeringPage = new OppsummeringStegPage(
        page,
        testArbeidstakerSkjema,
      );

      await oppsummeringPage.goto();
      await oppsummeringPage.assertIsVisible();

      await oppsummeringPage.assertArbeidstakerOgArbeidsgiverInfo();
      await oppsummeringPage.assertArbeidssituasjonData(arbeidssituasjonData);
      await oppsummeringPage.assertUtsendingsperiodeOgLandData(
        utsendingsperiodeOgLandData,
      );
      await oppsummeringPage.assertSkatteforholdOgInntektData(
        skatteforholdOgInntektData,
      );
      await oppsummeringPage.assertFamiliemedlemmerData(familiemedlemmerData);
      await oppsummeringPage.assertTilleggsopplysningerData(
        tilleggsopplysningerData,
      );

      await oppsummeringPage.sendInnAndExpectPost();
      await oppsummeringPage.assertNavigatedToKvittering();
    });
  });

  test.describe("Arbeidsgiver", () => {
    const arbeidsgiverensVirksomhetINorgeData: ArbeidsgiverensVirksomhetINorgeDto =
      {
        erArbeidsgiverenOffentligVirksomhet: false,
        erArbeidsgiverenBemanningsEllerVikarbyraa: true,
        antallAdministrativtAnsatte: 3,
        antallUtsendteArbeidstakere: 2,
        andelAnsatteRekruttertINorge: 80,
        andelOmsetningINorge: 60,
        andelOppdragUtfortINorge: 0,
        andelOppdragskontrakterInngattINorge: 100,
      };

    const utenlandsoppdragetData: UtenlandsoppdragetDto = {
      arbeidsgiverHarOppdragILandet: true,
      arbeidstakerBleAnsattForUtenlandsoppdraget: false,
      arbeidstakerForblirAnsattIHelePerioden: true,
      arbeidstakerErstatterAnnenPerson: false,
    };

    const arbeidsstedIUtlandetData: ArbeidsstedIUtlandetDto = {
      arbeidsstedType: ArbeidsstedType.PA_LAND,
      paLand: {
        navnPaVirksomhet: "Test Virksomhet AS",
        arbeidssteder: [
          {
            land: LandKode.SE,
            fastEllerVekslendeArbeidssted: FastEllerVekslendeArbeidssted.FAST,
            fastArbeidssted: {
              vegadresse: "Storgata",
              nummer: "1",
              postkode: "0123",
              bySted: "Stockholm",
            },
          },
        ],
        erHjemmekontor: false,
      },
    };

    const arbeidstakerensLonnData: ArbeidstakerensLonnDto = {
      arbeidsgiverBetalerAllLonnOgNaturaytelserIUtsendingsperioden: true,
    };

    const utsendingsperiodeOgLandData = {
      utsendelseLand: [formFieldValues.utsendelseLand.value],
      utsendelsePeriode: formFieldValues.periode,
    };

    const tilleggsopplysningerData: TilleggsopplysningerDto = {
      harFlereOpplysningerTilSoknaden: false,
    };

    test.beforeEach(async ({ page }) => {
      await setupApiMocksForArbeidsgiver(
        page,
        testArbeidsgiverSkjema,
        [testOrganization],
        testUserInfo,
      );
    });

    test("viser alle utfylte data fra tidligere steg og sender inn", async ({
      page,
    }) => {
      await mockFetchSkjema(page, {
        ...testArbeidsgiverSkjema,
        data: {
          type: "UTSENDT_ARBEIDSTAKER_ARBEIDSGIVERS_DEL",
          arbeidsgiverensVirksomhetINorge: arbeidsgiverensVirksomhetINorgeData,
          utenlandsoppdraget: utenlandsoppdragetData,
          arbeidsstedIUtlandet: arbeidsstedIUtlandetData,
          arbeidstakerensLonn: arbeidstakerensLonnData,
          utsendingsperiodeOgLand: utsendingsperiodeOgLandData,
          tilleggsopplysninger: tilleggsopplysningerData,
          vedlegg: { harAnnenDokumentasjon: false },
        } as UtsendtArbeidstakerSkjemaDto["data"],
      });

      const oppsummeringStegPage = new OppsummeringStegPage(
        page,
        testArbeidsgiverSkjema,
      );

      await oppsummeringStegPage.goto();
      await oppsummeringStegPage.assertIsVisible();

      await oppsummeringStegPage.assertArbeidsgiverensVirksomhetINorgeData(
        arbeidsgiverensVirksomhetINorgeData,
      );
      await oppsummeringStegPage.assertUtenlandsoppdragetData(
        utenlandsoppdragetData,
      );
      await oppsummeringStegPage.assertArbeidsstedIUtlandetData(
        arbeidsstedIUtlandetData,
      );
      await oppsummeringStegPage.assertArbeidstakerensLonnData(
        arbeidstakerensLonnData,
      );
      await oppsummeringStegPage.assertTilleggsopplysningerData(
        tilleggsopplysningerData,
      );

      await oppsummeringStegPage.sendInnAndExpectPost();
      await oppsummeringStegPage.assertNavigatedToKvittering();
    });

    test("viser feillenke og sender ikke inn når et steg mangler utfylling", async ({
      page,
    }) => {
      await mockFetchSkjema(page, {
        ...testArbeidsgiverSkjema,
        data: {
          type: "UTSENDT_ARBEIDSTAKER_ARBEIDSGIVERS_DEL",
          utenlandsoppdraget: utenlandsoppdragetData,
          arbeidsstedIUtlandet: arbeidsstedIUtlandetData,
          arbeidstakerensLonn: arbeidstakerensLonnData,
          tilleggsopplysninger: tilleggsopplysningerData,
        } as UtsendtArbeidstakerSkjemaDto["data"],
      });

      const oppsummeringStegPage = new OppsummeringStegPage(
        page,
        testArbeidsgiverSkjema,
      );

      await oppsummeringStegPage.goto();
      await oppsummeringStegPage.assertIsVisible();

      await oppsummeringStegPage.sendInnAndExpectNoPost();
      await oppsummeringStegPage.assertManglendeStegVises([
        {
          navn: translations.arbeidsgiverensVirksomhetINorgeSteg.tittel,
          href: `/skjema/${testArbeidsgiverSkjema.id}/arbeidsgiverens-virksomhet-i-norge`,
        },
        {
          navn: translations.vedleggSteg.tittel,
          href: `/skjema/${testArbeidsgiverSkjema.id}/vedlegg`,
        },
      ]);
    });
  });

  test.describe("Kombinert (arbeidsgiver og arbeidstakers del)", () => {
    const arbeidsgiversData = {
      arbeidsgiverensVirksomhetINorge: {
        erArbeidsgiverenOffentligVirksomhet: false,
        erArbeidsgiverenBemanningsEllerVikarbyraa: false,
        opprettholderArbeidsgiverenVanligDrift: true,
      } as ArbeidsgiverensVirksomhetINorgeDto,
      utenlandsoppdraget: {
        arbeidsgiverHarOppdragILandet: true,
        arbeidstakerBleAnsattForUtenlandsoppdraget: false,
        arbeidstakerForblirAnsattIHelePerioden: true,
        arbeidstakerErstatterAnnenPerson: false,
      } as UtenlandsoppdragetDto,
      arbeidsstedIUtlandet: {
        arbeidsstedType: ArbeidsstedType.PA_LAND,
        paLand: {
          navnPaVirksomhet: "Test Virksomhet AS",
          arbeidssteder: [
            {
              land: LandKode.SE,
              fastEllerVekslendeArbeidssted: FastEllerVekslendeArbeidssted.FAST,
              fastArbeidssted: {
                vegadresse: "Storgata",
                nummer: "1",
                postkode: "0123",
                bySted: "Stockholm",
              },
            },
          ],
          erHjemmekontor: false,
        },
      } as ArbeidsstedIUtlandetDto,
      arbeidstakerensLonn: {
        arbeidsgiverBetalerAllLonnOgNaturaytelserIUtsendingsperioden: true,
      } as ArbeidstakerensLonnDto,
    };

    const arbeidstakersData = {
      arbeidssituasjon: {
        harVaertEllerSkalVaereILonnetArbeidFoerUtsending: true,
        skalJobbeForFlereVirksomheter: false,
      } as ArbeidssituasjonDto,
      skatteforholdOgInntekt: {
        erSkattepliktigTilNorgeIHeleutsendingsperioden: true,
        mottarPengestotteFraAnnetEosLandEllerSveits: false,
      } as SkatteforholdOgInntektDto,
      familiemedlemmer: {
        skalHaMedFamiliemedlemmer: false,
      } as FamiliemedlemmerDto,
    };

    const utsendingsperiodeOgLandData = {
      utsendelseLand: [formFieldValues.utsendelseLand.value],
      utsendelsePeriode: formFieldValues.periode,
    };

    const tilleggsopplysningerData: TilleggsopplysningerDto = {
      harFlereOpplysningerTilSoknaden: false,
    };

    test.beforeEach(async ({ page }) => {
      await setupApiMocksForKombinert(
        page,
        testKombinertSkjema,
        [testOrganization],
        testUserInfo,
      );
    });

    test("viser alle utfylte data fra begge deler og sender inn", async ({
      page,
    }) => {
      await mockFetchSkjema(page, {
        ...testKombinertSkjema,
        data: {
          type: "UTSENDT_ARBEIDSTAKER_ARBEIDSGIVER_OG_ARBEIDSTAKERS_DEL",
          arbeidsgiversData,
          arbeidstakersData,
          utsendingsperiodeOgLand: utsendingsperiodeOgLandData,
          tilleggsopplysninger: tilleggsopplysningerData,
          vedlegg: { harAnnenDokumentasjon: false },
        } as UtsendtArbeidstakerSkjemaDto["data"],
      });

      const oppsummeringStegPage = new OppsummeringStegPage(
        page,
        testKombinertSkjema,
      );

      await oppsummeringStegPage.goto();
      await oppsummeringStegPage.assertIsVisible();

      // Verify arbeidsgiver data is shown
      await oppsummeringStegPage.assertArbeidsgiverensVirksomhetINorgeData(
        arbeidsgiversData.arbeidsgiverensVirksomhetINorge,
      );
      await oppsummeringStegPage.assertUtenlandsoppdragetData(
        arbeidsgiversData.utenlandsoppdraget,
      );
      await oppsummeringStegPage.assertArbeidstakerensLonnData(
        arbeidsgiversData.arbeidstakerensLonn,
      );

      // Verify tilleggsopplysninger
      await oppsummeringStegPage.assertTilleggsopplysningerData(
        tilleggsopplysningerData,
      );

      await oppsummeringStegPage.sendInnAndExpectPost();
      await oppsummeringStegPage.assertNavigatedToKvittering();
    });
  });

  test.describe("Arbeidstaker - statsansatt", () => {
    const arbeidssituasjonData: ArbeidssituasjonDto = {
      skalJobbeForFlereVirksomheter: false,
    };

    const paLandData: PaLandDto = {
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
    };

    const arbeidsstedIUtlandetData: ArbeidsstedIUtlandetDto = {
      arbeidsstedType: ArbeidsstedType.PA_LAND,
      paLand: paLandData,
    };

    const skatteforholdOgInntektData: SkatteforholdOgInntektDto = {
      erSkattepliktigTilNorgeIHeleutsendingsperioden: true,
      mottarPengestotteFraAnnetEosLandEllerSveits: false,
      arbeidsgiverBetalerAllLonnOgNaturaytelserIUtsendingsperioden: false,
      virksomheterSomUtbetalerLonnOgNaturalytelser: {
        norskeVirksomheter: [{ organisasjonsnummer: "987654321" }],
      },
    };

    const familiemedlemmerData: FamiliemedlemmerDto = {
      skalHaMedFamiliemedlemmer: false,
    };

    const tilleggsopplysningerData: TilleggsopplysningerDto = {
      harFlereOpplysningerTilSoknaden: false,
    };

    test.beforeEach(async ({ page }) => {
      await setupApiMocksForArbeidstaker(
        page,
        testStatsansattSkjema,
        testUserInfo,
      );
    });

    test("viser alle utfylte data fra tidligere steg og sender inn", async ({
      page,
    }) => {
      await mockFetchSkjema(page, {
        ...testStatsansattSkjema,
        data: {
          ...testStatsansattSkjema.data,
          arbeidssituasjon: arbeidssituasjonData,
          arbeidsstedIUtlandet: arbeidsstedIUtlandetData,
          skatteforholdOgInntekt: skatteforholdOgInntektData,
          familiemedlemmer: familiemedlemmerData,
          tilleggsopplysninger: tilleggsopplysningerData,
          vedlegg: { harAnnenDokumentasjon: false },
        } as UtsendtArbeidstakerSkjemaDto["data"],
      });

      const oppsummeringPage = new OppsummeringStegPage(
        page,
        testStatsansattSkjema,
      );

      await oppsummeringPage.goto();
      await oppsummeringPage.assertIsVisible();

      await oppsummeringPage.assertArbeidssituasjonData(arbeidssituasjonData);
      await oppsummeringPage.assertArbeidsstedPaLandArbeidstakerData(
        paLandData,
      );
      await oppsummeringPage.assertEndreSvarLenkerHarHref([
        `/skjema/${testStatsansattSkjema.id}/arbeidssted-i-utlandet`,
      ]);
      await oppsummeringPage.assertSkatteforholdOgInntektData(
        skatteforholdOgInntektData,
      );
      await oppsummeringPage.assertFamiliemedlemmerData(familiemedlemmerData);
      await oppsummeringPage.assertTilleggsopplysningerData(
        tilleggsopplysningerData,
      );

      await oppsummeringPage.sendInnAndExpectPost();
      await oppsummeringPage.assertNavigatedToKvittering();
    });
  });
});
