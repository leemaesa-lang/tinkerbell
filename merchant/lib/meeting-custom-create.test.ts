import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

describe("quick meeting creation flow", () => {
  const source = readFileSync(resolve(process.cwd(), "client/src/pages/Home.tsx"), "utf8");
  const styles = readFileSync(resolve(process.cwd(), "client/src/index.css"), "utf8");

  it("opens the Daangn-style first creation step", () => {
    expect(source).toContain('className="meeting-step1-title">어떤 모임을 만들까요?</h2>');
    expect(source).not.toContain("모임명과 카테고리는 만든 후에도 수정할 수 있어요");
    expect(source).toContain("모임명이 짧을수록 이해하기 쉬워요.");
    expect(source).toContain("categoriesExpanded");
    expect(source).toContain("더보기 ∨");
    expect(source).toContain("접기 ∧");
    expect(source).toContain("활동 지역");
    expect(source).toContain("산본1동");
    expect(source).toContain("금정동");
    expect(source).toContain("meeting-area-search");
    expect(source).toContain("meeting-step1-next");
    expect(source).toContain("disabled={!canContinue}");
    expect(source).not.toContain("30초 모임 개설");
  });

  it("uses the shared nationwide neighborhood picker without an age gate", () => {
    expect(source).toContain('const basicCategories = ["밥·술 번개", "운동·취미", "육아·가족", "동네생활"]');
    expect(source).toContain("반려동물");
    expect(source).toContain("자기계발");
    expect(source).toContain("독서/인문학");
    expect(source).toContain("아웃도어/여행");
    expect(source).toContain("areaSettingsOpen");
    expect(source).toContain("selectedAreas");
    expect(source).toContain("<LocationSheet");
    expect(source).toContain('storageKey="dangam_meeting_creation_areas"');
    expect(source).toContain("onApply={(dongs) => setSelectedAreas(Array.from(new Set(dongs)))}");
    expect(source).not.toContain("const [adultOnly, setAdultOnly]");
    expect(source).not.toContain("meeting-step1-safety");
    expect(source).toContain("maxMembers: 8");
  });

  it("opens the ongoing group chat and returns to the feed after creation", () => {
    expect(source).toContain("function MeetingChatSheet");
    expect(source).toContain("새 모임 채팅방이 열렸어요");
    expect(source).toContain("메시지를 입력하세요");
    expect(source).toContain("새 모임 채팅방이 열렸어요");
    expect(source).toContain("모임이 성공적으로 개설되었습니다!");
  });

  it("supports up to six photo attachments in step two", () => {
    expect(source).toContain('accept="image/*"');
    expect(source).toContain("multiple onChange={handleMediaChange}");
    expect(source).toContain("attachedMedia.length >= 6");
    expect(source).toContain("사진은 최대 6장까지 등록할 수 있어요.");
    expect(source).toContain("meeting-media-list");
    expect(source).toContain("removeMedia(item.id)");
    expect(source).toContain("mediaUrls: attachedMedia.map");
    expect(source).toContain("thumbnail: representativeImage || attachedMedia[0]?.url");
  });
  it("keeps uploaded media available for meeting thumbnails without a detail carousel", () => {
    expect(source).toContain("meeting.thumbnail");
    expect(source).toContain("meeting.mediaUrls?.[0]");
    expect(source).not.toContain("meeting-detail-media-slide");
    expect(source).toContain("simple-meeting-hero");
  });
  it("keeps the minimal detail view free of autoplay media controls", () => {
    const detailSource = source.slice(source.indexOf("function MeetingDetailSheet"), source.indexOf("function MeetingAdultGate"));
    expect(detailSource).toContain("simple-meeting-detail");
    expect(detailSource).not.toContain("meeting-detail-media-track");
    expect(detailSource).not.toContain("setInterval");
    expect(detailSource).not.toContain("앨범보기");
  });
  it("supports host-only partner place change and cancellation", () => {
    expect(source).toContain("openMeetingPlaceEditor");
    expect(source).toContain("cancelMeetingPartnerStore");
    expect(source).toContain("이미 매장 사장님 확인이 진행 중인 모임입니다");
    expect(source).toContain("제휴 매장 지정을 취소하시겠습니까?");
    expect(source).toContain("onEditPlace");
    expect(source).toContain("onCancelPlace");
    const detailSource = source.slice(source.indexOf("function MeetingDetailSheet"), source.indexOf("function MeetingAdultGate"));
    expect(detailSource).not.toContain("장소 변경");
    expect(detailSource).not.toContain("장소 취소");
  });
  it("supports ongoing group schedules with host creation and member attendance", () => {
    expect(source).toContain("type MeetingSchedule");
    expect(source).toContain("MeetingScheduleSection");
    expect(source).toContain("MeetingScheduleCreateSheet");
    expect(source).toContain("+ 일정 만들기");
    expect(source).toContain("일정 등록 완료");
    expect(source).toContain("참석하기");
    expect(source).toContain("참석취소");
    expect(source).toContain("종료된 지난 일정");
    expect(source).toContain("schedule.attendeeIds.includes(currentUserId)");
    expect(source).toContain("onSchedulesChange");
    expect(styles).toContain(".meeting-schedules-section");
    expect(styles).toContain(".meeting-schedule-card");
    expect(styles).toContain(".meeting-schedule-overlay");
  });
  it("supports co-host roles and flexible schedule permissions", () => {
    expect(source).toContain('type MeetingMemberRole = "HOST" | "MANAGER" | "MEMBER"');
    expect(source).toContain("매니저로 임명");
    expect(source).toContain("매니저 해제");
    expect(source).toContain("모든 멤버가 일정 만들기 허용");
    expect(source).toContain("매니저는 최대 3명까지 지정할 수 있어요.");
    expect(source).toContain("creatorRole");
    expect(source).toContain("주최자:");
    expect(source).toContain("meeting-schedule-delete");
    expect(source).toContain("onMembersChange");
    expect(styles).toContain(".meeting-member-management");
    expect(styles).toContain(".meeting-member-row");
    expect(styles).toContain(".meeting-schedule-creator");
  });
  it("supports in-chat meetup creation and pinned schedule sharing", () => {
    expect(source).toContain("MeetingChatSheet");
    expect(source).toContain("새 모임 채팅방이 열렸어요");
    expect(source).toContain("meeting-chat-plus");
    expect(source).toContain("일정 만들기");
    expect(source).toContain("사진 첨부");
    expect(source).toContain("meeting-chat-pinned");
    expect(source).toContain("meeting-chat-schedule-card");
    expect(source).toContain("onSchedulesChange([...schedules, schedule])");
    expect(source).toContain("다가오는 약속:");
    expect(styles).toContain(".meeting-chat-overlay");
    expect(styles).toContain(".meeting-chat-actions");
    expect(styles).toContain(".meeting-chat-pinned");
  });
  it("wraps media thumbnails into a four-column square grid", () => {
    expect(styles).toContain("grid-template-columns:repeat(4,minmax(0,1fr))");
    expect(styles).toContain(".meeting-create-step2 .meeting-media-list{display:contents}");
    expect(styles).toContain("aspect-ratio:1/1");
    expect(styles).toContain(".meeting-create-step2 .meeting-media-preview{flex:none}");
  });
  it("keeps partner store selection only in schedule creation", () => {
    expect(source).toContain("우리 모임 아지트 선택");
    expect(source).toContain("제휴 매장 없이 진행하기");
    expect(source).not.toContain("partnerStoreOpen");
    expect(source).toContain("function MeetingScheduleCreateSheet");
    expect(source).toContain("storePickerOpen");
    expect(source).not.toContain("제휴 매장 찾기 &gt;");
    expect(source).toContain("selectedAreas");
    expect(source).toContain("recommendedCategory");
    expect(source).toContain("categoryMatches");
    expect(source).toContain("query.trim().toLowerCase()");
    expect(source).toContain("식당/주점");
    expect(source).toContain("카페/베이커리");
    expect(source).toContain("골프/운동");
    expect(source).toContain("partnerStore");
    expect(source).toContain("partnerStore,");
    expect(styles).toContain(".partner-store-catalog-overlay");
    expect(styles).toContain("align-items:stretch;background:#fff");
    expect(styles).toContain("height:100%;min-height:0;max-height:none");
    expect(styles).toContain("border-radius:0;background:#fff");
    expect(styles).toContain("padding:12px 16px 8px;border-bottom:1px solid #f3f4f6");
    expect(styles).toContain(".partner-store-card");
  });
  it("highlights the azit in schedule creation and group home", () => {
    expect(source).toContain("제휴 혜택 매장 찾기</strong>");
    expect(source).toContain("방문 시 디저트 무료 / 음료 할인 혜택 제공");
    expect(source).not.toContain("meeting-official-azit");
    expect(source).not.toContain("우리 크루 공식 아지트");
    expect(source).toContain("네이버 길찾기");
    expect(source).toContain("카카오 길찾기");
    expect(styles).toContain(".meeting-azit-field");
    expect(styles).toContain("border:2px solid #f97316!important");
  });
  it("keeps the chat schedule flow on the same azit catalog", () => {
    expect(source).toContain("setScheduleCreateOpen(true)");
    expect(source).toContain("scheduleCreateOpen && <MeetingScheduleCreateSheet");
    expect(source).toContain("storePickerOpen && <PartnerStoreCatalogSheet");
    expect(source).toContain("onSchedulesChange([...schedules, schedule])");
    expect(styles).toContain(".meeting-schedule-overlay{position:fixed;z-index:80");
    expect(styles).toContain(".partner-store-catalog-overlay{position:fixed;z-index:90");
  });
  it("allows authorized hosts to change or clear a schedule place", () => {
    expect(source).toContain("const canEditPlace = (schedule: MeetingSchedule) =>");
    expect(source).toContain('currentMember?.role === "MANAGER"');
    expect(source).toContain("schedule.createdBy === viewerName");
    expect(source).toContain("장소 변경");
    expect(source).toContain("onClear={() => onUpdate(undefined)}");
    expect(source).toContain("모임 장소가 ${partnerStore?.name ?? \"일반 동네 장소\"}으로 변경되었습니다.");
    expect(source).toContain("meeting-chat-notice");
    expect(styles).toContain(".meeting-schedule-place-edit");
    expect(styles).toContain(".meeting-chat-notice");
  });
  it("uses the Korean holiday calendar and 24-hour dropdown time picker for schedules", () => {
    expect(source).toContain("function MeetingDateTimePicker");
    expect(source).toContain("koreanHolidayNames");
    expect(source).toContain("formatKoreanDateTime");
    expect(source).toContain("24시간 · 30분 단위");
    expect(source).toContain("timeOptions");
    expect(source).toContain("length: 48");
    expect(source).toContain("선택 완료");
    expect(source).not.toContain('type="datetime-local"');
    expect(styles).toContain(".meeting-custom-calendar");
    expect(source).toContain("meeting-time-dropdown-block");
    expect(styles).toContain(".meeting-time-dropdown-block");
    expect(styles).toContain("grid-template-columns: minmax(0, 1fr) 132px");
    expect(styles).toContain(".meeting-calendar-grid button.past");
  });
  it("keeps the empty azit action as a clean two-line card", () => {
    expect(source).toContain("meeting-azit-empty-copy");
    expect(source).toContain("제휴 혜택 매장 찾기</strong>");
    expect(source).toContain("방문 시 디저트 무료 / 음료 할인 혜택 제공");
    expect(source).not.toContain("제휴 혜택 매장 찾기 &gt;");
    expect(styles).toContain(".meeting-azit-empty-copy");
    expect(styles).toContain("border:1px solid #fed7aa");
    expect(styles).toContain("font-size:13px;font-weight:700");
  });
  it("keeps final-step photo and title summary compact without age copy", () => {
    expect(source).toContain("meeting-step3-top-row");
    expect(source).toContain(">사진 추가</span>");
    expect(source).toContain('"60대 이상"].map((item)');
    expect(source).not.toContain('className="meeting-gender-policy-note"');
    expect(styles).toContain(".meeting-final-chips{display:flex;flex-wrap:wrap;gap:8px");
    expect(styles).toContain(".meeting-final-chips button{flex:0 0 auto;min-width:0");
  });
  it("provides latest, distance, and popularity sorting beside neighborhood meetings", () => {
    expect(source).toContain('aria-label="우리 동네 모임 정렬"');
    expect(source).toContain('["최신순", "거리순", "인기순"]');
    expect(source).toContain('meetingSort === "거리순"');
    expect(source).toContain('meetingSort === "인기순"');
    expect(source).toContain('return b.id - a.id');
    expect(styles).toContain(".meeting-sort-tabs");
  });
  it("restricts meetup gender targets to the host's gender or everyone", () => {
    expect(source).toContain('hostGender={currentUser.gender}');
    expect(source).toContain('allowedGenderOptions = hostGender === "M" ? ["누구나", "남성"] : ["누구나", "여성"]');
    expect(source).not.toContain('className="meeting-gender-policy-note"');
    expect(source).toContain('const genderAllowed = genderGroup === "누구나"');
    expect(source).toContain('aria-label="참여 대상 성별"');
    expect(source).toContain('genderRestriction: "누구나", genderRequirement: "ALL"');
    expect(source).not.toContain('title: "[여성 전용] 오전 브런치 & 동네 카페 힐링 수다 모임"');
  });
  it("uses a minimal meeting detail with a single safe CTA", () => {
    expect(source).toContain("simple-meeting-detail");
    expect(source).toContain("simple-meeting-info");
    expect(source).toContain("모임 소개");
    expect(source).toContain("모임 가입하기");
    expect(styles).toContain(".simple-meeting-detail");
    expect(styles).toContain(".simple-meeting-cta");
    expect(styles).toContain("padding-bottom:136px");
  });
  it("keeps step two compact with a 200-character introduction", () => {
    expect(source).toContain('<header className="meeting-create-step2-header"><button');
    expect(source).toContain('className="meeting-create-back close-btn"');
    expect(source).toContain('<h2 className="meeting-step2-title">모임을 소개해 주세요</h2>');
    expect(source).toContain('className="meeting-create-close close-btn"');
    expect(source).toContain('maxLength={200}');
    expect(source).toContain('{introduction.length}/200');
    expect(source).toContain('placeholder="활동 중심으로 10자 이상 소개해 주세요."');
    expect(source).not.toContain('소개글을 10자 이상 작성해 주세요.</p>');
  });
  it("generates a personalized introduction when AI 소개 is enabled", () => {
    expect(source).toContain("const generateAiIntroduction = () =>");
    expect(source).toContain("${area} 주변에서 ${groupTitle} 함께해요!");
    expect(source).toContain("서로 편하게 소통하고 즐겁게 활동하는 동네 이웃 모임입니다.");
    expect(source).toContain("onClick={toggleAiIntroduction}");
    expect(source).toContain("if (aiAssist) enableAiIntroduction();");
    expect(source).toContain('if (introduction === aiGeneratedIntroduction) setIntroduction("");');
    expect(source).toContain("setAiGeneratedIntroduction(\"\")");
  });
});
