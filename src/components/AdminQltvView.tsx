import React, { useState } from "react";
import { MemberManagementPanel } from "./MemberManagementPanel";
import { migratePrivateAthleteData, PrivacyMigrationReport } from "../lib/athletePrivacy";

interface AdminQltvViewProps {
  currentUser: any;
  language: string;
}

const PrivacyMigrationCard: React.FC<{ language: string }> = ({ language }) => {
  const [running, setRunning] = useState(false);
  const [progress, setProgress] = useState("");
  const [report, setReport] = useState<PrivacyMigrationReport | null>(null);
  const en = language === "en";

  const run = async () => {
    const ok = window.confirm(
      en
        ? "Move all ID card numbers and dates of birth out of public data into private storage? Organizers, the athlete and admins will still see them."
        : "Chuyển toàn bộ số CCCD và ngày sinh ra khỏi dữ liệu công khai sang kho riêng tư? BTC giải, VĐV chính chủ và admin vẫn xem được như cũ."
    );
    if (!ok) return;
    setRunning(true);
    setReport(null);
    try {
      const r = await migratePrivateAthleteData(setProgress);
      setReport(r);
    } catch (e: any) {
      setProgress((en ? "Error: " : "Lỗi: ") + (e?.message || String(e)));
    } finally {
      setRunning(false);
    }
  };

  return (
    <div className="mb-4 rounded-xl border border-amber-300 bg-amber-50 dark:bg-amber-950/30 dark:border-amber-800 p-4 text-sm">
      <div className="font-bold text-amber-900 dark:text-amber-200 mb-1">
        {en ? "Protect athletes' personal data" : "Bảo vệ thông tin cá nhân VĐV"}
      </div>
      <p className="text-amber-800 dark:text-amber-300 mb-3">
        {en
          ? "Moves ID card numbers and dates of birth stored by older versions out of public data. Safe to run more than once."
          : "Chuyển số CCCD và ngày sinh do phiên bản cũ lưu công khai sang kho riêng tư. Chạy lại nhiều lần vẫn an toàn."}
      </p>
      <button
        onClick={run}
        disabled={running}
        className="px-4 py-2 rounded-lg bg-amber-600 hover:bg-amber-700 disabled:opacity-60 text-white font-bold"
        id="btn-privacy-migration"
      >
        {running ? (en ? "Running..." : "Đang chạy...") : en ? "Move personal data to private storage" : "Chuyển CCCD/ngày sinh sang kho riêng"}
      </button>
      {progress && <div className="mt-2 text-amber-900 dark:text-amber-200">{progress}</div>}
      {report && (
        <div className="mt-2 text-amber-900 dark:text-amber-200" id="privacy-migration-report">
          {en ? "Done" : "Xong"}: {report.tournaments} {en ? "tournament lists" : "danh sách giải"}, {report.tournamentEntries}{" "}
          {en ? "athlete entries" : "mục VĐV trong giải"}, {report.systemAthletes} {en ? "system athletes" : "VĐV hệ thống"}, {report.users}{" "}
          {en ? "accounts" : "tài khoản"}.
          {report.errors.length > 0 && (
            <div className="text-red-700 dark:text-red-400 mt-1">
              {report.errors.length} {en ? "errors" : "lỗi"}: {report.errors.slice(0, 5).join("; ")}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export const AdminQltvView: React.FC<AdminQltvViewProps> = ({
  currentUser,
  language,
}) => {
  return (
    <div className="animate-fadeIn" id="admin-qltv-view-container">
      <PrivacyMigrationCard language={language} />
      <MemberManagementPanel
        currentUser={currentUser}
        language={language}
      />
    </div>
  );
};
