import { expect, type Locator, type Page } from "@playwright/test";

import { SKJEMA_DEFINISJON_A1 } from "~/constants/skjemaDefinisjonA1";
import type {
  ArbeidsstedIUtlandetDto,
  LandKode,
  UtsendingsperiodeOgLandDto,
  UtsendtArbeidstakerSkjemaDto,
} from "~/types/melosysSkjemaTypes";

import type { RadioButtonGroupJaNeiLocator } from "../../../types/playwright-types";
import { mockFetchSkjema } from "../../fixtures/api-mocks";
import {
  akselTranslations,
  medLand,
  translations,
} from "../../utils/translations";

// Hent felter fra statiske definisjoner
const arbeidsstedIUtlandet =
  SKJEMA_DEFINISJON_A1.seksjoner.arbeidsstedIUtlandet;
const paLandFelter = SKJEMA_DEFINISJON_A1.seksjoner.arbeidsstedPaLand.felter;
const paLandArbeidstakerFelter =
  SKJEMA_DEFINISJON_A1.seksjoner.arbeidsstedPaLandArbeidstaker.felter;
const offshoreFelter =
  SKJEMA_DEFINISJON_A1.seksjoner.arbeidsstedOffshore.felter;
const paSkipFelter = SKJEMA_DEFINISJON_A1.seksjoner.arbeidsstedPaSkip.felter;
const omBordPaFlyFelter =
  SKJEMA_DEFINISJON_A1.seksjoner.arbeidsstedOmBordPaFly.felter;

// Feilmeldinger
const feilmeldinger = {
  // Arbeidssted type (discriminated union)
  duMaVelgeArbeidsstedType:
    translations.arbeidsstedIUtlandetSteg.duMaVelgeArbeidsstedType,
  // Felles
  navnPaVirksomhetErPakrevd:
    translations.arbeidsstedIUtlandetSteg.navnPaVirksomhetErPakrevd,
  // På land
  duMaVelgeFastEllerVekslende:
    translations.arbeidsstedIUtlandetSteg.duMaVelgeFastEllerVekslende,
  duMaVelgeLandForst: translations.arbeidsstedIUtlandetSteg.duMaVelgeLandForst,
  duMaSvarePaOmDetErHjemmekontor:
    translations.arbeidsstedIUtlandetSteg.duMaSvarePaOmDetErHjemmekontor,
  vegadresseErPakrevd:
    translations.arbeidsstedIUtlandetSteg.vegadresseErPakrevd,
  nummerErPakrevd: translations.arbeidsstedIUtlandetSteg.nummerErPakrevd,
  postkodeErPakrevd: translations.arbeidsstedIUtlandetSteg.postkodeErPakrevd,
  postkodeErForLang:
    translations.generellValidering.postkodeKanIkkeVaereLengreEnn25Tegn,
  byStedErPakrevd: translations.arbeidsstedIUtlandetSteg.byStedErPakrevd,
  // Offshore
  navnPaInnretningErPakrevd:
    translations.arbeidsstedIUtlandetSteg.navnPaInnretningErPakrevd,
  duMaVelgeTypeInnretning:
    translations.arbeidsstedIUtlandetSteg.duMaVelgeTypeInnretning,
  sokkelLandErPakrevd:
    translations.arbeidsstedIUtlandetSteg.sokkelLandErPakrevd,
  // På skip
  navnPaSkipErPakrevd:
    translations.arbeidsstedIUtlandetSteg.navnPaSkipErPakrevd,
  yrketTilArbeidstakerErPakrevd:
    translations.arbeidsstedIUtlandetSteg.yrketTilArbeidstakerErPakrevd,
  duMaVelgeHvorSkipetSeiler:
    translations.arbeidsstedIUtlandetSteg.duMaVelgeHvorSkipetSeiler,
  flagglandErPakrevd: translations.arbeidsstedIUtlandetSteg.flagglandErPakrevd,
  territorialfarvannLandErPakrevd:
    translations.arbeidsstedIUtlandetSteg.territorialfarvannLandErPakrevd,
  // Om bord på fly
  hjemmebaseLandErPakrevd:
    translations.arbeidsstedIUtlandetSteg.hjemmebaseLandErPakrevd,
  hjemmebaseNavnErPakrevd:
    translations.arbeidsstedIUtlandetSteg.hjemmebaseNavnErPakrevd,
  duMaSvarePaOmDetErVanligHjemmebase:
    translations.arbeidsstedIUtlandetSteg.duMaSvarePaOmDetErVanligHjemmebase,
  vanligHjemmebaseLandErPakrevd:
    translations.arbeidsstedIUtlandetSteg.vanligHjemmebaseLandErPakrevd,
  vanligHjemmebaseNavnErPakrevd:
    translations.arbeidsstedIUtlandetSteg.vanligHjemmebaseNavnErPakrevd,
};

