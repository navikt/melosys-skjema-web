// Test data constants that can be reused across tests

import { SKJEMA_DEFINISJON_A1 } from "~/constants/skjemaDefinisjonA1";
import type { UserInfo } from "~/httpClients/dekoratorenClient";
import {
  type ArbeidsgiverMedFullmaktMetadata,
  type ArbeidsgiverMetadata,
  type DegSelvMetadata,
  type InnsendteSoknaderResponse,
  type InnsendtSkjemaResponse,
  LandKode,
  MotpartStatus,
  type OrganisasjonDto,
  type OrganisasjonMedJuridiskEnhetDto,
  type PersonMedFullmaktDto,
  Representasjonstype,
  Saksstatus,
  type SimpleOrganisasjonDto,
  Skjemadel,
  type SkjemaInnsendtKvittering,
  SkjemaStatus,
  SkjemaType,
  type UtkastListeResponse,
  type UtsendtArbeidstakerSkjemaDto,
  type VentendeMotpartSoknaderResponse,
} from "~/types/melosysSkjemaTypes";
import { toSprak } from "~/utils/languages";

import { E2E_SPRAK } from "../utils/translations";

// Gyldige organisasjonsnummer (MOD11-validert)
export const korrektFormatertOrgnr = "974760673";
export const korrektFormatertOrgnr2 = "910253158";

export const testOrganization: OrganisasjonDto = {
  orgnr: "123456789",
  navn: "Test Bedrift AS",
  organisasjonsform: "BEDR",
};

export const testUserInfo: UserInfo = {
  userId: "12345678901",
  name: "Test Bruker",
};

export const testArbeidsgiverSkjemaId = "test-arbeidsgiver-skjema-id";
export const testArbeidstakerSkjemaId = "test-arbeidstaker-skjema-id";

export const testArbeidsgiverSkjema: UtsendtArbeidstakerSkjemaDto = {
  utkastReinitialisert: false,
  skjemaDefinisjonVersjon: "2",
  id: testArbeidsgiverSkjemaId,
  orgnr: "123456789",
  fnr: "",
  status: SkjemaStatus.UTKAST,
  type: SkjemaType.UTSENDT_ARBEIDSTAKER,
  opprettetDato: "2026-01-15T10:00:00Z",
  endretDato: "2026-01-16T14:30:00Z",
  metadata: {
    metadatatype: "ArbeidsgiverMetadata",
    representasjonstype: Representasjonstype.ARBEIDSGIVER,
    juridiskEnhetOrgnr: "123456789",
    arbeidsgiverNavn: "Test Bedrift AS",
    arbeidstakerNavn: "Test Bruker",
    skjemadel: Skjemadel.ARBEIDSGIVERS_DEL,
    erStatligArbeidsgiver: false,
    erNorskregistrertUtenlandskForetak: false,
    antallAnsatte: 50,
  } as ArbeidsgiverMetadata,
  data: {
    type: "UTSENDT_ARBEIDSTAKER_ARBEIDSGIVERS_DEL",
  },
};

/**
Arbeidsgivers del der utsendelseslandet er valgt, slik at arbeidssted på land har ett land å spørre om
*/
export const testArbeidsgiverSkjemaMedUtsendelseLand: UtsendtArbeidstakerSkjemaDto =
  {
    ...testArbeidsgiverSkjema,
    data: {
      type: "UTSENDT_ARBEIDSTAKER_ARBEIDSGIVERS_DEL",
      utsendingsperiodeOgLand: {
        utsendelseLand: [LandKode.SE],
        utsendelsePeriode: { fraDato: "2026-01-01", tilDato: "2026-12-31" },
      },
    },
  };

export const testArbeidstakerSkjema: UtsendtArbeidstakerSkjemaDto = {
  utkastReinitialisert: false,
  skjemaDefinisjonVersjon: "2",
  id: testArbeidstakerSkjemaId,
  fnr: testUserInfo.userId,
  orgnr: "",
  status: SkjemaStatus.UTKAST,
  type: SkjemaType.UTSENDT_ARBEIDSTAKER,
  opprettetDato: "2026-01-15T10:00:00Z",
  endretDato: "2026-01-16T14:30:00Z",
  metadata: {
    metadatatype: "DegSelvMetadata",
    representasjonstype: Representasjonstype.DEG_SELV,
    juridiskEnhetOrgnr: "123456789",
    arbeidsgiverNavn: "Test Bedrift AS",
    arbeidstakerNavn: "Test Bruker",
    skjemadel: Skjemadel.ARBEIDSTAKERS_DEL,
  } as DegSelvMetadata,
  data: {
    type: "UTSENDT_ARBEIDSTAKER_ARBEIDSTAKERS_DEL",
  },
};

