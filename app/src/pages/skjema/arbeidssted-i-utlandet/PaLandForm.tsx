import { ErrorMessage, Radio, RadioGroup, TextField } from "@navikt/ds-react";
import { Controller, useFormContext, useWatch } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { z } from "zod";

import { RadioGroupJaNeiFormPart } from "~/components/RadioGroupJaNeiFormPart.tsx";
import type { SkjemaDefinisjonA1Type } from "~/constants/skjemaDefinisjonA1.ts";
import { useSkjemaDefinisjon } from "~/hooks/useSkjemaDefinisjon.ts";
import {
  FastEllerVekslendeArbeidssted,
  type LandKode,
} from "~/types/melosysSkjemaTypes.ts";
import { medLandILedetekst } from "~/utils/landListe.ts";
import { useTranslateError } from "~/utils/translation.ts";

import { arbeidsstedIUtlandetSchema } from "./arbeidsstedIUtlandetStegSchema.ts";
import { NavnPaVirksomhetFormPart } from "./NavnPaVirksomhetFormPart.tsx";

type ArbeidsstedIUtlandetFormData = z.infer<typeof arbeidsstedIUtlandetSchema>;

interface PaLandFormProperties {
  /**
  Utelater hjemmekontorspørsmålet i flyten for statlig arbeidsgiver.
  */
  statsansattFlyt?: boolean;
  /**
  Bruker arbeidstakerdelens tekster i du-form.
  */
  erArbeidstaker?: boolean;
}

type PaLandFelter = SkjemaDefinisjonA1Type["seksjoner"][
  "arbeidsstedPaLand" | "arbeidsstedPaLandArbeidstaker"]["felter"];

export function PaLandForm({
  statsansattFlyt = false,
  erArbeidstaker = false,
}: PaLandFormProperties) {
  const translateError = useTranslateError();
  const { getSeksjon } = useSkjemaDefinisjon();
  const felter = getSeksjon(
    erArbeidstaker ? "arbeidsstedPaLandArbeidstaker" : "arbeidsstedPaLand",
  ).felter;
  const erHjemmekontorFelt =
    getSeksjon("arbeidsstedPaLand").felter.erHjemmekontor;
  const { getFieldState, formState } =
    useFormContext<ArbeidsstedIUtlandetFormData>();

  const arbeidssteder = (useWatch({ name: "paLand.arbeidssteder" }) ?? []) as {
    land?: LandKode;
  }[];
  const arbeidsstederFeil = translateError(
    getFieldState("paLand.arbeidssteder", formState).error?.message,
  );

  return (
    <div className="mt-6">
      <NavnPaVirksomhetFormPart
        formFieldName="paLand.navnPaVirksomhet"
        label={felter.navnPaVirksomhet.label}
      />

      {arbeidsstederFeil && (
        <ErrorMessage className="mt-4" showIcon size="small">
          {arbeidsstederFeil}
        </ErrorMessage>
      )}

      {arbeidssteder.map((arbeidssted, index) => (
        <ArbeidsstedForLand
          felter={felter}
          index={index}
          key={arbeidssted.land}
          land={arbeidssted.land}
        />
      ))}

      {!statsansattFlyt && (
        <RadioGroupJaNeiFormPart
          className="mt-6"
          formFieldName="paLand.erHjemmekontor"
          legend={erHjemmekontorFelt.label}
        />
      )}
    </div>
  );
}

function ArbeidsstedForLand({
  felter,
  index,
  land,
}: {
  felter: PaLandFelter;
  index: number;
  land?: LandKode;
}) {
  const { t } = useTranslation();
  const translateError = useTranslateError();
  const { control } = useFormContext<ArbeidsstedIUtlandetFormData>();
  const prefiks = `paLand.arbeidssteder.${index}` as const;

  const fastEllerVekslendeArbeidssted = useWatch({
    control,
    name: `${prefiks}.fastEllerVekslendeArbeidssted`,
  });

  // Note: React Hook Form's FieldErrors cannot narrow discriminated unions.
  // This is a known design limitation (react-hook-form/react-hook-form#9287)
  // We use Controller's fieldState.error for individual field errors when available
  return (
    <div
      aria-label={land ? t(`land.${land}`) : undefined}
      className="mt-4"
      role="group"
    >
      <Controller
        control={control}
        name={`${prefiks}.fastEllerVekslendeArbeidssted`}
        render={({ field, fieldState }) => (
          <RadioGroup
            error={translateError(fieldState.error?.message)}
            legend={medLandILedetekst(
              felter.fastEllerVekslendeArbeidssted.label,
              land,
              t,
            )}
            onChange={field.onChange}
            value={field.value ?? ""}
          >
            {felter.fastEllerVekslendeArbeidssted.alternativer.map((alt) => (
              <Radio key={alt.verdi} size="small" value={alt.verdi}>
                {alt.label}
              </Radio>
            ))}
          </RadioGroup>
        )}
      />

      {fastEllerVekslendeArbeidssted === FastEllerVekslendeArbeidssted.FAST && (
        <div className="mt-4">
          <Controller
            control={control}
            name={`${prefiks}.fastArbeidssted.vegadresse`}
            render={({ field, fieldState }) => (
              <TextField
                {...field}
                className="mt-4"
                error={translateError(fieldState.error?.message)}
                label={felter.vegadresse.label}
                value={field.value ?? ""}
              />
            )}
          />
          <Controller
            control={control}
            name={`${prefiks}.fastArbeidssted.nummer`}
            render={({ field, fieldState }) => (
              <TextField
                {...field}
                className="mt-4"
                error={translateError(fieldState.error?.message)}
                label={felter.nummer.label}
                value={field.value ?? ""}
              />
            )}
          />
          <Controller
            control={control}
            name={`${prefiks}.fastArbeidssted.postkode`}
            render={({ field, fieldState }) => (
              <TextField
                {...field}
                className="mt-4"
                error={translateError(fieldState.error?.message)}
                label={felter.postkode.label}
                value={field.value ?? ""}
              />
            )}
          />
          <Controller
            control={control}
            name={`${prefiks}.fastArbeidssted.bySted`}
            render={({ field, fieldState }) => (
              <TextField
                {...field}
                className="mt-4"
                error={translateError(fieldState.error?.message)}
                label={felter.bySted.label}
                value={field.value ?? ""}
              />
            )}
          />
          {land && (
            <TextField
              className="mt-4"
              label={felter.land.label}
              readOnly
              value={t(`land.${land}`)}
            />
          )}
        </div>
      )}
    </div>
  );
}
