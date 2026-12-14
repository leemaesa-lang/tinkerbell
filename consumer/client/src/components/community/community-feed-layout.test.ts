import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const communitySource = readFileSync(new URL("./CommunityMarketplace.tsx", import.meta.url), "utf8");
const homeSource = readFileSync(new URL("../../pages/Home.tsx", import.meta.url), "utf8");
const communityCss = readFileSync(new URL("../../index.css", import.meta.url), "utf8");

describe("Consumer neighborhood meetup feed layout", () => {
  it("does not mount the staging advertisement or demo meetup widgets", () => {
    expect(communitySource).not.toContain("StagingContentWidgets");
    expect(existsSync(new URL("./StagingContentWidgets.tsx", import.meta.url))).toBe(false);
    expect(existsSync(new URL("./StagingContentWidgets.css", import.meta.url))).toBe(false);
    expect(communitySource).toContain("community-subtab-panel");
    expect(communitySource).toContain(">동네 모임</button>");
    expect(communitySource).toContain(">동네 중고장터</button>");
  });

  it("shows circle meetup topics, view tabs, text filters, then the local feed", () => {
    const circlesAt = homeSource.indexOf('className="community-story-row community-circle-category-row"');
    const viewTabsAt = homeSource.indexOf('className="community-sub-tabs"', circlesAt);
    const textFiltersAt = homeSource.indexOf('className="community-main-tabs"', viewTabsAt);
    const feedHeaderAt = homeSource.indexOf('className="meeting-feed-head"', textFiltersAt);
    const feedListAt = homeSource.indexOf('className="meeting-list"', feedHeaderAt);

    expect(circlesAt).toBeGreaterThan(-1);
    expect(circlesAt).toBeLessThan(viewTabsAt);
    expect(viewTabsAt).toBeLessThan(textFiltersAt);
    expect(textFiltersAt).toBeLessThan(feedHeaderAt);
    expect(feedHeaderAt).toBeLessThan(feedListAt);
    expect(homeSource).toContain('COMMUNITY_CIRCLE_CATEGORIES.map(({ label, category: topicCategory, image })');
    expect(homeSource).toContain('aria-label="모임 주제 빠른 필터"');
    expect(homeSource).toContain('setCommunitySubTab("홈"); setCategory(topicCategory);');
    expect(homeSource).toContain('"반려견 산책"');
    expect(homeSource).toContain('"골프"');
    expect(homeSource).toContain('"카페"');
    expect(homeSource).toContain('["동네모임", "밥·술 번개", "운동·취미", "육아·가족", "동네생활"]');
    expect(homeSource).not.toContain('{communitySubTab === "내 모임" && (<div className="community-story-row"');
    expect(homeSource).toContain('aria-label="모임 만들기"');
    expect(communityCss).toContain("border-radius:50%");
    expect(communityCss).toContain(".community-main-tabs{display:flex;gap:18px");
  });
});
