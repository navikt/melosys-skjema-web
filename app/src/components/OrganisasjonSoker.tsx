import { ExclamationmarkTriangleIcon } from "@navikt/aksel-icons";
import { InfoCard, Loader, TextField } from "@navikt/ds-react";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { useFormContext, useWatch } from "react-hook-form";
import { useTranslation } from "react-i18next";

import { ValgtOrganisasjon } from "~/components/virksomheter/ValgtOrganisasjon.tsx";
import { getOrganisasjonMedJuridiskEnhetQuery } from "~/httpClients/melsosysSkjemaApiClient";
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
  Velg den juridiske enheten til organisasjonen som er oppgitt, i stedet for organisasjonen selv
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

  const valgtOrganisasjon = useWatch({ control, name: formFieldName });

  // Synk query-data til form-verdi
  const funnetOrg = brukJuridiskEnhet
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

  const getErrorMessage = (): string | undefined => {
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

      {query.isFetching && (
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

      {valgtOrganisasjon && !query.isFetching && (
        <ValgtOrganisasjon valgtOrganisasjon={valgtOrganisasjon} />
      )}
    </div>
  );
}
