// Vercel Serverless Function: 체크리포트 문의하기 (Resend 이메일 발송 + 선택적 Grist CRM 적재)
const SERVICE_NAME = "체크리포트";
const INQUIRY_PREFIX = "CR-INQ";
const DEFAULT_ADMIN_EMAIL = "lanvall2@gmail.com";
const INQUIRIES_TABLE_ID = "Trinity_CRM_Inquiries";
const INQUIRIES_TABLE_COLUMNS = [
  { id: "inquiryId", type: "Text", label: "문의 ID" },
  { id: "service", type: "Text", label: "서비스명" },
  { id: "category", type: "Text", label: "문의 유형" },
  { id: "name", type: "Text", label: "성함" },
  { id: "company", type: "Text", label: "회사·소속" },
  { id: "email", type: "Text", label: "회신 이메일" },
  { id: "phone", type: "Text", label: "연락처" },
  { id: "message", type: "Text", label: "문의 내용" },
  { id: "pageUrl", type: "Text", label: "유입 페이지" },
  { id: "emailSent", type: "Text", label: "이메일 발송 여부" },
  { id: "status", type: "Text", label: "처리상태" },
  { id: "createdAt", type: "Text", label: "접수일시" },
];

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export interface ContactInquiry {
  inquiryId: string;
  service: string;
  category: string;
  name: string;
  company: string;
  email: string;
  phone: string;
  message: string;
  pageUrl: string;
  createdAt: string;
}

