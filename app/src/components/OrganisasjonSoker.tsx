import { ExclamationmarkTriangleIcon } from "@navikt/aksel-icons";
import { InfoCard, Loader, TextField } from "@navikt/ds-react";
import { ComboboxSingle } from "@navikt/ds-react/PREVIEW";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { useFormContext, useWatch } from "react-hook-form";
import { useTranslation } from "react-i18next";

import { ValgtOrganisasjon } from "~/components/virksomheter/ValgtOrganisasjon.tsx";
import {
  getOrganisasjonMedJuridiskEnhetQuery,
  getUnderenheterQuery,
} from "~/httpClients/melsosysSkjemaApiClient";
import { SimpleOrganisasjonDto } from "~/types/melosysSkjemaTypes.ts";
import { ValideringError } from "~/utils/valideringUtils.ts";

interface OrganisasjonSokerProperties {
  /**
  Feltnavn i react-hook-form (SimpleOrganisasjonDto | null)
  */
  formFieldName: string;
  /**
  Label for tekstfeltet
  */
  label: string;
  /**
  Om feltet skal ha autofokus
  */
  autoFocus?: boolean;
  /**
  Forhåndsutfylt organisasjonsnummer (for redigering)
  */
  initialOrgnr?: string;
  /**
  Velg den juridiske enheten til organisasjonen som er oppgitt, i stedet for organisasjonen selv.
  Uten denne må valgt organisasjon være en underenhet: oppgis en hovedenhet, velger brukeren
  en av underenhetene dens.
  */
  brukJuridiskEnhet?: boolean;
}

