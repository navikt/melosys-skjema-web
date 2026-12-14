import { expect, type Locator, type Page } from "@playwright/test";

import {
  Representasjonstype,
  type SimpleOrganisasjonDto,
} from "~/types/melosysSkjemaTypes";

import { akselTranslations, translations } from "../../utils/translations";

const feilmeldinger = {
  valideringManglerArbeidsgiver:
    translations.oversiktFelles.valideringManglerArbeidsgiver,
  valideringManglerArbeidstaker:
    translations.oversiktFelles.valideringManglerArbeidstaker,
};

const ettersendelseTekster = {
  degSelv: translations.oversiktDegSelv.ettersendelse,
  degSelvLenke: translations.oversiktDegSelv.ettersendelseLenke,
  degSelvLenkeUrl: translations.oversiktDegSelv.ettersendelseLenkeUrl,
  arbeidsgiver: translations.oversiktArbeidsgiver.ettersendelse,
  radgiver: translations.oversiktRadgiver.ettersendelse,
  annenPerson: translations.oversiktAnnenPerson.ettersendelse,
};

export class OversiktPage {
  readonly page: Page;
  readonly representasjonstype: Representasjonstype;
  readonly heading: Locator;
  readonly soknadStarterInfoHeading: Locator;
  readonly soknadStarterInfo: Locator;
  readonly startSoknadButton: Locator;
  readonly utkastExpansionCard: Locator;
  readonly historikkHeading: Locator;
  readonly historikkSearchInput: Locator;
  readonly historikkSearchButton: Locator;

  // SoknadStarter form elements
  readonly arbeidsgiverOrgnrInput: Locator;
  readonly arbeidsgiverCombobox: Locator;
  readonly underenhetCombobox: Locator;
  readonly arbeidsforholdSelect: Locator;
  readonly skalFylleUtJaRadio: Locator;
  readonly skalFylleUtNeiRadio: Locator;
  readonly arbeidstakerFnrInput: Locator;
  readonly arbeidstakerEtternavnInput: Locator;
  readonly arbeidstakerSokButton: Locator;

  constructor(page: Page, representasjonstype: Representasjonstype) {
    this.page = page;
    this.representasjonstype = representasjonstype;

    // All representasjonstyper share the same tittel
    this.heading = page.getByRole("heading", {
      name: translations.oversiktDegSelv.tittel,
    });

    this.soknadStarterInfoHeading = page.getByRole("heading", {
      name: translations.oversiktFelles.soknadStarterInfoTittelDegSelv,
    });
    this.soknadStarterInfo = page.getByText(
      translations.oversiktFelles.soknadStarterInfoDegSelv,
      { exact: true },
    );

    this.startSoknadButton = page.getByRole("button", {
      name: translations.oversiktFelles.gaTilSkjemaKnapp,
    });

    this.utkastExpansionCard = page.getByText(
      translations.oversiktFelles.utkastTittel,
    );

    this.historikkHeading = page.getByRole("heading", {
      name: translations.oversiktFelles.historikkTittel,
    });

    this.historikkSearchInput = page.getByRole("searchbox", {
      name: translations.oversiktFelles.historikkSokPlaceholder,
    });

    this.historikkSearchButton = page.getByRole("button", {
      name: akselTranslations.Search.search,
      exact: true,
    });

    // DEG_SELV: OrganisasjonSoker text input for org number
    this.arbeidsgiverOrgnrInput = page.getByRole("textbox", {
      name: translations.oversiktFelles.arbeidsgiverOrgnrLabel,
    });

    // ARBEIDSGIVER/RADGIVER: Combobox for selecting arbeidsgiver from Altinn list
    this.arbeidsgiverCombobox = page.getByRole("combobox", {
      name: translations.oversiktFelles.arbeidsgiverVelgerLabel,
    });

    // OrganisasjonSoker: velger for underenhet når oppgitt orgnr er en hovedenhet
    this.underenhetCombobox = page.getByRole("combobox", {
      name: translations.oversiktFelles.underenhetVelgerLabel,
    });

    // DEG_SELV med Aa-reg-toggle: nedtrekksliste med arbeidsgivere fra Aa-registeret
    this.arbeidsforholdSelect = page.getByRole("combobox", {
      name: translations.oversiktFelles.arbeidsforholdVelgerLabel,
      exact: true,
    });

    // Fullmakt radio buttons (Ja/Nei)
    this.skalFylleUtJaRadio = page.getByRole("radio", {
      name: translations.felles.ja,
    });
    this.skalFylleUtNeiRadio = page.getByRole("radio", {
      name: translations.felles.nei,
    });

    // Uten fullmakt: manual arbeidstaker input fields
    this.arbeidstakerFnrInput = page.getByRole("textbox", {
      name: translations.oversiktFelles.arbeidstakerFnrLabel,
    });
    this.arbeidstakerEtternavnInput = page.getByRole("textbox", {
      name: translations.oversiktFelles.arbeidstakerFulltNavnLabel,
    });
    this.arbeidstakerSokButton = page.getByRole("button", {
      name: translations.oversiktFelles.arbeidstakerSokKnapp,
      exact: true,
    });
  }