export function escapeHtml(value: unknown): string {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export function validateContactPayload(body: any):
  | { ok: false; error: string }
  | { ok: true; isSpam: true }
  | {
      ok: true;
      isSpam: false;
      data: {
        name: string;
        email: string;
        company: string;
        phone: string;
        category: string;
        message: string;
        pageUrl: string;
      };
    } {
  const payload = body && typeof body === "object" ? body : {};
  const website = String(payload.website ?? "").trim();
  if (website.length > 0) {
    return { ok: true, isSpam: true };
  }

  const name = String(payload.name ?? "").trim();
  const email = String(payload.email ?? "").trim();
  const company = String(payload.company ?? "").trim().slice(0, 100);
  const phone = String(payload.phone ?? "").trim().slice(0, 40);
  const category = (String(payload.category ?? "").trim() || "일반 문의").slice(0, 50);
  const message = String(payload.message ?? "").trim();
  const pageUrl = String(payload.pageUrl ?? "").trim().slice(0, 300);

  if (!name || name.length > 80) {
    return { ok: false, error: "성함(또는 담당자명)을 1자 이상 80자 이내로 입력해주세요." };
  }
  if (!email || !EMAIL_REGEX.test(email) || email.length > 160) {
    return { ok: false, error: "올바른 회신 이메일 주소를 입력해주세요." };
  }
  if (message.length < 5 || message.length > 3000) {
    return { ok: false, error: "문의 내용을 5자 이상 3000자 이내로 입력해주세요." };
  }

  return {
    ok: true,
    isSpam: false,
    data: {
      name,
      email,
      company,
      phone,
      category,
      message,
      pageUrl,
    },
  };
}

export function buildContactEmailHtml(inquiry: ContactInquiry): string {
  const safeService = escapeHtml(inquiry.service || SERVICE_NAME);
  const safeId = escapeHtml(inquiry.inquiryId);
  const safeCategory = escapeHtml(inquiry.category);
  const safeName = escapeHtml(inquiry.name);
  const safeCompany = escapeHtml(inquiry.company || "-");
  const safeEmail = escapeHtml(inquiry.email);
  const safePhone = escapeHtml(inquiry.phone || "-");
  const safePageUrl = escapeHtml(inquiry.pageUrl || "-");
  const safeCreatedAt = escapeHtml(inquiry.createdAt);
  const safeMessageHtml = escapeHtml(inquiry.message).replace(/\r?\n/g, "<br/>");

  return `<!DOCTYPE html>
<html lang="ko">
<head><meta charset="UTF-8" /></head>
<body style="font-family: -apple-system, BlinkMacSystemFont, 'Malgun Gothic', sans-serif; background:#f8fafc; margin:0; padding:24px; color:#0f172a;">
  <div style="max-width:600px; margin:0 auto; background:#ffffff; border:1px solid #e2e8f0; border-radius:16px; overflow:hidden;">
    <div style="background:#0F172A; color:#ffffff; padding:22px 26px;">
      <div style="font-size:12px; font-weight:700; color:#93c5fd; letter-spacing:0.5px;">${safeService} 고객 문의 접수</div>
      <h2 style="margin:6px 0 0; font-size:20px; font-weight:800;">[${safeCategory}] ${safeName}${inquiry.company ? ` (${safeCompany})` : ""}</h2>
    </div>
    <div style="padding:24px 26px; font-size:14px; line-height:1.65;">
      <table style="width:100%; border-collapse:collapse; font-size:13px; margin-bottom:18px;">
        <tr><th style="text-align:left; padding:8px; background:#f8fafc; border:1px solid #e2e8f0; width:120px; color:#475569;">접수 번호</th><td style="padding:8px; border:1px solid #e2e8f0; font-family:monospace;">${safeId}</td></tr>
        <tr><th style="text-align:left; padding:8px; background:#f8fafc; border:1px solid #e2e8f0; color:#475569;">문의 유형</th><td style="padding:8px; border:1px solid #e2e8f0; font-weight:700;">${safeCategory}</td></tr>
        <tr><th style="text-align:left; padding:8px; background:#f8fafc; border:1px solid #e2e8f0; color:#475569;">성함</th><td style="padding:8px; border:1px solid #e2e8f0;">${safeName}</td></tr>
        <tr><th style="text-align:left; padding:8px; background:#f8fafc; border:1px solid #e2e8f0; color:#475569;">회사·소속</th><td style="padding:8px; border:1px solid #e2e8f0;">${safeCompany}</td></tr>
        <tr><th style="text-align:left; padding:8px; background:#f8fafc; border:1px solid #e2e8f0; color:#475569;">회신 이메일</th><td style="padding:8px; border:1px solid #e2e8f0;"><a href="mailto:${safeEmail}" style="color:#2563eb;">${safeEmail}</a></td></tr>
        <tr><th style="text-align:left; padding:8px; background:#f8fafc; border:1px solid #e2e8f0; color:#475569;">연락처</th><td style="padding:8px; border:1px solid #e2e8f0;">${safePhone}</td></tr>
        <tr><th style="text-align:left; padding:8px; background:#f8fafc; border:1px solid #e2e8f0; color:#475569;">유입 URL</th><td style="padding:8px; border:1px solid #e2e8f0; word-break:break-all;">${safePageUrl}</td></tr>
        <tr><th style="text-align:left; padding:8px; background:#f8fafc; border:1px solid #e2e8f0; color:#475569;">접수 시각</th><td style="padding:8px; border:1px solid #e2e8f0;">${safeCreatedAt}</td></tr>
      </table>
      <div style="font-size:12px; font-weight:700; color:#475569; margin-bottom:6px;">문의 내용</div>
      <div style="background:#f8fafc; border:1px solid #e2e8f0; border-radius:10px; padding:16px; color:#0f172a;">${safeMessageHtml}</div>
      <p style="margin-top:16px; font-size:12px; color:#64748b;">※ 이 메일에 바로 답장하시면 고객 이메일(<strong>${safeEmail}</strong>)로 회신됩니다.</p>
    </div>
  </div>
</body>
</html>`;
}

export function buildContactEmailText(inquiry: ContactInquiry): string {
  return [
    `[${inquiry.service || SERVICE_NAME} 문의 접수] ${inquiry.inquiryId}`,
    `문의 유형: ${inquiry.category}`,
    `성함: ${inquiry.name}`,
    `회사/소속: ${inquiry.company || "-"}`,
    `회신 이메일: ${inquiry.email}`,
    `연락처: ${inquiry.phone || "-"}`,
    `유입 URL: ${inquiry.pageUrl || "-"}`,
    `접수 시각: ${inquiry.createdAt}`,
    "",
    "--- 문의 내용 ---",
    inquiry.message,
  ].join("\n");
}

function getGristEnvConfig() {
  return {
    apiKey: (process.env.GRIST_API_KEY || "").trim(),
    docId: (process.env.GRIST_CRM_DOC_ID || process.env.GRIST_DOC_ID || "").trim(),
    baseUrl: (process.env.GRIST_BASE_URL || "https://docs.getgrist.com").trim().replace(/\/+$/, ""),
  };
}

async function gristRequest(
  baseUrl: string,
  apiKey: string,
  endpoint: string,
  method = "GET",
  body?: unknown
) {
  const res = await fetch(`${baseUrl}/api${endpoint}`, {
    method,
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const text = await res.text();
  let parsed: any = {};
  try {
    parsed = text ? JSON.parse(text) : {};
  } catch {
    parsed = { raw: text };
  }
  if (!res.ok) throw new Error(`Grist API ${res.status}: ${JSON.stringify(parsed)}`);
  return parsed;
}

function sendJson(res: any, statusCode: number, payload: unknown) {
  res.statusCode = statusCode;
  res.setHeader("Content-Type", "application/json");
  res.end(JSON.stringify(payload));
}

async function parseRequestBody(req: any) {
  const body = req.body;
  if (typeof body === "string") {
    return body ? JSON.parse(body) : {};
  }
  if (body && typeof body === "object") {
    return body;
  }
  const chunks: Buffer[] = [];
  for await (const chunk of req) chunks.push(chunk);
  const raw = Buffer.concat(chunks).toString("utf8");
  return raw ? JSON.parse(raw) : {};
}

export default async function handler(req: any, res: any) {
  if (req.method === "OPTIONS") {
    res.statusCode = 204;
    res.end();
    return;
  }
  if (req.method !== "POST") {
    sendJson(res, 405, { error: "Method Not Allowed" });
    return;
  }

  let body: any;
  try {
    body = await parseRequestBody(req);
  } catch {
    sendJson(res, 400, { success: false, error: "잘못된 요청 형식입니다." });
    return;
  }

  const validation = validateContactPayload(body);
  if (!validation.ok) {
    sendJson(res, 400, { success: false, error: validation.error });
    return;
  }

  if (validation.isSpam) {
    sendJson(res, 200, {
      success: true,
      inquiryId: "IGNORED",
      emailSent: true,
      savedToCrm: false,
    });
    return;
  }

  const inquiryId = `${INQUIRY_PREFIX}-${Date.now().toString(36).toUpperCase()}`;
  const createdAt = new Date().toISOString();
  const inquiry: ContactInquiry = {
    inquiryId,
    service: SERVICE_NAME,
    ...validation.data,
    createdAt,
  };

  const adminEmail = (process.env.ADMIN_EMAIL || DEFAULT_ADMIN_EMAIL).trim();
  const resendApiKey = (process.env.RESEND_API_KEY || "").trim();
  const fromEmail = (process.env.RESEND_FROM_EMAIL || `${SERVICE_NAME} 문의 <onboarding@resend.dev>`).trim();

  // Step A: Resend REST API 이메일 발송
  let emailSent = false;
  let emailId: string | undefined;
  let emailError: string | undefined;

  if (resendApiKey) {
    try {
      const subject = `[${SERVICE_NAME} 문의] [${inquiry.category}] ${inquiry.name}${
        inquiry.company ? ` (${inquiry.company})` : ""
      }`;
      const resendRes = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${resendApiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          from: fromEmail,
          to: [adminEmail],
          reply_to: inquiry.email,
          subject,
          html: buildContactEmailHtml(inquiry),
          text: buildContactEmailText(inquiry),
        }),
      });
      const resendData: any = await resendRes.json().catch(() => ({}));
      if (resendRes.ok) {
        emailSent = true;
        emailId = resendData?.id;
      } else {
        emailError = resendData?.message || `Resend HTTP ${resendRes.status}`;
      }
    } catch (err: any) {
      emailError = err?.message || "Resend request failed";
    }
  } else {
    emailError = "RESEND_API_KEY_NOT_CONFIGURED";
  }

  // Step B: 선택적 Grist CRM 백업 (환경변수 설정 시)
  let savedToCrm = false;
  const { apiKey, docId, baseUrl } = getGristEnvConfig();
  if (apiKey && docId) {
    try {
      const existing = await gristRequest(baseUrl, apiKey, `/docs/${encodeURIComponent(docId)}/tables`, "GET");
      if (!(existing?.tables || []).some((t: any) => t.id === INQUIRIES_TABLE_ID)) {
        await gristRequest(baseUrl, apiKey, `/docs/${encodeURIComponent(docId)}/apply`, "POST", [
          ["AddTable", INQUIRIES_TABLE_ID, INQUIRIES_TABLE_COLUMNS],
        ]);
      }
      await gristRequest(
        baseUrl,
        apiKey,
        `/docs/${encodeURIComponent(docId)}/tables/${INQUIRIES_TABLE_ID}/records`,
        "POST",
        {
          records: [
            {
              fields: {
                inquiryId: inquiry.inquiryId,
                service: inquiry.service,
                category: inquiry.category,
                name: inquiry.name,
                company: inquiry.company,
                email: inquiry.email,
                phone: inquiry.phone,
                message: inquiry.message,
                pageUrl: inquiry.pageUrl,
                emailSent: emailSent ? "Y" : "N",
                status: "신규문의",
                createdAt: inquiry.createdAt,
              },
            },
          ],
        }
      );
      savedToCrm = true;
    } catch (err: any) {
      console.error("Grist CRM inquiry backup failed:", err?.message || err);
    }
  }

  if (emailSent) {
    let autoReplySent = false;
    const hasCustomFrom = Boolean(
      fromEmail && !fromEmail.toLowerCase().includes("onboarding@resend.dev")
    );
    if (resendApiKey && hasCustomFrom && inquiry.email.toLowerCase() !== adminEmail.toLowerCase()) {
      try {
        const autoRes = await fetch("https://api.resend.com/emails", {
          method: "POST",
          headers: {
            Authorization: `Bearer ${resendApiKey}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            from: fromEmail,
            to: [inquiry.email],
            reply_to: adminEmail,
            subject: `[${SERVICE_NAME}] 문의가 정상적으로 접수되었습니다 (${inquiryId})`,
            html: `<!DOCTYPE html><html lang="ko"><head><meta charset="UTF-8"/></head><body style="font-family:-apple-system,BlinkMacSystemFont,'Malgun Gothic',sans-serif;background:#f8fafc;padding:24px;color:#0f172a;"><div style="max-width:560px;margin:0 auto;background:#fff;border:1px solid #e2e8f0;border-radius:14px;padding:24px;"><h2 style="margin:0 0 12px;font-size:18px;">문의가 정상적으로 접수되었습니다</h2><p style="font-size:14px;line-height:1.6;">안녕하세요, <strong>${escapeHtml(inquiry.name)}</strong>님.<br/><strong>${escapeHtml(SERVICE_NAME)}</strong>에 문의해 주셔서 감사합니다. 담당자가 확인 후 회신드리겠습니다.</p><div style="margin:16px 0;padding:12px 14px;background:#f8fafc;border:1px solid #e2e8f0;border-radius:8px;font-size:13px;"><div><strong>접수번호:</strong> ${escapeHtml(inquiryId)}</div><div><strong>문의 유형:</strong> ${escapeHtml(inquiry.category)}</div></div><p style="font-size:12px;color:#64748b;margin:0;">추가 회신이 필요하시면 이 메일에 바로 답장해 주세요 (${escapeHtml(adminEmail)}).</p></div></body></html>`,
            text: `[${SERVICE_NAME}] 문의 접수 확인\n접수번호: ${inquiryId}\n문의 유형: ${inquiry.category}\n담당자가 확인 후 ${adminEmail}에서 회신드리겠습니다.`,
          }),
        });
        autoReplySent = autoRes.ok;
      } catch (err: any) {
        console.error("Auto-reply failed:", err?.message || err);
      }
    }
    sendJson(res, 200, {
      success: true,
      inquiryId,
      emailSent: true,
      autoReplySent,
      emailId,
      savedToCrm,
      recipient: adminEmail,
      message: `문의가 정상적으로 접수되어 담당자 이메일(${adminEmail})로 전송되었습니다.`,
    });
    return;
  }

  if (savedToCrm) {
    sendJson(res, 200, {
      success: true,
      inquiryId,
      emailSent: false,
      savedToCrm: true,
      reason: resendApiKey ? "EMAIL_SEND_FAILED" : "RESEND_API_KEY_NOT_CONFIGURED",
      emailError,
      recipient: adminEmail,
      message:
        "문의 내용이 시스템에 안전하게 접수되었습니다. 바로 이메일로도 전달하시려면 아래 '이메일 앱으로 바로 보내기'를 눌러주세요.",
    });
    return;
  }

  sendJson(res, 502, {
    success: false,
    inquiryId,
    emailSent: false,
    savedToCrm: false,
    emailError,
    recipient: adminEmail,
    error: `문의 전송 중 일시적인 오류가 발생했습니다. ${adminEmail}으로 직접 메일을 보내주세요.`,
  });
}