/**
Spørsmålet om fast eller vekslende arbeidssted og adressefeltene for ett utsendelsesland.
*/
export interface ArbeidsstedForLand {
  fastEllerVekslendeRadioGroup: {
    FAST: Locator;
    VEKSLENDE: Locator;
  };
  fastEllerVekslendeFieldset: Locator;
  vegadresseInput: Locator;
  nummerInput: Locator;
  postkodeInput: Locator;
  byStedInput: Locator;
  landInput: Locator;
}

export class ArbeidsstedIUtlandetStegPage {
  readonly page: Page;
  readonly skjema: UtsendtArbeidstakerSkjemaDto;
  readonly heading: Locator;
  readonly arbeidsstedTypeSelect: Locator;
  readonly lagreOgFortsettButton: Locator;

  // Felles felt
  readonly navnPaVirksomhetInput: Locator;

  // På land felter
  readonly utsendelseLand: LandKode[];
  readonly erHjemmekontorRadioGroup: RadioButtonGroupJaNeiLocator;

  // Offshore felter
  readonly navnPaInnretningInput: Locator;
  readonly typeInnretningRadioGroup: {
    PLATTFORM: Locator;
    BORESKIP: Locator;
  };
  readonly sokkelLandSelect: Locator;

  // På skip felter
  readonly navnPaSkipInput: Locator;
  readonly yrketTilArbeidstakerInput: Locator;
  readonly seilerIRadioGroup: {
    INTERNASJONALT: Locator;
    TERRITORIALFARVANN: Locator;
  };
  readonly flagglandSelect: Locator;
  readonly territorialfarvannLandSelect: Locator;

  // Om bord på fly felter
  readonly hjemmebaseLandSelect: Locator;
  readonly hjemmebaseNavnInput: Locator;
  readonly erVanligHjemmebaseRadioGroup: RadioButtonGroupJaNeiLocator;
  readonly vanligHjemmebaseLandSelect: Locator;
  readonly vanligHjemmebaseNavnInput: Locator;

  /**
  Arbeidstakers del bruker egne du-form-tekster for arbeidssted på land
  */
  readonly erArbeidstaker: boolean;

