import React, { useState, useEffect } from "react";
import { Mail, X, Send, CheckCircle2, AlertCircle, Copy, Check, ExternalLink } from "lucide-react";
import { trackEvent } from "@/lib/ga4";

interface ContactInquiryModalProps {
  isOpen: boolean;
  onClose: () => void;
  defaultCategory?: string;
  defaultMessage?: string;
}

const CONTACT_EMAIL = "lanvall2@gmail.com";
const CATEGORIES = [
  "14일 무료 체험·도입 상담",
  "현장 점검표·사진대지 문의",
  "작업일보·서식 문의",
  "오류 신고·개선 제안",
  "단체·제휴 문의",
];

interface SubmittedResult {
  inquiryId: string;
  emailSent: boolean;
  savedToCrm: boolean;
  message: string;
  recipient: string;
  mailtoHref: string;
}

export function ContactInquiryModal({
  isOpen,
  onClose,
  defaultCategory,
  defaultMessage,
}: ContactInquiryModalProps) {
  const [category, setCategory] = useState(defaultCategory || CATEGORIES[0]);
  const [name, setName] = useState("");
  const [company, setCompany] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [message, setMessage] = useState("");
  const [website, setWebsite] = useState(""); // honeypot
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState<SubmittedResult | null>(null);
  const [copiedEmail, setCopiedEmail] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    if (defaultCategory) {
      setCategory(defaultCategory);
    }
    if (defaultMessage !== undefined) {
      setMessage((prev) => (prev.trim().length === 0 ? defaultMessage : prev));
    }
  }, [isOpen, defaultCategory, defaultMessage]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setErrorMsg(null);
        setSubmitted(null);
        onClose();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const buildMailtoHref = (opts: {
    category: string;
    name: string;
    company: string;
    email: string;
    phone: string;
    message: string;
    inquiryId?: string;
  }) => {
    const subject = `[체크리포트 문의] [${opts.category}] ${opts.name || "고객"}${
      opts.company ? ` (${opts.company})` : ""
    }`;
    const body = [
      opts.inquiryId ? `접수번호: ${opts.inquiryId}` : null,
      `문의 유형: ${opts.category}`,
      `성함: ${opts.name}`,
      `회사·소속: ${opts.company || "-"}`,
      `회신 이메일: ${opts.email}`,
      `연락처: ${opts.phone || "-"}`,
      "",
      "[문의 내용]",
      opts.message,
    ]
      .filter((v): v is string => v !== null)
      .join("\n");
    return `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  };

  const handleCopyEmail = async () => {
    try {
      await navigator.clipboard.writeText(CONTACT_EMAIL);
    } catch {
      const ta = document.createElement("textarea");
      ta.value = CONTACT_EMAIL;
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      document.body.removeChild(ta);
    }
    setCopiedEmail(true);
    window.setTimeout(() => setCopiedEmail(false), 2000);
  };

  const handleResetAndClose = () => {
    setErrorMsg(null);
    setSubmitted(null);
    onClose();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;

    const trimmedName = name.trim();
    const trimmedEmail = email.trim();
    const trimmedMessage = message.trim();

    if (!trimmedName) {
      setErrorMsg("성함(또는 담당자명)을 입력해주세요.");
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setErrorMsg("올바른 회신 이메일 주소를 입력해주세요.");
      return;
    }
    if (trimmedMessage.length < 5) {
      setErrorMsg("문의 내용을 5자 이상 입력해주세요.");
      return;
    }

    setSubmitting(true);
    setErrorMsg(null);

    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          category,
          name: trimmedName,
          company: company.trim(),
          email: trimmedEmail,
          phone: phone.trim(),
          message: trimmedMessage,
          website,
          pageUrl: typeof window !== "undefined" ? window.location.href : "",
        }),
      });
      const data = await res.json().catch(() => ({}));

      if (!res.ok || !data?.success) {
        setErrorMsg(
          data?.error ||
            `문의 접수 중 오류가 발생했습니다. ${CONTACT_EMAIL}으로 직접 메일을 보내주세요.`
        );
        return;
      }

      const mailtoHref = buildMailtoHref({
        category,
        name: trimmedName,
        company: company.trim(),
        email: trimmedEmail,
        phone: phone.trim(),
        message: trimmedMessage,
        inquiryId: data.inquiryId,
      });

      setSubmitted({
        inquiryId: String(data.inquiryId || ""),
        emailSent: Boolean(data.emailSent),
        savedToCrm: Boolean(data.savedToCrm),
        message: String(data.message || "문의가 접수되었습니다."),
        recipient: String(data.recipient || CONTACT_EMAIL),
        mailtoHref,
      });

      trackEvent("contact_inquiry_submit", {
        category,
        email_sent: Boolean(data.emailSent),
        saved_to_crm: Boolean(data.savedToCrm),
      });

      setName("");
      setCompany("");
      setEmail("");
      setPhone("");
      setMessage("");
      setWebsite("");
    } catch {
      setErrorMsg(
        `네트워크 오류로 문의 전송에 실패했습니다. ${CONTACT_EMAIL}으로 직접 메일을 보내주세요.`
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-900/60 p-3 sm:p-4 backdrop-blur-xs"
      onClick={handleResetAndClose}
    >
      <div
        className="my-auto w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-2xl border border-slate-200 bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="sticky top-0 z-10 bg-[#0F172A] px-6 py-4 text-white flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="flex w-9 h-9 items-center justify-center rounded-xl bg-[#2563EB]/30 text-blue-200">
              <Mail className="w-4.5 h-4.5" />
            </div>
            <div>
              <h3 className="text-base font-bold leading-tight">체크리포트 문의하기</h3>
              <p className="text-[11px] text-slate-300">
                담당자 이메일({CONTACT_EMAIL})로 문의가 전달됩니다.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleResetAndClose}
            aria-label="문의하기 창 닫기"
            className="rounded-lg p-1.5 text-slate-300 hover:bg-white/10 hover:text-white transition cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        {submitted ? (
          <div className="p-6 space-y-4 text-center">
            <div className="mx-auto flex w-12 h-12 items-center justify-center rounded-full bg-emerald-100 text-emerald-600">
              <CheckCircle2 className="w-6 h-6" />
            </div>
            <div className="space-y-1">
              <h4 className="text-base font-bold text-slate-900">문의가 접수되었습니다</h4>
              <p className="text-xs text-slate-500 font-mono">접수번호: {submitted.inquiryId}</p>
            </div>
            <p className="text-xs sm:text-sm text-slate-700 leading-relaxed bg-slate-50 border border-slate-200 rounded-xl p-3.5 text-left">
              {submitted.message}
            </p>

            {!submitted.emailSent && (
              <a
                href={submitted.mailtoHref}
                className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#2563EB] px-4 py-2.5 text-xs sm:text-sm font-bold text-white hover:bg-blue-700 transition shadow-xs"
              >
                <ExternalLink className="w-4 h-4" />
                <span>이메일 앱으로 바로 보내기 ({CONTACT_EMAIL})</span>
              </a>
            )}

            <div className="flex items-center justify-center gap-2 pt-2">
              <button
                type="button"
                onClick={() => setSubmitted(null)}
                className="rounded-xl border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition cursor-pointer"
              >
                추가 문의하기
              </button>
              <button
                type="button"
                onClick={handleResetAndClose}
                className="rounded-xl bg-[#0F172A] px-5 py-2 text-xs font-bold text-white hover:bg-slate-800 transition cursor-pointer"
              >
                확인
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="p-6 space-y-3.5 text-xs sm:text-sm">
            {/* Honeypot */}
            <div className="hidden" aria-hidden="true">
              <label htmlFor="cr-contact-website">Website</label>
              <input
                id="cr-contact-website"
                type="text"
                tabIndex={-1}
                autoComplete="off"
                value={website}
                onChange={(e) => setWebsite(e.target.value)}
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1 text-xs">문의 유형</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs sm:text-sm text-slate-800 focus:border-[#2563EB] focus:outline-none"
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block font-semibold text-slate-700 mb-1 text-xs">
                  성함 / 담당자명 <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="예: 박소장"
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs sm:text-sm focus:border-[#2563EB] focus:outline-none"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1 text-xs">회사·소속 (선택)</label>
                <input
                  type="text"
                  value={company}
                  onChange={(e) => setCompany(e.target.value)}
                  placeholder="예: (주)한국안전진단"
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs sm:text-sm focus:border-[#2563EB] focus:outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block font-semibold text-slate-700 mb-1 text-xs">
                  회신 받으실 이메일 <span className="text-rose-500">*</span>
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@company.co.kr"
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs sm:text-sm focus:border-[#2563EB] focus:outline-none"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1 text-xs">연락처 (선택)</label>
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="예: 010-1234-5678"
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs sm:text-sm focus:border-[#2563EB] focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1 text-xs">
                문의 내용 <span className="text-rose-500">*</span>
              </label>
              <textarea
                required
                rows={4}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="현장 점검표, 사진대지·작업일보 출력, 단체 도입 또는 오류 신고 내용을 적어주세요."
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs sm:text-sm focus:border-[#2563EB] focus:outline-none resize-y"
              />
            </div>

            {errorMsg && (
              <div className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{errorMsg}</span>
              </div>
            )}

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2 border-t border-slate-100">
              <div className="flex items-center gap-1.5 text-[11px] text-slate-500">
                <a
                  href={buildMailtoHref({ category, name, company, email, phone, message })}
                  className="hover:text-[#2563EB] underline font-medium"
                >
                  {CONTACT_EMAIL}
                </a>
                <button
                  type="button"
                  onClick={handleCopyEmail}
                  className="inline-flex items-center gap-1 rounded border border-slate-200 px-1.5 py-0.5 text-[10px] text-slate-600 hover:bg-slate-50 cursor-pointer"
                >
                  {copiedEmail ? (
                    <>
                      <Check className="w-3 h-3 text-emerald-600" />
                      <span>복사됨</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3 h-3" />
                      <span>복사</span>
                    </>
                  )}
                </button>
              </div>

              <div className="flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={handleResetAndClose}
                  className="rounded-xl px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 transition cursor-pointer"
                >
                  취소
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#2563EB] px-5 py-2 text-xs sm:text-sm font-bold text-white hover:bg-blue-700 disabled:opacity-60 transition shadow-xs cursor-pointer"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>{submitting ? "전송 중..." : "문의 보내기"}</span>
                </button>
              </div>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
