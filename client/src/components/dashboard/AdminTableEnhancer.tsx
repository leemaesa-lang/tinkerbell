import { useEffect } from "react";

function readHeaderLabel(cell: HTMLTableCellElement): string {
  return (cell.innerText || cell.textContent || "").replace(/\s+/g, " ").trim();
}

function readTableLabels(table: HTMLTableElement): string[] {
  const rows = Array.from(table.tHead?.rows ?? []);
  const grid: string[][] = [];

  rows.forEach((row, rowIndex) => {
    let columnIndex = 0;
    for (const cell of Array.from(row.cells)) {
      while (grid[rowIndex]?.[columnIndex]) columnIndex += 1;
      const label = readHeaderLabel(cell);
      const rowSpan = Math.max(1, cell.rowSpan);
      const columnSpan = Math.max(1, cell.colSpan);

      for (let rowOffset = 0; rowOffset < rowSpan; rowOffset += 1) {
        const targetRow = grid[rowIndex + rowOffset] ?? (grid[rowIndex + rowOffset] = []);
        for (let columnOffset = 0; columnOffset < columnSpan; columnOffset += 1) {
          const targetColumn = columnIndex + columnOffset;
          if (!targetRow[targetColumn] || rowOffset > 0) targetRow[targetColumn] = label;
        }
      }
      columnIndex += columnSpan;
    }
  });

  const columnCount = Math.max(0, ...grid.map((row) => row.length));
  return Array.from({ length: columnCount }, (_, columnIndex) => {
    const labels = grid.map((row) => row[columnIndex]).filter(Boolean);
    return Array.from(new Set(labels)).join(" · ");
  });
}

const breakpoints: Record<string, number> = {
  sm: 640,
  md: 768,
  lg: 1024,
  xl: 1280,
  "2xl": 1536,
};

function isHiddenAtWidth(element: HTMLElement, viewportWidth: number): boolean {
  if (element.hidden || element.style.display === "none") return true;

  let isHidden = element.classList.contains("hidden");
  let lastBreakpoint = -1;
  for (const className of Array.from(element.classList)) {
    const match = className.match(
      /^(sm|md|lg|xl|2xl):(hidden|block|inline|inline-block|inline-flex|flex|grid|table|table-cell|table-row|table-row-group)$/
    );
    if (!match) continue;
    const breakpoint = breakpoints[match[1]];
    if (viewportWidth >= breakpoint && breakpoint >= lastBreakpoint) {
      isHidden = match[2] === "hidden";
      lastBreakpoint = breakpoint;
    }
  }
  return isHidden;
}

function columnWeight(label: string): number {
  const compact = label.replace(/[\s·/]+/g, "").toLowerCase();
  if (/(관리|작업|검토|행동|조작|처리)$/.test(compact)) return 1.55;
  if (/(수량|건수|횟수|금액|수당|공제|수령|발급|잔여|사용|미사용|참여|쿠폰수)/.test(compact)) return 0.95;
  if (/(상태|유형|구분|심사|결과|앱)/.test(compact)) return 0.9;
  if (/(쿠폰|사업장|회원|상품명|모임|제목|내용|이름|상호|문의|광고)/.test(compact)) return 1.8;
  if (/(날짜|기간|시각|시간|등록|수정|유효)/.test(compact)) return 1.2;
  if (/(지역|행정동|동네|업종|대상)/.test(compact)) return 1.3;
  if (/(연락처|전화|코드|아이디|계정|번호|id)/.test(compact)) return 1.1;
  return 1;
}

function applyColumnWidths(
  table: HTMLTableElement,
  labels: string[],
  viewportWidth: number
): void {
  const headerRows = Array.from(table.tHead?.rows ?? []);
  if (headerRows.length !== 1) return;

  const entries: Array<{ cell: HTMLTableCellElement; weight: number; hidden: boolean }> = [];
  let columnIndex = 0;
  for (const cell of Array.from(headerRows[0].cells)) {
    const span = Math.max(1, cell.colSpan);
    const weight = labels
      .slice(columnIndex, columnIndex + span)
      .reduce((total, label) => total + columnWeight(label), 0);
    entries.push({ cell, weight, hidden: isHiddenAtWidth(cell, viewportWidth) });
    columnIndex += span;
  }

  const totalWeight = entries.reduce(
    (total, entry) => total + (entry.hidden ? 0 : entry.weight),
    0
  );
  if (totalWeight <= 0) return;

  for (const entry of entries) {
    entry.cell.style.width = entry.hidden
      ? ""
      : `${((entry.weight / totalWeight) * 100).toFixed(2)}%`;
  }
}

