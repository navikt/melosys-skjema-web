import { expect, type Locator, type Page } from "@playwright/test";

import { SKJEMA_DEFINISJON_A1 } from "~/constants/skjemaDefinisjonA1";
import {
  Representasjonstype,
  type UtsendingsperiodeOgLandDto,
  type UtsendtArbeidstakerSkjemaDto,
} from "~/types/melosysSkjemaTypes";
import { formatDato } from "~/utils/datoformat";

import {
  apneKalender,
  datePickerTekster,
  selectDateFromCalendar,
  velgDagIApenKalender,
} from "../../utils/datepicker-helpers";
import { E2E_SPRAK, translations } from "../../utils/translations";

// Hent felter fra statiske definisjoner
const utsendingsperiodeOgLand =
  SKJEMA_DEFINISJON_A1.seksjoner.utsendingsperiodeOgLand;
const felter = utsendingsperiodeOgLand.felter;

// Tittel hentes fra i18n, ikke fra skjemadefinisjonen
const stegTittel = translations.utsendingsperiodeOgLandSteg.tittel;

// Feilmeldinger
const feilmeldinger = {
  land: translations.utsendingsperiodeOgLandSteg
    .duMaVelgeHvilketLandArbeidetSkalUtforesI,
  datoErPakrevd: translations.periode.datoErPakrevd,
  datoErForTidlig: translations.periode.datoErForTidlig,
  datoErForSen: translations.periode.datoErForSen,
  tilDatoForFraDato: translations.periode.tilDatoMaVareEtterFraDato,
};

export class UtsendingsperiodeOgLandStegPage {
  readonly page: Page;
  readonly skjema: UtsendtArbeidstakerSkjemaDto;
  readonly heading: Locator;
  readonly utsendelseLandCombobox: Locator;
  readonly fraDatoInput: Locator;
  readonly tilDatoInput: Locator;
  readonly lagreOgFortsettButton: Locator;
  readonly aaregAlert: Locator;

  constructor(page: Page, skjema: UtsendtArbeidstakerSkjemaDto) {
    this.page = page;
    this.skjema = skjema;
    this.heading = page.getByRole("heading", {
      name: stegTittel,
    });
    this.utsendelseLandCombobox = page.getByRole("combobox", {
      name: felter.utsendelseLand.label,
    });
    this.fraDatoInput = page.getByLabel(translations.periode.fraDato);
    this.tilDatoInput = page.getByLabel(translations.periode.tilDato);
    this.lagreOgFortsettButton = page.getByRole("button", {
      name: translations.felles.lagreOgFortsett,
    });
    this.aaregAlert = page.getByRole("alert");
  }

  private preutfyltInfoboksTekst(
    land: string,
    fraDato: string,
    tilDato: string,
  ) {
    return translations.utsendingsperiodeOgLandSteg.preutfyltAvArbeidsgiver
      .replaceAll(
        "{{arbeidsgiverNavn}}",
        () => this.skjema.metadata.arbeidsgiverNavn,
      )
      .replaceAll("{{land}}", () => land)
      .replaceAll("{{fraDato}}", () => fraDato)
      .replaceAll("{{tilDato}}", () => tilDato);
  }

  private aaregVarselTekst() {
    const { representasjonstype, arbeidsgiverNavn, arbeidstakerNavn } =
      this.skjema.metadata;
    const varsel =
      representasjonstype === Representasjonstype.DEG_SELV
        ? translations.aaregVarsel.ingenArbeidsforholdDu
        : translations.aaregVarsel.ingenArbeidsforhold;
    return varsel
      .replaceAll("{{arbeidsgiverNavn}}", () => arbeidsgiverNavn)
      .replaceAll("{{arbeidstakerNavn}}", () => arbeidstakerNavn);
  }

  private fraDatoFieldWrapper() {
    return this.fraDatoInput.locator("..").locator("..");
  }

  private arsvelger() {
    return this.page.getByRole("combobox", { name: datePickerTekster().year });
  }

  private tilDatoFieldWrapper() {
    return this.tilDatoInput.locator("..").locator("..");
  }

  async goto() {
    await this.page.goto(`/skjema/${this.skjema.id}/utsendingsperiode-og-land`);
  }

  async assertIsVisible() {
    await expect(this.heading).toBeVisible();
  }

