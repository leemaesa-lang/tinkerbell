import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowLeft, Check, ImagePlus, LoaderCircle } from "lucide-react";
import { trpc } from "@/lib/trpc";
import { toast } from "sonner";
import { consumerApi } from "@/lib/consumer-api";
import { isConsumerPreviewDemo } from "@/lib/preview-demo";
import type { ConsumerPreviewProfile } from "@/contexts/ConsumerPreviewDemoContext";
import type { PhoneIdentitySession } from "../../../server/onboarding-client-contract";
import "./consumer-onboarding.css";

const USER_PROFILE_STORAGE_KEY = "dangam_user_profile";
const REFERRAL_PREFILL_KEY = "consumer_referral_prefill_v1";

type ProfileDraft = {
  nickname: string;
  avatar: string;
  joinedAt?: string;
};
type Props = {
  mode: "FIRST_RUN" | "EDIT";
  previewOnly?: boolean;
  session?: Extract<PhoneIdentitySession, { authenticated: true }>;
  initialProfile?: ProfileDraft;
  isPremium?: boolean;
  onBack?: () => void;
  onSaved?: (profile: ProfileDraft) => void;
  onComplete?: (saved: { profile: { nickname: string }; referralCode: string | null }) => void;
  onPreviewComplete?: (result: { profile: ConsumerPreviewProfile }) => void;
};

function writeLocalProfile(profile: ProfileDraft) {
  try {
    const previous = JSON.parse(window.localStorage.getItem(USER_PROFILE_STORAGE_KEY) ?? "{}") as Record<string, unknown>;
    window.localStorage.setItem(USER_PROFILE_STORAGE_KEY, JSON.stringify({
      nickname: profile.nickname,
      avatar: profile.avatar,
      joinedAt: profile.joinedAt || (typeof previous.joinedAt === "string" ? previous.joinedAt : new Date().toISOString()),
    }));
  } catch {
    // Local profile data is a display cache only; server profile persistence already succeeded.
  }
}

