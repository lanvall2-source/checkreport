import { describe, it, expect, vi, afterEach } from "vitest";
import handler, {
  escapeHtml,
  validateContactPayload,
  buildContactEmailHtml,
} from "../../api/contact";

function createMockRes() {
  const headers: Record<string, string> = {};
  let bodyText = "";
  return {
    statusCode: 200,
    setHeader(key: string, val: string) {
      headers[key] = val;
    },
    end(chunk = "") {
      bodyText = String(chunk);
    },
    getJson() {
      return bodyText ? JSON.parse(bodyText) : {};
    },
    headers,
  };
}

describe("CheckReport /api/contact", () => {
  const origEnv = { ...process.env };
  const origFetch = globalThis.fetch;

  afterEach(() => {
    process.env = { ...origEnv };
    globalThis.fetch = origFetch;
    vi.restoreAllMocks();
  });

  it("escapes HTML special characters safely", () => {
    expect(escapeHtml(`<script>x</script> & "y"`)).toBe(
      "&lt;script&gt;x&lt;/script&gt; &amp; &quot;y&quot;"
    );
    expect(
      buildContactEmailHtml({
        inquiryId: "CR-1",
        service: "체크리포트",
        category: "문의",
        name: "이현장",
        company: "안전진단",
        email: "lee@check.kr",
        phone: "",
        message: "<b>작업일보</b> 문의",
        pageUrl: "",
        createdAt: "2026-12-18",
      })
    ).toContain("&lt;b&gt;작업일보&lt;/b&gt; 문의");
  });

  it("validates fields and ignores honeypot submissions cleanly", () => {
    expect(validateContactPayload({}).ok).toBe(false);
    expect(validateContactPayload({ name: "이", email: "bad", message: "문의 테스트" }).ok).toBe(false);
    expect(
      validateContactPayload({
        name: "이",
        email: "lee@check.kr",
        message: "문의 테스트입니다.",
        website: "spam-bot",
      })
    ).toEqual({ ok: true, isSpam: true });
  });

  it("sends Resend email to lanvall2@gmail.com with reply_to", async () => {
    process.env.RESEND_API_KEY = "re_test_key";
    process.env.ADMIN_EMAIL = "lanvall2@gmail.com";
    delete process.env.GRIST_API_KEY;

    const fetchCalls: Array<{ url: string; init?: RequestInit }> = [];
    globalThis.fetch = (async (url: string | URL | Request, init?: RequestInit) => {
      fetchCalls.push({ url: String(url), init });
      return new Response(JSON.stringify({ id: "email_cr_1" }), { status: 200 });
    }) as typeof fetch;

    const req = {
      method: "POST",
      body: {
        category: "현장 점검표·사진대지 문의",
        name: "김소장",
        company: "체크건설",
        email: "kim@check.kr",
        message: "사진대지 PDF 출력 관련 문의드립니다.",
      },
    };
    const res = createMockRes();
    await handler(req, res);

    expect(res.statusCode).toBe(200);
    expect(res.getJson()).toMatchObject({
      success: true,
      emailSent: true,
      recipient: "lanvall2@gmail.com",
    });

    const resendCall = fetchCalls.find((c) => c.url.includes("api.resend.com"));
    const body = JSON.parse(String(resendCall?.init?.body));
    expect(body.to).toEqual(["lanvall2@gmail.com"]);
    expect(body.reply_to).toBe("kim@check.kr");
  });

  it("returns 502 honestly when neither Resend nor Grist is configured", async () => {
    delete process.env.RESEND_API_KEY;
    delete process.env.GRIST_API_KEY;

    const req = {
      method: "POST",
      body: {
        name: "정담당",
        email: "jung@check.kr",
        message: "무료 체험 관련 문의드립니다.",
      },
    };
    const res = createMockRes();
    await handler(req, res);

    expect(res.statusCode).toBe(502);
    expect(res.getJson()).toMatchObject({
      success: false,
      emailSent: false,
      savedToCrm: false,
      recipient: "lanvall2@gmail.com",
    });
  });
});
