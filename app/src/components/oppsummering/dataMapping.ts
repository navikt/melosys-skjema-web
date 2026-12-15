import { StegKey } from "~/constants/stegKeys.ts";
import {
  isArbeidsgiverOgArbeidstakersDel,
  isArbeidsgiversDel,
  isArbeidstakersDel,
  type SkjemaData,
} from "~/pages/skjema/types.ts";
import type {
  LandKode,
  NorskeOgUtenlandskeVirksomheter,
  NorskeOgUtenlandskeVirksomheterMedAnsettelsesform,
  PaLandArbeidsstedDto,
  PaLandDto,
  SeksjonDefinisjonDto,
  SkjemaDefinisjonDto,
  UtsendingsperiodeOgLandDto,
  UtsendtArbeidstakerArbeidsgiverOgArbeidstakerSkjemaDataDto,
  UtsendtArbeidstakerArbeidsgiversSkjemaDataDto,
  UtsendtArbeidstakerArbeidstakersSkjemaDataDto,
} from "~/types/melosysSkjemaTypes.ts";
import {
  ArbeidsstedType,
  FastEllerVekslendeArbeidssted,
} from "~/types/melosysSkjemaTypes.ts";

interface ResolvedSeksjon {
  seksjonNavn: string;
  seksjon: SeksjonDefinisjonDto;
  data: Record<string, unknown>;
  stegKey?: string;
  /**
  Landet som `{land}` i ledeteksten til et felt skal erstattes med.
  */
  feltLand?: Record<string, LandKode>;
}

/**
 * Diskriminator-verdier for blandede norsk/utenlandsk-virksomhetslister.
 * Må matche nøklene i `itemTypeLabels` i skjemadefinisjonen (backend `VirksomhetTypeKey`).
 */
export const VirksomhetTypeKey = {
  NORSK: "norsk",
  UTENLANDSK: "utenlandsk",
} as const;

/**
Feltene i «på land» som gjentas for hvert arbeidssted.
*/
const ARBEIDSSTED_FELTER = new Set([
  "fastEllerVekslendeArbeidssted",
  "vegadresse",
  "nummer",
  "postkode",
  "bySted",
  "land",
]);

const feltForLand = (feltNavn: string, land: LandKode) => `${feltNavn}.${land}`;

/**
Arbeidsstedene vises i samme rekkefølge som landene i utsendingsperioden.
*/
function sorterArbeidssteder(
  arbeidssteder: PaLandArbeidsstedDto[],
  utsendelseLand: LandKode[] = [],
): PaLandArbeidsstedDto[] {
  const posisjon = (land: LandKode) => {
    const index = utsendelseLand.indexOf(land);
    return index === -1 ? utsendelseLand.length : index;
  };
  return arbeidssteder.toSorted((a, b) => posisjon(a.land) - posisjon(b.land));
}

function flattenPaLand(
  paLand?: PaLandDto,
  utsendelseLand?: LandKode[],
): Pick<SeksjonMappingEntry, "data" | "feltPerLand"> {
  if (!paLand) return { data: undefined };
  const arbeidssteder = sorterArbeidssteder(
    paLand.arbeidssteder,
    utsendelseLand,
  );
  const data: Record<string, unknown> = {
    navnPaVirksomhet: paLand.navnPaVirksomhet,
    erHjemmekontor: paLand.erHjemmekontor,
  };
  for (const arbeidssted of arbeidssteder) {
    const erFastArbeidssted =
      arbeidssted.fastEllerVekslendeArbeidssted ===
      FastEllerVekslendeArbeidssted.FAST;
    const adresse = erFastArbeidssted ? arbeidssted.fastArbeidssted : undefined;
    const verdier: Record<string, unknown> = {
      fastEllerVekslendeArbeidssted: arbeidssted.fastEllerVekslendeArbeidssted,
      vegadresse: adresse?.vegadresse,
      nummer: adresse?.nummer,
      postkode: adresse?.postkode,
      bySted: adresse?.bySted,
      land: erFastArbeidssted ? arbeidssted.land : undefined,
    };
    for (const [feltNavn, verdi] of Object.entries(verdier)) {
      data[feltForLand(feltNavn, arbeidssted.land)] = verdi;
    }
  }
  return {
    data,
    feltPerLand: arbeidssteder.map((arbeidssted) => arbeidssted.land),
  };
}

