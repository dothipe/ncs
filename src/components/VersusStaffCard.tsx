import React, { useState } from "react";
import { ShieldCheck, UserPlus, X } from "lucide-react";
import { updateOnlineTournament } from "../lib/firebaseService";

/**
 * Trọng tài & Sub Admin của Cúp đối kháng.
 * Trọng tài: ghi nhận kết quả trận. Sub Admin: toàn quyền như người tạo giải.
 * Dữ liệu lưu ở tournaments/{id} (referees, subAdmins) giống giải thường.
 */
export function VersusStaffCard(props: {
  tournamentId: string;
  currentTournamentDoc: any;
  language: string;
  canEdit: boolean;
}) {
  const { tournamentId, currentTournamentDoc, language, canEdit } = props;
  const isEn = language === "en";
  const referees: string[] = currentTournamentDoc?.referees || [];
  const subAdmins: string[] = currentTournamentDoc?.subAdmins || [];
  const [refInput, setRefInput] = useState("");
  const [subInput, setSubInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const save = async (key: "referees" | "subAdmins", list: string[]) => {
    setBusy(true);
    setError("");
    try {
      await updateOnlineTournament(tournamentId, { [key]: list } as any, true);
    } catch (err: any) {
      console.error("Lỗi lưu nhân sự cúp:", err);
      setError(isEn ? "Could not save. You may not have permission." : "Không lưu được. Có thể bạn không có quyền.");
    } finally {
      setBusy(false);
    }
  };

  const add = async (key: "referees" | "subAdmins", raw: string, clear: () => void) => {
    const email = raw.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setError(isEn ? "Invalid email address." : "Email không hợp lệ.");
      return;
    }
    const current = key === "referees" ? referees : subAdmins;
    if (current.some((e) => e.toLowerCase() === email)) {
      clear();
      return;
    }
    await save(key, [...current, email]);
    clear();
  };

  const remove = (key: "referees" | "subAdmins", email: string) => {
    const current = key === "referees" ? referees : subAdmins;
    save(key, current.filter((e) => e.toLowerCase() !== email.toLowerCase()));
  };

  const renderList = (key: "referees" | "subAdmins", list: string[], empty: string) => (
    list.length > 0 ? (
      <div className="flex flex-wrap gap-1.5">
        {list.map((email) => (
          <span key={email} className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-bold rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200">
            {email}
            {canEdit && (
              <button type="button" disabled={busy} onClick={() => remove(key, email)} className="text-rose-500 hover:text-rose-700 cursor-pointer border-none bg-transparent p-0" title={isEn ? "Remove" : "Xoá"}>
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </span>
        ))}
      </div>
    ) : (
      <p className="text-[11px] text-slate-400 italic">{empty}</p>
    )
  );

  const renderAdd = (key: "referees" | "subAdmins", value: string, setValue: (v: string) => void, id: string) => (
    canEdit && (
      <div className="flex gap-2">
        <input
          id={id}
          type="email"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); add(key, value, () => setValue("")); } }}
          placeholder={isEn ? "Enter account email..." : "Nhập email tài khoản..."}
          className="flex-1 px-3.5 py-2 text-sm bg-slate-50 dark:bg-slate-850 border border-slate-200 dark:border-slate-750 rounded-xl focus:outline-none focus:ring-2 focus:ring-rose-500/20 font-bold dark:text-white"
        />
        <button
          type="button"
          disabled={busy || !value.trim()}
          onClick={() => add(key, value, () => setValue(""))}
          className="px-3.5 py-2 text-xs font-black text-white bg-rose-600 hover:bg-rose-700 disabled:opacity-50 rounded-xl flex items-center gap-1 cursor-pointer border-none"
        >
          <UserPlus className="w-4 h-4" />
          {isEn ? "Add" : "Thêm"}
        </button>
      </div>
    )
  );

  return (
    <div className="space-y-3 p-4 rounded-2xl border border-slate-200 dark:border-slate-750 bg-white/60 dark:bg-slate-900/40">
      <label className="block text-xs font-black text-slate-700 dark:text-slate-300 uppercase tracking-wider flex items-center gap-1">
        <ShieldCheck className="w-3.5 h-3.5 text-slate-400" />
        {isEn ? "Cup Staff" : "Nhân Sự Cúp"}
      </label>

      <div className="space-y-2">
        <div className="text-[11px] font-black text-slate-500 uppercase">
          {isEn ? "Referees (record match results)" : "Trọng tài (ghi nhận kết quả trận)"}
        </div>
        {renderList("referees", referees, isEn ? "No referees yet" : "Chưa có trọng tài")}
        {renderAdd("referees", refInput, setRefInput, "versus-referee-email-input")}
      </div>

      <div className="space-y-2">
        <div className="text-[11px] font-black text-slate-500 uppercase">
          {isEn ? "Sub Admins (full control)" : "Sub Admin (toàn quyền điều hành)"}
        </div>
        {renderList("subAdmins", subAdmins, isEn ? "No sub admins yet" : "Chưa có Sub Admin")}
        {renderAdd("subAdmins", subInput, setSubInput, "versus-subadmin-email-input")}
      </div>

      {error && <p className="text-[11px] font-bold text-rose-600">{error}</p>}
    </div>
  );
}