export const testArbeidstakerSkjemaFraMotpartCta: UtsendtArbeidstakerSkjemaDto =
  {
    ...testArbeidstakerSkjema,
    data: {
      type: "UTSENDT_ARBEIDSTAKER_ARBEIDSTAKERS_DEL",
      utsendingsperiodeOgLand: {
        utsendelseLand: [LandKode.SE],
        utsendelsePeriode: { fraDato: "2026-02-01", tilDato: "2026-08-31" },
      },
    },
    motpartensUtsendingsperiodeOgLand: {
      utsendelseLand: [LandKode.SE],
      utsendelsePeriode: { fraDato: "2026-02-01", tilDato: "2026-08-31" },
    },
  };

export const testArbeidstakerSkjemaMedAvvikFraMotpart: UtsendtArbeidstakerSkjemaDto =
  {
    ...testArbeidstakerSkjemaFraMotpartCta,
    data: {
      type: "UTSENDT_ARBEIDSTAKER_ARBEIDSTAKERS_DEL",
      utsendingsperiodeOgLand: {
        utsendelseLand: [LandKode.DE],
        utsendelsePeriode: { fraDato: "2026-03-01", tilDato: "2026-09-30" },
      },
    },
  };

export const formFieldValues = {
  // Arbeidsgiver form values
  organisasjonsnummer: testOrganization.orgnr,

  // Arbeidstaker form values
  fornavn: "Test",
  etternavn: "Bruker",
  telefonnummer: "12345678",
  epost: "test@example.com",
  adresse: "Testveien 1",
  postnummer: "0123",
  poststed: "Oslo",

  // Common form values
  periodeFra: "01.01.2026",
  periodeFraIso: "2026-01-01",
  periode: {
    fraDato: "2026-01-01",
    tilDato: "2026-12-31",
  },
  periodeTil: "31.12.2026",
  periodeTilIso: "2026-12-31",
  utsendelseLand: { label: "Sverige", value: LandKode.SE },
};

export const skjemaInnsendtKvittering: SkjemaInnsendtKvittering = {
  skjemaId: "test-skjema-id",
  status: SkjemaStatus.SENDT,
  referanseId: "ABC123XYZ",
};

// ============ Oversikt test data ============

export const emptyUtkastListe: UtkastListeResponse = {
  utkast: [],
  antall: 0,
};

export const testUtkastListe: UtkastListeResponse = {
  utkast: [
    {
      id: "utkast-1",
      arbeidsgiverNavn: "Test Bedrift AS",
      arbeidsgiverOrgnr: "123456789",
      arbeidstakerNavn: "Test Bruker",
      arbeidstakerFnrMaskert: "123456*****",
      opprettetDato: "2026-01-15T10:00:00Z",
      sistEndretDato: "2026-01-16T14:30:00Z",
      status: SkjemaStatus.UTKAST,
    },
  ],
  antall: 1,
};

export const emptyInnsendteSoknader: InnsendteSoknaderResponse = {
  soknader: [],
  totaltAntall: 0,
  side: 1,
  antallPerSide: 5,
};

export const testInnsendteSoknader: InnsendteSoknaderResponse = {
  soknader: [
    {
      id: "innsendt-1",
      referanseId: "REF001",
      saksnummer: "MEL-123456",
      saksstatus: Saksstatus.MOTTATT,
      arbeidsgiverNavn: "Test Bedrift AS",
      arbeidsgiverOrgnr: "123456789",
      arbeidstakerNavn: "Test Bruker",
      arbeidstakerFnrMaskert: "123456*****",
      arbeidstakerFodselsdato: "1990-01-01",
      innsendtDato: "2026-01-10T12:00:00Z",
      status: SkjemaStatus.SENDT,
      motpartStatus: MotpartStatus.VENTER,
      skjemadel: Skjemadel.ARBEIDSTAKERS_DEL,
    },
  ],
  totaltAntall: 1,
  side: 1,
  antallPerSide: 5,
};

