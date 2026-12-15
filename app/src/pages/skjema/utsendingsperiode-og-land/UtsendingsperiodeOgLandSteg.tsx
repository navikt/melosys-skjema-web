import { zodResolver } from "@hookform/resolvers/zod";
import { InformationSquareIcon } from "@navikt/aksel-icons";
import {
  BodyShort,
  Button,
  InfoCard,
  InlineMessage,
  Label,
} from "@navikt/ds-react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { FormProvider, useForm } from "react-hook-form";
import { useTranslation } from "react-i18next";

import { PeriodeFormPart } from "~/components/date/PeriodeFormPart.tsx";
import { periodeSchema } from "~/components/date/periodeSchema.ts";
import { StegKey } from "~/constants/stegKeys.ts";
import { useInvalidateSkjemaQuery } from "~/hooks/useInvalidateSkjemaQuery.ts";
import { useSkjemaDefinisjon } from "~/hooks/useSkjemaDefinisjon.ts";
import {
  getAaregSjekkQuery,
  getSkjemaQuery,
  postUtsendingsperiodeOgLand,
} from "~/httpClients/melsosysSkjemaApiClient.ts";
import { AaregVarsel } from "~/pages/skjema/components/AaregVarsel.tsx";
import { NesteStegKnapp } from "~/pages/skjema/components/NesteStegKnapp.tsx";
import {
  getNextStep,
  SkjemaSteg,
} from "~/pages/skjema/components/SkjemaSteg.tsx";
import type {
  UtsendingsperiodeOgLandDto,
  UtsendtArbeidstakerSkjemaDto,
} from "~/types/melosysSkjemaTypes.ts";
import { formatDato, parseIsoDato } from "~/utils/datoformat.ts";
import { erSammeLand, formaterLandListe } from "~/utils/landListe.ts";

import { SkjemaStegLoader } from "../components/SkjemaStegLoader.tsx";
import { getUtsendingsperiodeOgLand } from "../stegDataGetters.ts";
import { useStegRekkefolge } from "../stegRekkefølge.ts";
import { useUtsendtArbeidstakerFlyt } from "../utsendtArbeidstakerFlyt.ts";
import { UtsendelseLandFormPart } from "./UtsendelseLandFormPart.tsx";
import { lagUtsendingsperiodeOgLandSchema } from "./utsendingsperiodeOgLandStegSchema.ts";

// Date range constants for assignment period selection
const YEARS_FORWARD_FROM_CURRENT = 100;