export function OrganisasjonSoker({
  formFieldName,
  label,
  autoFocus = false,
  initialOrgnr = "",
  brukJuridiskEnhet = false,
}: OrganisasjonSokerProperties) {
  const { t } = useTranslation();
  const {
    control,
    setValue,
    formState: { errors },
  } = useFormContext();
  const [searchValue, setSearchValue] = useState(initialOrgnr);

  const isValidOrgNr = /^\d{9}$/.test(searchValue);

  const query = useQuery({
    ...getOrganisasjonMedJuridiskEnhetQuery(searchValue),
    enabled: isValidOrgNr,
  });

  const valgtOrganisasjon = useWatch({
    control,
    name: formFieldName,
  }) as SimpleOrganisasjonDto | null;

  const hovedenhet =
    !brukJuridiskEnhet && query.data?.erUnderenhet === false
      ? query.data.organisasjon
      : undefined;

  const underenheterQuery = useQuery({
    ...getUnderenheterQuery(searchValue),
    enabled: hovedenhet !== undefined,
  });
  const underenheter = hovedenhet ? (underenheterQuery.data ?? []) : [];

  // Synk query-data til form-verdi. For en hovedenhet settes verdien når
  // brukeren velger underenhet, og kun et gyldig underenhetsvalg beholdes.
  const funnetOrg = hovedenhet
    ? underenheter.find((org) => org.orgnr === valgtOrganisasjon?.orgnr)
    : brukJuridiskEnhet
      ? query.data?.juridiskEnhet
      : query.data?.organisasjon;
  const queryOrg = funnetOrg
    ? { orgnr: funnetOrg.orgnr, navn: funnetOrg.navn || "" }
    : null;

  if (queryOrg && valgtOrganisasjon?.orgnr !== queryOrg.orgnr) {
    setValue(formFieldName, queryOrg, { shouldValidate: true });
  }

  if (!queryOrg && valgtOrganisasjon) {
    setValue(formFieldName, null);
  }

  const handleUnderenhetValgt = (orgnr: string | null) => {
    const underenhet = underenheter.find((org) => org.orgnr === orgnr);
    setValue(
      formFieldName,
      underenhet ? { orgnr: underenhet.orgnr, navn: underenhet.navn } : null,
      { shouldValidate: true },
    );
  };

  const formError = errors[formFieldName]?.message;

  const httpErrorMessage =
    query.isError && !(query.error instanceof ValideringError)
      ? query.error.message
      : null;
  const statusMatch = httpErrorMessage?.match(/status:\s*(\d+)/);
  const httpStatus = statusMatch ? statusMatch[1] : null;

  // 404 = manglende treff: en forventet situasjon, ikke en systemfeil. Vises som
  // egen warning-melding under feltet, ikke som rød feiltilstand i selve feltet.
  const visIngenTreff = httpStatus === "404";

  const underenheterHttpStatus =
    hovedenhet && underenheterQuery.isError
      ? underenheterQuery.error.message.match(/status:\s*(\d+)/)?.[1]
      : undefined;

  const getErrorMessage = (): string | undefined => {
    if (hovedenhet) {
      return undefined;
    }
    if (query.isError) {
      if (query.error instanceof ValideringError) {
        return t("generellValidering.ugyldigOrganisasjonsnummer");
      }
      if (httpStatus === "429") {
        return t("generellValidering.rateLimitOverskredet");
      }
      return httpStatus === "404"
        ? undefined // vises som warning-melding via visIngenTreff
        : t("generellValidering.feilVedSok");
    }

    return typeof formError === "string" ? t(formError) : undefined;
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>): void => {
    const digitsOnly = e.target.value.replaceAll(/\D/g, "").slice(0, 9);
    setSearchValue(digitsOnly);
    if (valgtOrganisasjon) {
      setValue(formFieldName, null);
    }
  };

  return (
    <div className="max-w-md w-full">
      <TextField
        autoFocus={autoFocus}
        error={getErrorMessage()}
        inputMode="numeric"
        label={label}
        onChange={handleChange}
        size="medium"
        value={searchValue}
      />

      {(query.isFetching || underenheterQuery.isFetching) && (
        <div aria-live="polite" className="mt-4" role="status">
          <Loader size="medium" title={t("felles.laster")} />
        </div>
      )}

      {visIngenTreff && !query.isFetching && (
        <InfoCard
          className="mt-4"
          data-color="warning"
          role="status"
          size="small"
        >
          <InfoCard.Message icon={<ExclamationmarkTriangleIcon aria-hidden />}>
            {t("generellValidering.organisasjonIkkeFunnet")}
          </InfoCard.Message>
        </InfoCard>
      )}

      {hovedenhet && underenheterQuery.isSuccess && underenheter.length > 0 && (
        <div className="mt-4">
          <ComboboxSingle
            description={t("oversiktFelles.underenhetVelgerInfo", {
              navn: hovedenhet.navn,
            })}
            error={
              typeof formError === "string" && !valgtOrganisasjon
                ? t(formError)
                : undefined
            }
            label={t("oversiktFelles.underenhetVelgerLabel")}
            onChange={handleUnderenhetValgt}
            options={[
              {
                label: `${hovedenhet.navn} (${hovedenhet.orgnr})`,
                id: `hovedenhet-${hovedenhet.orgnr}`,
                options: underenheter.map((org) => ({
                  label: `${org.navn} (${org.orgnr})`,
                  value: org.orgnr,
                })),
              },
            ]}
            value={valgtOrganisasjon?.orgnr ?? null}
          />
        </div>
      )}

      {hovedenhet &&
        underenheterQuery.isSuccess &&
        underenheter.length === 0 && (
          <InfoCard
            className="mt-4"
            data-color="warning"
            role="status"
            size="small"
          >
            <InfoCard.Message
              icon={<ExclamationmarkTriangleIcon aria-hidden />}
            >
              {t("generellValidering.ingenUnderenheterFunnet")}
            </InfoCard.Message>
          </InfoCard>
        )}

      {hovedenhet && underenheterQuery.isError && (
        <InfoCard
          className="mt-4"
          data-color="danger"
          role="alert"
          size="small"
        >
          <InfoCard.Message icon={<ExclamationmarkTriangleIcon aria-hidden />}>
            {t(
              underenheterHttpStatus === "429"
                ? "generellValidering.rateLimitOverskredet"
                : "generellValidering.feilVedSok",
            )}
          </InfoCard.Message>
        </InfoCard>
      )}

      {valgtOrganisasjon && !hovedenhet && !query.isFetching && (
        <ValgtOrganisasjon valgtOrganisasjon={valgtOrganisasjon} />
      )}
    </div>
  );
}