  async assertAaregVarselIsVisible() {
    await expect(this.page.getByText(this.aaregVarselTekst())).toBeVisible();
    await expect(
      this.aaregAlert.getByText(translations.aaregVarsel.tittel),
    ).toBeVisible();
  }

  async assertAaregVarselIsNotVisible() {
    await expect(this.aaregAlert).not.toBeAttached();
  }

  async focusTilDato() {
    await this.tilDatoInput.focus();
  }

  async assertAaregVarselBeholderFokus() {
    await this.assertAaregVarselIsVisible();
    await expect(this.aaregAlert).toContainText(this.aaregVarselTekst());
    await expect(this.aaregAlert.getByRole("heading")).toBeVisible();
    await expect(this.tilDatoInput).toBeFocused();
  }

  async assertFremgangsindikatorViserUkjenteSteg() {
    const indikator = this.page.getByTestId("fremgangsindikator-ukjente-steg");
    await expect(indikator).toBeVisible();
    await expect(indikator).toContainText(
      translations.felles.stegNummer.replace("{{steg}}", "1"),
    );
  }

  async assertPreutfyltInfoboksVisible(
    land: string,
    fraDato: string,
    tilDato: string,
  ) {
    await expect(
      this.page.getByText(this.preutfyltInfoboksTekst(land, fraDato, tilDato)),
    ).toBeVisible();
  }

  async assertPreutfyltInfoboksNotVisible() {
    await expect(
      this.page.getByText(
        translations.utsendingsperiodeOgLandSteg.preutfyltAvArbeidsgiver.split(
          "{{arbeidsgiverNavn}}",
          1,
        )[0] ?? "Arbeidsgiveren din, ",
      ),
    ).not.toBeVisible();
  }

  async assertLandValgt(landKode: string) {
    await expect(this.utsendelseLandCombobox).toHaveValue(landKode);
  }

  async assertLesevisningVisible(landNavn: string) {
    await expect(
      this.page.getByRole("button", {
        name: translations.utsendingsperiodeOgLandSteg.endreLandEllerPeriode,
      }),
    ).toBeVisible();
    await expect(this.page.getByText(landNavn, { exact: true })).toBeVisible();
    await expect(this.utsendelseLandCombobox).not.toBeVisible();
  }

  async assertArbeidsgiverOppgaLandVisible(land: string) {
    await expect(
      this.page.getByText(
        translations.utsendingsperiodeOgLandSteg.arbeidsgiverOppgaLand.replaceAll(
          "{{land}}",
          () => land,
        ),
      ),
    ).toBeVisible();
  }

  async assertArbeidsgiverOppgaPeriodeVisible(
    fraDato: string,
    tilDato: string,
  ) {
    await expect(
      this.page.getByText(
        translations.utsendingsperiodeOgLandSteg.arbeidsgiverOppgaPeriode
          .replaceAll("{{fraDato}}", () => fraDato)
          .replaceAll("{{tilDato}}", () => tilDato),
      ),
    ).toBeVisible();
  }

  async clickEndreLandEllerPeriode() {
    await this.page
      .getByRole("button", {
        name: translations.utsendingsperiodeOgLandSteg.endreLandEllerPeriode,
      })
      .click();
  }

  async assertFraDatoValue(dato: string) {
    await expect(this.fraDatoInput).toHaveValue(dato);
  }

  async velgLand(land: { label: string; value: string }) {
    await this.utsendelseLandCombobox.selectOption(land);
  }

  /**
  Statlig arbeidsgiver velger land i en søkbar flervalgsliste i stedet for en nedtrekksliste.
  */
  async velgFlereLand(landNavn: string[]) {
    for (const navn of landNavn) {
      await this.utsendelseLandCombobox.fill(navn);
      await this.page.getByRole("option", { name: navn, exact: true }).click();
    }
  }

  async assertKanVelgeFlereLand() {
    await expect(
      this.page.getByText(
        translations.utsendingsperiodeOgLandSteg.duKanVelgeFlereLand,
      ),
    ).toBeVisible();
  }

  async assertKanIkkeVelgeFlereLand() {
    await expect(this.utsendelseLandCombobox).toBeVisible();
    await expect(
      this.page.getByText(
        translations.utsendingsperiodeOgLandSteg.duKanVelgeFlereLand,
      ),
    ).not.toBeVisible();
  }