export const testInnsendteSoknaderToTreff: InnsendteSoknaderResponse = {
  soknader: [
    {
      id: "innsendt-1",
      referanseId: "REF001",
      // saksnummer/saksstatus utelatt: ikke synket fra melosys-api ennå (behandles som MOTTATT)
      arbeidsgiverNavn: "Test Bedrift AS",
      arbeidsgiverOrgnr: "123456789",
      arbeidstakerNavn: "Test Bruker",
      arbeidstakerFnrMaskert: "123456*****",
      arbeidstakerFodselsdato: "1990-01-01",
      innsendtDato: "2026-01-10T12:00:00Z",
      status: SkjemaStatus.SENDT,
      motpartStatus: MotpartStatus.VENTER,
      skjemadel: Skjemadel.ARBEIDSTAKERS_DEL,
    },
    {
      id: "innsendt-2",
      referanseId: "REF002",
      saksnummer: "MEL-654321",
      saksstatus: Saksstatus.AVSLUTTET,
      arbeidsgiverNavn: "Annen Bedrift AS",
      arbeidsgiverOrgnr: "987654321",
      arbeidstakerNavn: "Annen Bruker",
      arbeidstakerFnrMaskert: "654321*****",
      arbeidstakerFodselsdato: "1985-05-15",
      innsendtDato: "2026-02-20T08:00:00Z",
      status: SkjemaStatus.SENDT,
      motpartStatus: MotpartStatus.HAR_SENDT,
      skjemadel: Skjemadel.ARBEIDSGIVERS_DEL,
    },
  ],
  totaltAntall: 2,
  side: 1,
  antallPerSide: 5,
};

// ============ Innsendt skjema test data ============

// Fixturene har tomme skjemaData, så bare vedlegg-seksjonen (som VedleggOppsummering viser) trengs.
const testInnsendtDefinisjon = {
  seksjoner: {
    vedleggArbeidstaker: SKJEMA_DEFINISJON_A1.seksjoner.vedleggArbeidstaker,
  },
} as unknown as InnsendtSkjemaResponse["definisjon"];

export const testInnsendtSkjemaArbeidstakersDel: InnsendtSkjemaResponse = {
  skjemaId: testArbeidstakerSkjemaId,
  referanseId: "REF-AT-001",
  saksnummer: "MEL-123456",
  saksstatus: Saksstatus.MOTTATT,
  innsendtDato: "2026-01-10T12:00:00Z",
  innsendtSprak: toSprak(E2E_SPRAK),
  dokumentTittel: "Søknad om A1 for utsendte arbeidstakere i EØS eller Sveits",
  skjemaDefinisjonVersjon: "1",
  skjemaData: {
    type: "UTSENDT_ARBEIDSTAKER_ARBEIDSTAKERS_DEL",
  } as InnsendtSkjemaResponse["skjemaData"],
  definisjon: testInnsendtDefinisjon,
};

export const testInnsendtSkjemaArbeidsgiverDel: InnsendtSkjemaResponse = {
  skjemaId: testArbeidsgiverSkjemaId,
  referanseId: "REF-AG-001",
  innsendtDato: "2026-01-10T12:00:00Z",
  innsendtSprak: toSprak(E2E_SPRAK),
  dokumentTittel:
    "Bekreftelse fra arbeidsgiver på utsending til annet EØS-land eller Sveits",
  skjemaDefinisjonVersjon: "1",
  skjemaData: {
    type: "UTSENDT_ARBEIDSTAKER_ARBEIDSGIVERS_DEL",
  } as InnsendtSkjemaResponse["skjemaData"],
  definisjon: testInnsendtDefinisjon,
};

// ============ SoknadStarter test data ============

export const testOpprettSoknadResponseId = "opprettet-soknad-id-123";

/**
Person med fullmakt — used for "med fullmakt" combobox selection
*/
export const testPersonMedFullmakt: PersonMedFullmaktDto = {
  fnr: "01819010001",
  navn: "Fullmakt Person",
  fodselsdato: "1990-01-01",
};

