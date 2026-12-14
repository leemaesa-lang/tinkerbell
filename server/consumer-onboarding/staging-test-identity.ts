export interface StagingNoPhoneIdentity {
  userOpenId: string;
  phoneHash: string;
  diHash: string;
  encryptedMarker: { ciphertext: string; iv: string; tag: string };
  providerVerificationId: string;
  providerChannelId: string;
}

/** No staging test identities may be synthesized until an isolated test environment is approved. */
export function deriveStagingNoPhoneIdentity(_mode: string, _deviceKey: string): StagingNoPhoneIdentity {
  throw new Error("Staging no-phone identity generation is disabled.");
}