export function ConsumerProfileEditor({ mode, session, initialProfile, onBack, onSaved, onComplete, onPreviewComplete, previewOnly = false }: Props) {
  const previewMode = previewOnly || isConsumerPreviewDemo();
  const utils = trpc.useUtils();
  const profileQuery = trpc.consumerProfile.get.useQuery(undefined, { enabled: mode === "EDIT" && !previewMode, retry: false, refetchOnWindowFocus: false });
  const saveProfile = trpc.consumerProfile.save.useMutation();
  const [nickname, setNickname] = useState(mode === "EDIT" ? initialProfile?.nickname ?? "" : "");
  const [avatar, setAvatar] = useState(mode === "EDIT" ? initialProfile?.avatar ?? "" : "");
  const [referralCode, setReferralCode] = useState("");
  const [referralPartnerLabel, setReferralPartnerLabel] = useState("");
  const [referralError, setReferralError] = useState("");
  const [referralValidated, setReferralValidated] = useState(false);
  const [formError, setFormError] = useState("");
  const [isProfileEditing, setIsProfileEditing] = useState(mode === "FIRST_RUN");
  const nicknameInputRef = useRef<HTMLInputElement>(null);
  const canEditProfile = mode === "FIRST_RUN" || isProfileEditing;
  const initialized = useRef(false);
  const referralIsRegistered = Boolean((mode === "FIRST_RUN" ? session?.referralCode : profileQuery.data?.referralCode));
  const savedReferralCode = mode === "FIRST_RUN" ? session?.referralCode : profileQuery.data?.referralCode;
  const summary = mode === "FIRST_RUN" ? session : profileQuery.data;
  const identity = summary?.authenticated ? summary.identity : null;
  const profileLoading = mode === "EDIT" && profileQuery.isLoading;
  const profileLoadError = mode === "EDIT" && profileQuery.error;

  const referralPrefill = useMemo(() => {
    if (typeof window === "undefined") return "";
    const queryValue = new URLSearchParams(window.location.search).get("ref");
    if (queryValue) return queryValue.trim();
    if (previewMode) return "";
    if (mode !== "FIRST_RUN") return "";
    try { return window.sessionStorage.getItem(REFERRAL_PREFILL_KEY)?.trim() ?? ""; } catch { return ""; }
  }, [mode, previewMode]);

  useEffect(() => {
    if (!summary?.authenticated || initialized.current) return;
    initialized.current = true;
    if (summary.profile) {
      setNickname(summary.profile.nickname);
    } else if (mode === "EDIT" && initialProfile) {
      setNickname(initialProfile.nickname);
    }
    setReferralCode(summary.referralCode ?? (mode === "FIRST_RUN" ? referralPrefill : ""));
  }, [summary, mode, initialProfile, referralPrefill]);



  useEffect(() => {
    if (profileLoadError) setFormError("프로필 정보를 불러오지 못했습니다. 다시 시도해 주세요.");
  }, [profileLoadError]);

  const validateReferral = async () => {
    const code = referralCode.trim();
    setReferralError("");
    setReferralPartnerLabel("");
    setReferralValidated(false);
    if (!code) {
      setReferralError("추천인 코드를 입력해 주세요.");
      return false;
    }
    if (previewMode) {
      try {
        const result = await consumerApi.validatePreviewPartnerReferralCode(code);
        if (!result.valid) {
          setReferralError("승인된 영업 파트너의 추천 코드가 아닙니다.");
          return false;
        }
        setReferralPartnerLabel(result.partnerLabel ?? "승인된 파트너");
        setReferralValidated(true);
        return true;
      } catch (error) {
        setReferralError(error instanceof Error ? error.message : "추천 코드를 확인하지 못했습니다.");
        return false;
      }
    }
    try {
      const result = await utils.consumerProfile.validateReferralCode.fetch({ code });
      if (!result.valid) {
        setReferralError("사용할 수 없는 추천인 코드입니다.");
        return false;
      }
      setReferralPartnerLabel(result.partnerLabel);
      setReferralValidated(true);
      return true;
    } catch (error) {
      setReferralError(error instanceof Error ? error.message : "추천인 코드를 확인하지 못했습니다.");
      return false;
    }
  };

  const chooseAvatar = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file || !file.type.startsWith("image/")) return;
    const reader = new FileReader();
    reader.onload = () => setAvatar(typeof reader.result === "string" ? reader.result : "");
    reader.readAsDataURL(file);
  };

  const enableProfileEditing = () => {
    setIsProfileEditing(true);
    window.requestAnimationFrame(() => nicknameInputRef.current?.focus());
  };

  const handleSave = async () => {
    setFormError("");
    const normalizedNickname = nickname.trim();
    if (normalizedNickname.length < 2 || normalizedNickname.length > 20) {
      setFormError("닉네임을 2~20자로 입력해 주세요.");
      return;
    }
    const normalizedReferralCode = referralCode.trim().toUpperCase();
    if (!referralIsRegistered && normalizedReferralCode && !referralValidated) {
      const valid = await validateReferral();
      if (!valid) return;
    }
    if (previewMode) {
      if (mode === "FIRST_RUN") {
        try {
          const saved = await consumerApi.savePreviewConsumerProfile(normalizedNickname, normalizedReferralCode || undefined);
          if (saved.profile.nickname !== normalizedNickname) {
            throw new Error("프로필 저장을 확인하지 못했습니다.");
          }
        } catch (error) {
          const message = error instanceof Error ? error.message : "격리 Mock에 프로필을 저장하지 못했습니다.";
          setFormError(message.includes("사용 중인 닉네임") ? "사용 중인 닉네임입니다" : message);
          return;
        }
      }
      const profile = { nickname: normalizedNickname, avatar };
      if (mode === "EDIT") {
        const localProfile: ProfileDraft = { ...profile, joinedAt: initialProfile?.joinedAt };
        writeLocalProfile(localProfile);
        onSaved?.(localProfile);
        toast.success("프로필이 저장되었습니다.");
        setIsProfileEditing(false);
        onBack?.();
        return;
      }
      onPreviewComplete?.({ profile });
      return;
    }
    try {
      const result = await saveProfile.mutateAsync({
        mode,
        nickname: normalizedNickname,
        referralCode: normalizedReferralCode || undefined,
      });
      const localProfile: ProfileDraft = {
        nickname: result.profile.nickname,
        avatar,
        joinedAt: initialProfile?.joinedAt ?? (identity?.verifiedAt instanceof Date ? identity.verifiedAt.toISOString() : new Date().toISOString()),
      };
      writeLocalProfile(localProfile);
      const finalReferralCode = result.referralCode ?? savedReferralCode ?? null;
      if (mode === "EDIT") {
        onSaved?.(localProfile);
        toast.success("프로필이 저장되었습니다.");
        setIsProfileEditing(false);
        onBack?.();
        return;
      }
      try { window.sessionStorage.removeItem(REFERRAL_PREFILL_KEY); } catch { /* session storage is optional */ }
      onComplete?.({ profile: result.profile, referralCode: finalReferralCode });
    } catch (error) {
      const message = error instanceof Error ? error.message : "프로필을 저장하지 못했습니다. 다시 시도해 주세요.";
      setFormError(message.includes("사용 중인 닉네임") ? "사용 중인 닉네임입니다" : message);
    }
  };

  if (profileLoading) return <main className="consumer-onboarding-shell"><div className="consumer-onboarding-card consumer-onboarding-loading"><LoaderCircle className="consumer-onboarding-spinner" size={24} /><p>프로필 정보를 불러오고 있어요.</p></div></main>;
  if (profileLoadError) return <main className="consumer-onboarding-shell"><section className="consumer-onboarding-card"><h1>프로필 정보를 불러오지 못했어요</h1><button type="button" className="consumer-onboarding-primary" onClick={() => void profileQuery.refetch()}>다시 시도</button></section></main>;

  return <main className="consumer-onboarding-shell consumer-profile-shell">
    <div className="consumer-onboarding-brand"><span className="consumer-onboarding-mark" aria-hidden="true">T</span><strong>팅커벨</strong></div>
    <section className="consumer-onboarding-card consumer-profile-card" aria-labelledby="consumer-profile-title">
      {mode === "EDIT" && <button type="button" className="consumer-profile-back" onClick={onBack} aria-label="이전 화면"><ArrowLeft size={19} /></button>}
      <p className="consumer-onboarding-step">{mode === "FIRST_RUN" ? "내 정보" : "내 프로필"}</p>
      <h1 id="consumer-profile-title">{mode === "FIRST_RUN" ? "내 프로필 설정하기" : "프로필 설정"}</h1>
      <p className="consumer-onboarding-description">{mode === "FIRST_RUN" ? "프로필 정보를 설정해 주세요." : "프로필 사진과 닉네임, 추천인 정보를 확인·수정할 수 있어요."}</p>
      {formError && <p className="consumer-onboarding-error consumer-profile-form-error" role="alert">{formError}</p>}

      <div className="consumer-profile-avatar-row">
        <label className={`consumer-profile-avatar ${canEditProfile ? "" : "is-readonly"}`} aria-label="프로필 사진 변경" aria-disabled={!canEditProfile}>
          {avatar ? <img src={avatar} alt="프로필 사진" /> : <span>{nickname.slice(0, 1) || "T"}</span>}
          <input type="file" accept="image/*" onChange={chooseAvatar} disabled={!canEditProfile} />
        </label>
        <label className={`consumer-profile-avatar-action ${canEditProfile ? "" : "is-disabled"}`} aria-disabled={!canEditProfile}><ImagePlus size={16} /> 사진 변경<input type="file" accept="image/*" onChange={chooseAvatar} disabled={!canEditProfile} /></label>
      </div>

      <label className="consumer-profile-field">닉네임
        <input ref={nicknameInputRef} value={nickname} maxLength={20} readOnly={!canEditProfile} onChange={(event) => { setNickname(event.target.value); setFormError(""); }} placeholder="닉네임을 입력해 주세요" autoComplete="nickname" />
      </label>

      {!referralIsRegistered ? <div className="consumer-profile-field">
        <span className="consumer-profile-label">추천인 코드 (선택)</span>
        <div className="consumer-profile-code-row">
          <input value={referralCode} maxLength={32} onChange={(event) => { setReferralCode(event.target.value.toUpperCase()); setReferralValidated(false); setReferralPartnerLabel(""); setReferralError(""); }} placeholder="추천인 코드 입력 (선택)" autoCapitalize="characters" />
          <button type="button" className="consumer-profile-code-check" disabled={!referralCode.trim()} onClick={() => void validateReferral()}>확인</button>
        </div>
        {!previewMode && <small className="consumer-profile-hint">추천인 코드를 입력하면 신규 회원 웰컴 쿠폰 혜택이 적용됩니다.</small>}
        {referralValidated && <small className="consumer-profile-success"><Check size={13} /> {previewMode ? "미리보기 입력 확인됨. 실제 파트너 코드는 검증하지 않았습니다." : `${referralPartnerLabel} 파트너 코드 확인됨`}</small>}
        {referralError && <small className="consumer-profile-error" role="alert">{referralError}</small>}
      </div> : <div className="consumer-profile-referral-registered"><span>추천인 코드</span><b>추천 파트너: {savedReferralCode} (등록완료)</b></div>}

      {mode === "EDIT" ? <div className="consumer-profile-actions">
        <button type="button" className="consumer-profile-edit-button" aria-pressed={isProfileEditing} onClick={enableProfileEditing}>수정하기</button>
        <button type="button" className="consumer-onboarding-primary consumer-profile-save-button" disabled={!isProfileEditing || (!previewMode && saveProfile.isPending)} onClick={() => void handleSave()}>
          {!previewMode && saveProfile.isPending ? <><LoaderCircle size={17} className="consumer-onboarding-spinner" /> 저장 중</> : "저장하기"}
        </button>
      </div> : <button type="button" className="consumer-onboarding-primary" disabled={!previewMode && saveProfile.isPending} onClick={() => void handleSave()}>
        {!previewMode && saveProfile.isPending ? <><LoaderCircle size={17} className="consumer-onboarding-spinner" /> 저장 중</> : mode === "FIRST_RUN" ? "가입 완료" : "저장하기"}
      </button>}
    </section>

  </main>;
}