/**
Arbeidstaker for "uten fullmakt" flow — fnr + etternavn typed manually
*/
export const testArbeidstakerUtenFullmakt = {
  fnr: "01819010001",
  etternavn: "Testersen",
};

/**
VerifiserPerson response for uten-fullmakt flow
*/
export const testVerifiserPersonResponse = {
  navn: "Ola Testersen",
  fodselsdato: "1990-01-01",
};

/**
Arbeidsgiver org used in ARBEIDSGIVER/RADGIVER flows (from Altinn tilganger)
*/
export const testArbeidsgiverOrganization: OrganisasjonDto = {
  orgnr: korrektFormatertOrgnr,
  navn: "Arbeidsgiveren AS",
  organisasjonsform: "BEDR",
  overordnetEnhet: { orgnr: "999888777", navn: "Arbeidsgiveren Konsern AS" },
};

/**
To underenheter under samme hovedenhet i Altinn (ARBEIDSGIVER/RADGIVER)
*/
export const testHovedenhet: SimpleOrganisasjonDto = {
  orgnr: korrektFormatertOrgnr2,
  navn: "Fjellkjeden AS",
};

export const testUnderenheterIAltinn: OrganisasjonDto[] = [
  {
    orgnr: "912345610",
    navn: "Fjellkjeden AS avd. Bergen",
    organisasjonsform: "BEDR",
    overordnetEnhet: testHovedenhet,
  },
  {
    orgnr: "923456783",
    navn: "Fjellkjeden AS avd. Oslo",
    organisasjonsform: "BEDR",
    overordnetEnhet: testHovedenhet,
  },
];

/**
Arbeidsgivere der innlogget bruker har aktive arbeidsforhold i Aa-registeret (DEG_SELV)
*/
export const testAaregArbeidsgiver: SimpleOrganisasjonDto = {
  orgnr: "923456789",
  navn: "Havbris Rådgivning AS",
};

export const testAaregArbeidsgivere: SimpleOrganisasjonDto[] = [
  { orgnr: "912345678", navn: "Nordlys Bygg AS" },
  testAaregArbeidsgiver,
];

/**
Rådgiverfirma org for RADGIVER flow (from ereg lookup)
*/
export const testRadgiverfirmaOrgnr = korrektFormatertOrgnr2;
export const testRadgiverfirmaOrganisasjon: OrganisasjonMedJuridiskEnhetDto = {
  erStatligArbeidsgiver: false,
  erNorskregistrertUtenlandskForetak: false,
  antallAnsatte: 50,
  organisasjon: { orgnr: testRadgiverfirmaOrgnr, navn: "Rådgiver Filial" },
  juridiskEnhet: { orgnr: testRadgiverfirmaOrgnr, navn: "Rådgiverfirma AS" },
  erUnderenhet: true,
};

/**
Ereg response for DEG_SELV org search (OrganisasjonSoker)
*/
export const testEregOrganisasjon: OrganisasjonMedJuridiskEnhetDto = {
  erStatligArbeidsgiver: false,
  erNorskregistrertUtenlandskForetak: false,
  antallAnsatte: 50,
  organisasjon: {
    orgnr: korrektFormatertOrgnr,
    navn: "Arbeidsgiver Virksomhet",
  },
  juridiskEnhet: { orgnr: "999888777", navn: "Arbeidsgiver AS" },
  erUnderenhet: true,
};

/**
Ereg-svar når det oppgis organisasjonsnummeret til en hovedenhet i OrganisasjonSoker
*/
export const testEregHovedenhet: OrganisasjonMedJuridiskEnhetDto = {
  erStatligArbeidsgiver: false,
  erNorskregistrertUtenlandskForetak: false,
  antallAnsatte: 50,
  organisasjon: testHovedenhet,
  juridiskEnhet: testHovedenhet,
  erUnderenhet: false,
};

export const testUnderenheter: SimpleOrganisasjonDto[] =
  testUnderenheterIAltinn.map(({ orgnr, navn }) => ({ orgnr, navn }));

// ============ Kombinert (arbeidsgiver og arbeidstakers del) test data ============

export const testKombinertSkjemaId = "test-kombinert-skjema-id";