/**
 * Gjentar arbeidsstedfeltene én gang per land, der det første arbeidsstedfeltet står i definisjonen.
 */
function medArbeidsstedPerLand(
  seksjon: SeksjonDefinisjonDto,
  landListe: LandKode[],
): Pick<ResolvedSeksjon, "seksjon" | "feltLand"> {
  const felter: SeksjonDefinisjonDto["felter"] = {};
  const feltLand: Record<string, LandKode> = {};
  const arbeidsstedFelter = Object.entries(seksjon.felter).filter(
    ([feltNavn]) => ARBEIDSSTED_FELTER.has(feltNavn),
  );
  for (const [feltNavn, felt] of Object.entries(seksjon.felter)) {
    if (!ARBEIDSSTED_FELTER.has(feltNavn)) {
      felter[feltNavn] = felt;
      continue;
    }
    if (feltNavn !== arbeidsstedFelter[0]?.[0]) continue;
    for (const land of landListe) {
      for (const [arbeidsstedFeltNavn, arbeidsstedFelt] of arbeidsstedFelter) {
        const nøkkel = feltForLand(arbeidsstedFeltNavn, land);
        felter[nøkkel] = arbeidsstedFelt;
        feltLand[nøkkel] = land;
      }
    }
  }
  return { seksjon: { ...seksjon, felter }, feltLand };
}

/**
 * Flater ut nestet virksomheter-struktur til en flat array
 * som matcher definisjons-elementDefinisjon.
 * Definisjoner før v6 har ikke eget felt for utenlandsk orgnr, så der vises det under organisasjonsnummer.
 */
function flattenVirksomheter(
  virksomheter:
    | NorskeOgUtenlandskeVirksomheter
    | NorskeOgUtenlandskeVirksomheterMedAnsettelsesform
    | undefined,
  felt: SeksjonDefinisjonDto["felter"][string] | undefined,
): Record<string, unknown>[] | undefined {
  if (!virksomheter) return undefined;

  const utenlandskOrgnrNokkel =
    felt &&
    "elementDefinisjon" in felt &&
    felt.elementDefinisjon.organisasjonsnummerEllerRegistreringsnummer
      ? "organisasjonsnummerEllerRegistreringsnummer"
      : "organisasjonsnummer";

  const result: Record<string, unknown>[] = Array.from(
    virksomheter.norskeVirksomheter ?? [],
    (v) => ({
      __type: VirksomhetTypeKey.NORSK,
      organisasjonsnummer: v.organisasjonsnummer,
    }),
  );
  const utenlandskeVirksomheter = virksomheter.utenlandskeVirksomheter ?? [];
  for (const { organisasjonsnummer, ...v } of utenlandskeVirksomheter) {
    result.push({
      __type: VirksomhetTypeKey.UTENLANDSK,
      ...v,
      [utenlandskOrgnrNokkel]: organisasjonsnummer,
    });
  }

  return result.length > 0 ? result : undefined;
}

interface SeksjonMappingEntry {
  seksjonNavn: string;
  stegKey: string;
  data: Record<string, unknown> | undefined;
  /**
  Landene arbeidsstedfeltene i seksjonen gjentas for.
  */
  feltPerLand?: LandKode[];
}

interface ResolveSeksjonerOptions {
  skjulUtsendingsperiodeOgLand?: boolean;
}

function utsendingsperiodeOgLandEntry(
  utsendingsperiodeOgLand?: UtsendingsperiodeOgLandDto,
): SeksjonMappingEntry {
  return {
    seksjonNavn: "utsendingsperiodeOgLand",
    stegKey: StegKey.UTSENDINGSPERIODE_OG_LAND,
    data: utsendingsperiodeOgLand
      ? {
          utsendelseLand: utsendingsperiodeOgLand.utsendelseLand,
          utsendelsePeriode: utsendingsperiodeOgLand.utsendelsePeriode,
        }
      : undefined,
  };
}

