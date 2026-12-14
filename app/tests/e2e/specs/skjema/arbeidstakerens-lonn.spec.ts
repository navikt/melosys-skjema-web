import { ArbeidstakerensLonnDto, LandKode } from "~/types/melosysSkjemaTypes";

import {
  mockGetEregOrganisasjonMedJuridiskEnhet,
  mockGetUnderenheter,
  setupApiMocksForArbeidsgiver,
} from "../../fixtures/api-mocks";
import { expect, test } from "../../fixtures/test";
import {
  korrektFormatertOrgnr,
  testArbeidsgiverSkjema,
  testEregHovedenhet,
  testOrganization,
  testUnderenheter,
  testUserInfo,
} from "../../fixtures/test-data";
import { ArbeidstakerensLonnStegPage } from "../../pages/skjema/arbeidstakerens-lonn-steg.page";

test.describe("Arbeidstakerens lønn", () => {
  test.beforeEach(async ({ page }) => {
    await setupApiMocksForArbeidsgiver(
      page,
      testArbeidsgiverSkjema,
      [testOrganization],
      testUserInfo,
    );
  });

  test("happy case - arbeidsgiver betaler all lønn", async ({ page }) => {
    const lonnPage = new ArbeidstakerensLonnStegPage(
      page,
      testArbeidsgiverSkjema,
    );

    await lonnPage.goto();
    await lonnPage.assertIsVisible();

    await lonnPage.arbeidsgiverBetalerAllLonnOgNaturaytelserRadioGroup.JA.click();

    const expectedPayload: ArbeidstakerensLonnDto = {
      arbeidsgiverBetalerAllLonnOgNaturaytelserIUtsendingsperioden: true,
    };

    await lonnPage.lagreOgFortsettAndExpectPayload(expectedPayload);
    await lonnPage.assertNavigatedToNextStep();
  });

  test("variant: ikke alt — legg til norsk virksomhet", async ({ page }) => {
    const lonnPage = new ArbeidstakerensLonnStegPage(
      page,
      testArbeidsgiverSkjema,
    );

    await lonnPage.goto();
    await lonnPage.assertIsVisible();

    await lonnPage.arbeidsgiverBetalerAllLonnOgNaturaytelserRadioGroup.NEI.click();

    // Virksomheter section should appear
    await expect(lonnPage.leggTilNorskVirksomhetButton).toBeVisible();
    await expect(lonnPage.leggTilUtenlandskVirksomhetButton).toBeVisible();

    await lonnPage.leggTilNorskVirksomhet(korrektFormatertOrgnr);

    const expectedPayload: ArbeidstakerensLonnDto = {
      arbeidsgiverBetalerAllLonnOgNaturaytelserIUtsendingsperioden: false,
      virksomheterSomUtbetalerLonnOgNaturalytelser: {
        norskeVirksomheter: [{ organisasjonsnummer: korrektFormatertOrgnr }],
        utenlandskeVirksomheter: [],
      },
    };

    await lonnPage.lagreOgFortsettAndExpectPayload(expectedPayload);
    await lonnPage.assertNavigatedToNextStep();
  });

  test("variant: ikke alt — orgnr til en hovedenhet gir valg av underenhet, og underenheten lagres", async ({
    page,
  }) => {
    await mockGetEregOrganisasjonMedJuridiskEnhet(page, testEregHovedenhet);
    await mockGetUnderenheter(page, testUnderenheter);
    const lonnPage = new ArbeidstakerensLonnStegPage(
      page,
      testArbeidsgiverSkjema,
    );

    await lonnPage.goto();
    await lonnPage.assertIsVisible();

    await lonnPage.arbeidsgiverBetalerAllLonnOgNaturaytelserRadioGroup.NEI.click();
    const valgtUnderenhet = testUnderenheter[1]!;
    await lonnPage.leggTilNorskVirksomhetViaHovedenhet(
      testEregHovedenhet.organisasjon.orgnr,
      testEregHovedenhet.organisasjon.navn,
      valgtUnderenhet,
    );

    const expectedPayload: ArbeidstakerensLonnDto = {
      arbeidsgiverBetalerAllLonnOgNaturaytelserIUtsendingsperioden: false,
      virksomheterSomUtbetalerLonnOgNaturalytelser: {
        norskeVirksomheter: [{ organisasjonsnummer: valgtUnderenhet.orgnr }],
        utenlandskeVirksomheter: [],
      },
    };

    await lonnPage.lagreOgFortsettAndExpectPayload(expectedPayload);
  });

  test("variant: ikke alt — legg til utenlandsk virksomhet", async ({
    page,
  }) => {
    const lonnPage = new ArbeidstakerensLonnStegPage(
      page,
      testArbeidsgiverSkjema,
    );

    await lonnPage.goto();
    await lonnPage.assertIsVisible();

    await lonnPage.arbeidsgiverBetalerAllLonnOgNaturaytelserRadioGroup.NEI.click();

    await lonnPage.leggTilUtenlandskVirksomhet({
      navn: "Foreign Corp AB",
      vegnavnOgHusnummer: "Kungsgatan 10",
      postkode: "111 57",
      byStedsnavn: "Stockholm",
      land: "SE",
      tilhorerSammeKonsern: false,
    });

    const expectedPayload: ArbeidstakerensLonnDto = {
      arbeidsgiverBetalerAllLonnOgNaturaytelserIUtsendingsperioden: false,
      virksomheterSomUtbetalerLonnOgNaturalytelser: {
        norskeVirksomheter: [],
        utenlandskeVirksomheter: [
          {
            navn: "Foreign Corp AB",
            organisasjonsnummer: "",
            vegnavnOgHusnummer: "Kungsgatan 10",
            bygning: "",
            postkode: "111 57",
            byStedsnavn: "Stockholm",
            region: "",
            land: LandKode.SE,
            tilhorerSammeKonsern: false,
          },
        ],
      },
    };

    await lonnPage.lagreOgFortsettAndExpectPayload(expectedPayload);
    await lonnPage.assertNavigatedToNextStep();
  });
});
