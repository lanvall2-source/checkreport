import { escapeHtml } from "@/lib/htmlSafe";

export interface CheckReportQuoteOptions {
  planName: string;
  monthlySupplyPrice: number;
  description?: string;
  features?: string[];
  recipientCompany?: string;
  billingMonths?: number;
  issuedAt?: Date;
  quoteNo?: string;
}

const SUPPLIER = {
  companyName: "트리니티 (Trinity)",
  bizRegNo: "412-11-52425",
  ceoName: "김성우",
  address: "서울특별시 광진구 용마산로32길 23, 301호(중곡동, 덕산빌라)",
  email: "lanvall2@gmail.com",
  bankAccount: "카카오뱅크 3333-17-1196633 김성우(트리니티)",
  serviceName: "체크리포트 (CheckReport)",
  serviceUrl: "https://checkreport.vercel.app",
};

/**
 * 요금제 문자열("9,900", "49,000", "맞춤 견적")을 월 공급가액 정수로 파싱합니다.
 */
export function parseMonthlyPrice(priceLabel: string): number | null {
  if (!priceLabel || typeof priceLabel !== "string") return null;
  if (priceLabel.includes("맞춤")) return null;
  const digits = priceLabel.replace(/[^\d]/g, "");
  if (!digits) return null;
  const value = Number.parseInt(digits, 10);
  if (!Number.isFinite(value) || value <= 0) return null;
  return value;
}

function formatKrw(amount: number): string {
  return `${Math.round(amount).toLocaleString("ko-KR")}원`;
}

function formatDateDot(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}.${m}.${d}`;
}

function buildDefaultQuoteNo(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  const rand = Math.random().toString(36).slice(2, 6).toUpperCase().padEnd(4, "0");
  return `CR-Q-${y}${m}${d}-${rand}`;
}

export function buildCheckReportQuoteHtml(opts: CheckReportQuoteOptions): string {
  const issuedAt = opts.issuedAt ? new Date(opts.issuedAt.getTime()) : new Date();
  const validUntil = new Date(issuedAt.getTime() + 14 * 24 * 60 * 60 * 1000);
  const months = opts.billingMonths && opts.billingMonths > 0 ? Math.floor(opts.billingMonths) : 1;
  const unitPrice = Math.max(0, Math.round(opts.monthlySupplyPrice));
  const supplyAmount = unitPrice * months;
  const vatAmount = Math.round(supplyAmount * 0.1);
  const totalAmount = supplyAmount + vatAmount;

  const annualSupplyAmount = unitPrice * 12;
  const annualVatAmount = Math.round(annualSupplyAmount * 0.1);
  const annualTotalAmount = annualSupplyAmount + annualVatAmount;

  const quoteNo = opts.quoteNo || buildDefaultQuoteNo(issuedAt);
  const recipient = opts.recipientCompany?.trim() || "귀사 (담당자 귀중)";
  const features = (opts.features || []).filter((f) => f && f.trim().length > 0);

  return `<!DOCTYPE html>
