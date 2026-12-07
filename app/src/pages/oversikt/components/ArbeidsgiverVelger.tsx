import { ExclamationmarkTriangleIcon } from "@navikt/aksel-icons";
import { InfoCard, Link } from "@navikt/ds-react";
import { ComboboxSingle } from "@navikt/ds-react/PREVIEW";
import { useFormContext } from "react-hook-form";
import { useTranslation } from "react-i18next";

import { OrganisasjonDto } from "~/types/melosysSkjemaTypes.ts";

interface ArbeidsgiverVelgerProperties {
  arbeidsgivere: OrganisasjonDto[];
  formFieldName: string;
}

/**
 * Arbeidsgiver-velger (RADGIVER/ARBEIDSGIVER).
 *
 * Modi:
 * 1. Tom liste → InfoCard med warning
 * 2. Ellers → ComboboxSingle der underenhetene er gruppert under hovedenheten,
 *    som vises som gruppeoverskrift og ikke kan velges
 */
export function ArbeidsgiverVelger({
  arbeidsgivere,
  formFieldName,
}: ArbeidsgiverVelgerProperties) {
  const { t } = useTranslation();

  const { setValue } = useFormContext();

  if (arbeidsgivere.length === 0) {
    return (
      <InfoCard data-color="warning" role="status">
        <InfoCard.Header icon={<ExclamationmarkTriangleIcon aria-hidden />}>
          <InfoCard.Title as="h3">
            {t("oversiktFelles.ingenArbeidsgivereTittel")}
          </InfoCard.Title>
        </InfoCard.Header>
        <InfoCard.Content>
          <p className="mb-4">{t("oversiktFelles.ingenArbeidsgivereInfo")}</p>
          <Link
            href={t("oversiktFelles.ingenArbeidsgivereLenkeUrl")}
            rel="noopener noreferrer"
            target="_blank"
          >
            {t("oversiktFelles.ingenArbeidsgivereLenke")}
          </Link>
        </InfoCard.Content>
      </InfoCard>
    );
  }

  const handleValgt = (orgnr: string | null) => {
    const valgtOrganisasjon = arbeidsgivere.find((org) => org.orgnr === orgnr);

    setValue(
      formFieldName,
      valgtOrganisasjon
        ? { orgnr: valgtOrganisasjon.orgnr, navn: valgtOrganisasjon.navn }
        : null,
    );
  };

  return (
    <div className="max-w-lg w-full">
      <ComboboxSingle
        description={t("oversiktFelles.arbeidsgiverVelgerInfo")}
        label={t("oversiktFelles.arbeidsgiverVelgerLabel")}
        onChange={handleValgt}
        options={tilGrupperteOptions(arbeidsgivere)}
      />
    </div>
  );
}

const tilOption = (org: { orgnr: string; navn: string }) => ({
  label: `${org.navn} (${org.orgnr})`,
  value: org.orgnr,
});

/**
 * Grupperer arbeidsgiverne under overordnet enhet. Aksel fraråder å blande
 * grupper og enkeltvalg, så en virksomhet uten overordnet enhet får en egen
 * gruppe med seg selv som overskrift.
 */
function tilGrupperteOptions(arbeidsgivere: OrganisasjonDto[]) {
  const overordnetEnhet = (org: OrganisasjonDto) => org.overordnetEnhet ?? org;
  const overordnede = arbeidsgivere
    .map((org) => overordnetEnhet(org))
    .filter(
      (enhet, index, alle) =>
        alle.findIndex((annen) => annen.orgnr === enhet.orgnr) === index,
    );

  return overordnede.map((overordnet) => ({
    label: tilOption(overordnet).label,
    id: `overordnet-${overordnet.orgnr}`,
    options: arbeidsgivere
      .filter((org) => overordnetEnhet(org).orgnr === overordnet.orgnr)
      .map((org) => tilOption(org)),
  }));
}
