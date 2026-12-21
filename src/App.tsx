import React, { useState, useEffect, lazy, Suspense } from "react";
import { Navbar } from "@/components/Navbar";
import { Hero } from "@/components/Hero";
import { RoiMetricsSection } from "@/components/RoiMetricsSection";
import { DualInspectionDemo } from "@/components/DualInspectionDemo";
import { ProblemSection } from "@/components/ProblemSection";
import { TemplateShowcase } from "@/components/TemplateShowcase";
import { PricingSection } from "@/components/PricingSection";
import { FaqSection } from "@/components/FaqSection";
import { Footer } from "@/components/Footer";
import type { UserSession } from "@/types";

const WaitlistModal = lazy(() =>
  import("@/components/WaitlistModal").then((m) => ({ default: m.WaitlistModal }))
);
const LoginModal = lazy(() =>
  import("@/components/LoginModal").then((m) => ({ default: m.LoginModal }))
);
const AdminWaitlistDrawer = lazy(() =>
  import("@/components/AdminWaitlistDrawer").then((m) => ({ default: m.AdminWaitlistDrawer }))
);
const MobileRemoteView = lazy(() =>
  import("@/components/MobileRemoteView").then((m) => ({ default: m.MobileRemoteView }))
);
const ContactInquiryModal = lazy(() =>
  import("@/components/ContactInquiryModal").then((m) => ({ default: m.ContactInquiryModal }))
);

export function App() {
  const [waitlistOpen, setWaitlistOpen] = useState(false);
  const [loginOpen, setLoginOpen] = useState(false);
  const [adminOpen, setAdminOpen] = useState(false);
  const [contactOpen, setContactOpen] = useState(false);
  const [contactPrefill, setContactPrefill] = useState<{ category?: string; message?: string }>({});
  const [userSession, setUserSession] = useState<UserSession | null>(null);

  // 스마트폰 전용 리모컨 모드 확인 (?mode=remote)
  const [isRemoteMode, setIsRemoteMode] = useState(false);
  const [remoteSiteId, setRemoteSiteId] = useState<string>("SITE-2026-001");

  useEffect(() => {
    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      if (params.get("mode") === "remote") {
        setIsRemoteMode(true);
        const site = params.get("site");
        if (site) setRemoteSiteId(site);
      }
    }
  }, []);

  // 로컬 스토리지에서 이전 로그인 세션 복원
  useEffect(() => {
    try {
      const saved = localStorage.getItem("checkreport_session");
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed && parsed.isLoggedIn) {
          setUserSession(parsed);
        }
      }
    } catch {
      // ignore
    }
  }, []);

  const handleOpenWaitlist = () => setWaitlistOpen(true);
  const handleCloseWaitlist = () => setWaitlistOpen(false);

  const handleOpenLogin = () => setLoginOpen(true);
  const handleCloseLogin = () => setLoginOpen(false);

  const handleOpenAdmin = () => setAdminOpen(true);
  const handleCloseAdmin = () => setAdminOpen(false);

  const handleOpenContact = (opts?: { category?: string; message?: string }) => {
    setContactPrefill(opts || {});
    setContactOpen(true);
  };
  const handleCloseContact = () => {
    setContactOpen(false);
    setContactPrefill({});
  };

  const handleLoginSuccess = (session: UserSession) => {
    setUserSession(session);
    setLoginOpen(false);
  };

  const handleLogout = () => {
    localStorage.removeItem("checkreport_session");
    setUserSession(null);
  };

  const handleScrollToDemo = () => {
    const demoElement = document.getElementById("demo");
    if (demoElement) {
      demoElement.scrollIntoView({ behavior: "smooth" });
    }
  };

  const handleExitRemote = () => {
    setIsRemoteMode(false);
    window.history.replaceState({}, "", window.location.pathname);
  };

  // 1. 스마트폰 카메라 촬영 전용 리모트 모드 화면
  if (isRemoteMode) {
    return (
      <Suspense
        fallback={
          <div className="min-h-screen flex items-center justify-center bg-slate-900 text-white text-sm">
            모바일 점검 화면을 불러오는 중...
          </div>
        }
      >
        <MobileRemoteView
          initialSiteId={remoteSiteId}
          onExitRemote={handleExitRemote}
        />
      </Suspense>
    );
  }

  // 2. 일반 반응형 메인 랜딩 및 듀얼 시뮬레이터 화면
  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#0F172A] flex flex-col font-sans selection:bg-blue-100 selection:text-blue-900">
      {/* 네비게이션 헤더 */}
      <Navbar
        userSession={userSession}
        onOpenWaitlist={handleOpenWaitlist}
        onOpenLogin={handleOpenLogin}
        onOpenAdmin={handleOpenAdmin}
        onOpenContact={() => handleOpenContact()}
        onLogout={handleLogout}
      />

      {/* 메인 랜딩 콘텐츠 */}
      <main className="flex-1">
        <Hero onOpenWaitlist={handleOpenWaitlist} onScrollToDemo={handleScrollToDemo} />
        <RoiMetricsSection onOpenWaitlist={handleOpenWaitlist} />
        <DualInspectionDemo userSession={userSession} />
        <ProblemSection />
        <TemplateShowcase />
        <PricingSection
          onOpenWaitlist={handleOpenWaitlist}
          onOpenContact={handleOpenContact}
        />
        <FaqSection />
      </main>

      {/* 푸터 */}
      <Footer
        onOpenWaitlist={handleOpenWaitlist}
        onOpenAdmin={handleOpenAdmin}
        onOpenContact={() => handleOpenContact()}
      />

      {/* 조건부 Lazy 모달 & 드로어 (열 때만 청크 다운로드) */}
      <Suspense fallback={null}>
        {waitlistOpen && (
          <WaitlistModal
            isOpen={waitlistOpen}
            onClose={handleCloseWaitlist}
            onAutoLogin={handleLoginSuccess}
          />
        )}

        {loginOpen && (
          <LoginModal
            isOpen={loginOpen}
            onClose={handleCloseLogin}
            onLoginSuccess={handleLoginSuccess}
            onOpenAdmin={handleOpenAdmin}
          />
        )}

        {adminOpen && (
          <AdminWaitlistDrawer isOpen={adminOpen} onClose={handleCloseAdmin} />
        )}

        {contactOpen && (
          <ContactInquiryModal
            isOpen={contactOpen}
            onClose={handleCloseContact}
            defaultCategory={contactPrefill.category}
            defaultMessage={contactPrefill.message}
          />
        )}
      </Suspense>
    </div>
  );
}

export default App;