  private motpartCtaHeading(arbeidsgiverNavn: string) {
    return this.page.getByRole("heading", {
      name: translations.oversiktDegSelv.motpartCtaTittel.replaceAll(
        "{{arbeidsgiverNavn}}",
        () => arbeidsgiverNavn,
      ),
    });
  }

  async goto() {
    const parameters = new URLSearchParams({
      representasjonstype: this.representasjonstype,
    });
    await this.page.goto(`/oversikt?${parameters.toString()}`);
  }

  async gotoWithRadgiver(radgiverOrgnr: string) {
    const parameters = new URLSearchParams({
      representasjonstype: Representasjonstype.RADGIVER,
      radgiverOrgnr,
    });
    await this.page.goto(`/oversikt?${parameters.toString()}`);
  }

  async assertIsVisible() {
    await expect(this.heading).toBeVisible();
  }

  async assertStartSoknadVisible() {
    await expect(this.startSoknadButton).toBeVisible();
  }

  async assertDegSelvInfoVisible() {
    await expect(
      this.page.getByRole("heading", {
        level: 2,
        name: translations.oversiktFelles.soknadStarterInfoTittelDegSelv,
      }),
    ).toBeVisible();
    await expect(this.soknadStarterInfo).toBeVisible();
    await expect(
      this.page.getByRole("heading", {
        level: 3,
        name: translations.oversiktFelles.soknadStarterTittelDegSelv,
      }),
    ).toBeVisible();
  }

  async assertDegSelvInfoNotVisible() {
    await expect(this.soknadStarterInfoHeading).toHaveCount(0);
    await expect(this.soknadStarterInfo).toHaveCount(0);
  }

  async clickStartSoknad() {
    await this.startSoknadButton.click();
  }

  async assertArbeidsgiverFeilmelding() {
    await expect(
      this.page.getByText(
        translations.oversiktFelles.feilVedHentingAvArbeidsgivere,
      ),
    ).toBeVisible();
  }

  async assertFullmaktFeilmelding() {
    await expect(
      this.page.getByText(
        translations.oversiktFelles.feilVedHentingAvFullmakter,
      ),
    ).toBeVisible();
  }

  async assertUtkastListVisible() {
    await expect(this.utkastExpansionCard.first()).toBeVisible();
  }

  async assertUtkastListNotRendered() {
    await expect(this.utkastExpansionCard).toHaveCount(0);
  }

  async assertHistorikkVisible() {
    await expect(this.historikkHeading).toBeVisible();
  }