function mapArbeidstakerSeksjoner(
  dto: UtsendtArbeidstakerArbeidstakersSkjemaDataDto,
  definisjon: SkjemaDefinisjonDto,
): SeksjonMappingEntry[] {
  return [
    utsendingsperiodeOgLandEntry(dto.utsendingsperiodeOgLand),
    {
      seksjonNavn: "arbeidssituasjon",
      stegKey: StegKey.ARBEIDSSITUASJON,
      data: dto.arbeidssituasjon
        ? {
            ...(dto.arbeidssituasjon as unknown as Record<string, unknown>),
            virksomheterArbeidstakerJobberForIutsendelsesPeriode:
              flattenVirksomheter(
                dto.arbeidssituasjon
                  .virksomheterArbeidstakerJobberForIutsendelsesPeriode,
                definisjon.seksjoner.arbeidssituasjon?.felter
                  .virksomheterArbeidstakerJobberForIutsendelsesPeriode,
              ),
          }
        : undefined,
    },
    {
      seksjonNavn: "arbeidsstedPaLandArbeidstaker",
      stegKey: StegKey.ARBEIDSSTED_I_UTLANDET,
      ...flattenPaLand(
        dto.arbeidsstedIUtlandet?.paLand,
        dto.utsendingsperiodeOgLand?.utsendelseLand,
      ),
    },
    {
      seksjonNavn: "skatteforholdOgInntekt",
      stegKey: StegKey.SKATTEFORHOLD_OG_INNTEKT,
      data: dto.skatteforholdOgInntekt
        ? {
            ...(dto.skatteforholdOgInntekt as unknown as Record<
              string,
              unknown
            >),
            virksomheterSomUtbetalerLonnOgNaturalytelser: flattenVirksomheter(
              dto.skatteforholdOgInntekt
                .virksomheterSomUtbetalerLonnOgNaturalytelser,
              definisjon.seksjoner.skatteforholdOgInntekt?.felter
                .virksomheterSomUtbetalerLonnOgNaturalytelser,
            ),
          }
        : undefined,
    },
    {
      seksjonNavn: "familiemedlemmer",
      stegKey: StegKey.FAMILIEMEDLEMMER,
      data: dto.familiemedlemmer as Record<string, unknown> | undefined,
    },
    {
      seksjonNavn: "tilleggsopplysningerArbeidstaker",
      stegKey: StegKey.TILLEGGSOPPLYSNINGER,
      data: dto.tilleggsopplysninger as Record<string, unknown> | undefined,
    },
  ];
}

function mapArbeidsgiverSeksjoner(
  dto: UtsendtArbeidstakerArbeidsgiversSkjemaDataDto,
  definisjon: SkjemaDefinisjonDto,
  utsendelseLand: LandKode[] | undefined = dto.utsendingsperiodeOgLand
    ?.utsendelseLand,
): SeksjonMappingEntry[] {
  return [
    utsendingsperiodeOgLandEntry(dto.utsendingsperiodeOgLand),
    {
      seksjonNavn: "arbeidsgiverensVirksomhetINorge",
      stegKey: StegKey.ARBEIDSGIVERENS_VIRKSOMHET_I_NORGE,
      data: dto.arbeidsgiverensVirksomhetINorge as
        Record<string, unknown> | undefined,
    },
    {
      seksjonNavn: "utenlandsoppdragetArbeidsgiver",
      stegKey: StegKey.UTENLANDSOPPDRAGET,
      data: dto.utenlandsoppdraget as Record<string, unknown> | undefined,
    },
    {
      seksjonNavn: "arbeidsstedIUtlandet",
      stegKey: StegKey.ARBEIDSSTED_I_UTLANDET,
      data:
        dto.arbeidsstedIUtlandet?.arbeidsstedType === ArbeidsstedType.PA_LAND &&
        dto.arbeidsstedIUtlandet.paLand?.erHjemmekontor === undefined
          ? undefined
          : (dto.arbeidsstedIUtlandet as Record<string, unknown> | undefined),
    },
    {
      seksjonNavn: "arbeidsstedPaLand",
      stegKey: StegKey.ARBEIDSSTED_I_UTLANDET,
      ...flattenPaLand(dto.arbeidsstedIUtlandet?.paLand, utsendelseLand),
    },
    {
      seksjonNavn: "arbeidsstedOffshore",
      stegKey: StegKey.ARBEIDSSTED_I_UTLANDET,
      data: dto.arbeidsstedIUtlandet?.offshore as
        Record<string, unknown> | undefined,
    },
    {
      seksjonNavn: "arbeidsstedPaSkip",
      stegKey: StegKey.ARBEIDSSTED_I_UTLANDET,
      data: dto.arbeidsstedIUtlandet?.paSkip as
        Record<string, unknown> | undefined,
    },
    {
      seksjonNavn: "arbeidsstedOmBordPaFly",
      stegKey: StegKey.ARBEIDSSTED_I_UTLANDET,
      data: dto.arbeidsstedIUtlandet?.omBordPaFly as
        Record<string, unknown> | undefined,
    },
    {
      seksjonNavn: "arbeidstakerensLonn",
      stegKey: StegKey.ARBEIDSTAKERENS_LONN,
      data: dto.arbeidstakerensLonn
        ? {
            ...(dto.arbeidstakerensLonn as unknown as Record<string, unknown>),
            virksomheterSomUtbetalerLonnOgNaturalytelser: flattenVirksomheter(
              dto.arbeidstakerensLonn
                .virksomheterSomUtbetalerLonnOgNaturalytelser,
              definisjon.seksjoner.arbeidstakerensLonn?.felter
                .virksomheterSomUtbetalerLonnOgNaturalytelser,
            ),
          }
        : undefined,
    },
    {
      seksjonNavn: "tilleggsopplysningerArbeidsgiver",
      stegKey: StegKey.TILLEGGSOPPLYSNINGER,
      data: dto.tilleggsopplysninger as Record<string, unknown> | undefined,
    },
  ];
}

