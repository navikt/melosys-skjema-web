import { zodResolver } from "@hookform/resolvers/zod";
import { Select } from "@navikt/ds-react";
import { useMutation } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { FormProvider, useForm, useWatch } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { z } from "zod";

import { StegKey } from "~/constants/stegKeys.ts";
import { useInvalidateSkjemaQuery } from "~/hooks/useInvalidateSkjemaQuery.ts";
import { useSkjemaDefinisjon } from "~/hooks/useSkjemaDefinisjon.ts";
import {
  getSkjemaQuery,
  postArbeidsstedIUtlandet,
} from "~/httpClients/melsosysSkjemaApiClient.ts";
import { NesteStegKnapp } from "~/pages/skjema/components/NesteStegKnapp.tsx";
import {
  getNextStep,
  SkjemaSteg,
} from "~/pages/skjema/components/SkjemaSteg.tsx";
import {
  type ArbeidsstedIUtlandetDto,
  ArbeidsstedType,
  type LandKode,
  type PaLandDto,
  Skjemadel,
  type UtsendtArbeidstakerSkjemaDto,
} from "~/types/melosysSkjemaTypes.ts";
import { useTranslateError } from "~/utils/translation.ts";

import { SkjemaStegLoader } from "../components/SkjemaStegLoader.tsx";
import {
  getArbeidsstedIUtlandet,
  getUtsendingsperiodeOgLand,
} from "../stegDataGetters.ts";
import { useStegRekkefolge } from "../stegRekkefølge.ts";
import { useUtsendtArbeidstakerFlyt } from "../utsendtArbeidstakerFlyt.ts";
import {
  arbeidsstedIUtlandetSchema,
  lagArbeidsstedIUtlandetSchema,
} from "./arbeidsstedIUtlandetStegSchema.ts";
import { OffshoreForm } from "./OffshoreForm.tsx";
import { OmBordPaFlyForm } from "./OmBordPaFlyForm.tsx";
import { PaLandForm } from "./PaLandForm.tsx";
import { PaSkipForm } from "./PaSkipForm.tsx";

type ArbeidsstedIUtlandetFormData = z.infer<typeof arbeidsstedIUtlandetSchema>;

/**
Lager ett arbeidssted per utsendelsesland, i landenes rekkefølge, og beholder svarene for land som fortsatt er valgt.
*/
function medArbeidsstedPerLand(
  paLand: PaLandDto | undefined,
  utsendelseLand: LandKode[] | undefined,
) {
  const lagredeArbeidssteder = paLand?.arbeidssteder ?? [];
  return {
    ...paLand,
    arbeidssteder: utsendelseLand
      ? utsendelseLand.map(
          (land) =>
            lagredeArbeidssteder.find((sted) => sted.land === land) ?? { land },
        )
      : lagredeArbeidssteder,
  };
}

function ArbeidsstedIUtlandetStegContent({
  skjema,
}: {
  skjema: UtsendtArbeidstakerSkjemaDto;
}) {
  const stegRekkefolge = useStegRekkefolge(skjema);
  const stegData = getArbeidsstedIUtlandet(skjema);
  const { arbeidsstedForStatsansatt } = useUtsendtArbeidstakerFlyt(skjema);
  const erArbeidstaker =
    skjema.metadata.skjemadel === Skjemadel.ARBEIDSTAKERS_DEL;
  const utsendelseLand = getUtsendingsperiodeOgLand(skjema)?.utsendelseLand;
  const navigate = useNavigate();
  const { t } = useTranslation();
  const translateError = useTranslateError();
  const { getSeksjon } = useSkjemaDefinisjon();
  const arbeidsstedTypeFelt = getSeksjon("arbeidsstedIUtlandet").felter
    .arbeidsstedType;
  const invalidateArbeidsgiverSkjemaQuery = useInvalidateSkjemaQuery();

  const formMethods = useForm({
    resolver: zodResolver(
      lagArbeidsstedIUtlandetSchema({
        statsansattFlyt: arbeidsstedForStatsansatt,
      }),
    ),
    defaultValues: {
      ...stegData,
      // Typevalget er skjult i denne flyten, så arbeidsstedstypen settes til på land.
      ...(arbeidsstedForStatsansatt && {
        arbeidsstedType: ArbeidsstedType.PA_LAND,
      }),
      paLand: medArbeidsstedPerLand(stegData?.paLand, utsendelseLand),
    },
  });

  const {
    register,
    handleSubmit,
    formState: { errors },
    control,
  } = formMethods;

  const arbeidsstedType = useWatch({ control, name: "arbeidsstedType" });

  const registerArbeidsstedMutation = useMutation({
    mutationFn: (data: ArbeidsstedIUtlandetFormData) => {
      const apiPayload = data as ArbeidsstedIUtlandetDto;
      return postArbeidsstedIUtlandet(skjema.id, apiPayload);
    },
    onSuccess: async () => {
      await invalidateArbeidsgiverSkjemaQuery(skjema.id);
      const nextStep = getNextStep(
        StegKey.ARBEIDSSTED_I_UTLANDET,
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

  const onSubmit = (data: ArbeidsstedIUtlandetFormData) => {
    registerArbeidsstedMutation.mutate(data);
  };

  return (
    <FormProvider {...formMethods}>
      <form onSubmit={handleSubmit(onSubmit)}>
        <SkjemaSteg
          config={{
            stepKey: StegKey.ARBEIDSSTED_I_UTLANDET,
            skjema,
          }}
          isSubmitError={registerArbeidsstedMutation.isError}
          nesteKnapp={
            <NesteStegKnapp loading={registerArbeidsstedMutation.isPending} />
          }
        >
          {!arbeidsstedForStatsansatt && (
            <Select
              className="mt-4"
              error={translateError(errors.arbeidsstedType?.message)}
              label={arbeidsstedTypeFelt.label}
              style={{ width: "fit-content" }}
              {...register("arbeidsstedType")}
            >
              <option value="">
                {t("arbeidsstedIUtlandetSteg.velgArbeidssted")}
              </option>
              {arbeidsstedTypeFelt.alternativer.map((alt) => (
                <option key={alt.verdi} value={alt.verdi}>
                  {alt.label}
                </option>
              ))}
            </Select>
          )}

          {arbeidsstedType === ArbeidsstedType.PA_LAND && (
            <PaLandForm
              erArbeidstaker={erArbeidstaker}
              statsansattFlyt={arbeidsstedForStatsansatt}
            />
          )}

          {arbeidsstedType === ArbeidsstedType.OFFSHORE && <OffshoreForm />}

          {arbeidsstedType === ArbeidsstedType.PA_SKIP && <PaSkipForm />}

          {arbeidsstedType === ArbeidsstedType.OM_BORD_PA_FLY && (
            <OmBordPaFlyForm />
          )}
        </SkjemaSteg>
      </form>
    </FormProvider>
  );
}

export function ArbeidsstedIUtlandetSteg({ id }: { id: string }) {
  return (
    <SkjemaStegLoader
      allowedSkjemadeler={[
        Skjemadel.ARBEIDSGIVERS_DEL,
        Skjemadel.ARBEIDSGIVER_OG_ARBEIDSTAKERS_DEL,
        Skjemadel.ARBEIDSTAKERS_DEL,
      ]}
      id={id}
      skjemaQuery={getSkjemaQuery}
      stepKey={StegKey.ARBEIDSSTED_I_UTLANDET}
    >
      {(skjema) => <ArbeidsstedIUtlandetStegContent skjema={skjema} />}
    </SkjemaStegLoader>
  );
}