  async assertNavigatedToSkjema() {
    await expect(this.page).toHaveURL(/\/skjema\//);
  }

  // ============ SoknadStarter form interactions ============

  /**
  DEG_SELV: Type org number into the OrganisasjonSoker text field
  */
  async fillArbeidsgiverOrgnr(orgnr: string) {
    await this.arbeidsgiverOrgnrInput.fill(orgnr);
  }

  /**
  DEG_SELV: Velg arbeidsgiver fra Aa-reg-listen
  */
  async selectArbeidsforhold(arbeidsgiver: SimpleOrganisasjonDto) {
    await this.arbeidsforholdSelect.selectOption(arbeidsgiver.orgnr);
  }

  /**
  DEG_SELV: Velg «Annen arbeidsgiver» i Aa-reg-listen for å oppgi org.nr. manuelt
  */
  async selectAnnenArbeidsgiver() {
    await this.arbeidsforholdSelect.selectOption({
      label: translations.oversiktFelles.arbeidsforholdVelgerAnnenArbeidsgiver,
    });
  }

  async assertArbeidsforholdValg(arbeidsgivere: SimpleOrganisasjonDto[]) {
    await expect(this.arbeidsforholdSelect.locator("option")).toHaveText([
      translations.oversiktFelles.arbeidsforholdVelgerPlaceholder,
      ...arbeidsgivere.map((org) => `${org.navn} (${org.orgnr})`),
      translations.oversiktFelles.arbeidsforholdVelgerAnnenArbeidsgiver,
    ]);
  }

  async assertArbeidsforholdSelectNotVisible() {
    await expect(this.arbeidsforholdSelect).toHaveCount(0);
  }

  async assertArbeidsgiverOrgnrInputVisible() {
    await expect(this.arbeidsgiverOrgnrInput).toBeVisible();
  }

  async assertArbeidsgiverOrgnrInputNotVisible() {
    await expect(this.arbeidsgiverOrgnrInput).toHaveCount(0);
  }

  async assertArbeidsforholdFeilmelding() {
    await expect(
      this.page.getByText(
        translations.oversiktFelles.feilVedHentingAvArbeidsforhold,
      ),
    ).toBeVisible();
  }

  async assertArbeidsforholdSelectManglerArbeidsgiverFeil() {
    await expect(this.arbeidsforholdSelect).toHaveAccessibleDescription(
      new RegExp(feilmeldinger.valideringManglerArbeidsgiver),
    );
  }

  /**
  ARBEIDSGIVER/RADGIVER: Select arbeidsgiver from Altinn combobox
  */
  async selectArbeidsgiver(orgName: string) {
    await this.arbeidsgiverCombobox.click();
    await this.page.getByRole("option", { name: new RegExp(orgName) }).click();
  }

  /**
  Åpne arbeidsgivervelgeren og sjekk at hovedenheten er gruppeoverskrift, ikke et valg
  */
  async assertHovedenhetErGruppeoverskrift(
    hovedenhet: SimpleOrganisasjonDto,
    underenheter: SimpleOrganisasjonDto[],
  ) {
    await this.arbeidsgiverCombobox.click();
    const gruppe = this.page.getByRole("group", {
      name: `${hovedenhet.navn} (${hovedenhet.orgnr})`,
    });
    await expect(gruppe).toBeVisible();
    await expect(gruppe.getByRole("option")).toHaveText(
      underenheter.map((org) => `${org.navn} (${org.orgnr})`),
    );
    await expect(
      this.page.getByRole("option", { name: new RegExp(hovedenhet.orgnr) }),
    ).toHaveCount(0);
  }

  /**
  OrganisasjonSoker: velg underenhet når oppgitt orgnr er en hovedenhet
  */
  async assertUnderenhetHjelpetekst(tekst: string, hovedenhetNavn: string) {
    await expect(
      this.page.getByText(tekst.replace("{{navn}}", () => hovedenhetNavn)),
    ).toBeVisible();
  }

  async selectUnderenhet(underenhet: SimpleOrganisasjonDto) {
    await this.underenhetCombobox.click();
    await this.page
      .getByRole("option", { name: `${underenhet.navn} (${underenhet.orgnr})` })
      .click();
  }

  /**
  Click "Ja" on the "Skal du fylle ut for arbeidstaker?" radio
  */
  async selectSkalFylleUtJa() {
    await this.skalFylleUtJaRadio.click();
  }

  /**
  Click "Nei" on the "Skal du fylle ut for arbeidstaker?" radio
  */
  async selectSkalFylleUtNei() {
    await this.skalFylleUtNeiRadio.click();
  }

  /**
  Med fullmakt: Select person from the fullmakt combobox
  */
  async selectArbeidstakerMedFullmakt(personName: string) {
    const fullmaktCombobox = this.page.getByRole("combobox", {
      name:
        this.representasjonstype === Representasjonstype.ANNEN_PERSON
          ? translations.oversiktAnnenPerson.personVelgerLabel
          : translations.oversiktFelles.arbeidstakerMedFullmaktLabel,
    });
    await fullmaktCombobox.click();
    await this.page
      .getByRole("option", { name: new RegExp(personName) })
      .click();
  }

  /**
  Uten fullmakt: Fill in fnr and etternavn, then click Søk
  */
  async fillArbeidstakerUtenFullmakt(fnr: string, etternavn: string) {
    await this.arbeidstakerFnrInput.fill(fnr);
    await this.arbeidstakerEtternavnInput.fill(etternavn);
    await this.arbeidstakerSokButton.click();
  }

  /**
  Wait for the OrganisasjonSoker to resolve and show the org name
  */
  async waitForOrgLookup(orgName: string) {
    await expect(this.page.getByText(orgName)).toBeVisible();
  }

  /**
  OrganisasjonSoker viser "fant ingen"-warning (404)
  */
  async assertOrganisasjonIkkeFunnetIsVisible() {
    await expect(
      this.page.getByText(
        translations.generellValidering.organisasjonIkkeFunnet,
      ),
    ).toBeVisible();
  }

  /**
  OrganisasjonSoker viser tjenestefeil som egen feilmelding under feltet
  */
  async assertOrganisasjonSokFeilIsVisible(melding: string) {
    await expect(
      this.page.getByRole("alert").filter({ hasText: melding }),
    ).toBeVisible();
  }

  /**
   * Org-feltet er IKKE i feiltilstand (rød boks). Skiller den nye
   * warning-oppførselen fra den gamle feilboksen, som satte aria-invalid.
   */
  async assertArbeidsgiverOrgnrIkkeIFeiltilstand() {
    await expect(this.arbeidsgiverOrgnrInput).not.toHaveAttribute(
      "aria-invalid",
      "true",
    );
  }

  /**
  Wait for the verifiser-person response to show verified person
  */
  async waitForPersonVerified(personName: string) {
    await expect(this.page.getByText(personName)).toBeVisible();
  }

  // ============ Validation assertions ============

  async assertStillOnPage() {
    await expect(this.page).toHaveURL(/\/oversikt/);
  }

  async assertValideringManglerArbeidsgiverIsVisible() {
    await expect(
      this.page
        .getByRole("listitem")
        .filter({ hasText: feilmeldinger.valideringManglerArbeidsgiver }),
    ).toBeVisible();
  }

  async assertValideringManglerArbeidstakerIsVisible() {
    await expect(
      this.page
        .getByRole("listitem")
        .filter({ hasText: feilmeldinger.valideringManglerArbeidstaker }),
    ).toBeVisible();
  }

  async assertEttersendelseTekstForRepresentasjonstype() {
    switch (this.representasjonstype) {
      case Representasjonstype.DEG_SELV: {
        await expect(
          this.page.getByText(ettersendelseTekster.degSelv),
        ).toBeVisible();
        const lenke = this.page.getByRole("link", {
          name: ettersendelseTekster.degSelvLenke,
        });
        await expect(lenke).toBeVisible();
        await expect(lenke).toHaveAttribute(
          "href",
          ettersendelseTekster.degSelvLenkeUrl,
        );
        break;
      }
      case Representasjonstype.ARBEIDSGIVER: {
        await expect(
          this.page.getByText(ettersendelseTekster.arbeidsgiver),
        ).toBeVisible();
        break;
      }
      case Representasjonstype.RADGIVER: {
        await expect(
          this.page.getByText(ettersendelseTekster.radgiver),
        ).toBeVisible();
        break;
      }
      case Representasjonstype.ANNEN_PERSON: {
        await expect(
          this.page.getByText(ettersendelseTekster.annenPerson),
        ).toBeVisible();
        break;
      }
    }
  }

  // ============ Historikk søk interactions ============

  async searchHistorikk(searchTerm: string) {
    await this.historikkSearchInput.fill(searchTerm);
    await this.historikkSearchButton.click();
  }

  async clearHistorikkSearch() {
    await this.page
      .getByRole("button", {
        name: akselTranslations.Search.clear,
        exact: true,
      })
      .click();
  }

  async assertHistorikkSearchInputVisible() {
    await expect(this.historikkSearchInput).toBeVisible();
  }

  async assertHistorikkIngenResultater() {
    await expect(
      this.page.getByText(translations.oversiktFelles.historikkIngenResultater),
    ).toBeVisible();
  }

  async assertHistorikkFeilmelding() {
    await expect(
      this.page.getByText(translations.oversiktFelles.historikkFeilmelding),
    ).toBeVisible();
  }

  async assertHistorikkAntallTreff(antall: number) {
    await expect(this.page.getByText(`${antall} treff`)).toBeVisible();
  }

  async assertHistorikkRowVisible(text: string) {
    await expect(this.page.getByRole("cell", { name: text })).toBeVisible();
  }

  async assertHistorikkRowNotVisible(text: string) {
    await expect(this.page.getByRole("cell", { name: text })).not.toBeVisible();
  }

  async assertHistorikkRefnrSaksnummerKolonneVisible() {
    await expect(
      this.page.getByRole("columnheader", {
        name: translations.oversiktFelles.historikkKolonneRefnrSaksnummer,
      }),
    ).toBeVisible();
  }

  async assertHistorikkStatusAvsluttetVisible() {
    await expect(
      this.page.getByText(
        translations.oversiktFelles.historikkStatusAvsluttet,
        {
          exact: true,
        },
      ),
    ).toBeVisible();
  }

  async assertHistorikkStatusVenterArbeidsgiversDelVisible() {
    await expect(
      this.page.getByText(
        translations.oversiktFelles.historikkStatusVenterArbeidsgiversDel,
        { exact: true },
      ),
    ).toBeVisible();
  }

  // ============ Motpart-CTA ============

  /**
   * Start denne FØR goto() — negative assertions er ellers racy mot
   * ventende-queriet som avgjør om banneret rendres.
   */
  ventPaaVentendeMotpartSoknader(): Promise<unknown> {
    return this.page.waitForResponse((response) =>
      response.url().includes("/ventende-motpart-soknader"),
    );
  }

  async assertMotpartCtaVisible(arbeidsgiverNavn: string) {
    await expect(this.motpartCtaHeading(arbeidsgiverNavn)).toBeVisible();
  }

  async assertMotpartCtaBeskrivelseVisible(
    land: string,
    fraDato: string,
    tilDato: string,
  ) {
    const tekst = translations.oversiktDegSelv.motpartCtaBeskrivelse
      .replaceAll("{{land}}", () => land)
      .replaceAll("{{fraDato}}", () => fraDato)
      .replaceAll("{{tilDato}}", () => tilDato);
    await expect(this.page.getByText(tekst)).toBeVisible();
  }

  async assertMotpartCtaNotVisible(arbeidsgiverNavn: string) {
    await expect(this.motpartCtaHeading(arbeidsgiverNavn)).not.toBeVisible();
  }

  async clickMotpartCtaFyllUtDinDel() {
    await this.page
      .getByRole("button", {
        name: translations.oversiktDegSelv.motpartCtaKnapp,
      })
      .click();
  }
}
