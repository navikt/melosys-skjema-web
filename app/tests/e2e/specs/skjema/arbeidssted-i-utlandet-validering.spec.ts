import { ArbeidsstedType } from "~/types/melosysSkjemaTypes";

import { setupApiMocksForArbeidsgiver } from "../../fixtures/api-mocks";
import { test } from "../../fixtures/test";
import {
  testArbeidsgiverSkjemaMedUtsendelseLand,
  testOrganization,
  testUserInfo,
} from "../../fixtures/test-data";
import { ArbeidsstedIUtlandetStegPage } from "../../pages/skjema/arbeidssted-i-utlandet-steg.page";

test.describe("Arbeidssted i utlandet - validering", () => {
  let stegPage: ArbeidsstedIUtlandetStegPage;

  test.beforeEach(async ({ page }) => {
    await setupApiMocksForArbeidsgiver(
      page,
      testArbeidsgiverSkjemaMedUtsendelseLand,
      [testOrganization],
      testUserInfo,
    );
    stegPage = new ArbeidsstedIUtlandetStegPage(
      page,
      testArbeidsgiverSkjemaMedUtsendelseLand,
    );
    await stegPage.goto();
    await stegPage.assertIsVisible();
  });

  test("viser feilmelding når arbeidssted type ikke er valgt", async () => {
    await stegPage.lagreOgFortsett();

    await stegPage.assertDuMaVelgeArbeidsstedTypeIsVisible();
    await stegPage.assertStillOnStep();
  });

  test.describe("PA_LAND", () => {
    test("viser feilmelding på påkrevde felter når ingen felter er fylt ut", async () => {
      await stegPage.arbeidsstedTypeSelect.selectOption(
        ArbeidsstedType.PA_LAND,
      );
      await stegPage.lagreOgFortsett();

      await stegPage.assertNavnPaVirksomhetErPakrevdIsVisible();
      await stegPage.assertDuMaVelgeFastEllerVekslendeIsVisible();
      await stegPage.assertDuMaSvarePaOmDetErHjemmekontorIsVisible();
      await stegPage.assertStillOnStep();
    });

    test("viser feilmelding på adressefelter samtidig med basisfelt-feil når FAST er valgt", async () => {
      await stegPage.arbeidsstedTypeSelect.selectOption(
        ArbeidsstedType.PA_LAND,
      );
      await stegPage.fastEllerVekslendeRadioGroup.FAST.click();
      await stegPage.erHjemmekontorRadioGroup.NEI.click();

      await stegPage.lagreOgFortsett();

      await stegPage.assertNavnPaVirksomhetErPakrevdIsVisible();
      await stegPage.assertVegadresseErPakrevdIsVisible();
      await stegPage.assertNummerErPakrevdIsVisible();
      await stegPage.assertPostkodeErPakrevdIsVisible();
      await stegPage.assertByStedErPakrevdIsVisible();
      await stegPage.assertStillOnStep();
    });

    test("viser feilmelding når postkode er lengre enn 25 tegn", async () => {
      await stegPage.arbeidsstedTypeSelect.selectOption(
        ArbeidsstedType.PA_LAND,
      );
      await stegPage.navnPaVirksomhetInput.fill("Virksomhet AB");
      await stegPage.fastEllerVekslendeRadioGroup.FAST.click();
      await stegPage.vegadresseInput.fill("Storgatan");
      await stegPage.nummerInput.fill("1");
      await stegPage.postkodeInput.fill("A".repeat(26));
      await stegPage.byStedInput.fill("Stockholm");
      await stegPage.erHjemmekontorRadioGroup.NEI.click();

      await stegPage.lagreOgFortsett();

      await stegPage.assertPostkodeErForLangIsVisible();
      await stegPage.assertStillOnStep();
    });

    test("viser feilmelding på basisfelt når VEKSLENDE er valgt", async () => {
      await stegPage.arbeidsstedTypeSelect.selectOption(
        ArbeidsstedType.PA_LAND,
      );
      await stegPage.fastEllerVekslendeRadioGroup.VEKSLENDE.click();
      await stegPage.erHjemmekontorRadioGroup.JA.click();

      await stegPage.lagreOgFortsett();

      await stegPage.assertNavnPaVirksomhetErPakrevdIsVisible();
      await stegPage.assertStillOnStep();
    });

    test("viser feilmelding når navn på virksomhet bare inneholder mellomrom", async () => {
      await stegPage.arbeidsstedTypeSelect.selectOption(
        ArbeidsstedType.PA_LAND,
      );
      await stegPage.navnPaVirksomhetInput.fill(" ".repeat(3));
      await stegPage.fastEllerVekslendeRadioGroup.VEKSLENDE.click();
      await stegPage.erHjemmekontorRadioGroup.NEI.click();

      await stegPage.lagreOgFortsett();

      await stegPage.assertNavnPaVirksomhetErPakrevdIsVisible();
      await stegPage.assertStillOnStep();
    });
  });

  test.describe("OFFSHORE", () => {
    test("viser feilmelding på alle påkrevde felter når ingen felter er fylt ut", async () => {
      await stegPage.arbeidsstedTypeSelect.selectOption(
        ArbeidsstedType.OFFSHORE,
      );
      await stegPage.lagreOgFortsett();

      await stegPage.assertNavnPaVirksomhetErPakrevdIsVisible();
      await stegPage.assertNavnPaInnretningErPakrevdIsVisible();
      await stegPage.assertDuMaVelgeTypeInnretningIsVisible();
      await stegPage.assertSokkelLandErPakrevdIsVisible();
      await stegPage.assertStillOnStep();
    });

    test("viser feilmelding når navnefeltene bare inneholder mellomrom", async () => {
      await stegPage.arbeidsstedTypeSelect.selectOption(
        ArbeidsstedType.OFFSHORE,
      );
      await stegPage.navnPaVirksomhetInput.fill(" ".repeat(3));
      await stegPage.navnPaInnretningInput.fill(" ".repeat(3));
      await stegPage.typeInnretningRadioGroup.PLATTFORM.click();
      await stegPage.sokkelLandSelect.selectOption("SE");

      await stegPage.lagreOgFortsett();

      await stegPage.assertNavnPaVirksomhetErPakrevdIsVisible();
      await stegPage.assertNavnPaInnretningErPakrevdIsVisible();
      await stegPage.assertStillOnStep();
    });
  });

  test.describe("PA_SKIP", () => {
    test("viser feilmelding på påkrevde felter når ingen felter er fylt ut", async () => {
      await stegPage.arbeidsstedTypeSelect.selectOption(
        ArbeidsstedType.PA_SKIP,
      );
      await stegPage.lagreOgFortsett();

      await stegPage.assertNavnPaVirksomhetErPakrevdIsVisible();
      await stegPage.assertNavnPaSkipErPakrevdIsVisible();
      await stegPage.assertYrketTilArbeidstakerErPakrevdIsVisible();
      await stegPage.assertDuMaVelgeHvorSkipetSeilerIsVisible();
      await stegPage.assertStillOnStep();
    });

    test("viser feilmelding på flaggland samtidig med basisfelt-feil når internasjonalt farvann er valgt", async () => {
      await stegPage.arbeidsstedTypeSelect.selectOption(
        ArbeidsstedType.PA_SKIP,
      );
      await stegPage.seilerIRadioGroup.INTERNASJONALT.click();

      await stegPage.lagreOgFortsett();

      await stegPage.assertNavnPaVirksomhetErPakrevdIsVisible();
      await stegPage.assertNavnPaSkipErPakrevdIsVisible();
      await stegPage.assertYrketTilArbeidstakerErPakrevdIsVisible();
      await stegPage.assertFlagglandErPakrevdIsVisible();
      await stegPage.assertStillOnStep();
    });

    test("viser feilmelding på territorialfarvannLand samtidig med basisfelt-feil når territorialfarvann er valgt", async () => {
      await stegPage.arbeidsstedTypeSelect.selectOption(
        ArbeidsstedType.PA_SKIP,
      );
      await stegPage.seilerIRadioGroup.TERRITORIALFARVANN.click();

      await stegPage.lagreOgFortsett();

      await stegPage.assertNavnPaVirksomhetErPakrevdIsVisible();
      await stegPage.assertNavnPaSkipErPakrevdIsVisible();
      await stegPage.assertYrketTilArbeidstakerErPakrevdIsVisible();
      await stegPage.assertTerritorialfarvannLandErPakrevdIsVisible();
      await stegPage.assertStillOnStep();
    });

    test("viser feilmelding når tekstfeltene bare inneholder mellomrom", async () => {
      await stegPage.arbeidsstedTypeSelect.selectOption(
        ArbeidsstedType.PA_SKIP,
      );
      await stegPage.navnPaVirksomhetInput.fill(" ".repeat(3));
      await stegPage.navnPaSkipInput.fill(" ".repeat(3));
      await stegPage.yrketTilArbeidstakerInput.fill(" ".repeat(3));
      await stegPage.seilerIRadioGroup.INTERNASJONALT.click();
      await stegPage.flagglandSelect.selectOption("SE");

      await stegPage.lagreOgFortsett();

      await stegPage.assertNavnPaVirksomhetErPakrevdIsVisible();
      await stegPage.assertNavnPaSkipErPakrevdIsVisible();
      await stegPage.assertYrketTilArbeidstakerErPakrevdIsVisible();
      await stegPage.assertStillOnStep();
    });
  });

  test.describe("OM_BORD_PA_FLY", () => {
    test("viser feilmelding på påkrevde felter når ingen felter er fylt ut", async () => {
      await stegPage.arbeidsstedTypeSelect.selectOption(
        ArbeidsstedType.OM_BORD_PA_FLY,
      );
      await stegPage.lagreOgFortsett();

      await stegPage.assertNavnPaVirksomhetErPakrevdIsVisible();
      await stegPage.assertHjemmebaseLandErPakrevdIsVisible();
      await stegPage.assertHjemmebaseNavnErPakrevdIsVisible();
      await stegPage.assertDuMaSvarePaOmDetErVanligHjemmebaseIsVisible();
      await stegPage.assertStillOnStep();
    });

    test("viser feilmelding på vanlig hjemmebase-felter samtidig med basisfelt-feil når det ikke er vanlig hjemmebase", async () => {
      await stegPage.arbeidsstedTypeSelect.selectOption(
        ArbeidsstedType.OM_BORD_PA_FLY,
      );
      await stegPage.erVanligHjemmebaseRadioGroup.NEI.click();

      await stegPage.lagreOgFortsett();

      await stegPage.assertNavnPaVirksomhetErPakrevdIsVisible();
      await stegPage.assertHjemmebaseLandErPakrevdIsVisible();
      await stegPage.assertHjemmebaseNavnErPakrevdIsVisible();
      await stegPage.assertVanligHjemmebaseLandErPakrevdIsVisible();
      await stegPage.assertVanligHjemmebaseNavnErPakrevdIsVisible();
      await stegPage.assertStillOnStep();
    });

    test("viser feilmelding når navnefeltene bare inneholder mellomrom", async () => {
      await stegPage.arbeidsstedTypeSelect.selectOption(
        ArbeidsstedType.OM_BORD_PA_FLY,
      );
      await stegPage.navnPaVirksomhetInput.fill(" ".repeat(3));
      await stegPage.hjemmebaseLandSelect.selectOption("SE");
      await stegPage.hjemmebaseNavnInput.fill(" ".repeat(3));
      await stegPage.erVanligHjemmebaseRadioGroup.JA.click();

      await stegPage.lagreOgFortsett();

      await stegPage.assertNavnPaVirksomhetErPakrevdIsVisible();
      await stegPage.assertHjemmebaseNavnErPakrevdIsVisible();
      await stegPage.assertStillOnStep();
    });
  });
});
