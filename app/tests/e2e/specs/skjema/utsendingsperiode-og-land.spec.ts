import { STATSANSATT_FLYT } from "~/featuretoggle/toggleNavn";
import {
  LandKode,
  UtsendingsperiodeOgLandDto,
} from "~/types/melosysSkjemaTypes";

import {
  mockAaregSjekk,
  mockFeatureToggles,
  setupApiMocksForArbeidsgiver,
  setupApiMocksForArbeidstaker,
} from "../../fixtures/api-mocks";
import { expect, test } from "../../fixtures/test";
import {
  formFieldValues,
  testArbeidsgiverSkjema,
  testArbeidstakerMedStatligArbeidsgiverSkjema,
  testArbeidstakerSkjema,
  testArbeidstakerSkjemaFraMotpartCta,
  testArbeidstakerSkjemaMedAvvikFraMotpart,
  testOrganization,
  testStatsansattSkjema,
  testUserInfo,
} from "../../fixtures/test-data";
import { UtsendingsperiodeOgLandStegPage } from "../../pages/skjema/utsendingsperiode-og-land-steg.page";
import { translations } from "../../utils/translations";

test.describe("Utsendingsperiode og land", () => {
  test.beforeEach(async ({ page }) => {
    await setupApiMocksForArbeidstaker(
      page,
      testArbeidstakerSkjema,
      testUserInfo,
    );
  });

  test("skjema startet via motpart-CTA viser infoboks med motpartens verdier og prefilte felter", async ({
    page,
  }) => {
    await setupApiMocksForArbeidstaker(
      page,
      testArbeidstakerSkjemaFraMotpartCta,
      testUserInfo,
    );

    const stegPage = new UtsendingsperiodeOgLandStegPage(
      page,
      testArbeidstakerSkjemaFraMotpartCta,
    );
    await stegPage.goto();
    await stegPage.assertIsVisible();
    await stegPage.assertPreutfyltInfoboksVisible(
      "Sverige",
      "01.02.2026",
      "31.08.2026",
    );
    await stegPage.assertLesevisningVisible("Sverige");

    await stegPage.clickEndreLandEllerPeriode();
    await stegPage.assertLandValgt("SE");
    await stegPage.assertFraDatoValue("01.02.2026");
  });

  test("Neste i lesevisning sender motpartens verdier uendret", async ({
    page,
  }) => {
    await setupApiMocksForArbeidstaker(
      page,
      testArbeidstakerSkjemaFraMotpartCta,
      testUserInfo,
    );

    const stegPage = new UtsendingsperiodeOgLandStegPage(
      page,
      testArbeidstakerSkjemaFraMotpartCta,
    );
    await stegPage.goto();
    await stegPage.assertIsVisible();
    await stegPage.assertLesevisningVisible("Sverige");

    await stegPage.lagreOgFortsettAndExpectPayload({
      utsendelseLand: [LandKode.SE],
      utsendelsePeriode: { fraDato: "2026-02-01", tilDato: "2026-08-31" },
    });
    await stegPage.assertNavigatedToNextStep();
  });

  test("viser live avviks-info under landfeltet når bruker endrer land", async ({
    page,
  }) => {
    await setupApiMocksForArbeidstaker(
      page,
      testArbeidstakerSkjemaFraMotpartCta,
      testUserInfo,
    );

    const stegPage = new UtsendingsperiodeOgLandStegPage(
      page,
      testArbeidstakerSkjemaFraMotpartCta,
    );
    await stegPage.goto();
    await stegPage.assertIsVisible();
    await stegPage.clickEndreLandEllerPeriode();

    await stegPage.velgLand({ label: "Tyskland", value: LandKode.DE });
    await stegPage.assertArbeidsgiverOppgaLandVisible("Sverige");
  });

  test("viser avviks-info når lagrede verdier avviker fra motpartens", async ({
    page,
  }) => {
    await setupApiMocksForArbeidstaker(
      page,
      testArbeidstakerSkjemaMedAvvikFraMotpart,
      testUserInfo,
    );

    const stegPage = new UtsendingsperiodeOgLandStegPage(
      page,
      testArbeidstakerSkjemaMedAvvikFraMotpart,
    );
    await stegPage.goto();
    await stegPage.assertIsVisible();
    await stegPage.assertArbeidsgiverOppgaLandVisible("Sverige");
    await stegPage.assertArbeidsgiverOppgaPeriodeVisible(
      "01.02.2026",
      "31.08.2026",
    );
    await stegPage.assertLandValgt("DE");
  });

  test("vanlig skjema viser ikke preutfylt-infoboks", async ({ page }) => {
    const stegPage = new UtsendingsperiodeOgLandStegPage(
      page,
      testArbeidstakerSkjema,
    );
    await stegPage.goto();
    await stegPage.assertIsVisible();
    await stegPage.assertPreutfyltInfoboksNotVisible();
  });

  test("happy case - fyller ut land og periode og gjør forventet POST request", async ({
    page,
  }) => {
    const utsendingsperiodeOgLandStegPage = new UtsendingsperiodeOgLandStegPage(
      page,
      testArbeidstakerSkjema,
    );

    await utsendingsperiodeOgLandStegPage.goto();
    await utsendingsperiodeOgLandStegPage.assertIsVisible();

    await utsendingsperiodeOgLandStegPage.velgLand(
      formFieldValues.utsendelseLand,
    );

    await utsendingsperiodeOgLandStegPage.fillFraDato(
      formFieldValues.periodeFra,
    );
    await utsendingsperiodeOgLandStegPage.fillTilDato(
      formFieldValues.periodeTil,
    );

    const expectedPayload: UtsendingsperiodeOgLandDto = {
      utsendelseLand: [formFieldValues.utsendelseLand.value],
      utsendelsePeriode: formFieldValues.periode,
    };

    await utsendingsperiodeOgLandStegPage.lagreOgFortsettAndExpectPayload(
      expectedPayload,
    );

    await utsendingsperiodeOgLandStegPage.assertNavigatedToNextStep();
  });

  test("statlig arbeidsgiver kan velge flere land", async ({ page }) => {
    const statligSkjema = {
      ...testArbeidsgiverSkjema,
      metadata: {
        ...testArbeidsgiverSkjema.metadata,
        erStatligArbeidsgiver: true,
      },
    };
    await setupApiMocksForArbeidsgiver(
      page,
      statligSkjema,
      [testOrganization],
      testUserInfo,
    );
    const stegPage = new UtsendingsperiodeOgLandStegPage(page, statligSkjema);

    await stegPage.goto();
    await stegPage.assertIsVisible();
    await stegPage.assertKanVelgeFlereLand();
    await stegPage.velgFlereLand([
      translations.land.SE,
      translations.land.DK,
      translations.land.FI,
    ]);
    await stegPage.fillFraDato(formFieldValues.periodeFra);
    await stegPage.fillTilDato(formFieldValues.periodeTil);

    await stegPage.lagreOgFortsettAndExpectPayload({
      utsendelseLand: [LandKode.SE, LandKode.DK, LandKode.FI],
      utsendelsePeriode: formFieldValues.periode,
    });
  });

  test("arbeidsgiver som ikke er statlig kan bare velge ett land", async ({
    page,
  }) => {
    await setupApiMocksForArbeidsgiver(
      page,
      testArbeidsgiverSkjema,
      [testOrganization],
      testUserInfo,
    );
    const stegPage = new UtsendingsperiodeOgLandStegPage(
      page,
      testArbeidsgiverSkjema,
    );

    await stegPage.goto();
    await stegPage.assertIsVisible();
    await stegPage.assertKanIkkeVelgeFlereLand();
  });

  test("årsvelgeren for fra-dato glir med ±5 år og stopper fem år frem i tid", async ({
    page,
  }) => {
    const stegPage = new UtsendingsperiodeOgLandStegPage(
      page,
      testArbeidstakerSkjema,
    );
    const idag = new Date();
    const iar = idag.getFullYear();

    await stegPage.goto();
    await stegPage.assertIsVisible();

    await stegPage.apneFraDatoKalender();
    await stegPage.assertArsvelgerViserAr(iar - 5, iar + 5);

    await stegPage.velgArIKalender(iar + 5);
    await stegPage.assertArsvelgerViserAr(iar, iar + 5);

    await stegPage.velgArIKalender(iar);
    await stegPage.assertArsvelgerViserAr(iar - 5, iar + 5);

    await stegPage.velgArIKalender(iar - 5);
    await stegPage.assertArsvelgerViserAr(iar - 10, iar);

    await stegPage.velgArIKalender(iar - 10);
    await stegPage.assertArsvelgerViserAr(iar - 15, iar - 5);

    await stegPage.velgDagIKalender(15);
    const maned = String(idag.getMonth() + 1).padStart(2, "0");
    await stegPage.assertFraDatoValue(`15.${maned}.${iar - 10}`);
  });

  test("årsvelgeren for til-dato glir videre enn fem år frem i tid", async ({
    page,
  }) => {
    const stegPage = new UtsendingsperiodeOgLandStegPage(
      page,
      testArbeidstakerSkjema,
    );
    const iar = new Date().getFullYear();

    await stegPage.goto();
    await stegPage.assertIsVisible();

    await stegPage.apneTilDatoKalender();
    await stegPage.assertArsvelgerViserAr(iar - 5, iar + 5);

    await stegPage.velgArIKalender(iar + 5);
    await stegPage.assertArsvelgerViserAr(iar, iar + 10);
  });

  test("viser AAREG-varsel når arbeidsforholdet ikke finnes for hele perioden", async ({
    page,
  }) => {
    await setupApiMocksForArbeidstaker(
      page,
      testStatsansattSkjema,
      testUserInfo,
    );
    await mockAaregSjekk(page, testStatsansattSkjema.id, false);

    const stegPage = new UtsendingsperiodeOgLandStegPage(
      page,
      testStatsansattSkjema,
    );
    await stegPage.goto();
    await stegPage.assertIsVisible();
    await stegPage.assertAaregVarselIsVisible();
  });

  test("headeren viser valgt underenhet, ikke juridisk enhet", async ({
    page,
  }) => {
    const skjemaForUnderenhet = {
      ...testArbeidsgiverSkjema,
      orgnr: "987654321",
    };
    await setupApiMocksForArbeidsgiver(
      page,
      skjemaForUnderenhet,
      [testOrganization],
      testUserInfo,
    );

    const stegPage = new UtsendingsperiodeOgLandStegPage(
      page,
      skjemaForUnderenhet,
    );
    await stegPage.goto();
    await stegPage.assertIsVisible();
    await expect(page.getByText("Test Bedrift AS (987654321)")).toBeVisible();
  });

  test("statlig arbeidsgiver uten avklart AAREG-treff viser bare stegnummer i fremgangsindikatoren", async ({
    page,
  }) => {
    await setupApiMocksForArbeidstaker(
      page,
      testArbeidstakerMedStatligArbeidsgiverSkjema,
      testUserInfo,
    );

    const stegPage = new UtsendingsperiodeOgLandStegPage(
      page,
      testArbeidstakerMedStatligArbeidsgiverSkjema,
    );
    await stegPage.goto();
    await stegPage.assertIsVisible();
    await stegPage.assertFremgangsindikatorViserUkjenteSteg();
  });

  test("AAREG-varsel annonseres som alert uten å flytte fokus", async ({
    page,
  }) => {
    await setupApiMocksForArbeidstaker(
      page,
      testStatsansattSkjema,
      testUserInfo,
    );
    let svarPaAaregSjekk!: () => void;
    // eslint-disable-next-line unicorn/prefer-promise-with-resolvers -- Promise.withResolvers er ikke tilgjengelig i prosjektets ES2023-typer.
    const ventPaSvar = new Promise<void>((resolve) => {
      svarPaAaregSjekk = resolve;
    });
    await page.route(
      `/api/skjema/utsendt-arbeidstaker/${testStatsansattSkjema.id}/aareg-sjekk`,
      async (route) => {
        await ventPaSvar;
        await route.fulfill({
          json: { harArbeidsforhold: false },
        });
      },
    );

    const stegPage = new UtsendingsperiodeOgLandStegPage(
      page,
      testStatsansattSkjema,
    );
    await stegPage.goto();
    await stegPage.assertIsVisible();
    await stegPage.assertAaregVarselIsNotVisible();
    await stegPage.focusTilDato();
    svarPaAaregSjekk();
    await stegPage.assertAaregVarselBeholderFokus();
  });

  test("MIDLERTIDIG MELOSYS-7694 viser AAREG-varsel og beholder vanlig navigasjon når statsansattflyten er av", async ({
    page,
  }) => {
    await mockFeatureToggles(page, { [STATSANSATT_FLYT]: false });
    await setupApiMocksForArbeidstaker(
      page,
      testStatsansattSkjema,
      testUserInfo,
    );
    await mockAaregSjekk(page, testStatsansattSkjema.id, false);
    let antallAaregKall = 0;
    page.on("request", (request) => {
      if (request.url().includes("/aareg-sjekk")) antallAaregKall++;
    });
    const stegPage = new UtsendingsperiodeOgLandStegPage(
      page,
      testStatsansattSkjema,
    );

    await stegPage.goto();
    await stegPage.assertIsVisible();
    await stegPage.assertAaregVarselIsVisible();
    await stegPage.lagreOgFortsettAndExpectPayload(
      testStatsansattSkjema.data!.utsendingsperiodeOgLand!,
    );
    await stegPage.assertNavigatedToNextStep();

    expect(antallAaregKall).toBe(1);
  });
});