function setResponsiveHidden(element: HTMLElement, hidden: boolean): void {
  if (hidden) {
    if (element.dataset.adminHidden !== "true") element.dataset.adminHidden = "true";
  } else {
    element.removeAttribute("data-admin-hidden");
  }
}

/**
 * Adds readable labels and responsive visibility metadata to the existing
 * semantic tables without changing their data or action handlers. The CSS uses
 * these labels to stack dense rows as cards on narrow screens.
 */
export function enhanceAdminTable(table: HTMLTableElement): void {
  table.classList.add("admin-data-table");

  const labels = readTableLabels(table);
  if (labels.length === 0) return;

  const viewportWidth = typeof window === "undefined" ? 0 : window.innerWidth;
  applyColumnWidths(table, labels, viewportWidth);

  table.dataset.adminColumnCount = String(labels.length);
  table.dataset.adminResponsiveCards = labels.length >= 5 ? "true" : "false";

  for (const tbody of Array.from(table.tBodies)) {
    for (const row of Array.from(tbody.rows)) {
      setResponsiveHidden(row, isHiddenAtWidth(row, viewportWidth));
      const hasStaticBackground = Array.from(row.classList).some((name) =>
        name.startsWith("bg-")
      );
      if (hasStaticBackground) {
        row.dataset.adminRowBackground = "true";
      } else {
        row.removeAttribute("data-admin-row-background");
      }
      let columnIndex = 0;
      for (const cell of Array.from(row.cells)) {
        setResponsiveHidden(cell, isHiddenAtWidth(cell, viewportWidth));
        const label = cell.colSpan > 1 ? "" : labels[columnIndex] ?? "";
        if (label) {
          if (cell.dataset.adminLabel !== label) cell.dataset.adminLabel = label;
        } else {
          cell.removeAttribute("data-admin-label");
        }

        const isActionColumn = /(?:관리|작업|검토|행동|조작|처리)$/.test(label);
        const isPrimaryColumn =
          !isActionColumn &&
          (columnIndex === 0 ||
            /(쿠폰|사업장|회원명|상품명|모임명|제목|내용|상호|광고명|판매자명)/.test(label));
        const role = isActionColumn
          ? "action"
          : isPrimaryColumn
            ? "primary"
            : /(상태|심사|승인|검토 결과)/.test(label)
              ? "status"
              : /(수량|건수|횟수|금액|수당|공제|수령|발급|잔여|사용|미사용|참여)/.test(label)
                ? "metric"
                : "";
        if (role) {
          if (cell.dataset.adminRole !== role) cell.dataset.adminRole = role;
        } else {
          cell.removeAttribute("data-admin-role");
        }
        columnIndex += Math.max(1, cell.colSpan);
      }
    }
  }

  if (table.parentElement && table.parentElement.id !== "root") {
    table.parentElement.classList.add("admin-table-viewport");
  }

  let ancestor = table.parentElement;
  while (ancestor && ancestor.id !== "root") {
    if (ancestor.classList.contains("overflow-x-auto")) {
      ancestor.classList.add("admin-table-viewport");
    }
    ancestor = ancestor.parentElement;
  }
}

export default function AdminTableEnhancer() {
  useEffect(() => {
    const root = document.getElementById("root");
    if (!root || typeof MutationObserver === "undefined") return;

    const refresh = () => {
      for (const table of Array.from(root.querySelectorAll("table"))) {
        enhanceAdminTable(table);
      }
    };

    refresh();
    const observer = new MutationObserver(refresh);
    observer.observe(root, { childList: true, subtree: true });
    window.addEventListener("resize", refresh);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", refresh);
    };
  }, []);

  return null;
}
