import { COOKIE_NAME } from "@shared/const";
import { getSessionCookieOptions } from "./cookies";
import { systemRouter } from "./systemRouter";
import { publicProcedure, router } from "./trpc";
import { businessRouter } from "../../merchant/server/routers";
import { adminBusinessRouter } from "../../merchant/server/admin-business";
import { consumerCommunityRouter } from "./consumer-community-router";
import { consumerProfileRouterType, partnerReferralAdminRouterType, phoneIdentityRouter } from "../consumer-onboarding/router";
import { stagingContentRouter } from "../staging/content-router";
import { membershipStatusRouter } from "../membership";
import { phoneSignupRouter } from "../../merchant/server/business/phoneSignup";
import { config as loadDotenv } from "dotenv";
import { resolve } from "node:path";

if (process.env.NODE_ENV === "staging") {
  loadDotenv({ path: resolve(process.cwd(), "config/phone-auth.staging.env"), override: true });
}

/** Production tRPC surface. Preview and non-core application namespaces stay out. */
const stagingPhoneSignupEnabled =
  process.env.NODE_ENV === "staging" && process.env.PHONE_AUTH_STAGING_ENABLED === "true";
export const coreAppRouter = router({
  system: systemRouter,
  auth: router({
    me: publicProcedure.query(({ ctx }) => ctx.user),
    logout: publicProcedure.mutation(({ ctx }) => {
      const cookieOptions = getSessionCookieOptions(ctx.req);
      ctx.res.clearCookie(COOKIE_NAME, { ...cookieOptions, maxAge: -1 });
      ctx.res.clearCookie("app_session_id", { ...cookieOptions, maxAge: -1 });
      return { success: true } as const;
    }),
    ...(stagingPhoneSignupEnabled ? { phoneSignup: phoneSignupRouter } : {}),
  }),
  business: businessRouter,
  phoneIdentity: phoneIdentityRouter,
  consumerProfile: consumerProfileRouterType,
  membership: membershipStatusRouter,
  partnerReferralAdmin: partnerReferralAdminRouterType,
  stagingFixtures: stagingContentRouter,
  communication: consumerCommunityRouter.communication,
  marketplace: consumerCommunityRouter.marketplace,
  adminBusiness: adminBusinessRouter,
});

export type CoreAppRouter = typeof coreAppRouter;
