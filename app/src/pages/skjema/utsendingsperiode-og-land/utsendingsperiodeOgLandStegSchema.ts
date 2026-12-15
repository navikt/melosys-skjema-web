import { z } from "zod";

import { periodeSchema } from "~/components/date/periodeSchema.ts";
import { LandKode } from "~/types/melosysSkjemaTypes.ts";

const MAA_VELGE_LAND =
  "utsendingsperiodeOgLandSteg.duMaVelgeHvilketLandArbeidetSkalUtforesI";

export const lagUtsendingsperiodeOgLandSchema = ({
  flereLandTillatt,
}: {
  flereLandTillatt: boolean;
}) =>
  z.object({
    utsendelseLand: z
      .array(z.enum(LandKode), { error: MAA_VELGE_LAND })
      .min(1, MAA_VELGE_LAND)
      .refine((land) => flereLandTillatt || land.length === 1, MAA_VELGE_LAND)
      .refine((land) => new Set(land).size === land.length, MAA_VELGE_LAND),

    utsendelsePeriode: periodeSchema,
  });
