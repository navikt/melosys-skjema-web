import {
  BodyShort,
  Button,
  Detail,
  Heading,
  HStack,
  Loader,
  LocalAlert,
  Tag,
  VStack,
} from "@navikt/ds-react";
import { useQuery } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";

import { ArbeidstakerOgArbeidsgiverOppsummering } from "~/components/oppsummering/ArbeidstakerOgArbeidsgiverOppsummering.tsx";
import { resolveSeksjoner } from "~/components/oppsummering/dataMapping.ts";
import { SeksjonOppsummering } from "~/components/oppsummering/SeksjonOppsummering.tsx";
import { VedleggOppsummering } from "~/components/oppsummering/VedleggOppsummering.tsx";
import {
  getInnsendtSkjemaQuery,
  getSkjemaQuery,
} from "~/httpClients/melsosysSkjemaApiClient.ts";
import type {
  InnsendtSkjemaResponse,
  UtsendtArbeidstakerArbeidsgiverOgArbeidstakerSkjemaDataDto,
  UtsendtArbeidstakerArbeidsgiversSkjemaDataDto,
  UtsendtArbeidstakerArbeidstakersSkjemaDataDto,
  UtsendtArbeidstakerSkjemaDto,
} from "~/types/melosysSkjemaTypes.ts";
import { toRepresentasjonskontekst } from "~/types/representasjon.ts";
import { formatDato } from "~/utils/datoformat.ts";
import { toSprak } from "~/utils/languages.ts";

interface InnsendtSkjemaPageProperties {
  skjemaId: string;
}

export function InnsendtSkjemaPage({ skjemaId }: InnsendtSkjemaPageProperties) {
  const { i18n, t } = useTranslation();
  const sprak = toSprak(i18n.language);
  const {
    data: innsendtSkjema,
    error: innsendtError,
    isLoading: innsendtLoading,
  } = useQuery(getInnsendtSkjemaQuery(skjemaId, sprak));
  const {
    data: skjema,
    isLoading: skjemaLoading,
    error: skjemaError,
  } = useQuery(getSkjemaQuery(skjemaId));

  if (innsendtLoading || skjemaLoading) {
    return (
      <HStack style={{ gap: "var(--a-spacing-2)" }}>
        <Loader />
        <Detail>{t("felles.laster")}</Detail>
      </HStack>
    );
  }

  return innsendtError || skjemaError || !innsendtSkjema || !skjema ? (
    <LocalAlert status="error">
      <LocalAlert.Header>
        <LocalAlert.Title as="div">
          {t("innsendtSkjema.feilVedLasting")}
        </LocalAlert.Title>
      </LocalAlert.Header>
    </LocalAlert>
  ) : (
    <InnsendtSkjemaPageContent response={innsendtSkjema} skjema={skjema} />
  );
}

// dto.type verdier
const ARBEIDSTAKERS_DEL = "UTSENDT_ARBEIDSTAKER_ARBEIDSTAKERS_DEL";
const ARBEIDSGIVERS_DEL = "UTSENDT_ARBEIDSTAKER_ARBEIDSGIVERS_DEL";
const ARBEIDSGIVER_OG_ARBEIDSTAKERS_DEL =
  "UTSENDT_ARBEIDSTAKER_ARBEIDSGIVER_OG_ARBEIDSTAKERS_DEL";

function getArbeidstakerData(
  skjemaData: InnsendtSkjemaResponse["skjemaData"],
): UtsendtArbeidstakerArbeidstakersSkjemaDataDto | undefined {
  if (skjemaData.type === ARBEIDSTAKERS_DEL) {
    return skjemaData as UtsendtArbeidstakerArbeidstakersSkjemaDataDto;
  }
  if (skjemaData.type === ARBEIDSGIVER_OG_ARBEIDSTAKERS_DEL) {
    const combined =
      skjemaData as UtsendtArbeidstakerArbeidsgiverOgArbeidstakerSkjemaDataDto;
    return {
      ...combined.arbeidstakersData,
      tilleggsopplysninger: combined.tilleggsopplysninger,
      utsendingsperiodeOgLand: combined.utsendingsperiodeOgLand,
      type: ARBEIDSTAKERS_DEL,
    } as UtsendtArbeidstakerArbeidstakersSkjemaDataDto;
  }
  return undefined;
}

