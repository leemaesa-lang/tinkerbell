import { TRPCError } from "@trpc/server";

export type VerifiedPhoneIdentityLinkInput = {
  isMerchantOrigin: boolean;
  diHash: string;
  currentUserOpenId?: string | null;
  currentUserDiHash?: string | null;
  existingIdentityOpenId?: string | null;
};

/**
 * Preserve the existing Consumer DI-based account mapping. On Merchant origin,
 * attach a first verified phone to the signed-in account so a business account
 * created before phone verification remains reachable, but never reassign an
 * identity that already belongs to another account.
 */
export function resolveVerifiedPhoneIdentityUserOpenId(input: VerifiedPhoneIdentityLinkInput): string {
  if (!input.isMerchantOrigin) return input.existingIdentityOpenId || input.diHash;

  if (input.currentUserDiHash && input.currentUserDiHash !== input.diHash) {
    throw new TRPCError({
      code: "CONFLICT",
      message: "현재 로그인된 계정은 다른 휴대폰 본인확인 정보와 연결되어 있습니다. 기존 계정으로 로그인해 주세요.",
    });
  }

  if (input.existingIdentityOpenId) {
    if (input.currentUserOpenId && input.existingIdentityOpenId !== input.currentUserOpenId) {
      throw new TRPCError({
        code: "CONFLICT",
        message: "이 휴대폰 본인확인 정보는 다른 계정에 연결되어 있습니다. 기존 계정으로 로그인해 주세요.",
      });
    }
    return input.existingIdentityOpenId;
  }

  return input.currentUserOpenId || input.diHash;
}