export const testKombinertSkjema: UtsendtArbeidstakerSkjemaDto = {
  utkastReinitialisert: false,
  skjemaDefinisjonVersjon: "2",
  id: testKombinertSkjemaId,
  orgnr: "123456789",
  fnr: "",
  status: SkjemaStatus.UTKAST,
  type: SkjemaType.UTSENDT_ARBEIDSTAKER,
  opprettetDato: "2026-01-15T10:00:00Z",
  endretDato: "2026-01-16T14:30:00Z",
  metadata: {
    metadatatype: "ArbeidsgiverMedFullmaktMetadata",
    representasjonstype: Representasjonstype.ARBEIDSGIVER_MED_FULLMAKT,
    juridiskEnhetOrgnr: "123456789",
    arbeidsgiverNavn: "Test Bedrift AS",
    arbeidstakerNavn: "Test Bruker",
    skjemadel: Skjemadel.ARBEIDSGIVER_OG_ARBEIDSTAKERS_DEL,
    fullmektigFnr: "01819010001",
  } as ArbeidsgiverMedFullmaktMetadata,
  data: {
    type: "UTSENDT_ARBEIDSTAKER_ARBEIDSGIVER_OG_ARBEIDSTAKERS_DEL",
    arbeidsgiversData: {},
    arbeidstakersData: {},
  },
};

export const testInnsendtSkjemaKombinertDel: InnsendtSkjemaResponse = {
  skjemaId: testKombinertSkjemaId,
  referanseId: "REF-KO-001",
  innsendtDato: "2026-01-10T12:00:00Z",
  innsendtSprak: toSprak(E2E_SPRAK),
  dokumentTittel: "Søknad om A1 for utsendte arbeidstakere i EØS eller Sveits",
  skjemaDefinisjonVersjon: "1",
  skjemaData: {
    type: "UTSENDT_ARBEIDSTAKER_ARBEIDSGIVER_OG_ARBEIDSTAKERS_DEL",
    arbeidsgiversData: {},
    arbeidstakersData: {},
  } as InnsendtSkjemaResponse["skjemaData"],
  definisjon: testInnsendtDefinisjon,
};

export const emptyVentendeMotpartSoknader: VentendeMotpartSoknaderResponse = {
  soknader: [],
};

export const testVentendeMotpartSoknader: VentendeMotpartSoknaderResponse = {
  soknader: [
    {
      skjemaId: "7f9b2c4d-1e3a-4b5c-8d6e-9f0a1b2c3d4e",
      arbeidsgiverNavn: "Test Bedrift AS",
      arbeidsgiverOrgnr: korrektFormatertOrgnr,
      utsendingsperiode: { fraDato: "2026-02-01", tilDato: "2026-08-31" },
      utsendelseLand: [LandKode.SE],
      innsendtDato: "2026-01-15T09:00:00Z",
    },
  ],
};

export const testStatligArbeidsgiverSkjema: UtsendtArbeidstakerSkjemaDto = {
  ...testArbeidsgiverSkjemaMedUtsendelseLand,
  metadata: {
    ...testArbeidsgiverSkjemaMedUtsendelseLand.metadata,
    erStatligArbeidsgiver: true,
  },
};

/**
Arbeidstakers del for statlig arbeidsgiver før AAREG-sjekken har avgjort flyten
*/
export const testArbeidstakerMedStatligArbeidsgiverSkjema: UtsendtArbeidstakerSkjemaDto =
  {
    ...testArbeidstakerSkjema,
    metadata: {
      ...testArbeidstakerSkjema.metadata,
      erStatligArbeidsgiver: true,
    },
  };

/**
Statsansatt som fyller ut før arbeidsgiveren (ikke forhåndsutfylt)
*/
export const testStatsansattSkjema: UtsendtArbeidstakerSkjemaDto = {
  ...testArbeidstakerMedStatligArbeidsgiverSkjema,
  metadata: {
    ...testArbeidstakerMedStatligArbeidsgiverSkjema.metadata,
    harArbeidsforholdIAareg: true,
  },
  data: {
    type: "UTSENDT_ARBEIDSTAKER_ARBEIDSTAKERS_DEL",
    utsendingsperiodeOgLand: {
      utsendelseLand: [LandKode.SE],
      utsendelsePeriode: { fraDato: "2026-02-01", tilDato: "2026-08-31" },
    },
  },
};
