import { eq } from "drizzle-orm";
import { TRPCError } from "@trpc/server";
import { z } from "zod";
import { consumerProfiles } from "../../drizzle/schema";
import { protectedProcedure, router } from "../_core/trpc";
import { requireDatabase } from "./access";
import { getAdminRegion } from "./regions";

const profileInput = z.object({
  gender: z.enum(["female", "male", "other", "prefer_not_to_say"]),
  ageBand: z.enum(["10s", "20s", "30s", "40s", "50plus"]),
  regionCode: z.string().regex(/^\d{10}$/),
  latitude: z.number().finite().min(-90).max(90).optional(),
  longitude: z.number().finite().min(-180).max(180).optional(),
}).superRefine((input, context) => {
  if ((input.latitude === undefined) !== (input.longitude === undefined)) {
    context.addIssue({ code: "custom", message: "위치 좌표는 위도와 경도를 함께 보내야 합니다." });
  }
});

export const consumerProfilesRouter = router({
  me: protectedProcedure.query(async ({ ctx }) => {
    const db = await requireDatabase();
    const [profile] = await db.select().from(consumerProfiles).where(eq(consumerProfiles.userId, ctx.user.id)).limit(1);
    if (!profile) return null;
    const region = getAdminRegion(profile.regionCode);
    return {
      gender: profile.gender,
      ageBand: profile.ageBand,
      regionCode: profile.regionCode,
      region: region ? { province: region.province, district: region.district, dong: region.dong } : null,
      hasLocation: Boolean(profile.latitude && profile.longitude),
      phoneVerified: Boolean(profile.phoneVerifiedAt),
      profileDataDeclaredByConsumer: true as const,
      updatedAt: profile.updatedAt,
    };
  }),

  save: protectedProcedure.input(profileInput).mutation(async ({ ctx, input }) => {
    if (!getAdminRegion(input.regionCode)) throw new TRPCError({ code: "BAD_REQUEST", message: "행정안전부 기준의 유효한 행정동을 선택해 주세요." });
    const db = await requireDatabase();
    const values = {
      gender: input.gender,
      ageBand: input.ageBand,
      regionCode: input.regionCode,
      latitude: input.latitude === undefined ? null : String(input.latitude),
      longitude: input.longitude === undefined ? null : String(input.longitude),
    };
    await db.insert(consumerProfiles).values({ userId: ctx.user.id, ...values })
      .onDuplicateKeyUpdate({ set: { ...values, updatedAt: new Date() } });
    return { ok: true, profile: { ...values, regionCode: input.regionCode }, phoneVerified: false };
  }),
});
