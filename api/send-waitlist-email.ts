// Vercel Serverless Function: 체크리포트 무료 체험 신청 시 자동 이메일 발송 (HTML 이스케이프 + 관리자 우선 알림)
export function escapeHtml(value: unknown): string {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export default async function handler(req: any, res: any) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method Not Allowed" });
  }

  try {
    const { companyName, managerName, email, phone, industry, siteCount } = req.body || {};

    if (!companyName || !managerName || !email) {
      return res.status(400).json({ error: "필수 정보가 누락되었습니다." });
    }

    const cleanCompany = String(companyName).trim();
    const cleanManager = String(managerName).trim();
    const cleanEmail = String(email).trim();
    const cleanPhone = String(phone || "").trim();
    const cleanIndustry = String(industry || "-").trim();
    const cleanSiteCount = String(siteCount || "-").trim();

    const safeCompany = escapeHtml(cleanCompany);
    const safeManager = escapeHtml(cleanManager);
    const safeEmail = escapeHtml(cleanEmail);
    const safePhone = escapeHtml(cleanPhone || "미입력");
    const safeIndustry = escapeHtml(cleanIndustry);
    const safeSiteCount = escapeHtml(cleanSiteCount);

    const resendApiKey = (process.env.RESEND_API_KEY || "").trim();
    const adminEmail = (process.env.ADMIN_EMAIL || "lanvall2@gmail.com").trim();
    const fromEmail = (process.env.RESEND_FROM_EMAIL || "체크리포트 <onboarding@resend.dev>").trim();

    if (!resendApiKey) {
      console.warn("RESEND_API_KEY 미설정: 시뮬레이션 모드로 처리됩니다.");
      return res.status(200).json({
        success: true,
        simulated: true,
        emailSent: false,
        customerEmailSent: false,
        message: "신청이 안전하게 접수되었습니다. (API 키 등록 시 자동 이메일 발송)",
        recipient: adminEmail,
      });
    }

    // 1) 관리자 알림 이메일 우선 발송 (onboarding@resend.dev 기본 발신 환경에서도 안정 수신)
    let adminSent = false;
    let adminEmailId: string | undefined;
    let adminError: string | undefined;
    try {
      const adminRes = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${resendApiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          from: fromEmail,
          to: [adminEmail],
          reply_to: cleanEmail,
          subject: `[체크리포트 무료체험 신청] ${cleanCompany} (${cleanManager}님)`,
          html: `<!DOCTYPE html>
<html lang="ko">
<head><meta charset="UTF-8" /></head>
<body style="font-family:-apple-system,BlinkMacSystemFont,'Malgun Gothic',sans-serif;background:#f8fafc;padding:24px;color:#0f172a;">
  <div style="max-width:580px;margin:0 auto;background:#fff;border:1px solid #e2e8f0;border-radius:14px;overflow:hidden;">
    <div style="background:#0F172A;color:#fff;padding:20px 24px;">
      <div style="font-size:12px;color:#93c5fd;font-weight:700;">체크리포트 · 14일 무료 체험 신청</div>
      <h2 style="margin:6px 0 0;font-size:18px;">${safeCompany} (${safeManager}님)</h2>
    </div>
    <div style="padding:22px 24px;font-size:13px;line-height:1.6;">
      <table style="width:100%;border-collapse:collapse;">
        <tr><th style="text-align:left;padding:7px;background:#f8fafc;border:1px solid #e2e8f0;width:110px;">업체명</th><td style="padding:7px;border:1px solid #e2e8f0;">${safeCompany}</td></tr>
        <tr><th style="text-align:left;padding:7px;background:#f8fafc;border:1px solid #e2e8f0;">담당자</th><td style="padding:7px;border:1px solid #e2e8f0;">${safeManager}</td></tr>
        <tr><th style="text-align:left;padding:7px;background:#f8fafc;border:1px solid #e2e8f0;">이메일</th><td style="padding:7px;border:1px solid #e2e8f0;">${safeEmail}</td></tr>
        <tr><th style="text-align:left;padding:7px;background:#f8fafc;border:1px solid #e2e8f0;">연락처</th><td style="padding:7px;border:1px solid #e2e8f0;">${safePhone}</td></tr>
        <tr><th style="text-align:left;padding:7px;background:#f8fafc;border:1px solid #e2e8f0;">업종</th><td style="padding:7px;border:1px solid #e2e8f0;">${safeIndustry}</td></tr>
        <tr><th style="text-align:left;padding:7px;background:#f8fafc;border:1px solid #e2e8f0;">현장수</th><td style="padding:7px;border:1px solid #e2e8f0;">${safeSiteCount}</td></tr>
      </table>
      <p style="margin-top:14px;font-size:12px;color:#64748b;">※ 이 메일에 답장하시면 신청자(${safeEmail})에게 바로 회신됩니다.</p>
    </div>
  </div>
</body>
</html>`,
        }),
      });
      const adminData: any = await adminRes.json().catch(() => ({}));
      if (adminRes.ok) {
        adminSent = true;
        adminEmailId = adminData?.id;
      } else {
        adminError = adminData?.message || `Resend HTTP ${adminRes.status}`;
      }
    } catch (err: any) {
      adminError = err?.message || "Admin email send failed";
    }

    // 2) 고객 확인 이메일은 인증된 커스텀 도메인 설정 시(또는 관리자 본인 테스트 시)에만 안전 발송
    const hasCustomFrom = !fromEmail.toLowerCase().includes("onboarding@resend.dev");
    let customerEmailSent = false;
    if (hasCustomFrom || cleanEmail.toLowerCase() === adminEmail.toLowerCase()) {
      const customerHtml = `<!DOCTYPE html>
<html lang="ko">
<head><meta charset="UTF-8" /></head>
<body style="font-family:-apple-system,BlinkMacSystemFont,'Pretendard',sans-serif;background-color:#f8fafc;margin:0;padding:24px;color:#0f172a;line-height:1.6;">
  <div style="max-width:600px;margin:0 auto;background:#ffffff;border-radius:16px;border:1px solid #e2e8f0;overflow:hidden;">
    <div style="background:#0f172a;padding:28px;text-align:left;">
      <div style="font-size:18px;font-weight:900;color:#ffffff;">체크리포트 <span style="background:#2563eb;color:#fff;padding:2px 8px;border-radius:6px;font-size:11px;margin-left:6px;">CheckReport Pro</span></div>
      <div style="color:#ffffff;font-size:20px;font-weight:800;margin-top:12px;">14일 무료 체험 신청이 접수되었습니다!</div>
    </div>
    <div style="padding:26px 28px;">
      <p style="font-size:14px;font-weight:700;">안녕하세요, <strong>${safeCompany} ${safeManager}</strong>님.</p>
      <p style="font-size:13px;color:#475569;">신청해 주신 정보가 정상 접수되었습니다. 24시간 이내에 안내드리겠습니다.</p>
      <div style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:12px;padding:16px;margin:18px 0;font-size:13px;">
        <div><strong>업체명:</strong> ${safeCompany}</div>
        <div><strong>담당자:</strong> ${safeManager}</div>
        <div><strong>이메일:</strong> ${safeEmail}</div>
        <div><strong>연락처:</strong> ${safePhone}</div>
        <div><strong>업종:</strong> ${safeIndustry}</div>
        <div><strong>현장수:</strong> ${safeSiteCount}</div>
      </div>
      <p style="font-size:12px;color:#64748b;">문의사항: ${escapeHtml(adminEmail)}</p>
    </div>
  </div>
</body>
</html>`;
      try {
        const customerRes = await fetch("https://api.resend.com/emails", {
          method: "POST",
          headers: {
            Authorization: `Bearer ${resendApiKey}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            from: fromEmail,
            to: [cleanEmail],
            reply_to: adminEmail,
            subject: `[체크리포트] ${cleanCompany}님의 14일 무료 체험 신청이 정상 접수되었습니다.`,
            html: customerHtml,
          }),
        });
        customerEmailSent = customerRes.ok;
      } catch (custErr) {
        console.warn("고객 확인 이메일 발송 실패(무시가능):", custErr);
      }
    }

    if (!adminSent && !customerEmailSent) {
      return res.status(502).json({
        success: false,
        emailSent: false,
        customerEmailSent: false,
        error: adminError || "이메일 발송 중 오류가 발생했습니다.",
      });
    }

    return res.status(200).json({
      success: true,
      emailSent: adminSent,
      customerEmailSent,
      emailId: adminEmailId,
      recipient: adminEmail,
    });
  } catch (err: any) {
    return res.status(500).json({ error: "내부 서버 오류", message: err.message });
  }
}