function mapCombinedSeksjoner(
  dto: UtsendtArbeidstakerArbeidsgiverOgArbeidstakerSkjemaDataDto,
  definisjon: SkjemaDefinisjonDto,
): SeksjonMappingEntry[] {
  return [
    utsendingsperiodeOgLandEntry(dto.utsendingsperiodeOgLand),
    ...mapArbeidsgiverSeksjoner(
      {
        ...dto.arbeidsgiversData,
        tilleggsopplysninger: undefined,
      } as UtsendtArbeidstakerArbeidsgiversSkjemaDataDto,
      definisjon,
      dto.utsendingsperiodeOgLand?.utsendelseLand,
    ),
    ...mapArbeidstakerSeksjoner(
      {
        ...dto.arbeidstakersData,
        tilleggsopplysninger: dto.tilleggsopplysninger,
      } as UtsendtArbeidstakerArbeidstakersSkjemaDataDto,
      definisjon,
    ),
  ];
}

function getSeksjonMappinger(
  dto: SkjemaData,
  definisjon: SkjemaDefinisjonDto,
): SeksjonMappingEntry[] {
  if (isArbeidstakersDel(dto)) {
    return mapArbeidstakerSeksjoner(dto, definisjon);
  }
  if (isArbeidsgiversDel(dto)) {
    return mapArbeidsgiverSeksjoner(dto, definisjon);
  }
  if (isArbeidsgiverOgArbeidstakersDel(dto)) {
    return mapCombinedSeksjoner(dto, definisjon);
  }
  throw new Error(`Ukjent skjematype: ${(dto as SkjemaData).type}`);
}

/**
 * Kobler DTO-data med skjemadefinisjonens seksjoner.
 * Returnerer kun seksjoner som har både definisjon og data.
 */
export function resolveSeksjoner(
  dto: SkjemaData,
  definisjon: SkjemaDefinisjonDto,
  options: ResolveSeksjonerOptions = {},
): ResolvedSeksjon[] {
  return getSeksjonMappinger(dto, definisjon).flatMap(
    ({ seksjonNavn, stegKey, data, feltPerLand }) => {
      if (
        seksjonNavn === "utsendingsperiodeOgLand" &&
        options.skjulUtsendingsperiodeOgLand
      )
        return [];
      const seksjon = definisjon.seksjoner[seksjonNavn];
      if (!seksjon || !data) return [];
      return feltPerLand
        ? {
            seksjonNavn,
            ...medArbeidsstedPerLand(seksjon, feltPerLand),
            data,
            stegKey,
          }
        : { seksjonNavn, seksjon, data, stegKey };
    },
  );
}