<html lang="ko">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>공식 견적서 - ${escapeHtml(opts.planName)} | 체크리포트</title>
  <link rel="stylesheet" href="https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/variable/pretendardvariable-dynamic-subset.min.css" />
  <style>
    @page { size: A4; margin: 12mm; }
    * { box-sizing: border-box; }
    body {
      margin: 0;
      padding: 0;
      font-family: Pretendard, -apple-system, BlinkMacSystemFont, "Malgun Gothic", sans-serif;
      color: #0f172a;
      background: #f1f5f9;
      line-height: 1.5;
    }
    .no-print {
      position: sticky;
      top: 0;
      z-index: 20;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      padding: 12px 20px;
      background: #0f172a;
      color: #fff;
      font-size: 13px;
    }
    .no-print .actions { display: flex; gap: 8px; }
    .no-print button {
      border: 0;
      border-radius: 8px;
      padding: 8px 14px;
      font-weight: 700;
      font-size: 12px;
      cursor: pointer;
    }
    .btn-print { background: #2563eb; color: #fff; }
    .btn-print:hover { background: #1d4ed8; }
    .btn-close { background: #334155; color: #e2e8f0; }
    .btn-close:hover { background: #475569; }

    .sheet {
      max-width: 794px;
      margin: 24px auto;
      padding: 40px 44px;
      background: #fff;
      border: 1px solid #cbd5e1;
      border-radius: 10px;
      box-shadow: 0 10px 30px rgba(15, 23, 42, 0.08);
    }
    .doc-header {
      display: flex;
      justify-content: space-between;
      align-items: flex-end;
      border-bottom: 3px solid #0f172a;
      padding-bottom: 14px;
      margin-bottom: 22px;
    }
    .doc-title { margin: 0; font-size: 28px; font-weight: 900; letter-spacing: 0.25em; }
    .doc-sub { font-size: 11px; color: #475569; margin-top: 4px; font-weight: 600; }
    .doc-meta { text-align: right; font-size: 12px; color: #334155; }
    .doc-meta div { margin-top: 2px; }

    .parties {
      display: grid;
      grid-template-columns: 1fr 1.25fr;
      gap: 16px;
      margin-bottom: 22px;
    }
    .party-box {
      border: 1px solid #cbd5e1;
      border-radius: 8px;
      overflow: hidden;
    }
    .party-box h3 {
      margin: 0;
      padding: 8px 12px;
      background: #f8fafc;
      border-bottom: 1px solid #cbd5e1;
      font-size: 12px;
      font-weight: 800;
      color: #0f172a;
    }
    table.info {
      width: 100%;
      border-collapse: collapse;
      font-size: 11.5px;
    }
    table.info th, table.info td {
      padding: 6px 10px;
      border-bottom: 1px solid #e2e8f0;
      vertical-align: top;
      text-align: left;
    }
    table.info tr:last-child th, table.info tr:last-child td { border-bottom: 0; }
    table.info th {
      width: 96px;
      background: #f8fafc;
      color: #475569;
      font-weight: 700;
    }

    .total-banner {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 14px 18px;
      margin-bottom: 22px;
      background: #eff6ff;
      border: 1.5px solid #2563eb;
      border-radius: 8px;
    }
    .total-banner .label { font-size: 13px; font-weight: 800; color: #1e3a8a; }
    .total-banner .amount { font-size: 22px; font-weight: 900; color: #0f172a; }
    .total-banner .amount span { font-size: 12px; font-weight: 600; color: #475569; margin-left: 6px; }

    table.items {
      width: 100%;
      border-collapse: collapse;
      font-size: 12px;
      margin-bottom: 18px;
    }
    table.items th, table.items td {
      border: 1px solid #cbd5e1;
      padding: 9px 10px;
    }
    table.items thead th {
      background: #0f172a;
      color: #fff;
      font-weight: 700;
      text-align: center;
    }
    table.items .num { text-align: right; white-space: nowrap; }
    table.items .center { text-align: center; white-space: nowrap; }
    table.items tfoot td { background: #f8fafc; font-weight: 800; }

    .section-box {
      border: 1px solid #cbd5e1;
      border-radius: 8px;
      padding: 12px 16px;
      margin-bottom: 16px;
      font-size: 11.5px;
      background: #fff;
    }
    .section-box h4 {
      margin: 0 0 8px 0;
      font-size: 12px;
      font-weight: 800;
      color: #0f172a;
      border-left: 3px solid #2563eb;
      padding-left: 8px;
    }
    .feature-list {
      margin: 0;
      padding-left: 18px;
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 4px 16px;
      color: #334155;
    }
    .notes {
      margin: 0;
      padding-left: 18px;
      color: #334155;
    }
    .notes li { margin-bottom: 4px; }

    .sign-footer {
      margin-top: 28px;
      padding-top: 14px;
      border-top: 1px solid #cbd5e1;
      display: flex;
      justify-content: space-between;
      align-items: center;
      font-size: 12px;
    }
    .stamp {
      display: inline-block;
      padding: 5px 12px;
      border: 2px solid #dc2626;
      color: #dc2626;
      border-radius: 999px;
      font-weight: 900;
      font-size: 11px;
      margin-left: 8px;
    }

    @media print {
      body { background: #fff; }
      .no-print { display: none !important; }
      .sheet {
        margin: 0;
        padding: 0;
        border: 0;
        border-radius: 0;
        box-shadow: none;
        max-width: none;
      }
    }
  </style>
</head>
<body>
  <div class="no-print">
    <div><strong>${escapeHtml(SUPPLIER.serviceName)}</strong> 내부 품의·결재용 공식 견적서 (A4 최적화)</div>
    <div class="actions">
      <button type="button" class="btn-print" onclick="window.print()">인쇄 / PDF 저장</button>
      <button type="button" class="btn-close" onclick="window.close()">창 닫기</button>
    </div>
  </div>

  <div class="sheet">
    <div class="doc-header">
      <div>
        <h1 class="doc-title">견 적 서</h1>
        <div class="doc-sub">QUOTATION · ${escapeHtml(SUPPLIER.serviceName)} 클라우드 SaaS</div>
      </div>
      <div class="doc-meta">
        <div><strong>견적번호:</strong> ${escapeHtml(quoteNo)}</div>
        <div><strong>발행일자:</strong> ${escapeHtml(formatDateDot(issuedAt))}</div>
        <div><strong>유효기간:</strong> 발행일로부터 14일 (${escapeHtml(formatDateDot(validUntil))}까지)</div>
      </div>
    </div>

    <div class="parties">
      <div class="party-box">
        <h3>공급받는 자 (수신)</h3>
        <table class="info">
          <tr>
            <th>수신처</th>
            <td><strong>${escapeHtml(recipient)}</strong></td>
          </tr>
          <tr>
            <th>건 명</th>
            <td>${escapeHtml(SUPPLIER.serviceName)} ${escapeHtml(opts.planName)} 이용료</td>
          </tr>
          <tr>
            <th>계약 형태</th>
            <td>월간 구독 (${months}개월 기준, 세금계산서 발행 가능)</td>
          </tr>
          <tr>
            <th>안내 문구</th>
            <td>아래와 같이 견적서를 제출합니다.</td>
          </tr>
        </table>
      </div>

      <div class="party-box">
        <h3>공급자</h3>
        <table class="info">
          <tr>
            <th>상 호</th>
            <td><strong>${escapeHtml(SUPPLIER.companyName)}</strong></td>
          </tr>
          <tr>
            <th>사업자번호</th>
            <td>${escapeHtml(SUPPLIER.bizRegNo)}</td>
          </tr>
          <tr>
            <th>대표자</th>
            <td>${escapeHtml(SUPPLIER.ceoName)}</td>
          </tr>
          <tr>
            <th>주 소</th>
            <td>${escapeHtml(SUPPLIER.address)}</td>
          </tr>
          <tr>
            <th>이메일</th>
            <td>${escapeHtml(SUPPLIER.email)}</td>
          </tr>
          <tr>
            <th>입금계좌</th>
            <td>${escapeHtml(SUPPLIER.bankAccount)}</td>
          </tr>
        </table>
      </div>
    </div>

    <div class="total-banner">
      <div class="label">합계 금액 (공급가액 + 부가가치세 10% 포함)</div>
      <div class="amount">${escapeHtml(formatKrw(totalAmount))}<span>(₩${escapeHtml(totalAmount.toLocaleString("ko-KR"))})</span></div>
    </div>

    <table class="items">
      <thead>
        <tr>
          <th style="width:44px;">No.</th>
          <th>품목 및 규격</th>
          <th style="width:74px;">수량</th>
          <th style="width:110px;">단가 (원)</th>
          <th style="width:120px;">공급가액 (원)</th>
          <th style="width:105px;">세액 (VAT)</th>
        </tr>
      </thead>
      <tbody>
        <tr>
          <td class="center">1</td>
          <td>
            <strong>${escapeHtml(SUPPLIER.serviceName)} - ${escapeHtml(opts.planName)}</strong>
            ${
              opts.description
                ? `<div style="font-size:11px; color:#475569; margin-top:2px;">${escapeHtml(opts.description)}</div>`
                : ""
            }
          </td>
          <td class="center">${months}개월</td>
          <td class="num">${escapeHtml(unitPrice.toLocaleString("ko-KR"))}</td>
          <td class="num">${escapeHtml(supplyAmount.toLocaleString("ko-KR"))}</td>
          <td class="num">${escapeHtml(vatAmount.toLocaleString("ko-KR"))}</td>
        </tr>
      </tbody>
      <tfoot>
        <tr>
          <td colspan="4" class="center">합 계 (VAT 포함)</td>
          <td class="num">${escapeHtml(supplyAmount.toLocaleString("ko-KR"))}</td>
          <td class="num">${escapeHtml(vatAmount.toLocaleString("ko-KR"))}</td>
        </tr>
        <tr>
          <td colspan="4" class="center" style="background:#eff6ff; color:#1e3a8a;">최종 청구 금액</td>
          <td colspan="2" class="num" style="background:#eff6ff; color:#1e3a8a; font-size:14px;">${escapeHtml(formatKrw(totalAmount))}</td>
        </tr>
      </tfoot>
    </table>

    ${
      features.length > 0
        ? `
    <div class="section-box">
      <h4>포함 기능 및 제공 범위 (${escapeHtml(opts.planName)})</h4>
      <ul class="feature-list">
        ${features.map((f) => `<li>${escapeHtml(f)}</li>`).join("")}
      </ul>
    </div>
    `
        : ""
    }

    <div class="section-box">
      <h4>비고 및 결제·세금계산서 안내</h4>
      <ul class="notes">
        <li><strong>연간(12개월) 일괄 도입 참고:</strong> 공급가액 ${escapeHtml(formatKrw(annualSupplyAmount))} / VAT ${escapeHtml(formatKrw(annualVatAmount))} / <strong>합계 ${escapeHtml(formatKrw(annualTotalAmount))}</strong></li>
        <li><strong>입금 계좌:</strong> ${escapeHtml(SUPPLIER.bankAccount)}</li>
        <li><strong>전자세금계산서 발행:</strong> 사업자등록증 사본 및 수신 이메일을 <strong>${escapeHtml(SUPPLIER.email)}</strong> 로 회신해 주시면 즉시 발행해 드립니다.</li>
        <li><strong>무료 체험 안내:</strong> 모든 플랜은 신용카드 등록 없이 14일 무료 체험 가능하며, 체험 종료 후 자동 결제되지 않습니다.</li>
        <li><strong>서비스 주소:</strong> ${escapeHtml(SUPPLIER.serviceUrl)}</li>
      </ul>
    </div>

    <div class="sign-footer">
      <div>발행처: <strong>${escapeHtml(SUPPLIER.serviceName)}</strong> (${escapeHtml(SUPPLIER.companyName)})</div>
      <div>
        대표자: <strong>${escapeHtml(SUPPLIER.ceoName)}</strong>
        <span class="stamp">공식 견적필</span>
      </div>
    </div>
  </div>
</body>
</html>`;
}

export function openCheckReportQuotePrintWindow(opts: CheckReportQuoteOptions): boolean {
  if (typeof window === "undefined") return false;
  const popup = window.open("", "_blank", "width=900,height=1050");
  if (!popup) return false;

  popup.document.open();
  popup.document.write(buildCheckReportQuoteHtml(opts));
  popup.document.close();
  popup.focus();
  return true;
}
