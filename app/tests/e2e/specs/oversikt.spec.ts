import { OpprettetVia, Representasjonstype } from "~/types/melosysSkjemaTypes";

import {
  interceptOpprettSoknad,
  mockGetEregOrganisasjonMedJuridiskEnhet,
  mockGetEregOrganisasjonMedJuridiskEnhetFeiler,
  mockGetUnderenheter,
  mockHentTilganger,
  mockHentTilgangerFeiler,
  mockPersonerMedFullmakt,
  mockPersonerMedFullmaktFeiler,
  mockVerifiserPerson,
  setupApiMocksForOversikt,
} from "../fixtures/api-mocks";
import { expect, test } from "../fixtures/test";
import {
  emptyInnsendteSoknader,
  emptyUtkastListe,
  korrektFormatertOrgnr,
  korrektFormatertOrgnr2,
  testArbeidsgiverOrganization,
  testArbeidstakerUtenFullmakt,
  testEregHovedenhet,
  testEregOrganisasjon,
  testHovedenhet,
  testInnsendteSoknader,
  testOpprettSoknadResponseId,
  testOrganization,
  testPersonMedFullmakt,
  testRadgiverfirmaOrganisasjon,
  testRadgiverfirmaOrgnr,
  testUnderenheter,
  testUnderenheterIAltinn,
  testUserInfo,
  testUtkastListe,
  testVerifiserPersonResponse,
} from "../fixtures/test-data";
import { OversiktPage } from "../pages/oversikt/oversikt.page";
import { SkjemaStartPage } from "../pages/skjema/skjema-start.page";
import { translations } from "../utils/translations";

test.describe("Oversikt", () => {
  test("Viser oversiktssiden for DEG_SELV med start-søknad-knapp", async ({
    page,
  }) => {
    await setupApiMocksForOversikt(
      page,
      testUserInfo,
      [],
      emptyUtkastListe,
      emptyInnsendteSoknader,
    );

    const oversiktPage = new OversiktPage(page, Representasjonstype.DEG_SELV);
    await oversiktPage.goto();
    await oversiktPage.assertIsVisible();
    await oversiktPage.assertStartSoknadVisible();
    await oversiktPage.assertDegSelvInfoVisible();
  });

  test("Viser utkastliste når det finnes påbegynte søknader", async ({
    page,
  }) => {
    await setupApiMocksForOversikt(
      page,
      testUserInfo,
      [],
      testUtkastListe,
      emptyInnsendteSoknader,
    );

    const oversiktPage = new OversiktPage(page, Representasjonstype.DEG_SELV);
    await oversiktPage.goto();
    await oversiktPage.assertIsVisible();
    await oversiktPage.assertUtkastListVisible();
  });

  for (const utkast of [emptyUtkastListe, testUtkastListe]) {
    test(`Rendrer ikke utkastlisten før svaret med ${utkast.antall} utkast er hentet`, async ({
      page,
    }) => {
      await setupApiMocksForOversikt(
        page,
        testUserInfo,
        [],
        utkast,
        emptyInnsendteSoknader,
      );

      let frigiSvar!: () => void;
      // eslint-disable-next-line unicorn/prefer-promise-with-resolvers -- Prosjektet bruker ES2023, uten Promise.withResolvers.
      const svarKlart = new Promise<void>((resolve) => {
        frigiSvar = resolve;
      });
      const utkastUrl = /\/api\/skjema\/utsendt-arbeidstaker\/utkast/;
      await page.route(utkastUrl, async (route) => {
        await svarKlart;
        await route.fallback();
      });
      const foresporsel = page.waitForRequest(utkastUrl);
      const svar = page.waitForResponse(utkastUrl);
      const oversiktPage = new OversiktPage(page, Representasjonstype.DEG_SELV);

      await oversiktPage.goto();
      await foresporsel;
      await oversiktPage.assertIsVisible();
      try {
        await oversiktPage.assertUtkastListNotRendered();
      } finally {
        frigiSvar();
        const respons = await svar;
        await respons.finished();
      }

      if (utkast.antall === 0) {
        await oversiktPage.assertUtkastListNotRendered();
      } else {
        await oversiktPage.assertUtkastListVisible();
      }
    });
  }

  test("Viser innsendte søknader-tabell når det finnes innsendte søknader", async ({
    page,
  }) => {
    await setupApiMocksForOversikt(
      page,
      testUserInfo,
      [testOrganization],
      emptyUtkastListe,
      testInnsendteSoknader,
    );

    const oversiktPage = new OversiktPage(
      page,
      Representasjonstype.ARBEIDSGIVER,
    );
    await oversiktPage.goto();
    await oversiktPage.assertIsVisible();
    await oversiktPage.assertHistorikkVisible();

    // Refnr./saksnummer-kolonne med verdi fra fixture
    await oversiktPage.assertHistorikkRefnrSaksnummerKolonneVisible();
    await oversiktPage.assertHistorikkRowVisible("MEL-123456");

    // Saksstatus MOTTATT + motpartStatus VENTER for arbeidstakers del
    // → badge "Venter på arbeidsgivers del"
    await oversiktPage.assertHistorikkStatusVenterArbeidsgiversDelVisible();
  });

  test("Viser start-søknad-skjema med arbeidsgivervalg for ARBEIDSGIVER", async ({
    page,
  }) => {
    await setupApiMocksForOversikt(
      page,
      testUserInfo,
      [testOrganization],
      emptyUtkastListe,
      emptyInnsendteSoknader,
    );
    await mockHentTilganger(page, [testOrganization]);

    const oversiktPage = new OversiktPage(
      page,
      Representasjonstype.ARBEIDSGIVER,
    );
    await oversiktPage.goto();
    await oversiktPage.assertIsVisible();
    await oversiktPage.assertStartSoknadVisible();
    await oversiktPage.assertDegSelvInfoNotVisible();
  });

  test("ARBEIDSGIVER: arbeidsgivervelgeren viser hovedenheten som gruppeoverskrift over underenhetene", async ({
    page,
  }) => {
    await setupApiMocksForOversikt(
      page,
      testUserInfo,
      testUnderenheterIAltinn,
      emptyUtkastListe,
      emptyInnsendteSoknader,
    );
    await mockHentTilganger(page, testUnderenheterIAltinn);

    const oversiktPage = new OversiktPage(
      page,
      Representasjonstype.ARBEIDSGIVER,
    );
    await oversiktPage.goto();
    await oversiktPage.assertIsVisible();
    await oversiktPage.assertHovedenhetErGruppeoverskrift(
      testHovedenhet,
      testUnderenheter,
    );
  });
});