  constructor(
    page: Page,
    skjema: UtsendtArbeidstakerSkjemaDto,
    { erArbeidstaker = false }: { erArbeidstaker?: boolean } = {},
  ) {
    this.page = page;
    this.skjema = skjema;
    this.erArbeidstaker = erArbeidstaker;
    this.utsendelseLand =
      (
        skjema.data as {
          utsendingsperiodeOgLand?: UtsendingsperiodeOgLandDto;
        }
      ).utsendingsperiodeOgLand?.utsendelseLand ?? [];
    const landFelter = erArbeidstaker ? paLandArbeidstakerFelter : paLandFelter;
    this.heading = page.getByRole("heading", {
      name: arbeidsstedIUtlandet.tittel,
    });
    this.arbeidsstedTypeSelect = page.getByRole("combobox", {
      name: arbeidsstedIUtlandet.felter.arbeidsstedType.label,
    });

    this.navnPaVirksomhetInput = page.getByLabel(
      landFelter.navnPaVirksomhet.label,
    );

    // På land
    const erHjemmekontorGroup = page.getByRole("radiogroup", {
      name: paLandFelter.erHjemmekontor.label,
    });
    this.erHjemmekontorRadioGroup = {
      JA: erHjemmekontorGroup.getByRole("radio", {
        name: translations.felles.ja,
      }),
      NEI: erHjemmekontorGroup.getByRole("radio", {
        name: translations.felles.nei,
      }),
    };

    // Offshore
    this.navnPaInnretningInput = page.getByLabel(
      offshoreFelter.navnPaInnretning.label,
    );

    const typeInnretningGroup = page.getByRole("radiogroup", {
      name: offshoreFelter.typeInnretning.label,
    });
    this.typeInnretningRadioGroup = {
      PLATTFORM: typeInnretningGroup.getByRole("radio", {
        name: offshoreFelter.typeInnretning.alternativer[0].label,
      }),
      BORESKIP: typeInnretningGroup.getByRole("radio", {
        name: offshoreFelter.typeInnretning.alternativer[1].label,
      }),
    };

    this.sokkelLandSelect = page.getByRole("combobox", {
      name: offshoreFelter.sokkelLand.label,
    });

    // På skip
    this.navnPaSkipInput = page.getByLabel(paSkipFelter.navnPaSkip.label);
    this.yrketTilArbeidstakerInput = page.getByLabel(
      paSkipFelter.yrketTilArbeidstaker.label,
    );

    const seilerIGroup = page.getByRole("radiogroup", {
      name: paSkipFelter.seilerI.label,
    });
    this.seilerIRadioGroup = {
      INTERNASJONALT: seilerIGroup.getByRole("radio", {
        name: paSkipFelter.seilerI.alternativer[0].label,
      }),
      TERRITORIALFARVANN: seilerIGroup.getByRole("radio", {
        name: paSkipFelter.seilerI.alternativer[1].label,
      }),
    };

    this.flagglandSelect = page.getByRole("combobox", {
      name: paSkipFelter.flaggland.label,
    });
    this.territorialfarvannLandSelect = page.getByRole("combobox", {
      name: paSkipFelter.territorialfarvannLand.label,
    });

    // Om bord på fly
    this.hjemmebaseLandSelect = page.getByRole("combobox", {
      name: omBordPaFlyFelter.hjemmebaseLand.label,
    });
    this.hjemmebaseNavnInput = page.getByLabel(
      omBordPaFlyFelter.hjemmebaseNavn.label,
    );

    const erVanligHjemmebaseGroup = page.getByRole("radiogroup", {
      name: omBordPaFlyFelter.erVanligHjemmebase.label,
    });
    this.erVanligHjemmebaseRadioGroup = {
      JA: erVanligHjemmebaseGroup.getByRole("radio", {
        name: translations.felles.ja,
      }),
      NEI: erVanligHjemmebaseGroup.getByRole("radio", {
        name: translations.felles.nei,
      }),
    };

    this.vanligHjemmebaseLandSelect = page.getByRole("combobox", {
      name: omBordPaFlyFelter.vanligHjemmebaseLand.label,
    });
    this.vanligHjemmebaseNavnInput = page.getByLabel(
      omBordPaFlyFelter.vanligHjemmebaseNavn.label,
    );

    this.lagreOgFortsettButton = page.getByRole("button", {
      name: translations.felles.lagreOgFortsett,
    });
  }

  private erHjemmekontorFieldset() {
    return this.page.getByRole("radiogroup", {
      name: paLandFelter.erHjemmekontor.label,
    });
  }

  private typeInnretningFieldset() {
    return this.page.getByRole("radiogroup", {
      name: offshoreFelter.typeInnretning.label,
    });
  }

  private seilerIFieldset() {
    return this.page.getByRole("radiogroup", {
      name: paSkipFelter.seilerI.label,
    });
  }

  private erVanligHjemmebaseFieldset() {
    return this.page.getByRole("radiogroup", {
      name: omBordPaFlyFelter.erVanligHjemmebase.label,
    });
  }

  /**
  Arbeidsstedet i første utsendelsesland, som er det eneste når bare ett land er valgt.
  */
  private get forsteArbeidssted(): ArbeidsstedForLand {
    const [land] = this.utsendelseLand;
    if (!land) {
      throw new Error(
        "Skjemaet i testen mangler utsendelsesland, så arbeidssted på land har ingen felter",
      );
    }
    return this.arbeidsstedFor(land);
  }

  /**
  Feltene for arbeidssted på land i ett av utsendelseslandene.
  */
  arbeidsstedFor(land: LandKode): ArbeidsstedForLand {
    const landFelter = this.erArbeidstaker
      ? paLandArbeidstakerFelter
      : paLandFelter;
    const gruppe = this.page.getByRole("group", {
      name: translations.land[land],
      exact: true,
    });
    const fastEllerVekslendeFieldset = gruppe.getByRole("radiogroup", {
      name: medLand(landFelter.fastEllerVekslendeArbeidssted.label, land),
    });
    return {
      fastEllerVekslendeRadioGroup: {
        FAST: fastEllerVekslendeFieldset.getByRole("radio", {
          name: landFelter.fastEllerVekslendeArbeidssted.alternativer[0].label,
        }),
        VEKSLENDE: fastEllerVekslendeFieldset.getByRole("radio", {
          name: landFelter.fastEllerVekslendeArbeidssted.alternativer[1].label,
        }),
      },
      fastEllerVekslendeFieldset,
      vegadresseInput: gruppe.getByLabel(landFelter.vegadresse.label),
      nummerInput: gruppe.getByLabel(landFelter.nummer.label),
      postkodeInput: gruppe.getByLabel(landFelter.postkode.label),
      byStedInput: gruppe.getByLabel(landFelter.bySted.label),
      landInput: gruppe.getByLabel(landFelter.land.label, { exact: true }),
    };
  }

