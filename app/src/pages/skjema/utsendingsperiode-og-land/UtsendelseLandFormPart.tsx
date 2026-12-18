import { Select, UNSAFE_Combobox } from "@navikt/ds-react";
import { useController } from "react-hook-form";
import { useTranslation } from "react-i18next";

import { useLandOptions } from "~/components/LandVelgerFormPart.tsx";
import type { LandKode } from "~/types/melosysSkjemaTypes.ts";
import { useTranslateError } from "~/utils/translation.ts";

interface UtsendelseLandFormPartProperties {
  label: string;
  flereLandTillatt: boolean;
  autoFocus?: boolean;
  className?: string;
}

/**
Velger for utsendelseslandene. Verdien er alltid en liste, også når bare ett land kan velges.
*/
export function UtsendelseLandFormPart({
  label,
  flereLandTillatt,
  autoFocus,
  className,
}: UtsendelseLandFormPartProperties) {
  const { t } = useTranslation();
  const translateError = useTranslateError();
  const options = useLandOptions();
  const { field, fieldState } = useController<
    { utsendelseLand: LandKode[] },
    "utsendelseLand"
  >({ name: "utsendelseLand" });

  const valgteLand = field.value ?? [];
  const error = translateError(fieldState.error?.message);

  if (flereLandTillatt) {
    const valgteOptions = valgteLand.flatMap((kode) =>
      options.filter((option) => option.value === kode),
    );
    return (
      <UNSAFE_Combobox
        autoFocus={autoFocus}
        className={className}
        description={t("utsendingsperiodeOgLandSteg.duKanVelgeFlereLand")}
        error={error}
        isMultiSelect
        label={label}
        name={field.name}
        onBlur={field.onBlur}
        onToggleSelected={(kode, erValgt) =>
          field.onChange(
            erValgt
              ? [...valgteLand, kode as LandKode]
              : valgteLand.filter((land) => land !== kode),
          )
        }
        options={options}
        ref={field.ref}
        selectedOptions={valgteOptions}
        shouldAutocomplete
      />
    );
  }

  return (
    <Select
      autoFocus={autoFocus}
      className={className}
      error={error}
      label={label}
      name={field.name}
      onBlur={field.onBlur}
      onChange={(event) =>
        field.onChange(
          event.target.value ? [event.target.value as LandKode] : [],
        )
      }
      ref={field.ref}
      value={valgteLand[0] ?? ""}
    >
      <option value="">{t("landVelgerFormPart.velgLand")}</option>
      {options.map((land) => (
        <option key={land.value} value={land.value}>
          {land.label}
        </option>
      ))}
    </Select>
  );
}