test.describe("Oversikt — feilhåndtering ved API-feil", () => {
  test("ARBEIDSGIVER: viser feilmelding når Altinn-kallet feiler (ikke tom velger)", async ({
    page,
  }) => {
    await setupApiMocksForOversikt(
      page,
      testUserInfo,
      [],
      emptyUtkastListe,
      emptyInnsendteSoknader,
    );
    // Overstyrer 200-mocken fra setup (LIFO): hentTilganger skal feile med 500
    await mockHentTilgangerFeiler(page);

    const oversiktPage = new OversiktPage(
      page,
      Representasjonstype.ARBEIDSGIVER,
    );
    await oversiktPage.goto();
    await oversiktPage.assertIsVisible();
    await oversiktPage.assertArbeidsgiverFeilmelding();
    // Start-søknad-knappen skal ikke vises når arbeidsgivervelgeren ikke kunne lastes
    await expect(oversiktPage.startSoknadButton).not.toBeVisible();
  });

  test("ANNEN_PERSON: viser feilmelding når fullmaktskallet feiler (ikke «ingen fullmakter»)", async ({
    page,
  }) => {
    await setupApiMocksForOversikt(
      page,
      testUserInfo,
      [],
      emptyUtkastListe,
      emptyInnsendteSoknader,
    );
    await mockPersonerMedFullmaktFeiler(page);

    const oversiktPage = new OversiktPage(
      page,
      Representasjonstype.ANNEN_PERSON,
    );
    await oversiktPage.goto();
    await oversiktPage.assertIsVisible();
    await oversiktPage.assertFullmaktFeilmelding();
  });

  test("DEG_SELV: feil i organisasjonsoppslaget vises som feilmelding, ikke som feil i feltet", async ({
    page,
  }) => {
    await setupApiMocksForOversikt(
      page,
      testUserInfo,
      [],
      emptyUtkastListe,
      emptyInnsendteSoknader,
    );
    await mockGetEregOrganisasjonMedJuridiskEnhetFeiler(page);

    const oversiktPage = new OversiktPage(page, Representasjonstype.DEG_SELV);
    await oversiktPage.goto();
    await oversiktPage.assertIsVisible();

    await oversiktPage.fillArbeidsgiverOrgnr(korrektFormatertOrgnr);
    await oversiktPage.assertOrganisasjonSokFeilIsVisible(
      translations.generellValidering.feilVedSok,
    );
    await oversiktPage.assertArbeidsgiverOrgnrIkkeIFeiltilstand();
  });

  test("DEG_SELV: rate limit i organisasjonsoppslaget gir egen feilmelding", async ({
    page,
  }) => {
    await setupApiMocksForOversikt(
      page,
      testUserInfo,
      [],
      emptyUtkastListe,
      emptyInnsendteSoknader,
    );
    await mockGetEregOrganisasjonMedJuridiskEnhetFeiler(page, 429);

    const oversiktPage = new OversiktPage(page, Representasjonstype.DEG_SELV);
    await oversiktPage.goto();
    await oversiktPage.assertIsVisible();

    await oversiktPage.fillArbeidsgiverOrgnr(korrektFormatertOrgnr);
    await oversiktPage.assertOrganisasjonSokFeilIsVisible(
      translations.generellValidering.rateLimitOverskredet,
    );
    await oversiktPage.assertArbeidsgiverOrgnrIkkeIFeiltilstand();
  });
});