  get fastEllerVekslendeRadioGroup() {
    return this.forsteArbeidssted.fastEllerVekslendeRadioGroup;
  }

  get vegadresseInput() {
    return this.forsteArbeidssted.vegadresseInput;
  }

  get nummerInput() {
    return this.forsteArbeidssted.nummerInput;
  }

  get postkodeInput() {
    return this.forsteArbeidssted.postkodeInput;
  }

  get byStedInput() {
    return this.forsteArbeidssted.byStedInput;
  }

  async goto() {
    await this.page.goto(`/skjema/${this.skjema.id}/arbeidssted-i-utlandet`);
  }

  async mockArbeidsstedIUtlandetData(
    arbeidsstedIUtlandetData: ArbeidsstedIUtlandetDto,
  ) {
    await mockFetchSkjema(this.page, {
      ...this.skjema,
      data: {
        ...this.skjema.data,
        arbeidsstedIUtlandet: arbeidsstedIUtlandetData,
      } as UtsendtArbeidstakerSkjemaDto["data"],
    });
  }

  async assertIsVisible() {
    await expect(this.heading).toBeVisible();
  }

  async assertStegIkonerErSkjult() {
    await this.page
      .getByRole("button", {
        name: akselTranslations.FormProgress.showAllSteps,
      })
      .click();
    const stegvelger = this.page.locator(".aksel-form-progress__stepper");
    await expect(stegvelger).toBeVisible();
    await expect(this.heading.getByRole("img")).toHaveCount(0);
    await expect(stegvelger.getByRole("img")).toHaveCount(0);
  }

  async assertStegIkonerErSynlige() {
    await this.page
      .getByRole("button", {
        name: akselTranslations.FormProgress.showAllSteps,
      })
      .click();
    await expect(
      this.heading.getByRole("img", {
        name: translations.felles.stegGjelderArbeidsgiver,
      }),
    ).toBeVisible();
    const stegvelger = this.page.locator(".aksel-form-progress__stepper");
    await expect(stegvelger).toBeVisible();
    await expect(
      stegvelger.getByRole("img", {
        name: translations.felles.stegGjelderArbeidsgiver,
      }),
    ).toHaveCount(4);
    await expect(
      stegvelger.getByRole("img", {
        name: translations.felles.stegGjelderArbeidstaker,
      }),
    ).toHaveCount(3);
  }

  async lagreOgFortsett() {
    await this.lagreOgFortsettButton.click();
  }

  async lagreOgFortsettAndWaitForApiRequest() {
    const requestPromise = this.page.waitForRequest(
      `/api/skjema/utsendt-arbeidstaker/${this.skjema.id}/arbeidssted-i-utlandet`,
    );
    await this.lagreOgFortsett();
    return await requestPromise;
  }

  async lagreOgFortsettAndExpectPayload(
    expectedPayload: ArbeidsstedIUtlandetDto,
  ) {
    const apiCall = await this.lagreOgFortsettAndWaitForApiRequest();
    expect(apiCall.postDataJSON()).toStrictEqual(expectedPayload);
    return apiCall;
  }

  async assertNavigatedToNextStep() {
    const nesteSteg = this.erArbeidstaker
      ? "skatteforhold-og-inntekt"
      : "arbeidstakerens-lonn";
    await expect(this.page).toHaveURL(`/skjema/${this.skjema.id}/${nesteSteg}`);
  }

  async assertArbeidsstedTypeSelectIsHidden() {
    await expect(this.arbeidsstedTypeSelect).toBeHidden();
  }

  async assertErHjemmekontorIsHidden() {
    await expect(this.erHjemmekontorRadioGroup.JA).toBeHidden();
  }

  async assertStillOnStep() {
    await expect(this.page).toHaveURL(
      `/skjema/${this.skjema.id}/arbeidssted-i-utlandet`,
    );
  }

  // --- Validation assertions: Arbeidssted type ---

  // --- Validation assertions: PA_LAND ---

  async assertDuMaVelgeArbeidsstedTypeIsVisible() {
    await expect(
      this.page.getByText(feilmeldinger.duMaVelgeArbeidsstedType),
    ).toBeVisible();
  }

  async assertNavnPaVirksomhetErPakrevdIsVisible() {
    await expect(
      this.page.getByText(feilmeldinger.navnPaVirksomhetErPakrevd),
    ).toBeVisible();
  }

