import React from "react";
import { ClipboardCheck, Shield, Heart, Mail, ExternalLink } from "lucide-react";
import { trackEvent } from "@/lib/ga4";

interface FooterProps {
  onOpenWaitlist: () => void;
  onOpenAdmin: () => void;
  onOpenContact?: () => void;
}

export function Footer({ onOpenWaitlist, onOpenAdmin, onOpenContact }: FooterProps) {
  return (
    <footer className="bg-slate-900 text-slate-400 py-16 text-xs font-medium">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-5 gap-10 pb-12 border-b border-slate-800">
          <div className="md:col-span-2 space-y-4">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-blue-600 flex items-center justify-center text-white">
                <ClipboardCheck className="w-5 h-5" />
              </div>
              <span className="text-xl font-black text-white tracking-tight">체크리포트</span>
              <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-blue-500/20 text-blue-400 border border-blue-500/30">
                CheckReport
              </span>
            </div>
            <p className="text-slate-400 max-w-sm leading-relaxed">
              PC에서 점검표를 만들고 모바일에서 점검하면 공문 규격 A4 사진대지와 안전 보고서가 1초 만에 자동 생성되는 현장 점검 자동화 SaaS 솔루션입니다.
            </p>
            <div className="text-[11px] text-slate-500 space-y-1">
              <div>
                체크리포트 | 고객지원:{" "}
                <a href="mailto:lanvall2@gmail.com" className="underline hover:text-slate-300">
                  lanvall2@gmail.com
                </a>
              </div>
              <div>상호: 트리니티 (사업자등록번호 412-11-52425) | 대표: 김성우 | 서울특별시 광진구 용마산로32길 23, 301호(중곡동, 덕산빌라)</div>
            </div>
          </div>

          <div>
            <h4 className="font-bold text-slate-200 text-sm mb-4">서비스 바로가기</h4>
            <ul className="space-y-2.5">
              <li><a href="#demo" className="hover:text-white transition-colors">실시간 점검 체험</a></li>
              <li><a href="#roi" className="hover:text-white transition-colors">도입 성과 (ROI)</a></li>
              <li><a href="#templates" className="hover:text-white transition-colors">업종별 점검표 템플릿</a></li>
              <li><a href="#pricing" className="hover:text-white transition-colors">요금제 안내</a></li>
              <li><a href="#faq" className="hover:text-white transition-colors">자주 묻는 질문</a></li>
            </ul>
          </div>

          <div>
            <h4 className="font-bold text-slate-200 text-sm mb-4">건설 패밀리 솔루션</h4>
            <ul className="space-y-2.5">
              <li>
                <a
                  href="https://techplan.kr/calculator"
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => trackEvent("cross_service_click", { target: "techplan_calculator" })}
                  className="hover:text-white transition-colors flex items-center gap-1"
                >
                  <span>테크플랜 (소방감리 배치 계산기)</span>
                  <ExternalLink className="w-3 h-3 text-slate-500 shrink-0" />
                </a>
              </li>
              <li>
                <a
                  href="https://construction-manager-ochre.vercel.app/report"
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => trackEvent("cross_service_click", { target: "construction_manager_report" })}
                  className="hover:text-white transition-colors flex items-center gap-1"
                >
                  <span>현장노트 (작업일보·공정표)</span>
                  <ExternalLink className="w-3 h-3 text-slate-500 shrink-0" />
                </a>
              </li>
              <li>
                <a
                  href="https://seumnote.vercel.app/guide"
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => trackEvent("cross_service_click", { target: "seumnote_guide" })}
                  className="hover:text-white transition-colors flex items-center gap-1"
                >
                  <span>세움노트 (세움터 인허가 가이드)</span>
                  <ExternalLink className="w-3 h-3 text-slate-500 shrink-0" />
                </a>
              </li>
              <li>
                <a
                  href="https://gongsu-note-326s.vercel.app/settlement"
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => trackEvent("cross_service_click", { target: "gongsu_note_settlement" })}
                  className="hover:text-white transition-colors flex items-center gap-1"
                >
                  <span>공수노트 (일당 15만 원 공제·정산)</span>
                  <ExternalLink className="w-3 h-3 text-slate-500 shrink-0" />
                </a>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="font-bold text-slate-200 text-sm mb-4">관리 및 보안</h4>
            <ul className="space-y-2.5">
              <li>
                <button
                  onClick={onOpenWaitlist}
                  className="hover:text-white transition-colors text-left font-bold text-blue-400 cursor-pointer"
                >
                  14일 무료 체험 신청 &rarr;
                </button>
              </li>
              <li>
                <button
                  onClick={onOpenAdmin}
                  className="hover:text-white transition-colors flex items-center gap-1.5 cursor-pointer text-slate-400"
                >
                  <Shield className="w-3.5 h-3.5" />
                  <span>관리자 로그인 (신청자 명단)</span>
                </button>
              </li>
              {onOpenContact && (
                <li>
                  <button
                    type="button"
                    onClick={onOpenContact}
                    className="hover:text-white transition-colors flex items-center gap-1.5 cursor-pointer font-bold text-emerald-400"
                  >
                    <Mail className="w-3.5 h-3.5" />
                    <span>문의하기 (lanvall2@gmail.com)</span>
                  </button>
                </li>
              )}
              <li className="text-slate-500 pt-2 text-[11px]">
                TLS 1.3 암호화 보안 전송 및 중대재해처벌법 대비 클라우드 보관
              </li>
            </ul>
          </div>
        </div>

        <div className="pt-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-[11px] text-slate-500">
          <div>&copy; 2026 체크리포트 (CheckReport). All rights reserved.</div>
          <div className="flex items-center gap-1">
            <span>현장 관리자의 정시 퇴근을 응원합니다.</span>
            <Heart className="w-3 h-3 text-rose-500 fill-rose-500" />
          </div>
        </div>
      </div>
    </footer>
  );
}