test.describe("Oversikt — Ettersendelse-tekst i GuidePanel", () => {
  test("DEG_SELV: viser ettersendelsestekst med lenke til nav.no", async ({
    page,
  }) => {
    await setupApiMocksForOversikt(
      page,
      testUserInfo,
      [],
      emptyUtkastListe,
      emptyInnsendteSoknader,
    );

    const oversiktPage = new OversiktPage(page, Representasjonstype.DEG_SELV);
    await oversiktPage.goto();
    await oversiktPage.assertIsVisible();
    await oversiktPage.assertEttersendelseTekstForRepresentasjonstype();
  });

  test("ARBEIDSGIVER: viser ettersendelsestekst uten lenke", async ({
    page,
  }) => {
    await setupApiMocksForOversikt(
      page,
      testUserInfo,
      [testOrganization],
      emptyUtkastListe,
      emptyInnsendteSoknader,
    );
    await mockHentTilganger(page, [testOrganization]);

    const oversiktPage = new OversiktPage(
      page,
      Representasjonstype.ARBEIDSGIVER,
    );
    await oversiktPage.goto();
    await oversiktPage.assertIsVisible();
    await oversiktPage.assertEttersendelseTekstForRepresentasjonstype();
  });

  test("RÅDGIVER: viser ettersendelsestekst uten lenke", async ({ page }) => {
    await setupApiMocksForOversikt(
      page,
      testUserInfo,
      [testArbeidsgiverOrganization],
      emptyUtkastListe,
      emptyInnsendteSoknader,
    );
    await mockHentTilganger(page, [testArbeidsgiverOrganization]);
    await mockGetEregOrganisasjonMedJuridiskEnhet(
      page,
      testRadgiverfirmaOrganisasjon,
    );

    const oversiktPage = new OversiktPage(page, Representasjonstype.RADGIVER);
    await oversiktPage.gotoWithRadgiver(testRadgiverfirmaOrgnr);
    await oversiktPage.assertIsVisible();
    await oversiktPage.assertEttersendelseTekstForRepresentasjonstype();
  });

  test("ANNEN_PERSON: viser ettersendelsestekst uten lenke", async ({
    page,
  }) => {
    await setupApiMocksForOversikt(
      page,
      testUserInfo,
      [],
      emptyUtkastListe,
      emptyInnsendteSoknader,
    );

    const oversiktPage = new OversiktPage(
      page,
      Representasjonstype.ANNEN_PERSON,
    );
    await oversiktPage.goto();
    await oversiktPage.assertIsVisible();
    await oversiktPage.assertEttersendelseTekstForRepresentasjonstype();
  });
});