  async assertDuMaVelgeFastEllerVekslendeIsVisible() {
    await expect(
      this.forsteArbeidssted.fastEllerVekslendeFieldset.getByText(
        feilmeldinger.duMaVelgeFastEllerVekslende,
      ),
    ).toBeVisible();
  }

  async assertDuMaVelgeLandForstIsVisible() {
    await expect(
      this.page.getByText(feilmeldinger.duMaVelgeLandForst),
    ).toBeVisible();
  }

  async assertDuMaSvarePaOmDetErHjemmekontorIsVisible() {
    await expect(
      this.erHjemmekontorFieldset().getByText(
        feilmeldinger.duMaSvarePaOmDetErHjemmekontor,
      ),
    ).toBeVisible();
  }

  async assertVegadresseErPakrevdIsVisible() {
    await expect(
      this.page.getByText(feilmeldinger.vegadresseErPakrevd),
    ).toBeVisible();
  }

  async assertNummerErPakrevdIsVisible() {
    await expect(
      this.page.getByText(feilmeldinger.nummerErPakrevd),
    ).toBeVisible();
  }

  async assertPostkodeErPakrevdIsVisible() {
    await expect(
      this.page.getByText(feilmeldinger.postkodeErPakrevd),
    ).toBeVisible();
  }

  async assertPostkodeErForLangIsVisible() {
    await expect(
      this.page.getByText(feilmeldinger.postkodeErForLang),
    ).toBeVisible();
  }

  async assertByStedErPakrevdIsVisible() {
    await expect(
      this.page.getByText(feilmeldinger.byStedErPakrevd),
    ).toBeVisible();
  }

  // --- Validation assertions: OFFSHORE ---

  async assertNavnPaInnretningErPakrevdIsVisible() {
    await expect(
      this.page.getByText(feilmeldinger.navnPaInnretningErPakrevd),
    ).toBeVisible();
  }

  async assertDuMaVelgeTypeInnretningIsVisible() {
    await expect(
      this.typeInnretningFieldset().getByText(
        feilmeldinger.duMaVelgeTypeInnretning,
      ),
    ).toBeVisible();
  }

  async assertSokkelLandErPakrevdIsVisible() {
    await expect(
      this.page.getByText(feilmeldinger.sokkelLandErPakrevd),
    ).toBeVisible();
  }

  // --- Validation assertions: PA_SKIP ---

  async assertNavnPaSkipErPakrevdIsVisible() {
    await expect(
      this.page.getByText(feilmeldinger.navnPaSkipErPakrevd),
    ).toBeVisible();
  }

  async assertYrketTilArbeidstakerErPakrevdIsVisible() {
    await expect(
      this.page.getByText(feilmeldinger.yrketTilArbeidstakerErPakrevd),
    ).toBeVisible();
  }

  async assertDuMaVelgeHvorSkipetSeilerIsVisible() {
    await expect(
      this.seilerIFieldset().getByText(feilmeldinger.duMaVelgeHvorSkipetSeiler),
    ).toBeVisible();
  }

  async assertFlagglandErPakrevdIsVisible() {
    await expect(
      this.page.getByText(feilmeldinger.flagglandErPakrevd),
    ).toBeVisible();
  }

  async assertTerritorialfarvannLandErPakrevdIsVisible() {
    await expect(
      this.page.getByText(feilmeldinger.territorialfarvannLandErPakrevd),
    ).toBeVisible();
  }

  // --- Validation assertions: OM_BORD_PA_FLY ---

  async assertHjemmebaseLandErPakrevdIsVisible() {
    await expect(
      this.page.getByText(feilmeldinger.hjemmebaseLandErPakrevd),
    ).toBeVisible();
  }

  async assertHjemmebaseNavnErPakrevdIsVisible() {
    await expect(
      this.page.getByText(feilmeldinger.hjemmebaseNavnErPakrevd),
    ).toBeVisible();
  }

  async assertDuMaSvarePaOmDetErVanligHjemmebaseIsVisible() {
    await expect(
      this.erVanligHjemmebaseFieldset().getByText(
        feilmeldinger.duMaSvarePaOmDetErVanligHjemmebase,
      ),
    ).toBeVisible();
  }

  async assertVanligHjemmebaseLandErPakrevdIsVisible() {
    await expect(
      this.page.getByText(feilmeldinger.vanligHjemmebaseLandErPakrevd),
    ).toBeVisible();
  }

  async assertVanligHjemmebaseNavnErPakrevdIsVisible() {
    await expect(
      this.page.getByText(feilmeldinger.vanligHjemmebaseNavnErPakrevd),
    ).toBeVisible();
  }
}
