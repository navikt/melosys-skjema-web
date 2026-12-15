import { z } from "zod";

import {
  ArbeidsstedType,
  FastEllerVekslendeArbeidssted,
  LandKode,
} from "~/types/melosysSkjemaTypes.ts";
import { MAKS_LENGDE_POSTKODE } from "~/utils/valideringUtils.ts";

const fastArbeidsstedSchema = z.object({
  vegadresse: z.string().optional(),
  nummer: z.string().optional(),
  postkode: z.string().optional(),
  bySted: z.string().optional(),
});

const arbeidsstedSchema = z
  .object({
    land: z.enum(LandKode),
    fastEllerVekslendeArbeidssted: z.enum(FastEllerVekslendeArbeidssted, {
      error: "arbeidsstedIUtlandetSteg.duMaVelgeFastEllerVekslende",
    }),
    fastArbeidssted: fastArbeidsstedSchema.optional(),
  })
  .refine(
    (data) =>
      data.fastEllerVekslendeArbeidssted !==
        FastEllerVekslendeArbeidssted.FAST ||
      !!data.fastArbeidssted?.vegadresse?.trim(),
    {
      message: "arbeidsstedIUtlandetSteg.vegadresseErPakrevd",
      path: ["fastArbeidssted", "vegadresse"],
      when: () => true,
    },
  )
  .refine(
    (data) =>
      data.fastEllerVekslendeArbeidssted !==
        FastEllerVekslendeArbeidssted.FAST ||
      !!data.fastArbeidssted?.nummer?.trim(),
    {
      message: "arbeidsstedIUtlandetSteg.nummerErPakrevd",
      path: ["fastArbeidssted", "nummer"],
      when: () => true,
    },
  )
  .refine(
    (data) =>
      data.fastEllerVekslendeArbeidssted !==
        FastEllerVekslendeArbeidssted.FAST ||
      !!data.fastArbeidssted?.postkode?.trim(),
    {
      message: "arbeidsstedIUtlandetSteg.postkodeErPakrevd",
      path: ["fastArbeidssted", "postkode"],
      when: () => true,
    },
  )
  .refine(
    (data) =>
      data.fastEllerVekslendeArbeidssted !==
        FastEllerVekslendeArbeidssted.FAST ||
      (data.fastArbeidssted?.postkode?.length ?? 0) <= MAKS_LENGDE_POSTKODE,
    {
      message: "generellValidering.postkodeKanIkkeVaereLengreEnn25Tegn",
      path: ["fastArbeidssted", "postkode"],
      when: () => true,
    },
  )
  .refine(
    (data) =>
      data.fastEllerVekslendeArbeidssted !==
        FastEllerVekslendeArbeidssted.FAST ||
      !!data.fastArbeidssted?.bySted?.trim(),
    {
      message: "arbeidsstedIUtlandetSteg.byStedErPakrevd",
      path: ["fastArbeidssted", "bySted"],
      when: () => true,
    },
  )
  .transform((data) => ({
    ...data,
    fastArbeidssted:
      data.fastEllerVekslendeArbeidssted === FastEllerVekslendeArbeidssted.FAST
        ? data.fastArbeidssted
        : undefined,
  }));

/**
 * Ett arbeidssted per utsendelsesland, i samme rekkefølge som landene.
 * Flyten for statlig arbeidsgiver utelater hjemmekontorspørsmålet.
 * Derfor er svaret valgfritt i typen og fjernes når spørsmålet ikke stilles.
 */
export const lagPaLandSchema = ({
  medHjemmekontor,
}: {
  medHjemmekontor: boolean;
}) =>
  z.object({
    arbeidsstedType: z.literal(ArbeidsstedType.PA_LAND),
    paLand: z
      .object({
        navnPaVirksomhet: z
          .string({
            error: "arbeidsstedIUtlandetSteg.navnPaVirksomhetErPakrevd",
          })
          .trim()
          .min(1, "arbeidsstedIUtlandetSteg.navnPaVirksomhetErPakrevd"),
        arbeidssteder: z
          .array(arbeidsstedSchema)
          .min(1, "arbeidsstedIUtlandetSteg.duMaVelgeLandForst"),
        erHjemmekontor: z.boolean().optional(),
      })
      .refine((data) => !medHjemmekontor || data.erHjemmekontor !== undefined, {
        message: "arbeidsstedIUtlandetSteg.duMaSvarePaOmDetErHjemmekontor",
        path: ["erHjemmekontor"],
        when: () => true,
      })
      .transform((data) => ({
        ...data,
        erHjemmekontor: medHjemmekontor ? data.erHjemmekontor : undefined,
      }))
      .optional(),
  });