  async lagreOgFortsett() {
    await this.lagreOgFortsettButton.click();
  }

  async lagreOgFortsettAndWaitForApiRequest() {
    const requestPromise = this.page.waitForRequest(
      `/api/skjema/utsendt-arbeidstaker/${this.skjema.id}/utsendingsperiode-og-land`,
    );
    await this.lagreOgFortsett();
    return await requestPromise;
  }

  async lagreOgFortsettAndExpectPayload(
    expectedPayload: UtsendingsperiodeOgLandDto,
  ) {
    const apiCall = await this.lagreOgFortsettAndWaitForApiRequest();
    expect(apiCall.postDataJSON()).toStrictEqual(expectedPayload);
    return apiCall;
  }

  async assertNavigatedToNextStep() {
    await expect(this.page).toHaveURL(
      `/skjema/${this.skjema.id}/arbeidssituasjon`,
    );
  }

  async assertStillOnStep() {
    await expect(this.page).toHaveURL(
      `/skjema/${this.skjema.id}/utsendingsperiode-og-land`,
    );
  }

  async fillFraDato(date: string) {
    await selectDateFromCalendar(this.page, this.fraDatoInput, date);
  }

  async fillTilDato(date: string) {
    await this.tilDatoInput.fill(date);
    await this.tilDatoInput.blur();
  }

  async skrivInnFraDato(date: string) {
    await this.fraDatoInput.fill(date);
    await this.fraDatoInput.blur();
  }

  async assertFraDatoErForTidligIsVisible(isoGrense: string) {
    await expect(
      this.fraDatoFieldWrapper().getByText(
        feilmeldinger.datoErForTidlig.replaceAll("{{dato}}", () =>
          formatDato(isoGrense, E2E_SPRAK),
        ),
      ),
    ).toBeVisible();
  }

  async assertFraDatoErForSenIsVisible(isoGrense: string) {
    await expect(
      this.fraDatoFieldWrapper().getByText(
        feilmeldinger.datoErForSen.replaceAll("{{dato}}", () =>
          formatDato(isoGrense, E2E_SPRAK),
        ),
      ),
    ).toBeVisible();
  }

  async assertLandFeilmeldingIsVisible() {
    await expect(this.page.getByText(feilmeldinger.land)).toBeVisible();
  }

  async assertLandFeilmeldingIsNotVisible() {
    await expect(this.page.getByText(feilmeldinger.land)).not.toBeVisible();
  }

  async assertFraDatoErPakrevdIsVisible() {
    await expect(
      this.fraDatoFieldWrapper().getByText(feilmeldinger.datoErPakrevd),
    ).toBeVisible();
  }

  async assertFraDatoErPakrevdIsNotVisible() {
    await expect(
      this.fraDatoFieldWrapper().getByText(feilmeldinger.datoErPakrevd),
    ).not.toBeVisible();
  }

  async assertTilDatoErPakrevdIsVisible() {
    await expect(
      this.tilDatoFieldWrapper().getByText(feilmeldinger.datoErPakrevd),
    ).toBeVisible();
  }

  async assertTilDatoErPakrevdIsNotVisible() {
    await expect(
      this.tilDatoFieldWrapper().getByText(feilmeldinger.datoErPakrevd),
    ).not.toBeVisible();
  }

  async assertTilDatoForFraDatoFeilmeldingIsVisible() {
    await expect(
      this.page.getByText(feilmeldinger.tilDatoForFraDato),
    ).toBeVisible();
  }

  async apneFraDatoKalender() {
    await apneKalender(this.fraDatoInput);
  }

  async apneTilDatoKalender() {
    await apneKalender(this.tilDatoInput);
  }

  async assertArsvelgerViserAr(forsteAr: number, sisteAr: number) {
    const forventedeAr = Array.from(
      { length: sisteAr - forsteAr + 1 },
      (_, index) => String(forsteAr + index),
    );
    await expect(this.arsvelger().locator("option")).toHaveText(forventedeAr);
  }

  async velgArIKalender(ar: number) {
    await this.arsvelger().selectOption(String(ar));
  }

  async velgDagIKalender(dag: number) {
    await velgDagIApenKalender(this.page, dag);
  }
}