function getArbeidsgiverData(
  skjemaData: InnsendtSkjemaResponse["skjemaData"],
): UtsendtArbeidstakerArbeidsgiversSkjemaDataDto | undefined {
  if (skjemaData.type === ARBEIDSGIVERS_DEL) {
    return skjemaData as UtsendtArbeidstakerArbeidsgiversSkjemaDataDto;
  }
  if (skjemaData.type === ARBEIDSGIVER_OG_ARBEIDSTAKERS_DEL) {
    const combined =
      skjemaData as UtsendtArbeidstakerArbeidsgiverOgArbeidstakerSkjemaDataDto;
    return {
      ...combined.arbeidsgiversData,
      utsendingsperiodeOgLand: combined.utsendingsperiodeOgLand,
      tilleggsopplysninger: combined.tilleggsopplysninger,
      type: ARBEIDSGIVERS_DEL,
    } as UtsendtArbeidstakerArbeidsgiversSkjemaDataDto;
  }
  return undefined;
}

function InnsendtSkjemaPageContent({
  response,
  skjema,
}: {
  response: InnsendtSkjemaResponse;
  skjema: UtsendtArbeidstakerSkjemaDto;
}) {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();

  const representasjonskontekst = toRepresentasjonskontekst(skjema.metadata);

  const handleTilOversikt = () => {
    void navigate({
      to: "/oversikt",
      search: representasjonskontekst,
    });
  };

  const arbeidstakerSeksjoner = (() => {
    const data = getArbeidstakerData(response.skjemaData);
    return data ? resolveSeksjoner(data, response.definisjon) : [];
  })();

  const arbeidsgiverSeksjoner = (() => {
    const data = getArbeidsgiverData(response.skjemaData);
    return data
      ? resolveSeksjoner(data, response.definisjon, {
          skjulUtsendingsperiodeOgLand:
            response.skjemaData.type === ARBEIDSGIVER_OG_ARBEIDSTAKERS_DEL,
        })
      : [];
  })();

  return (
    <VStack gap="space-24">
      <Heading level="1" size="large">
        {response.dokumentTittel}
      </Heading>

      <HStack gap="space-16">
        <Tag variant="info">{response.referanseId}</Tag>
        {response.saksnummer && (
          <Tag variant="info">
            {t("innsendtSkjema.saksnummer", {
              saksnummer: response.saksnummer,
            })}
          </Tag>
        )}
        <BodyShort>
          {formatDato(response.innsendtDato, i18n.language)}
        </BodyShort>
      </HStack>

      <ArbeidstakerOgArbeidsgiverOppsummering
        skjema={skjema}
        headingLevel="2"
      />

      {arbeidstakerSeksjoner.length > 0 && (
        <VStack gap="space-16">
          <Heading level="2" size="medium">
            {t("innsendtSkjema.arbeidstakersDel")}
          </Heading>
          {arbeidstakerSeksjoner.map(
            ({ seksjonNavn, seksjon, data, feltLand }) => (
              <SeksjonOppsummering
                data={data}
                feltLand={feltLand}
                key={seksjonNavn}
                seksjon={seksjon}
              />
            ),
          )}
        </VStack>
      )}

      {arbeidsgiverSeksjoner.length > 0 && (
        <VStack gap="space-16">
          <Heading level="2" size="medium">
            {t("innsendtSkjema.arbeidsgiverDel")}
          </Heading>
          {arbeidsgiverSeksjoner.map(
            ({ seksjonNavn, seksjon, data, feltLand }) => (
              <SeksjonOppsummering
                data={data}
                feltLand={feltLand}
                key={seksjonNavn}
                seksjon={seksjon}
              />
            ),
          )}
        </VStack>
      )}

      <VedleggOppsummering
        definisjon={response.definisjon}
        harAnnenDokumentasjon={
          response.skjemaData.vedlegg?.harAnnenDokumentasjon
        }
        skjemaId={response.skjemaId}
      />

      <Button
        onClick={handleTilOversikt}
        style={{ width: "fit-content" }}
        variant="secondary"
      >
        {t("innsendtSkjema.tilbakeTilOversikt")}
      </Button>
    </VStack>
  );
}
