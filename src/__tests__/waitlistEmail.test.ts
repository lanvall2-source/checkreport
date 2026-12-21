import { describe, it, expect, vi, afterEach } from "vitest";
import handler, { escapeHtml } from "../../api/send-waitlist-email";

function createMockRes() {
  let code = 200;
  let data: any = null;
  const res: any = {
    status(c: number) {
      code = c;
      return res;
    },
    json(payload: any) {
      data = payload;
      return res;
    },
    getStatus: () => code,
    getData: () => data,
  };
  return res;
}

describe("CheckReport /api/send-waitlist-email", () => {
  const origEnv = { ...process.env };
  const origFetch = globalThis.fetch;

  afterEach(() => {
    process.env = { ...origEnv };
    globalThis.fetch = origFetch;
    vi.restoreAllMocks();
  });

  it("escapes HTML special characters safely", () => {
    expect(escapeHtml(`<script>"x"&'y'</script>`)).toBe(
      "&lt;script&gt;&quot;x&quot;&amp;&#39;y&#39;&lt;/script&gt;"
    );
  });

  it("returns 400 when required fields are missing", async () => {
    const res = createMockRes();
    await handler({ method: "POST", body: {} }, res);
    expect(res.getStatus()).toBe(400);
  });

  it("sends admin email first to lanvall2@gmail.com and skips external customer email on onboarding@resend.dev", async () => {
    process.env.RESEND_API_KEY = "re_test_key";
    process.env.ADMIN_EMAIL = "lanvall2@gmail.com";
    delete process.env.RESEND_FROM_EMAIL;

    const sentPayloads: Array<Record<string, any>> = [];
    globalThis.fetch = (async (_url: any, init?: RequestInit) => {
      sentPayloads.push(JSON.parse(String(init?.body || "{}")));
      return new Response(JSON.stringify({ id: "cr_wait_1" }), { status: 200 });
    }) as typeof fetch;

    const res = createMockRes();
    await handler(
      {
        method: "POST",
        body: {
          companyName: "<안전점검&건설>",
          managerName: "김담당",
          email: "customer@example.com",
          phone: "010-1111-2222",
          industry: "시설점검",
          siteCount: "10개",
        },
      },
      res
    );

    expect(res.getStatus()).toBe(200);
    expect(res.getData()).toMatchObject({
      success: true,
      emailSent: true,
      customerEmailSent: false,
      emailId: "cr_wait_1",
      recipient: "lanvall2@gmail.com",
    });
    expect(sentPayloads).toHaveLength(1);
    expect(sentPayloads[0].to).toEqual(["lanvall2@gmail.com"]);
    expect(sentPayloads[0].reply_to).toBe("customer@example.com");
    expect(sentPayloads[0].html).toContain("&lt;안전점검&amp;건설&gt;");
    expect(sentPayloads[0].html).not.toContain("<안전점검");
  });
});