function UtsendingsperiodeOgLandStegContent({
  skjema,
}: {
  skjema: UtsendtArbeidstakerSkjemaDto;
}) {
  const stegRekkefolge = useStegRekkefolge(skjema);
  const stegData = getUtsendingsperiodeOgLand(skjema);
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const invalidateSkjemaQuery = useInvalidateSkjemaQuery();
  const { getFelt } = useSkjemaDefinisjon();
  const { flereLandTillatt } = useUtsendtArbeidstakerFlyt(skjema);

  const utsendelseLandFelt = getFelt(
    "utsendingsperiodeOgLand",
    "utsendelseLand",
  );
  const utsendelsePeriodeFelt = getFelt(
    "utsendingsperiodeOgLand",
    "utsendelsePeriode",
  );

  const motpartensVerdier = skjema.motpartensUtsendingsperiodeOgLand;
  const erUendretFraMotpart =
    !!motpartensVerdier &&
    !!stegData &&
    erSammeLand(stegData.utsendelseLand, motpartensVerdier.utsendelseLand) &&
    stegData.utsendelsePeriode?.fraDato ===
      motpartensVerdier.utsendelsePeriode.fraDato &&
    stegData.utsendelsePeriode?.tilDato ===
      motpartensVerdier.utsendelsePeriode.tilDato;
  const [redigerer, setRedigerer] = useState(false);
  // Motpartens verdier vises som lesevisning til bruker aktivt velger å endre,
  // så ingen justerer dato eller land ved et uhell
  const visLesevisning = erUendretFraMotpart && !redigerer;

  const formMethods = useForm({
    resolver: zodResolver(
      lagUtsendingsperiodeOgLandSchema({ flereLandTillatt }),
    ),
    ...(stegData && { defaultValues: stegData }),
  });

  const { handleSubmit, watch } = formMethods;
  const formFraDato = watch("utsendelsePeriode.fraDato");
  const formTilDato = watch("utsendelsePeriode.tilDato");
  const formLand = watch("utsendelseLand");

  const aaregPeriode = periodeSchema.safeParse({
    fraDato: formFraDato,
    tilDato: formTilDato,
  }).data;
  const { data: aaregSjekk } = useQuery(
    getAaregSjekkQuery(skjema.id, aaregPeriode),
  );
  const visAaregVarsel =
    !!aaregPeriode && aaregSjekk?.harArbeidsforhold === false;

  const isLandAvviker =
    !!motpartensVerdier &&
    !!formLand?.length &&
    !erSammeLand(formLand, motpartensVerdier.utsendelseLand);
  const isPeriodeAvviker =
    !!motpartensVerdier &&
    !!formFraDato &&
    !!formTilDato &&
    (formFraDato !== motpartensVerdier.utsendelsePeriode.fraDato ||
      formTilDato !== motpartensVerdier.utsendelsePeriode.tilDato);

  const [dateLimits] = useState(() => ({
    // Dato norge ble EØS medlem
    fromDate: new Date(1995, 0, 1),
    toDate: new Date(
      new Date().getFullYear() + YEARS_FORWARD_FROM_CURRENT,
      11,
      31,
    ),
  }));

  const registerUtsendingsperiodeOgLandMutation = useMutation({
    mutationFn: (data: UtsendingsperiodeOgLandDto) => {
      return postUtsendingsperiodeOgLand(skjema.id, data);
    },
    onSuccess: async () => {
      await invalidateSkjemaQuery(skjema.id);
      const nextStep = getNextStep(
        StegKey.UTSENDINGSPERIODE_OG_LAND,
        stegRekkefolge,
      );
      if (nextStep) {
        navigate({
          to: nextStep.route,
          params: { id: skjema.id },
        });
      }
    },
  });

  const onSubmit = (data: UtsendingsperiodeOgLandDto) => {
    registerUtsendingsperiodeOgLandMutation.mutate(data);
  };

  return (
    <FormProvider {...formMethods}>
      <form onSubmit={handleSubmit(onSubmit)}>
        <SkjemaSteg
          config={{
            stepKey: StegKey.UTSENDINGSPERIODE_OG_LAND,
            skjema,
          }}
          isSubmitError={registerUtsendingsperiodeOgLandMutation.isError}
          nesteKnapp={
            <NesteStegKnapp
              loading={registerUtsendingsperiodeOgLandMutation.isPending}
            />
          }
        >
          {motpartensVerdier && (
            <InfoCard className="mt-4" data-color="info">
              <InfoCard.Message icon={<InformationSquareIcon aria-hidden />}>
                {t("utsendingsperiodeOgLandSteg.preutfyltAvArbeidsgiver", {
                  arbeidsgiverNavn: skjema.metadata.arbeidsgiverNavn,
                  land: formaterLandListe(
                    motpartensVerdier.utsendelseLand,
                    t,
                    i18n.language,
                  ),
                  fraDato: formatDato(
                    motpartensVerdier.utsendelsePeriode.fraDato,
                    i18n.language,
                  ),
                  tilDato: formatDato(
                    motpartensVerdier.utsendelsePeriode.tilDato,
                    i18n.language,
                  ),
                })}
              </InfoCard.Message>
            </InfoCard>
          )}

          {visLesevisning && stegData ? (
            <div className="mt-6">
              <dl>
                <dt>
                  <Label as="span">{utsendelseLandFelt.label}</Label>
                </dt>
                <dd className="mb-4">
                  <BodyShort>
                    {formaterLandListe(
                      stegData.utsendelseLand,
                      t,
                      i18n.language,
                    )}
                  </BodyShort>
                </dd>
                <dt>
                  <Label as="span">{utsendelsePeriodeFelt.label}</Label>
                </dt>
                <dd className="mb-4">
                  <BodyShort>
                    {formatDato(
                      stegData.utsendelsePeriode.fraDato,
                      i18n.language,
                    )}
                    –
                    {formatDato(
                      stegData.utsendelsePeriode.tilDato,
                      i18n.language,
                    )}
                  </BodyShort>
                </dd>
              </dl>
              <Button
                onClick={() => setRedigerer(true)}
                size="small"
                type="button"
                variant="secondary"
              >
                {t("utsendingsperiodeOgLandSteg.endreLandEllerPeriode")}
              </Button>
            </div>
          ) : (
            <>
              <UtsendelseLandFormPart
                autoFocus={redigerer}
                className="mt-4"
                flereLandTillatt={flereLandTillatt}
                label={utsendelseLandFelt.label}
              />
              {isLandAvviker && (
                <InlineMessage className="mt-2" size="small" status="info">
                  {t("utsendingsperiodeOgLandSteg.arbeidsgiverOppgaLand", {
                    land: formaterLandListe(
                      motpartensVerdier.utsendelseLand,
                      t,
                      i18n.language,
                    ),
                  })}
                </InlineMessage>
              )}

              <PeriodeFormPart
                className="mt-6"
                defaultFraDato={
                  stegData?.utsendelsePeriode?.fraDato
                    ? parseIsoDato(stegData.utsendelsePeriode.fraDato)
                    : undefined
                }
                defaultTilDato={
                  stegData?.utsendelsePeriode?.tilDato
                    ? parseIsoDato(stegData.utsendelsePeriode.tilDato)
                    : undefined
                }
                defaultTilMåned={
                  formFraDato ? parseIsoDato(formFraDato) : undefined
                }
                formFieldName="utsendelsePeriode"
                label={utsendelsePeriodeFelt.label}
                tilDatoDescription={utsendelsePeriodeFelt.hjelpetekst}
                {...dateLimits}
              />
              {isPeriodeAvviker && (
                <InlineMessage className="mt-2" size="small" status="info">
                  {t("utsendingsperiodeOgLandSteg.arbeidsgiverOppgaPeriode", {
                    fraDato: formatDato(
                      motpartensVerdier.utsendelsePeriode.fraDato,
                      i18n.language,
                    ),
                    tilDato: formatDato(
                      motpartensVerdier.utsendelsePeriode.tilDato,
                      i18n.language,
                    ),
                  })}
                </InlineMessage>
              )}
            </>
          )}

          {visAaregVarsel && (
            <AaregVarsel
              arbeidsgiverNavn={skjema.metadata.arbeidsgiverNavn}
              arbeidstakerNavn={skjema.metadata.arbeidstakerNavn}
              className="mt-4"
              representasjonstype={skjema.metadata.representasjonstype}
            />
          )}
        </SkjemaSteg>
      </form>
    </FormProvider>
  );
}

export function UtsendingsperiodeOgLandSteg({ id }: { id: string }) {
  return (
    <SkjemaStegLoader id={id} skjemaQuery={getSkjemaQuery}>
      {(skjema) => <UtsendingsperiodeOgLandStegContent skjema={skjema} />}
    </SkjemaStegLoader>
  );
}
