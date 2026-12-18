import { InformationSquareIcon } from "@navikt/aksel-icons";
import {
  BodyLong,
  Button,
  ErrorMessage,
  InfoCard,
  VStack,
} from "@navikt/ds-react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";

import { getVentendeMotpartSoknaderQuery } from "~/httpClients/melsosysSkjemaApiClient.ts";
import {
  byggMotpartSoknad,
  useGaTilSkjemaStart,
} from "~/pages/skjema/nySoknad.ts";
import {
  Representasjonstype,
  VentendeMotpartSoknadDto,
} from "~/types/melosysSkjemaTypes.ts";
import type { Representasjonskontekst } from "~/types/representasjon.ts";
import { formatDato } from "~/utils/datoformat.ts";
import { formaterLandListe } from "~/utils/landListe.ts";

interface VentendeMotpartBannerProperties {
  representasjonskontekst: Representasjonskontekst;
}

/**
 * Oppfordring til arbeidstaker om å fylle ut sin del når arbeidsgiver allerede
 * har sendt inn sin. Vises kun for DEG_SELV.
 *
 * Knappen sender brukeren rett til introsiden (/skjema/start) med arbeidsgiver,
 * arbeidstaker og prefyll fra arbeidsgivers del; utkastet opprettes etter bekreftelse.
 */
export function VentendeMotpartBanner({
  representasjonskontekst,
}: VentendeMotpartBannerProperties) {
  const erDegSelv =
    representasjonskontekst.representasjonstype ===
    Representasjonstype.DEG_SELV;

  const { data } = useQuery({
    ...getVentendeMotpartSoknaderQuery(),
    enabled: erDegSelv,
  });

  return !erDegSelv || !data || data.soknader.length === 0 ? null : (
    <VStack gap="space-16">
      {data.soknader.map((soknad) => (
        <VentendeMotpartAlert key={soknad.skjemaId} soknad={soknad} />
      ))}
    </VStack>
  );
}

function VentendeMotpartAlert({
  soknad,
}: {
  soknad: VentendeMotpartSoknadDto;
}) {
  const { t, i18n } = useTranslation();
  const queryClient = useQueryClient();
  const gaTilSkjemaStart = useGaTilSkjemaStart();

  const startDinDel = useMutation({
    mutationFn: async () =>
      gaTilSkjemaStart(await byggMotpartSoknad(queryClient, soknad)),
  });

  return (
    <InfoCard data-color="info">
      <InfoCard.Header icon={<InformationSquareIcon aria-hidden />}>
        <InfoCard.Title as="h2">
          {t("oversiktDegSelv.motpartCtaTittel", {
            arbeidsgiverNavn: soknad.arbeidsgiverNavn,
          })}
        </InfoCard.Title>
      </InfoCard.Header>
      <InfoCard.Content>
        <BodyLong spacing>
          {soknad.utsendingsperiode
            ? t("oversiktDegSelv.motpartCtaBeskrivelse", {
                land: soknad.utsendelseLand?.length
                  ? formaterLandListe(soknad.utsendelseLand, t, i18n.language)
                  : t("oversiktDegSelv.motpartCtaUtlandetFallback"),
                fraDato: formatDato(
                  soknad.utsendingsperiode.fraDato,
                  i18n.language,
                ),
                tilDato: formatDato(
                  soknad.utsendingsperiode.tilDato,
                  i18n.language,
                ),
              })
            : t("oversiktDegSelv.motpartCtaBeskrivelseUtenPeriode")}
        </BodyLong>
        {startDinDel.isError && (
          <ErrorMessage className="mb-4" showIcon size="small">
            {t("oversiktDegSelv.motpartCtaFeil")}
          </ErrorMessage>
        )}
        <Button
          loading={startDinDel.isPending}
          onClick={() => startDinDel.mutate()}
          size="small"
          variant="primary"
        >
          {t("oversiktDegSelv.motpartCtaKnapp")}
        </Button>
      </InfoCard.Content>
    </InfoCard>
  );
}
