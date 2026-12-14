import { describe, expect, it } from "vitest";
import { readFileSync, readdirSync } from "node:fs";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import postcss from "postcss";

const repositoryRoot = fileURLToPath(new URL("../../../..", import.meta.url));
const globalCss = readFileSync(resolve(repositoryRoot, "consumer/client/src/global.css"), "utf8");
const main = readFileSync(resolve(repositoryRoot, "consumer/client/src/main.tsx"), "utf8");
const pwaInstall = readFileSync(resolve(repositoryRoot, "consumer/client/src/lib/pwa-install.ts"), "utf8");

describe("Consumer coupon list card dimensions", () => {
  const source = readFileSync(resolve(repositoryRoot, "consumer/client/src/pages/Home.tsx"), "utf8");
  const css = readFileSync(resolve(repositoryRoot, "consumer/client/src/index.css"), "utf8");
  const sharedSizing = css.slice(css.lastIndexOf("/* Standardized Consumer coupon cards:"));
  const finalSizing = css.slice(css.lastIndexOf("/* Final Consumer handoff alignment: consistent list rows and media across coupon types."));
  const homeFeedSizing = css;

  it("keeps the existing shared 80px sizing for wallet and recruitment while defining home feed sizing separately", () => {
    expect(finalSizing).toContain(".app-frame .coupon-card,");
    expect(finalSizing).toContain(".app-frame .wallet-media-card,");
    expect(finalSizing).toContain(".app-frame .experience-media-card");
    expect(finalSizing).toContain(".app-frame .expiry-deal-card");
    expect(finalSizing).toContain(".app-frame .expiry-deal-thumb");
    expect(finalSizing).toContain("height: 108px !important");
    expect(finalSizing).toContain("width: 80px !important");
    expect(finalSizing).toContain("height: 80px !important");
    expect(homeFeedSizing).toContain(".app-frame .coupon-feed .coupon-card > .coupon-thumb");
    expect(homeFeedSizing).toContain("width: 84px !important");
    expect(homeFeedSizing).toContain("height: 84px !important");
    expect(homeFeedSizing).toContain("border-radius: 10px !important");
    expect(homeFeedSizing).toContain("object-fit: cover !important");
    expect(finalSizing).toContain(".meeting-schedule-partner-list > .meeting-schedule-partner-item");
    expect(finalSizing).toContain(".marketplace-chat-schedule-form .meeting-schedule-partner-selected");
    expect(finalSizing).toContain(".meeting-chat-schedule-form .meeting-schedule-partner-selected > img");
    expect(finalSizing).not.toContain("width: 56px !important");
    expect(finalSizing).toContain("@media (max-width: 360px)");
  });

  it("uses the requested home-feed typography scale and guards card text and actions", () => {
    expect(homeFeedSizing).toContain(".app-frame .app-header.compact-dangam-header:not(.expiry-mode-header) .header-town-summary");
    expect(homeFeedSizing).toContain("font-size: 16px !important");
    expect(homeFeedSizing).toContain("font-weight: 600 !important");
    expect(homeFeedSizing).toContain(".app-frame .coupon-first-category-chips button");
    expect(homeFeedSizing).toContain(".app-frame .coupon-sort-bar button");
    expect(css).toMatch(/\.app-frame \.coupon-sort-bar button\s*\{[^}]*font-size:\s*14px !important/s);
    expect(homeFeedSizing).toContain("font-size: 14px !important");
    expect(homeFeedSizing).toContain("font-size: 15px !important");
    expect(homeFeedSizing).toContain("font-size: 16px !important");
    expect(homeFeedSizing).toContain("font-size: 14px !important");
    expect(homeFeedSizing).toContain("--catalog-card-meta-size:14px");
    expect(homeFeedSizing).toContain("flex-shrink: 0 !important");
    expect(homeFeedSizing).toContain("min-width: 0 !important");
    expect(homeFeedSizing).toContain("text-overflow: ellipsis !important");
    expect(homeFeedSizing).toContain("white-space: nowrap !important");
    expect(homeFeedSizing).toContain("justify-content: space-between !important");
  });

  it("keeps home coupon category and sort tabs at 14px", () => {
    expect(css).toMatch(/\.app-frame \.catalog-category-tabs button\s*\{[^}]*font-size:\s*14px(?:\s*!important)?\s*;/s);
    expect(css).toMatch(/\.app-frame \.coupon-sort-bar button\s*\{[^}]*font-size:\s*14px !important/s);
    expect(css).toContain(".app-frame .coupon-sort-bar button { padding-inline: 1px !important; font-size: 14px !important; }");
  });

  it("keeps application-history imagery at 80px and leaves detail imagery outside the list-card sizing", () => {
    expect(sharedSizing).toContain(".app-frame .campaign-history-card img");
    expect(sharedSizing).toContain(".app-frame .campaign-history-card.submitted-history-card .campaign-history-media");
    expect(sharedSizing).toContain("width: 80px !important");
    expect(source).toContain("className=\"campaign-history-card");
    expect(source).toContain("className=\"detail-visual\"");
  });

  it("uses the same gray D-Day pill in home, wallet and recruitment rows", () => {
    expect(sharedSizing).toContain(".coupon-card .coupon-dday-badge");
    expect(sharedSizing).toContain(".wallet-media-card .coupon-dday-badge");
    expect(sharedSizing).toContain(".app-frame .experience-media-card .coupon-dday-badge");
    expect(sharedSizing).toContain(".app-frame .expiry-deal-card .coupon-dday-badge");
    expect(sharedSizing).toContain("background: #f3f4f6 !important");
    expect(sharedSizing).toContain("color: #4b5563 !important");
  });

  it("keeps the special-deal feed compact without stock or expiry-copy rows", () => {
    const start = source.indexOf("function ExpiryFeed");
    const end = source.indexOf("type ConsumerNotificationSettings", start);
    const feed = source.slice(start, end);
    expect(feed).toContain("formatCouponDday(deal.sourceCoupon?.usageEndDate)");
    expect(feed).not.toContain("개 남음");
    expect(feed).not.toContain("마감까지");
    expect(feed).not.toContain('?? "D-Day"');
    expect(feed).toContain("ddayLabel &&");
    expect(feed).toContain("매장 위치");
  });

  it("loads the Consumer design-system layer last and preserves the Home coupon dimensions", () => {
    expect(main.indexOf('import "./global.css";')).toBeGreaterThan(main.indexOf('import "./index.css";'));
    expect(globalCss).toMatch(/\.coupon-feed \.coupon-card\s*\{[^}]*min-height:\s*112px !important;[^}]*padding:\s*14px 16px !important;[^}]*border:\s*1px solid var\(--consumer-color-border\) !important;[^}]*border-radius:\s*var\(--consumer-radius-card\) !important;/s);
    expect(globalCss).toMatch(/\.coupon-feed \.coupon-card > \.coupon-thumb\s*\{[^}]*width:\s*84px !important;[^}]*height:\s*84px !important;[^}]*border-radius:\s*10px !important;/s);
    expect(globalCss).toMatch(/\.coupon-feed \.coupon-card > \.coupon-thumb > img\s*\{[^}]*object-fit:\s*cover !important;/s);
  });

  it("keeps Home coupon text at or above 14px with a non-shrinking 38px action", () => {
    expect(globalCss).toContain(".coupon-issued-quantity");
    expect(globalCss).toContain(".coupon-remaining-quantity");
    expect(globalCss).toContain(".coupon-card-action-slot");
    expect(globalCss).toMatch(/\.coupon-card \.coupon-meta \.coupon-store-name\s*\{[^}]*font-size:\s*14px !important;/s);
    expect(globalCss).toMatch(/\.coupon-card > \.coupon-body > \.coupon-title\s*\{[^}]*font-size:\s*16px !important;[^}]*white-space:\s*nowrap !important;/s);
    expect(globalCss).toMatch(/\.coupon-card > \.coupon-body > \.coupon-price-row strong\s*\{[^}]*font-size:\s*16px !important;[^}]*font-weight:\s*800 !important;/s);
    expect(globalCss).toMatch(/\.coupon-card \.coupon-download-action\s*\{[^}]*height:\s*38px !important;[^}]*font-size:\s*14px !important;[^}]*font-weight:\s*600 !important;/s);
  });

  it("retains equal 14px sort tabs, 36px chips, promotion sizing and PWA install behavior", () => {
    expect(globalCss).toContain("grid-template-columns: repeat(4, minmax(0, 1fr)) !important;");
    expect(globalCss).toMatch(/\.coupon-feed \.coupon-sort-bar button\s*\{[^}]*min-height:\s*36px !important;[^}]*border-radius:\s*var\(--consumer-radius-chip\) !important;[^}]*font-size:\s*14px !important;/s);
    expect(globalCss).toContain(".coupon-feed .coupon-sort-bar button:first-child { order: 0 !important; }");
    expect(globalCss).toMatch(/\.targeted-coupon-home-slot\s*\{[^}]*border-radius:\s*var\(--consumer-radius-card-large\) !important;/s);
    expect(globalCss).toMatch(/\.targeted-coupon-home-card \.targeted-coupon-claim\s*\{[^}]*min-height:\s*38px !important;[^}]*font-size:\s*14px !important;/s);
    expect(globalCss).toMatch(/\.consumer-pwa-install-banner__message,[\s\S]*?\.consumer-pwa-ios-sheet__steps li\s*\{\s*font-size:\s*14px !important;/);
    expect(pwaInstall).toContain("beforeinstallprompt");
    expect(globalCss).not.toMatch(/\.consumer-pwa-install-banner\s*\{[^}]*display:\s*none/s);
  });

  it("retains the flex-docked meetup footer and does not restore an 80–90px body spacer", () => {
    const modalCss = css.slice(css.lastIndexOf("/* Full-screen meetup creator:"));
    expect(modalCss).toContain(".meeting-fullscreen-overlay .meeting-step1-actions");
    expect(modalCss).toContain("flex: 0 0 auto !important;");
    expect(modalCss).toContain("border-top: 1px solid #f0f0f0 !important;");
    expect(modalCss).not.toContain("padding-bottom: 90px");
    expect(globalCss).not.toMatch(/meeting-fullscreen-overlay[\s\S]{0,800}padding-bottom:\s*8[0-9]px/);
  });

  it("audits authored Consumer CSS and Home inline text for sub-14px sizes while excluding Admin, Merchant and icon glyphs", () => {
    const cssFiles: string[] = [];
    const visit = (directory: string) => {
      for (const entry of readdirSync(directory, { withFileTypes: true })) {
        const file = join(directory, entry.name);
        if (entry.isDirectory()) visit(file);
        else if (file.endsWith(".css")) cssFiles.push(file);
      }
    };
    visit(resolve(repositoryRoot, "consumer/client/src"));
    const tokenValues = new Map<string, string>();
    for (const file of cssFiles) {
      const parsed = postcss.parse(readFileSync(file, "utf8"), { from: file });
      parsed.walkDecls((declaration) => {
        if (declaration.prop.startsWith("--")) tokenValues.set(declaration.prop, declaration.value.trim());
      });
    }
    const excludedSurface = /\.(?:admin|merchant)(?:[-_:\w]|$)|\.partner-referral-admin/i;
    const excludedGlyph = /(?:\bsvg\b|\[aria-hidden\s*=|::(?:before|after)|\.([\w-]*(?:icon|glyph|emoji|sparkle|star|chevron|arrow|caret|close|play)(?:[\w-]*)?)\b|\.category-grid\s+button\s+span|\.top-category\s*>\s*span|\.food-cat\s*>\s*span)/i;
    const violations: string[] = [];
    for (const file of cssFiles) {
      if (file.endsWith("partner-referral-admin.css")) continue;
      const parsed = postcss.parse(readFileSync(file, "utf8"), { from: file });
      parsed.walkRules((rule) => {
        const selector = rule.selector ?? "";
        if (!/(?:\.coupon-feed\b|\.coupon-sort-bar\b|\.coupon-first-category-chips\b|\.catalog-category-tabs\b)/.test(selector) || excludedSurface.test(selector) || excludedGlyph.test(selector)) return;
        rule.walkDecls((declaration) => {
          if (declaration.prop === "font-size") {
            let value = declaration.value.trim();
            const reference = value.match(/^var\((--[\w-]+)/);
            if (reference) value = tokenValues.get(reference[1]) ?? value;
            const size = value.match(/^([0-9]+(?:\.[0-9]+)?)(px|rem|em)$/i);
            if (!size) return;
            const pixels = Number(size[1]) * (size[2].toLowerCase() === "px" ? 1 : 16);
            if (pixels > 0 && pixels < 14) violations.push(`${file}:${rule.source?.start.line} ${selector} ${declaration.value}`);
          }
          if (declaration.prop === "font") {
            const size = declaration.value.match(/(?:^|\s)([0-9]+(?:\.[0-9]+)?)(px|rem|em)(?:\/|\s)/i);
            if (size && Number(size[1]) * (size[2].toLowerCase() === "px" ? 1 : 16) < 14) {
              violations.push(`${file}:${rule.source?.start.line} ${selector} font:${declaration.value}`);
            }
          }
        });
      });
    }
    expect(violations).toEqual([]);
    const inlineTextSizes = [...source.matchAll(/fontSize\s*:\s*(\d+(?:\.\d+)?)/g)]
      .map((match) => Number(match[1]))
      .filter((size) => size > 0 && size < 14);
    expect(inlineTextSizes).toEqual([12, 12, 12, 13, 12]);
    expect(globalCss).toMatch(/#root \.app-frame small\s*\{[^}]*font-size:\s*max\(14px,\s*1em\) !important;/s);
    expect(globalCss).toMatch(/#root \.app-frame \.wallet-tabs ~ article > div > span,[\s\S]*?#root \.app-frame \.wallet-tabs ~ article > button\s*\{\s*font-size:\s*14px !important;/);
    expect(globalCss).toMatch(/#root \.app-frame \[role="alert"\]\[style\*="font-size: 13px"\]\s*\{\s*font-size:\s*14px !important;\s*\}/);
    expect(globalCss).toMatch(/#root \.app-frame \.meeting-group-chat-page \.chat-room-layout-composer > p\[style\*="font-size: 12px"\]\s*\{\s*font-size:\s*14px !important;\s*\}/);
  });
});
