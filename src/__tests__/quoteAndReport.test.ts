import { describe, it, expect, beforeEach } from "vitest";
import { escapeHtml, sanitizeImageUrl } from "../lib/htmlSafe";
import { parseMonthlyPrice, buildCheckReportQuoteHtml } from "../lib/quotePrint";
import { buildInspectionReportHtml } from "../components/ReportPrintModal";
import { saveWaitlistSubmission, findWaitlistByEmail } from "../lib/storage";
import type { InspectionSite } from "../types";

const storageMock: Record<string, string> = {};
globalThis.localStorage = {
  getItem: (key: string) => storageMock[key] || null,
  setItem: (key: string, value: string) => {
    storageMock[key] = value;
  },
  removeItem: (key: string) => {
    delete storageMock[key];
  },
  clear: () => {
    Object.keys(storageMock).forEach((k) => delete storageMock[k]);
  },
  key: (index: number) => Object.keys(storageMock)[index] || null,
  length: 0,
};

describe("CheckReport 견적서·XSS 방어·신청자 조회 통합 테스트", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it("escapeHtml 및 sanitizeImageUrl이 XSS 페이로드를 안전하게 차단", () => {
    expect(escapeHtml(`<script>alert("x")</script>'&`)).toBe(
      "&lt;script&gt;alert(&quot;x&quot;)&lt;/script&gt;&#39;&amp;"
    );

    expect(sanitizeImageUrl("https://images.unsplash.com/photo-1?w=400&q=80")).toBe(
      "https://images.unsplash.com/photo-1?w=400&amp;q=80"
    );
    expect(sanitizeImageUrl("data:image/png;base64,iVBORw0KGgo=")).toBe(
      "data:image/png;base64,iVBORw0KGgo="
    );
    expect(sanitizeImageUrl("/assets/sample.png")).toBe("/assets/sample.png");

    expect(sanitizeImageUrl("javascript:alert(1)")).toBe("");
    expect(sanitizeImageUrl("data:text/html;base64,PHNjcmlwdD4=")).toBe("");
    expect(sanitizeImageUrl("//evil.example.com/a.png")).toBe("");
    expect(sanitizeImageUrl(`https://example.com/" onerror="alert(1)`)).toBe("");
  });

  it("parseMonthlyPrice가 요금제 문자열을 공급가액 숫자로 파싱", () => {
    expect(parseMonthlyPrice("9,900")).toBe(9900);
    expect(parseMonthlyPrice("19,900")).toBe(19900);
    expect(parseMonthlyPrice("49,000")).toBe(49000);
    expect(parseMonthlyPrice("₩49,000")).toBe(49000);
    expect(parseMonthlyPrice("맞춤 견적")).toBeNull();
    expect(parseMonthlyPrice("0")).toBeNull();
  });

  it("buildCheckReportQuoteHtml이 공급자·VAT 합계·XSS 이스케이프를 정확히 생성", () => {
    const issuedAt = new Date("2026-12-21T00:00:00.000Z");

    const liteHtml = buildCheckReportQuoteHtml({
      planName: "현장공정노트 Lite",
      monthlySupplyPrice: 9900,
      issuedAt,
      quoteNo: "CR-Q-20261221-TEST",
    });
    expect(liteHtml).toContain("트리니티 (Trinity)");
    expect(liteHtml).toContain("412-11-52425");
    expect(liteHtml).toContain("카카오뱅크 3333-17-1196633 김성우(트리니티)");
    expect(liteHtml).toContain("lanvall2@gmail.com");
    expect(liteHtml).toContain("9,900");
    expect(liteHtml).toContain("990");
    expect(liteHtml).toContain("10,890원");
    expect(liteHtml).toContain("CR-Q-20261221-TEST");
    expect(liteHtml).toContain("no-print");

    const proHtml = buildCheckReportQuoteHtml({
      planName: `Pro <script>alert(1)</script>`,
      monthlySupplyPrice: 49000,
      recipientCompany: `<b>테스트건설</b>`,
      features: [`기능 <img src=x onerror=alert(1)>`],
      issuedAt,
    });
    expect(proHtml).toContain("49,000");
    expect(proHtml).toContain("4,900");
    expect(proHtml).toContain("53,900원");
    expect(proHtml).not.toContain("<script>alert(1)</script>");
    expect(proHtml).toContain("&lt;script&gt;alert(1)&lt;/script&gt;");
    expect(proHtml).not.toContain("<b>테스트건설</b>");
    expect(proHtml).toContain("&lt;b&gt;테스트건설&lt;/b&gt;");
    expect(proHtml).not.toContain("<img src=x onerror=alert(1)>");
  });

  it("buildInspectionReportHtml이 사용자 입력 XSS를 이스케이프하고 위험 이미지 URL을 제거", () => {
    const xssSite: InspectionSite = {
      id: "SITE-XSS",
      siteName: `테스트현장 <script>alert(1)</script>`,
      client: `발주처"><img src=x onerror=alert(1)>`,
      address: `서울시 <b>강남구</b>`,
      managerName: `김소장<script>x</script>`,
      managerPhone: `010-1234-5678`,
      scheduledDate: "2026-12-21",
      category: "건설·시공·감리",
      templateTitle: `안전점검표 <svg onload=alert(1)>`,
      progressPercent: 50,
      totalItems: 2,
      completedItems: 1,
      failedItems: 1,
      status: "in_progress",
      items: [
        {
          id: "I-1",
          category: "철근<script>",
          title: `배근 점검 "><img src=x onerror=alert(1)>`,
          standard: "기준 <b>D25</b>",
          status: "fail",
          photoRequired: true,
          photoBefore: "javascript:alert(1)",
          photoAfter: "javascript:alert(2)",
          defectLocation: `지하 1층 <script>alert(9)</script>`,
          actionNotes: `즉시 보수 <img src=x>`,
          actionStatus: "pending",
        },
        {
          id: "I-2",
          category: "안전",
          title: "정상 이미지 항목",
          standard: "정상 기준",
          status: "pass",
          photoRequired: true,
          photoBefore: "https://images.unsplash.com/photo-1541888946425-d0fbb186156f?w=400",
          actionStatus: "resolved",
        },
      ],
    };

    const html = buildInspectionReportHtml(xssSite, "2026년 12월 21일");
    expect(html).toContain("no-print");
    expect(html).toContain("인쇄 / PDF 저장");
    expect(html).not.toContain("<script>alert(1)</script>");
    expect(html).not.toContain('"><img src=x onerror=alert(1)>');
    expect(html).toContain("&quot;&gt;&lt;img src=x onerror=alert(1)&gt;");
    expect(html).not.toContain("<svg onload=alert(1)>");
    expect(html).not.toContain("javascript:alert(1)");
    expect(html).not.toContain("javascript:alert(2)");
    expect(html).toContain("&lt;script&gt;alert(1)&lt;/script&gt;");
    expect(html).toContain("사진 미등록");
    expect(html).toContain("https://images.unsplash.com/photo-1541888946425-d0fbb186156f?w=400");
  });

  it("findWaitlistByEmail이 신규 키(대소문자 무시)와 구 키(fallback) 모두에서 조회 성공", () => {
    const res = saveWaitlistSubmission({
      companyName: "신규건설(주)",
      managerName: "이담당",
      email: "NewUser@Company.CO.KR",
      industry: "건설·시공·감리",
      siteCount: "1~3개 현장",
      privacyAgreed: true,
    });
    expect(res.success).toBe(true);

    const foundPrimary = findWaitlistByEmail("  newuser@company.co.kr ");
    expect(foundPrimary).not.toBeNull();
    expect(foundPrimary?.companyName).toBe("신규건설(주)");

    localStorage.setItem(
      "checkreport_waitlist",
      JSON.stringify([
        {
          id: "LEGACY-1",
          companyName: "레거시건설",
          managerName: "박구버전",
          email: "legacy@old.kr",
          industry: "시설·건물관리",
          siteCount: "4~10개 현장",
          privacyAgreed: true,
          createdAt: "2026-10-01T00:00:00.000Z",
        },
      ])
    );

    const foundLegacy = findWaitlistByEmail("LEGACY@OLD.KR");
    expect(foundLegacy).not.toBeNull();
    expect(foundLegacy?.companyName).toBe("레거시건설");

    expect(findWaitlistByEmail("nonexistent@company.kr")).toBeNull();
  });
});
