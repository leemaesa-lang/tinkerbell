import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";

const source = readFileSync(new URL("../pages/Home.tsx", import.meta.url), "utf8");
const css = readFileSync(new URL("../index.css", import.meta.url), "utf8");

describe("community chat navigation", () => {
  it("renders a community-only chat list with group room filters", () => {
    expect(source).toContain("function MeetingChatList");
    expect(source).toContain("function MeetingChatList");
    expect(source).toContain("전체");
    expect(source).toContain("모임 채팅");
    expect(source).toContain("1:1 문의");
    expect(source).toContain("communityChatListOpen");
    expect(source).toContain("initialChatMeeting");
    expect(source).toContain("chatPathMeetingId");
    expect(css).toContain("meeting-chat-attach-wrap>button");
    expect(source).toContain("joinedMeetings");
    expect(source).toContain("onJoinMeeting");
    expect(source).toContain("모임에 가입되었습니다! 모임 채팅방으로 이동합니다.");
    expect(source).toContain("community-chat-room-card meeting-card compact-horizontal");
    expect(source).toContain("meeting-compact-thumb");
    expect(source).toContain("meeting-compact-topline");
    expect(source).toContain("meeting-compact-title");
    expect(source).toContain("meetingChatStorageKey");
    expect(source).toContain("모임 일정 잡기");
    expect(source).toContain("일정 등록하기");
    expect(source).not.toContain("새로운 모임 일정이 등록되었습니다! 접기");
    expect(source).toContain("meeting-group-chat-tinkerbell");
    expect(source).toContain("다음 모임 일정이 있어요! 요정을 눌러 확인해보세요");
    expect(source).toContain("toggleScheduleAttendance");
    expect(source).toContain("meetingChatPreview");
    expect(source).toContain("dangam_meeting_chat_messages_");
  });

  it("switches the fourth tab from experience support to chat in community mode", () => {
    expect(source).toContain("MessageCircle size={20}");
    expect(source).toContain("<span>채팅</span>");
    expect(source).toContain("bottom-nav-settings");
    expect(source).toContain("Settings size={20}");
    expect(source).not.toContain("<span>내 정보</span></button></nav>");
    expect(source).not.toContain("window.history");
    expect(source).toContain("새 채팅 3개");
  });

  it("keeps the list and room safe above the mobile bottom navigation", () => {
    expect(css).toContain(".community-chat-list-page");
    expect(css).toContain("padding:18px 16px 104px");
    expect(css).toContain(".community-chat-room-card");
  });
});