test.describe("Oversikt — Start søknad POST-payload", () => {
  test("DEG_SELV: sender korrekt payload med arbeidstaker fra innlogget bruker", async ({
    page,
  }) => {
    // Setup mocks
    await setupApiMocksForOversikt(
      page,
      testUserInfo,
      [],
      emptyUtkastListe,
      emptyInnsendteSoknader,
    );
    await mockGetEregOrganisasjonMedJuridiskEnhet(page, testEregOrganisasjon);
    await mockPersonerMedFullmakt(page, []);
    const requestBodyPromise = interceptOpprettSoknad(
      page,
      testOpprettSoknadResponseId,
    );

    // Navigate and fill form
    const oversiktPage = new OversiktPage(page, Representasjonstype.DEG_SELV);
    await oversiktPage.goto();
    await oversiktPage.assertIsVisible();

    // Type valid org number — OrganisasjonSoker auto-fires lookup on 9 digits
    await oversiktPage.fillArbeidsgiverOrgnr(korrektFormatertOrgnr);
    await oversiktPage.waitForOrgLookup(testEregOrganisasjon.organisasjon.navn);

    // Submit
    await oversiktPage.clickStartSoknad();
    await new SkjemaStartPage(page).bekreftOgStart(
      oversiktPage.representasjonstype,
    );
    const requestBody = await requestBodyPromise;

    // Assert POST payload
    expect(requestBody).toEqual({
      opprettetVia: OpprettetVia.ORDINAER,
      representasjonstype: Representasjonstype.DEG_SELV,
      arbeidsgiver: {
        orgnr: testEregOrganisasjon.organisasjon.orgnr,
        navn: testEregOrganisasjon.organisasjon.navn,
      },
      arbeidstaker: {
        fnr: testUserInfo.userId,
        etternavn: testUserInfo.name,
      },
    });
  });

  test("DEG_SELV: orgnr til en hovedenhet gir valg av underenhet, og underenheten sendes", async ({
    page,
  }) => {
    await setupApiMocksForOversikt(
      page,
      testUserInfo,
      [],
      emptyUtkastListe,
      emptyInnsendteSoknader,
    );
    await mockGetEregOrganisasjonMedJuridiskEnhet(page, testEregHovedenhet);
    await mockGetUnderenheter(page, testUnderenheter);
    await mockPersonerMedFullmakt(page, []);
    const requestBodyPromise = interceptOpprettSoknad(
      page,
      testOpprettSoknadResponseId,
    );

    const oversiktPage = new OversiktPage(page, Representasjonstype.DEG_SELV);
    await oversiktPage.goto();
    await oversiktPage.assertIsVisible();

    await oversiktPage.fillArbeidsgiverOrgnr(korrektFormatertOrgnr2);
    await oversiktPage.assertUnderenhetHjelpetekst(
      translations.oversiktFelles.underenhetVelgerInfoDegSelv,
      testHovedenhet.navn,
    );
    const valgtUnderenhet = testUnderenheter[1]!;
    await oversiktPage.selectUnderenhet(valgtUnderenhet);

    await oversiktPage.clickStartSoknad();
    await new SkjemaStartPage(page).bekreftOgStart(
      oversiktPage.representasjonstype,
    );
    const requestBody = await requestBodyPromise;

    expect(requestBody).toEqual({
      opprettetVia: OpprettetVia.ORDINAER,
      representasjonstype: Representasjonstype.DEG_SELV,
      arbeidsgiver: valgtUnderenhet,
      arbeidstaker: {
        fnr: testUserInfo.userId,
        etternavn: testUserInfo.name,
      },
    });
  });

  test("ARBEIDSGIVER uten fullmakt: sender korrekt payload med manuelt oppgitt arbeidstaker", async ({
    page,
  }) => {
    // Setup mocks
    await setupApiMocksForOversikt(
      page,
      testUserInfo,
      [testArbeidsgiverOrganization],
      emptyUtkastListe,
      emptyInnsendteSoknader,
    );
    await mockHentTilganger(page, [testArbeidsgiverOrganization]);
    await mockPersonerMedFullmakt(page, []);
    await mockVerifiserPerson(page, testVerifiserPersonResponse);
    const requestBodyPromise = interceptOpprettSoknad(
      page,
      testOpprettSoknadResponseId,
    );

    // Navigate
    const oversiktPage = new OversiktPage(
      page,
      Representasjonstype.ARBEIDSGIVER,
    );
    await oversiktPage.goto();
    await oversiktPage.assertIsVisible();

    // Single arbeidsgiver is pre-selected (only one in Altinn list)
    // Select "Nei" for fullmakt radio
    await oversiktPage.selectSkalFylleUtNei();

    // Fill arbeidstaker fnr + etternavn and click Søk
    await oversiktPage.fillArbeidstakerUtenFullmakt(
      testArbeidstakerUtenFullmakt.fnr,
      testArbeidstakerUtenFullmakt.etternavn,
    );
    await oversiktPage.waitForPersonVerified(testVerifiserPersonResponse.navn);

    // Submit
    await oversiktPage.clickStartSoknad();
    // Introsiden viser verifisert fullt navn, ikke bare innskrevet etternavn
    await expect(
      page.getByText(
        `${testVerifiserPersonResponse.navn} (${testArbeidstakerUtenFullmakt.fnr})`,
      ),
    ).toBeVisible();
    await new SkjemaStartPage(page).bekreftOgStart(
      oversiktPage.representasjonstype,
    );
    const requestBody = await requestBodyPromise;

    // Assert POST payload — skalFylleUtForArbeidstaker=false means no fullmakt transform
    expect(requestBody).toEqual({
      opprettetVia: OpprettetVia.ORDINAER,
      representasjonstype: Representasjonstype.ARBEIDSGIVER,
      arbeidsgiver: {
        orgnr: testArbeidsgiverOrganization.orgnr,
        navn: testArbeidsgiverOrganization.navn,
      },
      arbeidstaker: {
        fnr: testArbeidstakerUtenFullmakt.fnr,
        etternavn: testArbeidstakerUtenFullmakt.etternavn,
      },
    });
  });

  test("ARBEIDSGIVER med fullmakt: sender korrekt payload med fullmaktsarbeidstaker", async ({
    page,
  }) => {
    // Setup mocks
    await setupApiMocksForOversikt(
      page,
      testUserInfo,
      [testArbeidsgiverOrganization],
      emptyUtkastListe,
      emptyInnsendteSoknader,
    );
    await mockHentTilganger(page, [testArbeidsgiverOrganization]);
    await mockPersonerMedFullmakt(page, [testPersonMedFullmakt]);
    const requestBodyPromise = interceptOpprettSoknad(
      page,
      testOpprettSoknadResponseId,
    );

    // Navigate
    const oversiktPage = new OversiktPage(
      page,
      Representasjonstype.ARBEIDSGIVER,
    );
    await oversiktPage.goto();
    await oversiktPage.assertIsVisible();

    // Select "Ja" for fullmakt radio
    await oversiktPage.selectSkalFylleUtJa();
    await expect(
      page.getByRole("combobox", {
        name: translations.oversiktFelles.arbeidstakerMedFullmaktLabel,
      }),
    ).toBeVisible();

    // Select person from fullmakt combobox
    await oversiktPage.selectArbeidstakerMedFullmakt(
      testPersonMedFullmakt.navn,
    );

    // Submit
    await oversiktPage.clickStartSoknad();
    await new SkjemaStartPage(page).bekreftOgStart(
      oversiktPage.representasjonstype,
    );
    const requestBody = await requestBodyPromise;

    // Assert POST payload — skalFylleUtForArbeidstaker=true triggers ARBEIDSGIVER_MED_FULLMAKT
    expect(requestBody).toEqual({
      opprettetVia: OpprettetVia.ORDINAER,
      representasjonstype: Representasjonstype.ARBEIDSGIVER_MED_FULLMAKT,
      arbeidsgiver: {
        orgnr: testArbeidsgiverOrganization.orgnr,
        navn: testArbeidsgiverOrganization.navn,
      },
      arbeidstaker: {
        fnr: testPersonMedFullmakt.fnr,
        etternavn: testPersonMedFullmakt.navn,
      },
    });
  });

  test("RÅDGIVER uten fullmakt: sender korrekt payload med rådgiverfirma", async ({
    page,
  }) => {
    // Setup mocks
    await setupApiMocksForOversikt(
      page,
      testUserInfo,
      [testArbeidsgiverOrganization],
      emptyUtkastListe,
      emptyInnsendteSoknader,
    );
    await mockHentTilganger(page, [testArbeidsgiverOrganization]);
    await mockGetEregOrganisasjonMedJuridiskEnhet(
      page,
      testRadgiverfirmaOrganisasjon,
    );
    await mockPersonerMedFullmakt(page, []);
    await mockVerifiserPerson(page, testVerifiserPersonResponse);
    const requestBodyPromise = interceptOpprettSoknad(
      page,
      testOpprettSoknadResponseId,
    );

    // Navigate with rådgiver context
    const oversiktPage = new OversiktPage(page, Representasjonstype.RADGIVER);
    await oversiktPage.gotoWithRadgiver(testRadgiverfirmaOrgnr);
    await oversiktPage.assertIsVisible();

    // Select arbeidsgiver from combobox
    await oversiktPage.selectArbeidsgiver(testArbeidsgiverOrganization.navn);

    // Select "Nei" for fullmakt radio (RÅDGIVER defaults to Ja, so we switch to Nei)
    await oversiktPage.selectSkalFylleUtNei();

    // Fill arbeidstaker manually
    await oversiktPage.fillArbeidstakerUtenFullmakt(
      testArbeidstakerUtenFullmakt.fnr,
      testArbeidstakerUtenFullmakt.etternavn,
    );
    await oversiktPage.waitForPersonVerified(testVerifiserPersonResponse.navn);

    // Submit
    await oversiktPage.clickStartSoknad();
    await new SkjemaStartPage(page).bekreftOgStart(
      oversiktPage.representasjonstype,
    );
    const requestBody = await requestBodyPromise;

    // Assert POST payload — includes radgiverfirma, no fullmakt transform
    expect(requestBody).toEqual({
      opprettetVia: OpprettetVia.ORDINAER,
      representasjonstype: Representasjonstype.RADGIVER,
      radgiverfirma: {
        orgnr: testRadgiverfirmaOrganisasjon.juridiskEnhet.orgnr,
        navn: testRadgiverfirmaOrganisasjon.juridiskEnhet.navn,
      },
      arbeidsgiver: {
        orgnr: testArbeidsgiverOrganization.orgnr,
        navn: testArbeidsgiverOrganization.navn,
      },
      arbeidstaker: {
        fnr: testArbeidstakerUtenFullmakt.fnr,
        etternavn: testArbeidstakerUtenFullmakt.etternavn,
      },
    });
  });

  test("RÅDGIVER med fullmakt: sender korrekt payload med fullmaktsarbeidstaker og rådgiverfirma", async ({
    page,
  }) => {
    // Setup mocks
    await setupApiMocksForOversikt(
      page,
      testUserInfo,
      [testArbeidsgiverOrganization],
      emptyUtkastListe,
      emptyInnsendteSoknader,
    );
    await mockHentTilganger(page, [testArbeidsgiverOrganization]);
    await mockGetEregOrganisasjonMedJuridiskEnhet(
      page,
      testRadgiverfirmaOrganisasjon,
    );
    await mockPersonerMedFullmakt(page, [testPersonMedFullmakt]);
    const requestBodyPromise = interceptOpprettSoknad(
      page,
      testOpprettSoknadResponseId,
    );

    // Navigate with rådgiver context
    const oversiktPage = new OversiktPage(page, Representasjonstype.RADGIVER);
    await oversiktPage.gotoWithRadgiver(testRadgiverfirmaOrgnr);
    await oversiktPage.assertIsVisible();

    // Select arbeidsgiver from combobox
    await oversiktPage.selectArbeidsgiver(testArbeidsgiverOrganization.navn);

    // RÅDGIVER defaults to skalFylleUtForArbeidstaker=true, so "Ja" is pre-selected
    // Select person from fullmakt combobox
    await oversiktPage.selectArbeidstakerMedFullmakt(
      testPersonMedFullmakt.navn,
    );

    // Submit
    await oversiktPage.clickStartSoknad();
    await new SkjemaStartPage(page).bekreftOgStart(
      oversiktPage.representasjonstype,
    );
    const requestBody = await requestBodyPromise;

    // Assert POST payload — includes radgiverfirma, fullmakt transform applies
    expect(requestBody).toEqual({
      opprettetVia: OpprettetVia.ORDINAER,
      representasjonstype: Representasjonstype.RADGIVER_MED_FULLMAKT,
      radgiverfirma: {
        orgnr: testRadgiverfirmaOrganisasjon.juridiskEnhet.orgnr,
        navn: testRadgiverfirmaOrganisasjon.juridiskEnhet.navn,
      },
      arbeidsgiver: {
        orgnr: testArbeidsgiverOrganization.orgnr,
        navn: testArbeidsgiverOrganization.navn,
      },
      arbeidstaker: {
        fnr: testPersonMedFullmakt.fnr,
        etternavn: testPersonMedFullmakt.navn,
      },
    });
  });
});
