import { AlertCircle, Award, Calendar, Camera, Check, ChevronDown, ChevronLeft, Edit3, Image as ImageIcon, ListFilter, Lock, Play, Plus, PlusCircle, RefreshCw, Search, Star, Sword, Trash2, Trophy, Upload, UserCheck, UserPlus, Users, X } from "lucide-react";
import { createPortal } from "react-dom";
import { PRESET_COUNTRIES } from "../utils/countries";
import { compressImage } from "../utils/imageCompress";
import { AVATAR_MALE, PRESET_AVATARS } from "../utils/avatars";
import { VIETNAM_PROVINCES } from "../utils/provinces";
import { findLinkedEmailAndAvatarForAthlete } from "../lib/firebaseService";
import type { Athlete, Club } from "./VersusTournamentHub";
import { getCountryEmoji } from "../utils/countries";

/** Tạo giải đối kháng mới */
export function VsCreateCupPanel(props: Record<string, any>) {
  const { actionLoading, athleteSearchQuery, athletes, athletesPerGroup, cupAthletes, filteredAthletesForSelection, groupFinalOption, groupShotsCount, groupStageFormat, handleCreateTournament, isAdmin, isCompressingBanner, isCompressingLogo, knockoutFormat, knockoutShotsCount, language, matches, newAvatarUrl, newBannerUrl, newEndDate, newLocation, newNumGroups, newQualifiers, newRules, newStartDate, newTournName, semiDrawOption, setAthleteSearchQuery, setAthletesPerGroup, setCupAthletes, setGroupFinalOption, setGroupShotsCount, setGroupStageFormat, setIsAddManualModalOpen, setIsAddSystemAthleteModalOpen, setIsCompressingBanner, setIsCompressingLogo, setIsCreatingNewCup, setKnockoutFormat, setKnockoutShotsCount, setManualFormAvatarUrl, setManualFormCategory, setManualFormCountry, setManualFormCountryCode, setManualFormDob, setManualFormDuplicateSysMatch, setManualFormEmail, setManualFormGender, setManualFormHometown, setManualFormId, setManualFormIdCard, setManualFormIsPrimary, setManualFormName, setManualFormProvince, setManualFormStatus, setManualFormTeam, setManualFormValidationErr, setNewAvatarUrl, setNewBannerUrl, setNewEndDate, setNewLocation, setNewNumGroups, setNewQualifiers, setNewRules, setNewStartDate, setNewTournName, setSemiDrawOption } = props;
  return (
    <>
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 shadow-sm">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-6 border-b border-slate-100 dark:border-slate-850 pb-4 gap-4">
          <div>
            <h2 className="text-lg font-black text-slate-900 dark:text-white flex items-center gap-2 uppercase tracking-tight">
              <Plus className="w-5 h-5 text-blue-600 animate-pulse shrink-0" />
              {language === "en" ? "Setup New Match Play Cup" : "Cấu Hình & Tạo Giải Đấu Cúp Mới 🏆"}
            </h2>
            <p className="text-xs text-slate-400 mt-1">{language === "en" ? "Distribute groups randomly and prepare knockout branches" : "Bốc thăm ngẫu nhiên danh sách vận động viên vào các bảng đấu."}</p>
          </div>
          <button
            type="button"
            onClick={() => setIsCreatingNewCup(false)}
            className="px-4 py-2 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 text-xs font-black rounded-xl border-none cursor-pointer transition-all flex items-center gap-1 shrink-0"
          >
            <ChevronLeft className="w-4 h-4" />
            {language === "en" ? "Back to Lobby" : "Quay lại Sảnh"}
          </button>
        </div>

        {!isAdmin ? (
          <div className="p-8 text-center text-slate-400 text-xs">
            <Lock className="w-10 h-10 mx-auto text-slate-300 mb-2" />
            {language === "en" 
              ? "Only administrators or tournament directors can create Cup Tournaments." 
              : "Chỉ Ban tổ chức hoặc Admin mới có quyền thiết lập và tạo giải đấu Cúp."}
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Form Config */}
            <div className="lg:col-span-1 flex flex-col gap-5 border-r border-slate-100 dark:border-slate-800/80 pr-0 lg:pr-6">
              <div>
                <label className="block text-xs font-black text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-2">
                  {language === "en" ? "Cup Tournament Name" : "Tên Giải Đấu Cúp"}
                </label>
                <input
                  type="text"
                  value={newTournName}
                  onChange={(e) => setNewTournName(e.target.value)}
                  placeholder="e.g. Cúp Champions League VSC"
                  className="w-full px-3.5 py-2.5 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-rose-500/20 font-bold dark:text-white"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-[10px] font-black text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-2">
                    {language === "en" ? "Num Groups" : "Số Bảng"}
                  </label>
                  <div className="relative">
                    <select
                      value={newNumGroups}
                      onChange={(e) => {
                        const num = parseInt(e.target.value);
                        setNewNumGroups(num);
                      }}
                      className="w-full px-3 py-2 text-xs font-bold text-slate-800 dark:text-slate-200 bg-slate-50 dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 appearance-none focus:outline-none"
                    >
                      {[2, 3, 4, 6, 8, 10, 12, 16, 20, 24, 32].map((num) => (
                        <option key={num} value={num}>{num} {language === "en" ? "Groups" : "Bảng"}</option>
                      ))}
                    </select>
                    <ChevronDown className="absolute right-2.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
                  </div>
                </div>

                <div>
                  <label className="block text-[10px] font-black text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-2">
                    {language === "en" ? "Qualifiers / Group" : "Đi Tiếp/Bảng"}
                  </label>
                  <div className="relative">
                    <select
                      value={newQualifiers}
                      onChange={(e) => setNewQualifiers(parseInt(e.target.value))}
                      className="w-full px-3 py-2 text-xs font-bold text-slate-800 dark:text-slate-200 bg-slate-50 dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 appearance-none focus:outline-none"
                    >
                      {[1, 2, 3, 4, 8].map((num) => (
                        <option key={num} value={num}>{num} {language === "en" ? "Athletes" : "VĐV"}</option>
                      ))}
                    </select>
                    <ChevronDown className="absolute right-2.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
                  </div>
                </div>

                <div>
                  <label className="block text-[10px] font-black text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-2" title="Estimated athletes per group">
                    {language === "en" ? "Size / Group" : "Số VĐV / Bảng"}
                  </label>
                  <div className="relative">
                    <select
                      value={athletesPerGroup}
                      onChange={(e) => setAthletesPerGroup(parseInt(e.target.value))}
                      className="w-full px-3 py-2 text-xs font-bold text-slate-800 dark:text-slate-200 bg-slate-50 dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 appearance-none focus:outline-none"
                    >
                      {[2, 3, 4, 5, 6, 8, 10, 12, 16, 20].map((num) => (
                        <option key={num} value={num}>{num} {language === "en" ? "Athletes" : "VĐV"}</option>
                      ))}
                    </select>
                    <ChevronDown className="absolute right-2.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-xs font-black text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-2">
                  {language === "en" ? "Group Format" : "Thể thức Vòng Bảng"}
                </label>
                <div className="grid grid-cols-3 gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setGroupStageFormat("round_robin");
                    }}
                    className={`px-3 py-2.5 text-[10px] font-black rounded-xl border transition-all cursor-pointer ${
                      groupStageFormat === "round_robin"
                        ? "bg-rose-50 dark:bg-rose-950/20 border-rose-350 text-rose-600"
                        : "bg-slate-50 dark:bg-slate-850 border-slate-200 text-slate-600 hover:bg-slate-100"
                    }`}
                  >
                    {language === "en" ? "Round Robin" : "Đấu Vòng Tròn"}
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setGroupStageFormat("mini_pk");
                    }}
                    className={`px-3 py-2.5 text-[10px] font-black rounded-xl border transition-all cursor-pointer ${
                      groupStageFormat === "mini_pk"
                        ? "bg-rose-50 dark:bg-rose-950/20 border-rose-350 text-rose-600"
                        : "bg-slate-50 dark:bg-slate-850 border-slate-200 text-slate-600 hover:bg-slate-100"
                    }`}
                  >
                    {language === "en" ? "Mini PK" : "Đấu Mini PK"}
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setGroupStageFormat("score_shootout");
                    }}
                    className={`px-3 py-2.5 text-[10px] font-black rounded-xl border transition-all cursor-pointer ${
                      groupStageFormat === "score_shootout"
                        ? "bg-rose-50 dark:bg-rose-950/20 border-rose-350 text-rose-600"
                        : "bg-slate-50 dark:bg-slate-850 border-slate-200 text-slate-600 hover:bg-slate-100"
                    }`}
                  >
                    {language === "en" ? "Score shootout" : "Bắn điểm bảng"}
                  </button>
                </div>
              </div>

              {/* Option for Group Final matching (Chung Kết Bảng) */}
              {groupStageFormat === "mini_pk" && (
                <div className="bg-amber-50/40 dark:bg-slate-850 p-3.5 rounded-2xl border border-amber-100 dark:border-slate-800 animate-fadeIn">
                  <label className="block text-[10px] font-black text-amber-800 dark:text-amber-400 uppercase tracking-wider mb-2">
                    {language === "en" ? "Group Standing Tiebreaker Option" : "Quy cách xếp hạng đấu Mini PK"}
                  </label>
                  <div className="flex flex-col gap-2">
                    <label className="flex items-start gap-2.5 cursor-pointer text-xs font-bold text-slate-700 dark:text-slate-300">
                      <input
                        type="radio"
                        name="groupFinalOption"
                        value="play_final"
                        checked={groupFinalOption === "play_final"}
                        onChange={() => setGroupFinalOption("play_final")}
                        className="mt-0.5 accent-rose-600"
                      />
                      <div>
                        <span>{language === "en" ? "Play Group Finals match" : "Phải Đấu Chung Kết Bảng"}</span>
                        <span className="block text-[10px] font-semibold text-slate-400 dark:text-slate-500 mt-0.5 leading-tight">
                          {language === "en" ? "The top 2 athletes play a final match to determine 1st vs 2nd." : "Tạo thêm một trận chung kết nhỏ giữa Nhất & Nhì bảng để phân biệt vị trí."}
                        </span>
                      </div>
                    </label>

                    <label className="flex items-start gap-2.5 cursor-pointer text-xs font-bold text-slate-700 dark:text-slate-300 mt-2">
                      <input
                        type="radio"
                        name="groupFinalOption"
                        value="by_score"
                        checked={groupFinalOption === "by_score"}
                        onChange={() => setGroupFinalOption("by_score")}
                        className="mt-0.5 accent-rose-600"
                      />
                      <div>
                        <span>{language === "en" ? "Sort strictly by score difference" : "Chỉ xét Điểm thắng lớn nhỏ"}</span>
                        <span className="block text-[10px] font-semibold text-slate-400 dark:text-slate-500 mt-0.5 leading-tight">
                          {language === "en" ? "Ranks determined directly by total mini PK scores, no final match needed." : "Xếp Rank Nhất/Nhì trực tiếp bằng điểm tổng hoặc hiệu số Mini PK tại bảng."}
                        </span>
                      </div>
                    </label>
                  </div>
                </div>
              )}

              <div className="grid grid-cols-2 gap-3.5 bg-slate-50 dark:bg-slate-950 p-3.5 rounded-2xl border border-slate-150 dark:border-slate-850">
                <div>
                  <div className="flex justify-between items-center mb-1">
                    <label className="text-[9px] font-black text-slate-550 uppercase">{language === "en" ? "Group Stage: Shots" : "Vòng Bảng: Số phát bắn"}</label>
                    <span className="text-[10px] font-mono font-black text-rose-600">{groupShotsCount} viên</span>
                  </div>
                  <input
                    type="range"
                    min="5"
                    max="30"
                    step="5"
                    value={groupShotsCount}
                    onChange={(e) => setGroupShotsCount(parseInt(e.target.value))}
                    className="w-full accent-rose-600 cursor-pointer h-1 bg-gray-200 dark:bg-slate-850"
                  />
                  <span className="block text-[8px] font-semibold text-slate-400 dark:text-slate-500 mt-1 leading-normal">
                    {language === "en" ? "Shots fired per player in group matches." : "Tổng số viên đạn bắn tích điểm mỗi trận vòng bảng."}
                  </span>
                </div>

                <div>
                  <div className="flex justify-between items-center mb-1">
                    <label className="text-[9px] font-black text-slate-550 uppercase">{language === "en" ? "Knockout: Shots" : "Knockout: Số phát bắn"}</label>
                    <span className="text-[10px] font-mono font-black text-indigo-600">{knockoutShotsCount} viên</span>
                  </div>
                  <input
                    type="range"
                    min="5"
                    max="30"
                    step="5"
                    value={knockoutShotsCount}
                    onChange={(e) => setKnockoutShotsCount(parseInt(e.target.value))}
                    className="w-full accent-indigo-600 cursor-pointer h-1 bg-gray-200 dark:bg-slate-850"
                  />
                  <span className="block text-[8px] font-semibold text-slate-400 dark:text-slate-500 mt-1 leading-normal">
                    {language === "en" ? "Shots fired per player in knockout matches." : "Tổng số viên đạn bắn tích điểm mỗi trận knockout."}
                  </span>
                </div>
              </div>

              <div>
                <label className="block text-xs font-black text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-2">
                  {language === "en" ? "Knockout Rules Format" : "Cơ Chế Phân Định Thắng Thua Knockout"}
                </label>
                <div className="grid grid-cols-3 gap-2">
                  <button
                    type="button"
                    onClick={() => setKnockoutFormat("shots")}
                    className={`px-3 py-2.5 text-[10px] font-black rounded-xl border transition-all cursor-pointer ${
                      knockoutFormat === "shots"
                        ? "bg-indigo-50 dark:bg-indigo-950/20 border-indigo-350 text-indigo-600"
                        : "bg-slate-50 dark:bg-slate-850 border-slate-200 text-slate-600 hover:bg-slate-100"
                    }`}
                  >
                    {language === "en" ? "Shots Diff" : "So tổng điểm lượt"}
                  </button>

                  <button
                    type="button"
                    onClick={() => setKnockoutFormat("points")}
                    className={`px-3 py-2.5 text-[10px] font-black rounded-xl border transition-all cursor-pointer ${
                      knockoutFormat === "points"
                        ? "bg-indigo-50 dark:bg-indigo-950/20 border-indigo-350 text-indigo-600"
                        : "bg-slate-50 dark:bg-slate-850 border-slate-200 text-slate-600 hover:bg-slate-100"
                    }`}
                  >
                    {language === "en" ? "Match points" : "Đấu Hiệp (Set)"}
                  </button>

                  <button
                    type="button"
                    onClick={() => setKnockoutFormat("sudden_death")}
                    className={`px-3 py-2.5 text-[10px] font-black rounded-xl border transition-all cursor-pointer ${
                      knockoutFormat === "sudden_death"
                        ? "bg-indigo-50 dark:bg-indigo-950/20 border-indigo-350 text-indigo-600"
                        : "bg-slate-50 dark:bg-slate-850 border-slate-200 text-slate-600 hover:bg-slate-100"
                    }`}
                  >
                    {language === "en" ? "Sudden death" : "Nhanh Chậm (Sudden)"}
                  </button>
                </div>
              </div>

              {/* Option for Semi Draw redraw */}
              <div className="bg-slate-50 dark:bg-slate-950 p-3.5 rounded-2xl border border-slate-150 dark:border-slate-850">
                <label className="block text-[10px] font-black text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-2">
                  {language === "en" ? "Semi-finals Bracket Draw Rules" : "Cấu hình ghép cặp Vòng Bán Kết"}
                </label>
                <div className="flex flex-col gap-2">
                  <label className="flex items-center gap-2 cursor-pointer text-xs font-bold text-slate-700 dark:text-slate-300">
                    <input
                      type="radio"
                      name="semiDrawOption"
                      value="fixed"
                      checked={semiDrawOption === "fixed"}
                      onChange={() => setSemiDrawOption("fixed")}
                      className="accent-rose-600"
                    />
                    <span>{language === "en" ? "Fixed bracket path (Winners meet)" : "Mặc định (Nhất cùng nhánh gặp nhau)"}</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer text-xs font-bold text-slate-700 dark:text-slate-300 mt-1">
                    <input
                      type="radio"
                      name="semiDrawOption"
                      value="redraw"
                      checked={semiDrawOption === "redraw"}
                      onChange={() => setSemiDrawOption("redraw")}
                      className="accent-rose-600"
                    />
                    <span>{language === "en" ? "Redraw MINI PK at Semi-finals" : "Bốc thăm MINI PK lại ngay tại Bán Kết ⚔️"}</span>
                  </label>
                </div>
              </div>

              {/* Date Picker Row */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-[10px] font-black text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-2">
                    {language === "en" ? "Start Date" : "Ngày Thi Đấu"}
                  </label>
                  <input
                    type="date"
                    value={newStartDate}
                    onChange={(e) => setNewStartDate(e.target.value)}
                    className="w-full px-3 py-2 text-xs font-bold text-slate-800 dark:text-slate-200 bg-slate-50 dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-black text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-2">
                    {language === "en" ? "End Date" : "Ngày Kết Thúc"}
                  </label>
                  <input
                    type="date"
                    value={newEndDate}
                    onChange={(e) => setNewEndDate(e.target.value)}
                    className="w-full px-3 py-2 text-xs font-bold text-slate-800 dark:text-slate-200 bg-slate-50 dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 focus:outline-none"
                  />
                </div>
              </div>

              {/* Location */}
              <div>
                <label className="block text-[10px] font-black text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-2">
                  {language === "en" ? "Tournament Location" : "Địa Điểm Thi Đấu"}
                </label>
                <input
                  type="text"
                  value={newLocation}
                  onChange={(e) => setNewLocation(e.target.value)}
                  placeholder={language === "en" ? "e.g. Sân bắn VSC Đà Nẵng" : "Ví dụ: Sân bắn VSC Đà Nẵng"}
                  className="w-full px-3.5 py-2.5 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-rose-500/20 font-bold dark:text-white"
                />
              </div>

              {/* Description / Rules */}
              <div>
                <label className="block text-[10px] font-black text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-2">
                  {language === "en" ? "Description & Rules" : "Diễn giải / Luật bắn"}
                </label>
                <textarea
                  value={newRules}
                  onChange={(e) => setNewRules(e.target.value)}
                  rows={3}
                  placeholder={language === "en" ? "Enter special rules..." : "Nhập luật bắn, thể thức, hoặc lưu ý..."}
                  className="w-full px-3.5 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-rose-500/20 font-bold dark:text-white leading-relaxed"
                />
              </div>

              {/* Image uploads */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 border border-rose-50/10 dark:border-slate-800/80 p-3.5 rounded-2xl bg-rose-50/5 dark:bg-slate-950/10">
                {/* Logo upload */}
                <div>
                  <label className="block text-[9px] font-black text-slate-700 dark:text-slate-300 uppercase tracking-widest mb-1.5">
                    {language === "en" ? "Cup Logo / Avatar" : "Logo / Avatar Giải Đấu"}
                  </label>
                  <div className="flex items-center gap-2">
                    <div className="relative w-12 h-12 rounded-xl border border-dashed border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-900 flex items-center justify-center overflow-hidden shrink-0 shadow-inner">
                      {newAvatarUrl ? (
                        <img src={newAvatarUrl} alt="Cup Avatar" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                      ) : (
                        <Trophy className="w-5 h-5 text-slate-400" />
                      )}
                    </div>
                    <div className="flex flex-col gap-1">
                      <label className="cursor-pointer inline-flex items-center justify-center text-[10px] text-white hover:bg-rose-700 font-bold bg-rose-600 px-2.5 py-1.5 rounded-lg transition-all shadow-sm">
                        <span>{isCompressingLogo ? "..." : (language === "en" ? "Upload" : "Tải Lên")}</span>
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          disabled={isCompressingLogo}
                          onChange={(e) => {
                            const file = e.target.files?.[0];
                            if (file) {
                              setIsCompressingLogo(true);
                              const reader = new FileReader();
                              reader.onloadend = () => {
                                if (typeof reader.result === "string") {
                                  compressImage(reader.result, 180, 180).then((compressed) => {
                                    setNewAvatarUrl(compressed);
                                    setIsCompressingLogo(false);
                                  }).catch(() => setIsCompressingLogo(false));
                                } else {
                                  setIsCompressingLogo(false);
                                }
                              };
                              reader.readAsDataURL(file);
                            }
                          }}
                        />
                      </label>
                      {newAvatarUrl && (
                        <button
                          type="button"
                          onClick={() => setNewAvatarUrl("")}
                          className="text-[9px] text-red-600 hover:text-red-700 font-bold border-none bg-transparent cursor-pointer text-left pl-0.5"
                        >
                          {language === "en" ? "Remove" : "Xóa bỏ"}
                        </button>
                      )}
                    </div>
                  </div>
                </div>

                {/* Banner upload */}
                <div>
                  <label className="block text-[9px] font-black text-slate-700 dark:text-slate-300 uppercase tracking-widest mb-1.5">
                    {language === "en" ? "Cup Banner" : "Banner Giải Đấu"}
                  </label>
                  <div className="flex items-center gap-2">
                    <div className="relative w-16 h-12 rounded-xl border border-dashed border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-900 flex items-center justify-center overflow-hidden shrink-0 shadow-inner">
                      {newBannerUrl ? (
                        <img src={newBannerUrl} alt="Cup Banner" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                      ) : (
                        <ImageIcon className="w-5 h-5 text-slate-400" />
                      )}
                    </div>
                    <div className="flex flex-col gap-1">
                      <label className="cursor-pointer inline-flex items-center justify-center text-[10px] text-white hover:bg-rose-700 font-bold bg-rose-600 px-2.5 py-1.5 rounded-lg transition-all shadow-sm">
                        <span>{isCompressingBanner ? "..." : (language === "en" ? "Upload" : "Tải Lên")}</span>
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          disabled={isCompressingBanner}
                          onChange={(e) => {
                            const file = e.target.files?.[0];
                            if (file) {
                              setIsCompressingBanner(true);
                              const reader = new FileReader();
                              reader.onloadend = () => {
                                if (typeof reader.result === "string") {
                                  compressImage(reader.result, 1000, 400).then((compressed) => {
                                    setNewBannerUrl(compressed);
                                    setIsCompressingBanner(false);
                                  }).catch(() => setIsCompressingBanner(false));
                                } else {
                                  setIsCompressingBanner(false);
                                }
                              };
                              reader.readAsDataURL(file);
                            }
                          }}
                        />
                      </label>
                      {newBannerUrl && (
                        <button
                          type="button"
                          onClick={() => setNewBannerUrl("")}
                          className="text-[9px] text-red-600 hover:text-red-700 font-bold border-none bg-transparent cursor-pointer text-left pl-0.5"
                        >
                          {language === "en" ? "Remove" : "Xóa bỏ"}
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              <div className="pt-2">
                <button
                  type="button"
                  onClick={handleCreateTournament}
                  disabled={actionLoading}
                  className="w-full py-3 text-xs font-black text-white bg-rose-600 hover:bg-rose-700 rounded-xl cursor-pointer border-none shadow-md hover:shadow-lg transition-all flex items-center justify-center gap-2 uppercase tracking-widest disabled:opacity-50"
                >
                  {actionLoading ? (
                    <>
                      <div className="w-4 h-4 border-2 border-white/20 border-t-white rounded-full animate-spin"></div>
                      <span>{language === "en" ? "Creating..." : "Đang thiết lập..."}</span>
                    </>
                  ) : (
                    <>
                      <Trophy className="w-4 h-4" />
                      <span>{language === "en" ? "Start Draw & Build Roster" : "Bắt Đầu Bốc Thăm & Tạo Nhánh"}</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            {/* Cup Roster Management */}
            <div className="lg:col-span-2 flex flex-col gap-4">
              <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
                <div>
                  <h3 className="text-sm font-black text-slate-900 dark:text-white uppercase tracking-wider flex items-center gap-1.5">
                    <Users className="w-5 h-5 text-indigo-600" />
                    <span>Danh Sách VĐV Tham Gia Cúp ({cupAthletes.length})</span>
                  </h3>
                  <p className="text-[10px] text-slate-400 mt-0.5">{language === "en" ? "Add shooter profiles manually or fetch directly from the VSC system database" : "Các tuyển thủ sẽ tự động bốc thăm phân chia đều vào các bảng đấu."}</p>
                </div>

                <div className="flex gap-2 w-full sm:w-auto">
                  <button
                    type="button"
                    onClick={() => setIsAddSystemAthleteModalOpen(true)}
                    className="flex-1 sm:flex-none px-3 py-2 text-xs font-black text-indigo-600 bg-indigo-50 hover:bg-indigo-100 dark:bg-indigo-950/30 dark:hover:bg-indigo-900/40 rounded-xl cursor-pointer border-none transition-colors flex items-center justify-center gap-1"
                  >
                    <UserPlus className="w-4 h-4" />
                    <span>VĐV Hệ Thống</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setManualFormId("");
                      setManualFormName("");
                      setManualFormTeam("");
                      setManualFormGender("Nam");
                      setManualFormEmail("");
                      setManualFormIdCard("");
                      setManualFormDob("");
                      setManualFormHometown("");
                      setManualFormProvince("");
                      setManualFormCountry("Việt Nam");
                      setManualFormCountryCode("VN");
                      setManualFormCategory("Nghiệp dư");
                      setManualFormStatus("Thi đấu");
                      setManualFormIsPrimary(false);
                      setManualFormAvatarUrl("");
                      setManualFormValidationErr("");
                      setManualFormDuplicateSysMatch(null);
                      setIsAddManualModalOpen(true);
                    }}
                    className="flex-1 sm:flex-none px-3 py-2 text-xs font-black text-rose-600 bg-rose-50 hover:bg-rose-100 dark:bg-rose-950/20 dark:hover:bg-rose-900/30 rounded-xl cursor-pointer border-none transition-colors flex items-center justify-center gap-1"
                  >
                    <Plus className="w-4 h-4" />
                    <span>Tạo Mới VĐV</span>
                  </button>
                </div>
              </div>

              <div className="relative">
                <input
                  type="text"
                  value={athleteSearchQuery}
                  onChange={(e) => setAthleteSearchQuery(e.target.value)}
                  placeholder={language === "en" ? "Search added athletes by name, club..." : "Tìm nhanh tuyển thủ trong danh sách..."}
                  className="w-full pl-9 pr-4 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none"
                />
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              </div>

              <div className="bg-slate-50 dark:bg-slate-950/40 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden shadow-inner max-h-[360px] overflow-y-auto">
                <table className="w-full border-collapse">
                  <thead>
                    <tr className="bg-slate-100/80 dark:bg-slate-900/60 border-b border-slate-200 dark:border-slate-800 text-[10px] font-black text-slate-500 uppercase tracking-widest text-center">
                      <th className="py-2.5 px-4 w-12">#</th>
                      <th className="py-2.5 px-2 text-left">Tuyển Thủ</th>
                      <th className="py-2.5 px-2 text-left">Đội Nhóm (Club)</th>
                      <th className="py-2.5 px-2 w-16">Giới</th>
                      <th className="py-2.5 px-4 w-16">Xóa</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {filteredAthletesForSelection.map((ath, idx) => (
                      <tr key={ath.id} className="text-xs hover:bg-slate-50/50 dark:hover:bg-slate-800/10 transition-colors">
                        <td className="py-2 px-4 text-center font-bold font-mono text-slate-400">{idx + 1}</td>
                        <td className="py-2 px-2 font-black text-slate-800 dark:text-slate-200">{ath.name}</td>
                        <td className="py-2 px-2 font-extrabold text-slate-500">{ath.team}</td>
                        <td className="py-2 px-2 text-center">
                          <span className={`px-2 py-0.5 rounded-full text-[9px] font-black uppercase ${
                            ath.gender === "female" ? "bg-rose-50 text-rose-500" : "bg-blue-50 text-blue-500"
                          }`}>
                            {ath.gender === "female" ? (language === "en" ? "F" : "Nữ") : (language === "en" ? "M" : "Nam")}
                          </span>
                        </td>
                        <td className="py-2 px-4 text-center">
                          <button
                            type="button"
                            onClick={() => {
                              setCupAthletes(prev => prev.filter(a => a.id !== ath.id));
                            }}
                            className="p-1 text-slate-400 hover:text-rose-600 bg-transparent rounded-lg border-none cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      </tr>
                    ))}

                    {filteredAthletesForSelection.length === 0 && (
                      <tr>
                        <td colSpan={5} className="py-12 text-center text-slate-400 font-bold">
                          {language === "en" ? "No athletes added to the Cup roster yet." : "Chưa có tuyển thủ nào tham gia Cúp."}
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}
      </div>
    </>
  );
}

/** Danh sách giải đối kháng */
export function VsCupList(props: Record<string, any>) {
  const { isAdmin, language, onSelectTournament, setCupAthletes, setIsCreatingNewCup, setNewTournName, setSelectedTournament, tournaments, triggerDeleteTournamentConfirm } = props;
  return (
    <>
      <div className="space-y-6">
        {/* Header with Create Button */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 shadow-sm flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div>
            <h1 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white flex items-center gap-2 uppercase tracking-tight">
              <Trophy className="w-7 h-7 text-rose-500 animate-pulse shrink-0" />
              {language === "en" ? "Match Play Cup Lobby" : "SẢNH ĐỐI KHÁNG / CUP MATCH PLAY 🏆"}
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 font-semibold leading-relaxed">
              {language === "en" 
                ? "View and manage all active cup tournaments and versus brackets." 
                : "Danh sách tổng hợp các giải đấu cúp đối kháng chuyên nghiệp. Bốc thăm chia bảng & đấu loại trực tiếp."}
            </p>
          </div>

          {isAdmin && (
            <button
              type="button"
              onClick={() => {
                setIsCreatingNewCup(true);
                setCupAthletes([]);
                setNewTournName(language === "en" ? "Match Play Cup " + (tournaments.length + 1) : "Cúp Đối Kháng " + (tournaments.length + 1));
              }}
              className="px-5 py-3 text-xs font-black text-white bg-rose-600 hover:bg-rose-700 active:scale-95 shadow-md hover:shadow-lg rounded-xl flex items-center gap-2 cursor-pointer border-none transition-all"
            >
              <Plus className="w-4 h-4" />
              {language === "en" ? "Create New Cup" : "THIẾT LẬP & TẠO CÚP MỚI ➕"}
            </button>
          )}
        </div>

        {tournaments.length === 0 ? (
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-12 text-center shadow-sm">
            <Trophy className="w-16 h-16 text-slate-350 mx-auto mb-4 animate-bounce" />
            <h3 className="text-base font-black text-slate-850 dark:text-white uppercase tracking-tight">
              {language === "en" ? "No Cup Tournaments Yet" : "Chưa có giải đấu cúp đối kháng nào"}
            </h3>
            <p className="text-xs text-slate-450 dark:text-slate-500 max-w-md mx-auto mt-2 leading-relaxed font-bold">
              {language === "en"
                ? "Create a cup tournament to shuffle groups, record match results, and view the automated bracket tree."
                : "Hãy tạo một giải đấu đối kháng mới để bắt đầu bốc thăm chia bảng, nhập điểm số, và tự động tạo nhánh đấu loại trực tiếp."}
            </p>
            {isAdmin && (
              <button
                type="button"
                onClick={() => {
                  setIsCreatingNewCup(true);
                  setCupAthletes([]);
                  setNewTournName(language === "en" ? "Match Play Cup 1" : "Cúp Đối Kháng 1");
                }}
                className="mt-6 px-5 py-2.5 text-xs font-black text-white bg-blue-600 hover:bg-blue-700 rounded-xl cursor-pointer border-none shadow-md transition-colors"
              >
                {language === "en" ? "Setup First Cup" : "Tạo Giải Đấu Đầu Tiên"}
              </button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {tournaments.map((t) => {
              const numAthletes = t.athletes?.length || 0;
              const statusLabel = t.status === "completed" 
                ? (language === "en" ? "Finished" : "Đã hoàn thành") 
                : t.status === "knockout" 
                  ? (language === "en" ? "Knockout Stage" : "Đấu loại trực tiếp")
                  : (language === "en" ? "Round Robin" : "Đang đấu vòng bảng");

              const statusBg = t.status === "completed" 
                ? "bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300"
                : t.status === "knockout"
                  ? "bg-violet-50 dark:bg-violet-950/40 text-violet-600 dark:text-violet-400 border border-violet-150 dark:border-violet-900/30"
                  : "bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 border border-emerald-150 dark:border-emerald-900/30";

              return (
                <div 
                  key={t.id} 
                  className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800/80 hover:border-rose-350 dark:hover:border-rose-900/40 rounded-3xl p-6 shadow-sm hover:shadow-md transition-all flex flex-col justify-between group relative overflow-hidden"
                >
                  <Trophy className="absolute -right-4 -bottom-4 w-24 h-24 text-slate-100 dark:text-slate-950 opacity-40 dark:opacity-10 pointer-events-none group-hover:scale-110 transition-transform" />

                  <div>
                    <div className="flex justify-between items-start gap-2 mb-3.5">
                      <span className={`text-[10px] font-black px-2.5 py-1 rounded-full uppercase tracking-wider ${statusBg}`}>
                        {statusLabel}
                      </span>
                      <span className="text-[10px] font-mono font-bold text-slate-400 dark:text-slate-500">
                        ID: {t.id.replace("tour-versus-", "V-")}
                      </span>
                    </div>

                    <h3 className="text-base font-black text-slate-900 dark:text-white mb-2 leading-snug group-hover:text-rose-600 dark:group-hover:text-rose-400 transition-colors uppercase">
                      {t.name}
                    </h3>

                    <div className="space-y-1.5 my-4 border-t border-slate-100 dark:border-slate-850 pt-3 text-[11px] font-bold text-slate-500 dark:text-slate-400">
                      <div className="flex justify-between">
                        <span>{language === "en" ? "Groups:" : "Số lượng bảng:"}</span>
                        <span className="text-slate-800 dark:text-slate-200 font-extrabold">{t.numGroups || 4} bảng</span>
                      </div>
                      <div className="flex justify-between">
                        <span>{language === "en" ? "Qualifiers / Group:" : "Số VĐV đi tiếp/Bảng:"}</span>
                        <span className="text-slate-800 dark:text-slate-200 font-extrabold">{t.qualifiersPerGroup || 2} VĐV</span>
                      </div>
                      <div className="flex justify-between">
                        <span>{language === "en" ? "Athletes Roster:" : "Tổng số VĐV tham gia:"}</span>
                        <span className="text-rose-600 dark:text-rose-400 font-black">{numAthletes} tuyển thủ</span>
                      </div>
                      {t.groupStageFormat && (
                        <div className="flex justify-between">
                          <span>{language === "en" ? "Group Format:" : "Thể thức vòng bảng:"}</span>
                          <span className="text-blue-600 dark:text-blue-400 font-extrabold">
                            {t.groupStageFormat === "round_robin" ? "Vòng tròn tính điểm" : t.groupStageFormat === "mini_pk" ? "Đấu Mini PK" : "Bắn tính điểm đấu loại"}
                          </span>
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="flex gap-2.5 mt-2 border-t border-slate-100 dark:border-slate-850 pt-4 z-10">
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedTournament(t);
                        if (onSelectTournament) {
                          onSelectTournament(t.id, t);
                        }
                      }}
                      className="flex-1 px-4 py-2.5 text-xs font-black text-white bg-blue-600 hover:bg-blue-700 rounded-xl cursor-pointer shadow-sm hover:shadow transition-colors text-center border-none uppercase tracking-wider"
                    >
                      {language === "en" ? "Enter Cup" : "Vào Giải 🎯"}
                    </button>

                    {isAdmin && (
                      <button
                        type="button"
                        onClick={() => triggerDeleteTournamentConfirm(t.id)}
                        className="px-3.5 py-2.5 text-xs font-black text-red-600 hover:text-white bg-red-50 hover:bg-red-650 dark:bg-red-950/20 dark:hover:bg-red-600 rounded-xl cursor-pointer border-none transition-colors"
                        title={language === "en" ? "Delete Cup" : "Xóa Cúp"}
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </>
  );
}

/** Vòng bảng */
export function VsGroupStage(props: Record<string, any>) {
  const { coordinateMode, groupStandings, handleSaveGroupScore, isAdmin, language, matches, renderAthleteAvatar, selectedGroupFilter, selectedTournament, setScoreA, setScoreB, setScoringMatch, setSelectedGroupFilter } = props;
  return (
    <>
      <div className="flex flex-col gap-6">
        {/* Grid of Standings */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {Object.entries(groupStandings).map(([groupName, rows]) => (
            <div key={groupName} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-5 shadow-sm">
              <h3 className="text-sm font-black text-slate-800 dark:text-white uppercase tracking-wider border-b border-slate-100 dark:border-slate-800/80 pb-3 flex items-center justify-between">
                <span className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-rose-500"></span>
                  {groupName}
                </span>
                <span className="text-[10px] text-gray-400 capitalize">
                  {selectedTournament.groupStageFormat === "score_shootout" ? (language === "en" ? "Direct Points" : "Điểm trực tiếp") : 
                   selectedTournament.groupStageFormat === "mini_pk" ? (language === "en" ? "Mini Bracket Progression" : "Vòng đấu loại bảng") :
                   (language === "en" ? "Standings" : "Bảng điểm")}
                </span>
              </h3>

              {/* Soccer League Standings Table */}
              <div className="overflow-x-auto mt-3">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-100 dark:border-slate-800/50 text-[10px] text-slate-400 font-black uppercase tracking-wider">
                      <th className="py-2.5 text-center w-8">#</th>
                      <th className="py-2.5">{language === "en" ? "Player" : "Đấu thủ"}</th>

                      {selectedTournament.groupStageFormat === "score_shootout" ? (
                        <>
                          <th className="py-2.5 text-center w-24">{language === "en" ? "Total Score" : "Tổng Điểm"}</th>
                          {isAdmin && coordinateMode && <th className="py-2.5 text-right pr-4 w-20">{language === "en" ? "Edit" : "Nhập"}</th>}
                        </>
                      ) : selectedTournament.groupStageFormat === "mini_pk" ? (
                        <>
                          <th className="py-2.5 text-center w-10">P</th>
                          <th className="py-2.5 text-center w-10">W</th>
                          <th className="py-2.5 text-center w-10">L</th>
                          <th className="py-2.5 text-center w-14">Hits</th>
                          <th className="py-2.5 text-center w-24 text-rose-500">{language === "en" ? "Progression" : "Vòng Đạt"}</th>
                        </>
                      ) : (
                        <>
                          <th className="py-2.5 text-center w-10">P</th>
                          <th className="py-2.5 text-center w-8">W</th>
                          <th className="py-2.5 text-center w-8">D</th>
                          <th className="py-2.5 text-center w-8">L</th>
                          <th className="py-2.5 text-center w-14">Hits</th>
                          <th className="py-2.5 text-center w-12 text-rose-500">Pts</th>
                        </>
                      )}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100/50 dark:divide-slate-800/30">
                    {(rows as any[]).map((row, idx) => {
                      const groupMatches = matches.filter(m => m.stage === "group" && m.groupName === groupName);
                      const isGroupFinished = groupMatches.length > 0 && groupMatches.every(m => m.status === "completed");
                      const isQualified = isGroupFinished && idx < selectedTournament.qualifiersPerGroup;
                      return (
                        <tr key={row.athleteId} className="text-xs">
                          <td className="py-3 text-center font-bold">
                            <span className={`w-5 h-5 rounded-full flex items-center justify-center mx-auto text-[10px] font-black ${
                              isQualified 
                                ? "bg-emerald-500 text-white" 
                                : "bg-slate-100 dark:bg-slate-800 text-slate-400"
                            }`}>
                              {idx + 1}
                            </span>
                          </td>
                          <td className="py-3 font-extrabold text-slate-800 dark:text-slate-200">
                            <div className="flex items-center gap-2">
                              {renderAthleteAvatar(row.athleteId, row.name)}
                              <div className="min-w-0">
                                <div 
                                  className="truncate max-w-[130px] cursor-pointer hover:text-rose-500 transition-colors flex items-center gap-1.5 font-black uppercase text-xs" 
                                  title={row.name}
                                  onClick={() => {
                                    if ((window as any).triggerViewAthleteProfile) {
                                      (window as any).triggerViewAthleteProfile(row.athleteId || row.name);
                                    }
                                  }}
                                >
                                  <span>{row.name}</span>
                                  <span className="text-[9px] font-mono font-bold text-slate-400 dark:text-slate-500 bg-slate-100 dark:bg-slate-800 px-1 py-0.5 rounded shrink-0">
                                    {row.athleteId.replace("CUP-", "")}
                                  </span>
                                </div>
                                <span className="text-[9px] text-gray-400 block font-normal truncate max-w-[110px]" title={row.team}>
                                  {row.team || (language === "en" ? "Free Agent" : "VĐV Tự do")}
                                </span>
                              </div>
                            </div>
                          </td>

                          {selectedTournament.groupStageFormat === "score_shootout" ? (
                            <>
                              <td className="py-3 text-center font-mono font-black text-rose-600 dark:text-rose-400 bg-rose-500/5 dark:bg-rose-500/10 text-sm">
                                {row.scoreDiff}đ
                              </td>
                              {isAdmin && (
                                <td className="py-3 text-right pr-4 font-bold">
                                  <button
                                    type="button"
                                    onClick={() => {
                                      const newScoreStr = prompt(
                                        language === "en" 
                                          ? `Enter score for ${row.name}:` 
                                          : `Nhập tổng điểm vòng bảng cho ${row.name}:`,
                                        String(row.scoreDiff)
                                      );
                                      if (newScoreStr !== null) {
                                        const newScore = parseInt(newScoreStr);
                                        if (!isNaN(newScore)) {
                                          handleSaveGroupScore(row.athleteId, newScore);
                                        }
                                      }
                                    }}
                                    className="px-2.5 py-1 text-[10px] font-black text-white bg-blue-600 hover:bg-blue-700 rounded-lg cursor-pointer border-none shadow-xs"
                                  >
                                    {language === "en" ? "Set" : "Nhập"}
                                  </button>
                                </td>
                              )}
                            </>
                          ) : selectedTournament.groupStageFormat === "mini_pk" ? (
                            <>
                              <td className="py-3 text-center font-mono font-bold text-slate-500">{row.played}</td>
                              <td className="py-3 text-center font-mono font-bold text-emerald-500">{row.won}</td>
                              <td className="py-3 text-center font-mono font-bold text-slate-400">{row.lost}</td>
                              <td className="py-3 text-center font-mono font-bold text-slate-600 dark:text-slate-400">{row.scoreDiff}đ</td>
                              <td className="py-3 text-center font-mono font-black text-rose-600 dark:text-rose-400 bg-rose-500/5 dark:bg-rose-500/10 text-[10px]">
                                {isGroupFinished ? (
                                  idx === 0 ? (language === "en" ? "🥇 1st Place" : "🥇 Nhất Bảng") :
                                  idx === 1 ? (language === "en" ? "🥈 2nd Place" : "🥈 Nhì Bảng") :
                                  idx === 2 ? (language === "en" ? "🥉 3rd Place" : "🥉 Ba Bảng") :
                                  (language === "en" ? "4th Place" : "Tư Bảng")
                                ) : row.played === 0 ? (language === "en" ? "Pending" : "Chưa Đấu") :
                                 selectedTournament.groupStageFormat === "mini_pk" ? (
                                   selectedTournament.groupFinalOption === "by_score" ? (
                                     row.won > 0 ? (language === "en" ? "Won R1" : "Thắng Vòng 1") : (language === "en" ? "Lost R1" : "Thua Vòng 1")
                                   ) : (
                                     row.pts === 1000 ? (language === "en" ? "👑 Champ" : "👑 Vô Địch Bảng") :
                                     row.pts === 500 ? (language === "en" ? "🥈 Runner-up" : "🥈 Nhì Bảng") :
                                     row.pts === 400 ? (language === "en" ? "Final" : "Vào Chung Kết") :
                                     row.pts === 200 ? (language === "en" ? "Semifinalist" : "Thua Bán Kết") :
                                     row.pts === 150 ? (language === "en" ? "Semi" : "Vào Bán Kết") :
                                     (language === "en" ? "Round 1" : "Thua Vòng 1")
                                   )
                                 ) : (
                                   language === "en" ? "Playing" : "Đang Đấu"
                                 )}
                              </td>
                            </>
                          ) : (
                            <>
                              <td className="py-3 text-center font-mono font-bold text-slate-500">{row.played}</td>
                              <td className="py-3 text-center font-mono font-bold text-emerald-500">{row.won}</td>
                              <td className="py-3 text-center font-mono font-bold text-amber-500">{row.drawn}</td>
                              <td className="py-3 text-center font-mono font-bold text-slate-400">{row.lost}</td>
                              <td className="py-3 text-center font-mono font-bold text-slate-600 dark:text-slate-400">{row.scoreDiff}đ</td>
                              <td className="py-3 text-center font-mono font-black text-rose-600 dark:text-rose-400 bg-rose-500/5 dark:bg-rose-500/10 text-sm">{row.pts}</td>
                            </>
                          )}
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          ))}
        </div>

        {/* Group Matches section */}
        {selectedTournament.groupStageFormat !== "score_shootout" && (
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-5 shadow-sm">
            <div className="flex justify-between items-center border-b border-slate-100 dark:border-slate-800 pb-3 mb-4">
              <h3 className="text-sm font-black text-slate-800 dark:text-white uppercase tracking-wider flex items-center gap-2">
                <Sword className="w-5 h-5 text-indigo-500 shrink-0" />
                {selectedTournament.groupStageFormat === "mini_pk" ? (language === "en" ? "Group Mini-Brackets History" : "Danh Sách Lượt Đấu Mini PK") : (language === "en" ? "Group Stage Match History" : "Lịch Sử Thi Đấu Vòng Bảng")}
              </h3>

              {/* Filter by Group */}
              <div className="flex items-center gap-2">
                <ListFilter className="w-4 h-4 text-slate-400" />
                <select
                  value={selectedGroupFilter}
                  onChange={(e) => setSelectedGroupFilter(e.target.value)}
                  className="text-xs font-bold text-slate-600 dark:text-slate-350 bg-slate-100 dark:bg-slate-800 p-1.5 rounded-lg border-none focus:outline-none"
                >
                  <option value="all">{language === "en" ? "All Groups" : "Tất Cả Bảng"}</option>
                  {Object.keys(selectedTournament.groups).map((gName) => (
                    <option key={gName} value={gName}>{gName}</option>
                  ))}
                </select>
              </div>
            </div>

            {/* Match Cards list */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {matches
                .filter((m) => {
                  if (m.stage !== "group") return false;
                  if (selectedGroupFilter !== "all" && m.groupName !== selectedGroupFilter) return false;
                  return true;
                })
                .map((match) => {
                  const isCompleted = match.status === "completed";
                  const pAWon = isCompleted && match.playerA.score! > match.playerB.score!;
                  const pBWon = isCompleted && match.playerB.score! > match.playerA.score!;
                  const isDrawn = isCompleted && match.playerA.score! === match.playerB.score!;

                  // Determine label if it is mini_pk bracket
                  let miniLevelLabel = "";
                  if (selectedTournament.groupStageFormat === "mini_pk") {
                    if (!match.nextMatchId) {
                      miniLevelLabel = "Chung kết bảng";
                    } else {
                      miniLevelLabel = "Vòng loại bảng";
                    }
                  }

                  return (
                    <div
                      key={match.id}
                      className={`p-4 rounded-2xl border transition-all flex flex-col justify-between ${
                        isCompleted
                          ? "border-slate-150 dark:border-slate-800/80 bg-slate-50/50 dark:bg-slate-900/40"
                          : "border-rose-500/20 bg-white dark:bg-slate-900 ring-2 ring-rose-500/5"
                      }`}
                    >
                      <div className="flex justify-between items-center mb-3">
                        <span className="text-[10px] font-black uppercase text-indigo-500 bg-indigo-50 dark:bg-indigo-950/20 px-2 py-0.5 rounded-md flex items-center gap-1.5">
                          <span>{match.groupName}</span>
                          {miniLevelLabel && <span className="w-1.5 h-1.5 bg-indigo-300 rounded-full"></span>}
                          {miniLevelLabel && <span className="normal-case text-slate-400 font-bold">{miniLevelLabel}</span>}
                        </span>
                        <span className={`text-[10px] font-extrabold ${isCompleted ? "text-gray-400" : "text-rose-500 animate-pulse"}`}>
                          {isCompleted ? (language === "en" ? "Finished" : "Xong") : (language === "en" ? "Pending" : "Chờ đấu")}
                        </span>
                      </div>

                      {/* Player rows */}
                      <div className="flex flex-col gap-2">
                        {/* Player A */}
                        <div className="flex justify-between items-center">
                          <div className="flex items-center gap-2 truncate">
                            <span className={`w-1.5 h-1.5 rounded-full ${pAWon ? "bg-emerald-500" : "bg-transparent"}`}></span>
                            {match.playerA.id ? renderAthleteAvatar(match.playerA.id, match.playerA.name) : (
                              <div className="w-7 h-7 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-[9px] font-bold text-slate-400 shrink-0 border border-slate-200 dark:border-slate-800">?</div>
                            )}
                            <div className="min-w-0">
                              <div 
                                className={`truncate text-xs font-bold flex items-center gap-1 cursor-pointer hover:text-rose-500 transition-all ${
                                  pAWon ? "text-emerald-500 font-extrabold" : "text-slate-800 dark:text-slate-200"
                                }`}
                                onClick={() => {
                                  if (match.playerA.id && (window as any).triggerViewAthleteProfile) {
                                    (window as any).triggerViewAthleteProfile(match.playerA.id);
                                  }
                                }}
                              >
                                <span>{match.playerA.name}</span>
                                {match.playerA.id && (
                                  <span className="text-[8px] font-mono text-slate-450 dark:text-slate-500 shrink-0">
                                    ({match.playerA.id.replace("CUP-", "")})
                                  </span>
                                )}
                              </div>
                              <span className="text-[9px] text-gray-400 block font-normal truncate max-w-[130px]">{match.playerA.team || (language === "en" ? "Free Agent" : "Tự do")}</span>
                            </div>
                          </div>
                          <span className={`font-mono text-sm font-black w-8 text-right ${
                            pAWon ? "text-emerald-500 text-base" : isDrawn ? "text-amber-500" : "text-slate-400"
                          }`}>
                            {match.playerA.score !== null ? `${match.playerA.score}đ` : "---"}
                          </span>
                        </div>

                        <div className="h-px bg-slate-100 dark:bg-slate-800/40"></div>

                        {/* Player B */}
                        <div className="flex justify-between items-center">
                          <div className="flex items-center gap-2 truncate">
                            <span className={`w-1.5 h-1.5 rounded-full ${pBWon ? "bg-emerald-500" : "bg-transparent"}`}></span>
                            {match.playerB.id ? renderAthleteAvatar(match.playerB.id, match.playerB.name) : (
                              <div className="w-7 h-7 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-[9px] font-bold text-slate-400 shrink-0 border border-slate-200 dark:border-slate-800">?</div>
                            )}
                            <div className="min-w-0">
                              <div 
                                className={`truncate text-xs font-bold flex items-center gap-1 cursor-pointer hover:text-rose-500 transition-all ${
                                  pBWon ? "text-emerald-500 font-extrabold" : "text-slate-800 dark:text-slate-200"
                                }`}
                                onClick={() => {
                                  if (match.playerB.id && (window as any).triggerViewAthleteProfile) {
                                    (window as any).triggerViewAthleteProfile(match.playerB.id);
                                  }
                                }}
                              >
                                <span>{match.playerB.name}</span>
                                {match.playerB.id && (
                                  <span className="text-[8px] font-mono text-slate-450 dark:text-slate-500 shrink-0">
                                    ({match.playerB.id.replace("CUP-", "")})
                                  </span>
                                )}
                              </div>
                              <span className="text-[9px] text-gray-400 block font-normal truncate max-w-[130px]">{match.playerB.team || (language === "en" ? "Free Agent" : "Tự do")}</span>
                            </div>
                          </div>
                          <span className={`font-mono text-sm font-black w-8 text-right ${
                            pBWon ? "text-emerald-500 text-base" : isDrawn ? "text-amber-500" : "text-slate-400"
                          }`}>
                            {match.playerB.score !== null ? `${match.playerB.score}đ` : "---"}
                          </span>
                        </div>
                      </div>

                      {/* Scoring button trigger */}
                      {isAdmin && coordinateMode && !!match.playerA?.id && !!match.playerB?.id && (
                        <button
                          type="button"
                          onClick={() => {
                            setScoringMatch(match);
                            setScoreA(match.playerA.score !== null ? String(match.playerA.score) : "");
                            setScoreB(match.playerB.score !== null ? String(match.playerB.score) : "");
                          }}
                          className="w-full mt-3 py-1.5 text-[10px] font-black uppercase text-rose-600 bg-rose-50 hover:bg-rose-100 rounded-xl cursor-pointer border-none flex items-center justify-center gap-1"
                        >
                          <Sword className="w-3.5 h-3.5 text-rose-500" />
                          {isCompleted ? (language === "en" ? "Update Score" : "Sửa kết quả") : (language === "en" ? "Enter Score" : "Ghi nhận kết quả")}
                        </button>
                      )}
                    </div>
                  );
                })}
            </div>
          </div>
        )}
      </div>
    </>
  );
}

/** Vòng loại trực tiếp */
export function VsKnockout(props: Record<string, any>) {
  const { actionLoading, coordinateMode, handleDrawSemifinals, isAdmin, language, matches, renderAthleteAvatar, renderMatchCard, selectedTournament, semiPlayers, setScoreA, setScoreB, setScoringMatch } = props;
  return (
    <>
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-5 shadow-sm overflow-x-auto">
        <h3 className="text-sm font-black text-slate-800 dark:text-white uppercase tracking-wider border-b border-slate-100 dark:border-slate-800 pb-3 mb-6 flex items-center gap-2">
          <Trophy className="w-5 h-5 text-rose-500 shrink-0" />
          {language === "en" ? "Championship Knockout Tree" : "Nhánh Đấu Loại Trực Tiếp (Bracket Tree)"}
        </h3>

        {matches.filter(m => m.stage === "knockout").length === 0 ? (
          <div className="py-12 text-center text-slate-400 text-xs">
            <AlertCircle className="w-10 h-10 mx-auto text-slate-300 mb-2" />
            {language === "en" 
              ? "Knockout Bracket has not been generated yet. Please finish all group matches and click 'Advance to Knockout'." 
              : "Sơ đồ loại trực tiếp chưa được khởi tạo. Vui lòng hoàn thành mọi lượt bắn vòng bảng rồi nhấn 'Sinh Nhánh Knockout'."}
          </div>
        ) : (
          /* Visual Columns representation of bracket */
          <div className="flex gap-12 min-w-[700px] justify-around items-center py-4 select-none">

            {/* ROUND OF 32 COLUMN */}
            {matches.some(m => m.stage === "knockout" && m.koRound === "round_32") && (
              <div className="flex flex-col gap-3 flex-1 max-w-[240px]">
                <h4 className="text-[10px] font-black uppercase tracking-widest text-slate-400 text-center mb-2">
                  {language === "en" ? "Round of 32" : "Vòng 1/16"}
                </h4>
                {matches
                  .filter(m => m.stage === "knockout" && m.koRound === "round_32")
                  .map((match) => renderMatchCard(match))}
              </div>
            )}

            {/* ROUND OF 16 COLUMN */}
            {matches.some(m => m.stage === "knockout" && m.koRound === "round_16") && (
              <div className="flex flex-col gap-4 flex-1 max-w-[240px]">
                <h4 className="text-[10px] font-black uppercase tracking-widest text-slate-400 text-center mb-2">
                  {language === "en" ? "Round of 16" : "Vòng 1/8"}
                </h4>
                {matches
                  .filter(m => m.stage === "knockout" && m.koRound === "round_16")
                  .map((match) => renderMatchCard(match))}
              </div>
            )}

            {/* QUARTERFINALS COLUMN */}
            {matches.some(m => m.stage === "knockout" && m.koRound === "quarter") && (
              <div className="flex flex-col gap-6 flex-1 max-w-[240px]">
                <h4 className="text-[10px] font-black uppercase tracking-widest text-slate-400 text-center mb-2">
                  {language === "en" ? "Quarterfinals" : "Vòng Tứ Kết"}
                </h4>
                {matches
                  .filter(m => m.stage === "knockout" && m.koRound === "quarter")
                  .map((match) => renderMatchCard(match))}
              </div>
            )}

            {/* SEMIFINALS COLUMN */}
            <div className="flex flex-col gap-12 flex-1 max-w-[240px]">
              <div className="text-center mb-2">
                <h4 className="text-[10px] font-black uppercase tracking-widest text-slate-400">
                  {language === "en" ? "Semifinals" : "Vòng Bán Kết"}
                </h4>
                {selectedTournament?.semiDrawOption === "redraw" && semiPlayers && matches.filter(m => m.stage === "knockout" && m.koRound === "semi").every(m => m.status === "pending") && (
                  <button
                    type="button"
                    onClick={handleDrawSemifinals}
                    disabled={actionLoading}
                    className="mt-2 w-full py-1.5 px-3 text-[10px] font-black text-white bg-rose-600 hover:bg-rose-700 active:scale-95 transition-all rounded-xl shadow-md border-none flex items-center justify-center gap-1.5 cursor-pointer animate-pulse"
                  >
                    <Trophy className="w-3.5 h-3.5 shrink-0" />
                    <span>{language === "en" ? "Draw Semifinals" : "🎲 Bốc thăm cặp Bán Kết"}</span>
                  </button>
                )}
              </div>
              {matches
                .filter(m => m.stage === "knockout" && m.koRound === "semi")
                .map((match) => renderMatchCard(match))}
            </div>

            {/* FINALS COLUMN */}
            <div className="flex flex-col gap-12 flex-1 max-w-[240px] items-center justify-center">
              <h4 className="text-[10px] font-black uppercase tracking-widest text-slate-400 text-center mb-2">
                {language === "en" ? "Final Match" : "Trận Chung Kết"}
              </h4>
              {matches
                .filter(m => m.stage === "knockout" && m.koRound === "final")
                .map((match) => {
                  const isCompleted = match.status === "completed";
                  const pAWon = isCompleted && match.winnerId === match.playerA.id;
                  const pBWon = isCompleted && match.winnerId === match.playerB.id;

                  return (
                    <div key={match.id} className="w-full p-4 bg-gradient-to-br from-amber-500/5 via-amber-500/10 to-yellow-500/5 dark:from-amber-950/20 dark:to-yellow-950/20 border-2 border-amber-400 rounded-3xl shadow-md flex flex-col gap-2 relative">
                      <div className="absolute -top-3.5 left-1/2 -translate-y-1/2 bg-amber-400 text-amber-950 px-2.5 py-0.5 rounded-full text-[9px] font-black uppercase tracking-wider flex items-center gap-1 shadow-sm">
                        👑 {language === "en" ? "CHAMPIONSHIP" : "Trận Tranh Cúp"}
                      </div>

                       {/* Player A */}
                       <div className="flex justify-between items-center py-1 mt-1">
                         <div className="flex items-center gap-2 truncate">
                           {match.playerA.id ? renderAthleteAvatar(match.playerA.id, match.playerA.name) : (
                             <div className="w-5 h-5 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-[9px] font-bold text-slate-400 shrink-0 border border-slate-200 dark:border-slate-800">?</div>
                           )}
                           <div className="min-w-0">
                             <span 
                               className={`text-xs truncate max-w-[110px] font-black flex items-center gap-1 cursor-pointer hover:text-rose-500 transition-all ${
                                 pAWon ? "text-amber-600 dark:text-amber-400 text-sm font-extrabold" : "text-slate-700 dark:text-slate-300"
                               }`}
                               onClick={() => {
                                 if (match.playerA.id && (window as any).triggerViewAthleteProfile) {
                                   (window as any).triggerViewAthleteProfile(match.playerA.id);
                                 }
                               }}
                             >
                               {pAWon && <Star className="w-3.5 h-3.5 fill-amber-500 stroke-amber-500 shrink-0" />}
                               <span>{match.playerA.name}</span>
                               {match.playerA.id && (
                                 <span className="text-[8px] font-mono text-slate-450 dark:text-slate-500 shrink-0">
                                   ({match.playerA.id.replace("CUP-", "")})
                                 </span>
                               )}
                             </span>
                           </div>
                         </div>
                         <span className="font-mono text-xs font-black shrink-0 ml-1">
                           {match.playerA.score !== null ? `${match.playerA.score}đ` : "---"}
                          </span>
                       </div>
                       <div className="h-px bg-amber-200 dark:bg-amber-800/40"></div>
                       {/* Player B */}
                       <div className="flex justify-between items-center py-1">
                         <div className="flex items-center gap-2 truncate">
                           {match.playerB.id ? renderAthleteAvatar(match.playerB.id, match.playerB.name) : (
                             <div className="w-5 h-5 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-[9px] font-bold text-slate-400 shrink-0 border border-slate-200 dark:border-slate-800">?</div>
                           )}
                           <div className="min-w-0">
                             <span 
                               className={`text-xs truncate max-w-[110px] font-black flex items-center gap-1 cursor-pointer hover:text-rose-500 transition-all ${
                                 pBWon ? "text-amber-600 dark:text-amber-400 text-sm font-extrabold" : "text-slate-700 dark:text-slate-300"
                               }`}
                               onClick={() => {
                                 if (match.playerB.id && (window as any).triggerViewAthleteProfile) {
                                   (window as any).triggerViewAthleteProfile(match.playerB.id);
                                 }
                               }}
                             >
                               {pBWon && <Star className="w-3.5 h-3.5 fill-amber-500 stroke-amber-500 shrink-0" />}
                               <span>{match.playerB.name}</span>
                               {match.playerB.id && (
                                 <span className="text-[8px] font-mono text-slate-450 dark:text-slate-500 shrink-0">
                                   ({match.playerB.id.replace("CUP-", "")})
                                 </span>
                               )}
                             </span>
                           </div>
                         </div>
                         <span className="font-mono text-xs font-black shrink-0 ml-1">
                           {match.playerB.score !== null ? `${match.playerB.score}đ` : "---"}
                         </span>
                       </div>

                      {isAdmin && coordinateMode && !!match.playerA?.id && !!match.playerB?.id && (
                        <button
                          type="button"
                          onClick={() => {
                            setScoringMatch(match);
                            setScoreA(match.playerA.score !== null ? String(match.playerA.score) : "");
                            setScoreB(match.playerB.score !== null ? String(match.playerB.score) : "");
                          }}
                          className="w-full mt-2 py-1 text-[9px] font-black text-indigo-600 bg-indigo-50 hover:bg-indigo-100/80 rounded-lg cursor-pointer border-none"
                        >
                          {isCompleted ? "Sửa" : "Nhập điểm"}
                        </button>
                      )}
                    </div>
                  );
                })}
            </div>
          </div>
        )}
      </div>
    </>
  );
}

/** Nhập điểm trận */
export function VsScoreMatchModal(props: Record<string, any>) {
  const { actionLoading, handleSaveMatchScore, language, scoreA, scoreB, scoringMatch, selectedTournament, setScoreA, setScoreB, setScoringMatch, setSuddenDeathWinner, suddenDeathWinner } = props;
  return (
    <>
      {scoringMatch && typeof document !== "undefined" && createPortal(
        <div 
          className="fixed inset-0 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 z-[9999] animate-fadeIn text-slate-800 dark:text-slate-100"
          onClick={() => {
            setScoringMatch(null);
            setScoreA("");
            setScoreB("");
            setSuddenDeathWinner("");
          }}
        >
          <div 
            className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl max-w-md w-full p-6 shadow-xl flex flex-col gap-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex justify-between items-center border-b border-slate-100 dark:border-slate-800 pb-3">
              <h3 className="text-sm font-black text-slate-800 dark:text-white uppercase tracking-wider flex items-center gap-1.5">
                <Sword className="w-4 h-4 text-rose-500" />
                {language === "en" ? "Record Match Result" : "Ghi Nhận Kết Quả Đối Kháng"}
              </h3>
              <button
                type="button"
                onClick={() => {
                  setScoringMatch(null);
                  setScoreA("");
                  setScoreB("");
                  setSuddenDeathWinner("");
                }}
                className="w-7 h-7 bg-slate-100 dark:bg-slate-800 rounded-full flex items-center justify-center cursor-pointer border-none hover:bg-slate-200 transition-all text-slate-500"
              >
                &times;
              </button>
            </div>

            {/* Input inputs */}
            <div className="flex flex-col gap-4 my-2">
              {selectedTournament && (
                <div className="text-[10px] font-black text-rose-500 bg-rose-50/50 dark:bg-rose-950/20 px-3 py-2 rounded-xl text-center flex items-center justify-center gap-1">
                  <Award className="w-3.5 h-3.5" />
                  <span>
                    {language === "en" ? "Format: " : "Thể thức: "}
                    {scoringMatch.stage === "group" ? (
                      selectedTournament.groupStageFormat === "round_robin" 
                        ? (language === "en" ? `Group Solo - Round Robin (${selectedTournament.groupShotsCount || 10} Shots)` : `Vòng bảng - Solo Vòng Tròn (${selectedTournament.groupShotsCount || 10} phát bắn)`)
                        : selectedTournament.groupStageFormat === "mini_pk"
                        ? (language === "en" ? `Group Mini PK Bracket (${selectedTournament.groupShotsCount || 10} Shots)` : `Vòng bảng - Bốc thăm Loại trực tiếp (${selectedTournament.groupShotsCount || 10} phát bắn)`)
                        : (language === "en" ? `Group Shootout (${selectedTournament.groupShotsCount || 10} Shots)` : `Vòng bảng - Bắn Tính Điểm (${selectedTournament.groupShotsCount || 10} phát bắn)`)
                    ) : (
                      selectedTournament.knockoutFormat === "shots" ? (language === "en" ? `Knockout - Shots Counter (${selectedTournament.knockoutShotsCount || 15} Shots)` : `Knockout - Đấu đếm phát bắn (${selectedTournament.knockoutShotsCount || 15} phát bắn)`) :
                      selectedTournament.knockoutFormat === "points" ? (language === "en" ? "Knockout - Points Target" : "Knockout - Solo chạm điểm") :
                      (language === "en" ? "Knockout - Sudden Death" : "Knockout - Sudden Death quyết định")
                    )}
                  </span>
                </div>
              )}

              <div className="grid grid-cols-2 gap-4 items-center">
                {/* Player A Score */}
                <div className="flex flex-col gap-1.5">
                  <div className="flex justify-between items-center h-4">
                    <label className="text-[10px] font-black text-slate-550 uppercase truncate max-w-[120px]" title={scoringMatch.playerA.name}>
                      {scoringMatch.playerA.name}
                    </label>
                    {scoreA !== "" && (
                      <button
                        type="button"
                        onClick={() => setScoreA("")}
                        className="text-[9px] font-black text-rose-500 hover:text-rose-700 bg-transparent border-none cursor-pointer p-0 flex items-center gap-0.5 transition-colors"
                        title={language === "en" ? "Delete score" : "Xóa điểm"}
                      >
                        <Trash2 className="w-3 h-3" />
                        <span>{language === "en" ? "Clear" : "Xóa"}</span>
                      </button>
                    )}
                  </div>
                  <input
                    type="number"
                    min="0"
                    value={scoreA}
                    onChange={(e) => setScoreA(e.target.value)}
                    placeholder="e.g. 10"
                    className="w-full px-3 py-2.5 text-center font-mono font-black text-slate-900 dark:text-white bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none"
                  />
                </div>

                {/* Player B Score */}
                <div className="flex flex-col gap-1.5">
                  <div className="flex justify-between items-center h-4">
                    <label className="text-[10px] font-black text-slate-550 uppercase truncate max-w-[120px]" title={scoringMatch.playerB.name}>
                      {scoringMatch.playerB.name}
                    </label>
                    {scoreB !== "" && (
                      <button
                        type="button"
                        onClick={() => setScoreB("")}
                        className="text-[9px] font-black text-rose-500 hover:text-rose-700 bg-transparent border-none cursor-pointer p-0 flex items-center gap-0.5 transition-colors"
                        title={language === "en" ? "Delete score" : "Xóa điểm"}
                      >
                        <Trash2 className="w-3 h-3" />
                        <span>{language === "en" ? "Clear" : "Xóa"}</span>
                      </button>
                    )}
                  </div>
                  <input
                    type="number"
                    min="0"
                    value={scoreB}
                    onChange={(e) => setScoreB(e.target.value)}
                    placeholder="e.g. 8"
                    className="w-full px-3 py-2.5 text-center font-mono font-black text-slate-900 dark:text-white bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none"
                  />
                </div>
              </div>

              {/* Sudden Death section if it's knockout or mini-pk stage and score is drawn */}
              {((scoringMatch.stage === "knockout") || (selectedTournament?.groupStageFormat === "mini_pk")) && scoreA !== "" && scoreB !== "" && parseInt(scoreA) === parseInt(scoreB) && (
                <div className="p-4 bg-amber-50 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-900 rounded-2xl flex flex-col gap-2.5">
                  <div>
                    <h4 className="text-[11px] font-black text-amber-800 dark:text-amber-400 uppercase tracking-wider flex items-center gap-1">
                      <Star className="w-3.5 h-3.5 fill-amber-500 stroke-amber-500" />
                      {language === "en" ? "Sudden Death Decider Needed" : "Cần Quyết Định Sudden Death"}
                    </h4>
                    <p className="text-[10px] text-amber-700/80 mt-0.5">
                      {language === "en" 
                        ? "Since this match cannot end in a draw, please select which player won the sudden-death shootout!" 
                        : "Lượt đấu loại trực tiếp không thể kết thúc hòa. Vui lòng chọn người bắn trúng phát quyết định!"}
                    </p>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setSuddenDeathWinner(scoringMatch.playerA.id)}
                      className={`py-2 px-3 text-[10px] font-black uppercase rounded-lg border transition-all cursor-pointer ${
                        suddenDeathWinner === scoringMatch.playerA.id
                          ? "bg-amber-500 text-amber-950 border-amber-500 font-extrabold"
                          : "bg-white dark:bg-slate-800 text-amber-800 dark:text-amber-300 border-amber-200 dark:border-amber-900"
                      }`}
                    >
                      {scoringMatch.playerA.name}
                    </button>

                    <button
                      type="button"
                      onClick={() => setSuddenDeathWinner(scoringMatch.playerB.id)}
                      className={`py-2 px-3 text-[10px] font-black uppercase rounded-lg border transition-all cursor-pointer ${
                        suddenDeathWinner === scoringMatch.playerB.id
                          ? "bg-amber-500 text-amber-950 border-amber-500 font-extrabold"
                          : "bg-white dark:bg-slate-800 text-amber-800 dark:text-amber-300 border-amber-200 dark:border-amber-900"
                      }`}
                    >
                      {scoringMatch.playerB.name}
                    </button>
                  </div>
                </div>
              )}
            </div>

            <div className="flex gap-3 justify-end mt-2 pt-3 border-t border-slate-100 dark:border-slate-800">
              <button
                type="button"
                onClick={() => {
                  setScoringMatch(null);
                  setScoreA("");
                  setScoreB("");
                  setSuddenDeathWinner("");
                }}
                className="px-4 py-2 text-xs font-bold text-slate-500 hover:text-slate-700 bg-transparent rounded-lg cursor-pointer border-none"
              >
                {language === "en" ? "Cancel" : "Hủy"}
              </button>
              <button
                type="button"
                onClick={handleSaveMatchScore}
                disabled={actionLoading}
                className="px-4 py-2 text-xs font-black text-white bg-rose-600 hover:bg-rose-700 rounded-lg cursor-pointer border-none shadow-sm flex items-center justify-center gap-1"
              >
                {actionLoading && <div className="w-3.5 h-3.5 border-2 border-white/20 border-t-white rounded-full animate-spin shrink-0"></div>}
                {language === "en" ? "Save Score" : "Lưu Kết Quả"}
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}
    </>
  );
}

/** Thêm VĐV thủ công */
export function VsAddManualModal(props: Record<string, any>) {
  const { clubs, cupAthletes, handleAddVscToCup, handleLoadCloudProfile, handleSaveManualProfile, isAddManualModalOpen, language, manualFormAvatarUrl, manualFormCategory, manualFormCountry, manualFormCountryCode, manualFormDob, manualFormDuplicateSysMatch, manualFormEmail, manualFormGender, manualFormHometown, manualFormId, manualFormIdCard, manualFormIsPrimary, manualFormName, manualFormProvince, manualFormStatus, manualFormTeam, manualFormValidationErr, setIsAddManualModalOpen, setManualFormAvatarUrl, setManualFormCategory, setManualFormCountry, setManualFormCountryCode, setManualFormDob, setManualFormDuplicateSysMatch, setManualFormEmail, setManualFormGender, setManualFormHometown, setManualFormId, setManualFormIdCard, setManualFormIsPrimary, setManualFormName, setManualFormProvince, setManualFormStatus, setManualFormTeam, setManualFormValidationErr, vscSystemAthletes } = props;
  return (
    <>
      {isAddManualModalOpen && typeof document !== "undefined" && createPortal(
        <div 
          className="fixed inset-0 bg-slate-950/70 backdrop-blur-sm flex items-center justify-center p-4 z-[9999] animate-fadeIn text-slate-800 dark:text-slate-100"
          onClick={() => setIsAddManualModalOpen(false)}
        >
          <div 
            className="bg-white dark:bg-slate-900 rounded-3xl shadow-2xl max-w-2xl w-full max-h-[92vh] overflow-y-auto border border-slate-200 dark:border-slate-800 animate-scaleUp relative p-5 sm:p-7 flex flex-col gap-4 text-slate-800 dark:text-slate-200"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Top Close Button for convenient mobile touch */}
            <button
              type="button"
              onClick={() => setIsAddManualModalOpen(false)}
              className="absolute top-4 right-4 p-2 rounded-full text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-all z-20 cursor-pointer border-none bg-transparent"
              title="Đóng cửa sổ"
            >
              <X className="w-5 h-5 font-bold" />
            </button>

            <form 
              onSubmit={handleSaveManualProfile}
              className="flex flex-col gap-5 mt-2 text-left"
            >
              {/* Modal Header */}
              <div className="flex justify-between items-center pb-2 border-b border-gray-150">
                <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <Edit3 className="w-4.5 h-4.5 text-blue-600" />
                  {language === "en" ? "Create New Athlete Profile" : "Thêm Hồ Sơ Vận Động Viên Mới"}
                </h3>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setIsAddManualModalOpen(false)}
                    className="p-1 px-3 bg-gray-100 dark:bg-slate-800 hover:bg-gray-200 dark:hover:bg-slate-700 text-gray-600 dark:text-gray-300 rounded text-xs font-semibold flex items-center gap-1 transition-all border-none cursor-pointer"
                  >
                    <X className="w-3 h-3" /> {language === "en" ? "Cancel" : "Hủy bỏ"}
                  </button>
                </div>
              </div>

              {/* Validation Error & Suggested System Profile Sync Block */}
              {manualFormValidationErr && (
                <div className="p-3 bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-900 text-rose-800 dark:text-rose-200 rounded-xl text-xs font-semibold leading-relaxed shadow-sm animate-fadeIn flex flex-col gap-2">
                  <div className="flex items-start gap-2">
                    <span className="text-base leading-none">⚠️</span>
                    <div className="flex-1">{manualFormValidationErr}</div>
                  </div>
                  {manualFormDuplicateSysMatch && (
                    <div className="mt-1 pt-2 border-t border-rose-250 dark:border-rose-800/60 flex flex-wrap items-center justify-between gap-2">
                      <span className="text-[11px] font-bold text-slate-700 dark:text-slate-300">
                        👉 {language === "en" ? "Suggestion: Load VSC athlete directly into Cup:" : "Gợi ý: Nạp trực tiếp VĐV này vào cúp:"}
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          handleAddVscToCup(manualFormDuplicateSysMatch, manualFormCategory, manualFormIsPrimary);
                          setIsAddManualModalOpen(false);
                          setManualFormDuplicateSysMatch(null);
                          setManualFormValidationErr("");
                        }}
                        className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-extrabold flex items-center gap-1.5 shadow transition-all cursor-pointer hover:scale-105 active:scale-95 border-none"
                      >
                        <PlusCircle className="w-4 h-4" /> {language === "en" ? "Add to Cup Now" : "Thêm ngay VĐV này vào cúp"}
                      </button>
                    </div>
                  )}
                </div>
              )}

              {/* The 3-Column layout grid block */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">

                {/* Column 1: Avatar section selection */}
                <div className="flex flex-col items-center text-center gap-3 md:border-r md:pr-4 border-gray-150">
                  <span className="text-[11px] font-bold text-gray-500 uppercase tracking-wider">{language === "en" ? "Avatar" : "Hình ảnh đại diện"}</span>

                  <div className="relative group cursor-pointer w-24 h-24 rounded-full overflow-hidden border-2 border-blue-500 shadow-md shrink-0 flex items-center justify-center bg-slate-50">
                    <img 
                      src={manualFormAvatarUrl || AVATAR_MALE} 
                      alt="Preview" 
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                    <label className="absolute inset-0 bg-black/40 text-white flex flex-col items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer text-[10px] font-bold">
                      <Camera className="w-4 h-4 mb-0.5" />
                      Tải ảnh lên
                      <input 
                        type="file" 
                        accept="image/*" 
                        className="hidden" 
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (file) {
                            const reader = new FileReader();
                            reader.onloadend = () => {
                              if (typeof reader.result === "string") {
                                compressImage(reader.result).then((compressed) => {
                                  setManualFormAvatarUrl(compressed);
                                });
                              }
                            };
                            reader.readAsDataURL(file);
                          }
                        }}
                      />
                    </label>
                  </div>

                  <div className="w-full flex items-center justify-center gap-1.5">
                    <label className="cursor-pointer inline-flex items-center gap-1.5 text-[11px] text-blue-600 hover:text-blue-800 font-bold bg-blue-50 hover:bg-blue-100 px-3 py-1 rounded transition-colors">
                      <Camera className="w-3.5 h-3.5" />
                      <span>{language === "en" ? "Select" : "Chọn từ thiết bị"}</span>
                      <input 
                        type="file" 
                        accept="image/*" 
                        className="hidden" 
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (file) {
                            const reader = new FileReader();
                            reader.onloadend = () => {
                              if (typeof reader.result === "string") {
                                compressImage(reader.result).then((compressed) => {
                                  setManualFormAvatarUrl(compressed);
                                });
                              }
                            };
                            reader.readAsDataURL(file);
                          }
                        }}
                      />
                    </label>
                    <button
                      type="button"
                      onClick={async () => {
                        if (!manualFormEmail || !manualFormEmail.trim()) {
                          alert(language === "en" 
                            ? "Please enter/provide the athlete's Email first!" 
                            : "Vui lòng nhập Email của hồ sơ vận động viên trước để đồng bộ ảnh đại diện!"
                          );
                          return;
                        }
                        const emailTrimmed = manualFormEmail.trim().toLowerCase();

                        try {
                          const result = await findLinkedEmailAndAvatarForAthlete(manualFormId, manualFormName, emailTrimmed);
                          if (result && result.avatarUrl) {
                            setManualFormAvatarUrl(result.avatarUrl);
                            alert(language === "en" 
                              ? `Successfully synced Google avatar for email "${emailTrimmed}"!` 
                              : `Đã đồng bộ thành công ảnh đại diện Google từ email "${emailTrimmed}"!`
                            );
                          } else {
                            alert(language === "en" 
                              ? `Could not find any Google avatar linked with email "${emailTrimmed}".` 
                              : `Không tìm thấy tài khoản Google hoặc ảnh đại diện nào khớp với email "${emailTrimmed}".`
                            );
                          }
                        } catch (e) {
                          console.error(e);
                          alert(language === "en" ? "Error syncing Google avatar." : "Lỗi khi đồng bộ ảnh đại diện Google.");
                        }
                      }}
                      title={language === "en" ? "Sync Google avatar" : "Đồng bộ ảnh đại diện từ Google"}
                      className="p-1 rounded bg-blue-50 hover:bg-blue-100 text-blue-600 transition-colors flex items-center justify-center active:scale-95 border-none cursor-pointer"
                    >
                      <RefreshCw className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <div className="w-full mt-1">
                    <span className="text-[10px] text-gray-400 block mb-1">
                      {language === "en" ? "Or input Image URL:" : "Hoặc nhập URL ảnh phía dưới:"}
                    </span>
                    <input
                      type="text"
                      value={manualFormAvatarUrl}
                      onChange={(e) => setManualFormAvatarUrl(e.target.value)}
                      placeholder="https://example.com/avatar.jpg"
                      className="w-full px-2 py-1 text-[11px] bg-slate-50 dark:bg-slate-950 border border-gray-300 dark:border-slate-800 rounded focus:outline-none focus:ring-1 focus:ring-blue-500 text-slate-800 dark:text-white"
                    />
                  </div>

                  {/* Preset Avatar Selection */}
                  <span className="text-[10px] text-gray-400 block mt-3 mb-1">
                    {language === "en" ? "Select Preset Empty Avatar:" : "Chọn ảnh mẫu trống (Nam/Nữ):"}
                  </span>
                  <div className="flex gap-4 justify-center w-full mt-1">
                    {PRESET_AVATARS.map((url, i) => {
                      const isMale = i === 0;
                      return (
                        <button
                          key={i}
                          type="button"
                          onClick={() => setManualFormAvatarUrl(url)}
                          className={`relative rounded-xl p-2 flex flex-col items-center gap-1 border transition-all w-24 cursor-pointer ${
                            manualFormAvatarUrl === url 
                              ? "border-blue-500 bg-blue-50 dark:bg-slate-850 text-blue-700 dark:text-blue-400 font-bold" 
                              : "border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-500"
                          }`}
                        >
                          <img 
                            src={url} 
                            alt={isMale ? "Nam" : "Nữ"} 
                            referrerPolicy="no-referrer" 
                            className="w-10 h-10 rounded-full object-cover border border-slate-200 dark:border-slate-800 shadow-sm" 
                          />
                          <span className="text-[10px] font-semibold">{isMale ? (language === "en" ? "Male Empty" : "Trống Nam") : (language === "en" ? "Female Empty" : "Trống Nữ")}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Column 2 & 3: Form Input fields */}
                <div className="md:col-span-2 grid grid-cols-1 sm:grid-cols-2 gap-4">

                  {/* ID code */}
                  <div>
                    <label className="block text-[11px] font-semibold text-gray-500 dark:text-gray-450 uppercase mb-1 flex items-center gap-1">
                      {language === "en" ? "Athlete ID:" : "Mã số VĐV (ID):"} <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      value={manualFormId}
                      onChange={(e) => {
                        setManualFormId(e.target.value);
                        setManualFormValidationErr("");
                        setManualFormDuplicateSysMatch(null);
                      }}
                      placeholder="e.g. VSC-L96194"
                      disabled={true}
                      className="w-full px-3 py-1.5 text-sm bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-800 rounded-lg focus:outline-none focus:ring-1 focus:ring-blue-500 font-mono font-bold text-slate-500 dark:text-slate-400 cursor-not-allowed select-none opacity-80"
                    />
                    {(() => {
                      if (!manualFormId.trim()) return null;
                      const trimmedId = manualFormId.trim().toLowerCase();
                      const liveSys = vscSystemAthletes.find(
                        (a) => a.id.trim().toLowerCase() === trimmedId
                      );
                      const liveRoster = cupAthletes.find(
                        (a) => a.id.trim().toLowerCase() === trimmedId
                      );

                      if (liveSys) {
                        return (
                          <div className="mt-2 p-2 bg-amber-50 dark:bg-amber-950/60 border border-amber-300 dark:border-amber-800 rounded-lg text-[11px] text-amber-900 dark:text-amber-200 flex flex-col gap-1.5 shadow-sm">
                            <div>
                              ⚠️ ID <strong>"{liveSys.id}"</strong> trùng với VĐV <strong>"{liveSys.name}"</strong> ({liveSys.team || "Chưa có CLB"}) trên Hệ thống VSC.
                            </div>
                            <button
                              type="button"
                              onClick={() => {
                                handleAddVscToCup(liveSys, manualFormCategory, manualFormIsPrimary);
                                setIsAddManualModalOpen(false);
                                setManualFormDuplicateSysMatch(null);
                                setManualFormValidationErr("");
                              }}
                              className="py-1 px-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded font-bold text-[11px] flex items-center justify-center gap-1 cursor-pointer transition-all active:scale-95 shadow border-none"
                            >
                              <PlusCircle className="w-3.5 h-3.5" /> Nạp VĐV "{liveSys.name}" vào cúp ngay
                            </button>
                          </div>
                        );
                      }

                      if (liveRoster) {
                        return (
                          <p className="mt-1 text-[11px] font-bold text-rose-650 dark:text-rose-400">
                            ⚠️ Mã ID này đã thuộc về VĐV "{liveRoster.name}" trong danh sách cúp. Vui lòng đổi ID khác.
                          </p>
                        );
                      }

                      return null;
                    })()}
                  </div>

                  {/* Full name */}
                  <div>
                    <label className="block text-[11px] font-semibold text-gray-500 dark:text-gray-450 uppercase mb-1 flex items-center gap-1">
                      {language === "en" ? "Full Name:" : "Họ và Tên:"} <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      value={manualFormName}
                      onChange={(e) => setManualFormName(e.target.value)}
                      placeholder="Nguyễn Văn A"
                      className="w-full px-3 py-1.5 text-sm bg-slate-50 dark:bg-slate-950 border border-gray-300 dark:border-slate-800 rounded-lg focus:outline-none focus:ring-1 focus:ring-blue-500 font-bold text-slate-900 dark:text-white"
                    />
                  </div>

                  {/* Email liên kết (Tra cứu Cloud) */}
                  <div className="col-span-1 sm:col-span-2 bg-slate-100/50 dark:bg-slate-900/40 p-3.5 rounded-xl border border-slate-200 dark:border-slate-800">
                    <label className="block text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase mb-1">
                      {language === "en" ? "Linked Cloud Email (Optional):" : "Email tài khoản Cloud (Tùy chọn):"}
                    </label>
                    <div className="flex gap-2">
                      <input
                        type="email"
                        value={manualFormEmail}
                        onChange={(e) => setManualFormEmail(e.target.value)}
                        placeholder="vdv_clb@gmail.com"
                        className="flex-1 px-3 py-1.5 text-sm bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-800 rounded-lg focus:outline-none focus:ring-1 focus:ring-blue-500 text-slate-850 dark:text-white"
                      />
                      <button
                        type="button"
                        onClick={() => handleLoadCloudProfile(manualFormEmail)}
                        className="px-3 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 dark:bg-indigo-950 dark:hover:bg-indigo-900 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800 rounded-lg text-xs font-bold flex items-center gap-1 transition-all active:scale-95 cursor-pointer"
                      >
                        <RefreshCw className="w-3.5 h-3.5 text-indigo-500 animate-pulse" /> {language === "en" ? "Query Cloud" : "Tra cứu Cloud"}
                      </button>
                    </div>
                    <p className="text-[10px] text-gray-500 mt-1">
                      {language === "en" ? "Query athlete details (avatar, cccd, DOB, hometown, province, team) directly from cloud records using their Email." : "Nếu vận động viên đã có hồ sơ cá nhân trên Cloud, nhấp \"Tra cứu Cloud\" để tự động điền nhanh toàn bộ ảnh đại diện, số CCCD, ngày sinh, địa chỉ, tỉnh thành và câu lạc bộ!"}
                    </p>
                  </div>

                  {/* Gender */}
                  <div>
                    <label className="block text-[11px] font-semibold text-gray-500 dark:text-gray-450 uppercase mb-1">
                      {language === "en" ? "Gender:" : "Giới tính:"}
                    </label>
                    <select
                      value={manualFormGender}
                      onChange={(e) => setManualFormGender(e.target.value)}
                      className="w-full px-3 py-1.5 text-sm bg-slate-50 dark:bg-slate-950 border border-gray-300 dark:border-slate-800 rounded-lg focus:outline-none focus:ring-1 focus:ring-blue-500 font-bold text-slate-900 dark:text-white"
                    >
                      <option value="Nam">{language === "en" ? "Male" : "Nam"}</option>
                      <option value="Nữ">{language === "en" ? "Female" : "Nữ"}</option>
                    </select>
                  </div>

                  {/* Team CLB */}
                  <div>
                    <label className="block text-[11px] font-semibold text-gray-500 dark:text-gray-450 uppercase mb-1">
                      {language === "en" ? "Club / Province:" : "Câu lạc bộ / Đội tuyển:"}
                    </label>
                    {clubs.length === 0 ? (
                      <div className="text-xs text-amber-600 dark:text-amber-400 font-medium bg-amber-50 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-900 rounded-lg p-2.5 flex flex-col gap-1.5 font-sans leading-relaxed">
                        <span>⚠️ {language === "en" ? "No clubs in system list. Using custom input:" : "Chưa có câu lạc bộ nào trong danh sách hệ thống."}</span>
                        <input
                          type="text"
                          value={manualFormTeam}
                          onChange={(e) => setManualFormTeam(e.target.value)}
                          placeholder={language === "en" ? "Enter Club/Team name..." : "Nhập tên CLB / Đội tuyển..."}
                          className="w-full px-3 py-1.5 text-sm bg-slate-50 dark:bg-slate-950 border border-gray-300 dark:border-slate-800 rounded-lg focus:outline-none focus:ring-1 focus:ring-blue-500 font-extrabold text-slate-900 dark:text-white"
                        />
                      </div>
                    ) : (
                      <>
                        <select
                          value={manualFormTeam && !clubs.some(c => c.name === manualFormTeam) ? "Khác" : manualFormTeam}
                          onChange={(e) => {
                            const val = e.target.value;
                            if (val === "Khác") {
                              setManualFormTeam("");
                            } else {
                              setManualFormTeam(val);
                            }
                          }}
                          className="w-full px-3 py-1.5 text-sm bg-white dark:bg-slate-950 border border-gray-300 dark:border-slate-800 rounded-lg focus:outline-none focus:ring-1 focus:ring-blue-500 font-extrabold text-slate-900 dark:text-white"
                        >
                          <option value="">{language === "en" ? "-- Select Club --" : "-- Chọn Câu lạc bộ --"}</option>
                          {clubs.map(c => (
                            <option key={c.id} value={c.name}>
                              {c.name} {c.province ? `(${c.province})` : ""}
                            </option>
                          ))}
                          <option value="Khác">{language === "en" ? "Other (Type manually...)" : "Khác (Tự nhập tay...)"}</option>
                        </select>
                        {(manualFormTeam === "Khác" || (manualFormTeam && !clubs.some(c => c.name === manualFormTeam))) && (
                          <input
                            type="text"
                            value={manualFormTeam === "Khác" ? "" : manualFormTeam}
                            onChange={(e) => setManualFormTeam(e.target.value)}
                            placeholder={language === "en" ? "Enter custom club/team name..." : "Nhập tên CLB khác..."}
                            className="mt-2 w-full px-3 py-1.5 text-sm bg-slate-50 dark:bg-slate-950 border border-gray-300 dark:border-slate-800 rounded-lg focus:outline-none focus:ring-1 focus:ring-blue-500 font-extrabold text-slate-900 dark:text-white"
                          />
                        )}
                      </>
                    )}
                    <div className="mt-1.5 flex items-center">
                      <label className="flex items-center gap-1.5 cursor-pointer text-[11px] font-semibold text-indigo-800 dark:text-indigo-400 bg-indigo-50/70 dark:bg-slate-900/40 border border-indigo-150 dark:border-indigo-950 py-1 px-2 rounded-lg leading-none select-none">
                        <input
                          type="checkbox"
                          checked={manualFormIsPrimary}
                          onChange={(e) => setManualFormIsPrimary(e.target.checked)}
                          className="rounded border-indigo-300 dark:border-indigo-800 text-indigo-600 focus:ring-indigo-500 w-3.5 h-3.5 cursor-pointer"
                        />
                        <span>{language === "en" ? "Primary for Team" : "Bắn chính cho Đội/CLB"}</span>
                      </label>
                    </div>
                  </div>

                  {/* ID Card / Passport */}
                  <div>
                    <label className="block text-[11px] font-semibold text-gray-500 dark:text-gray-450 uppercase mb-1">
                      {language === "en" ? "ID Card / Passport:" : "Căn cước / Hộ chiếu:"}
                    </label>
                    <input
                      type="text"
                      value={manualFormIdCard}
                      onChange={(e) => setManualFormIdCard(e.target.value)}
                      placeholder="Số CMND/CCCD/Passport"
                      className="w-full px-3 py-1.5 text-sm bg-slate-50 dark:bg-slate-950 border border-gray-300 dark:border-slate-800 rounded-lg focus:outline-none focus:ring-1 focus:ring-blue-500 font-mono text-slate-900 dark:text-white"
                    />
                  </div>

                  {/* DOB */}
                  <div>
                    <label className="block text-[11px] font-semibold text-gray-500 dark:text-gray-450 uppercase mb-1">
                      {language === "en" ? "Date of Birth:" : "Ngày tháng năm sinh:"}
                    </label>
                    <div className="relative">
                      <Calendar className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="date"
                        value={manualFormDob}
                        onChange={(e) => setManualFormDob(e.target.value)}
                        className="w-full pl-9 pr-3 py-1.5 text-sm bg-slate-50 dark:bg-slate-950 border border-gray-300 dark:border-slate-800 rounded-lg focus:outline-none focus:ring-1 focus:ring-blue-500 text-slate-900 dark:text-white font-semibold"
                      />
                    </div>
                  </div>

                  {/* Hometown */}
                  <div>
                    <label className="block text-[11px] font-semibold text-gray-500 dark:text-gray-450 uppercase mb-1">
                      {language === "en" ? "Hometown / Address:" : "Quê quán / Nguyên quán:"}
                    </label>
                    <input
                      type="text"
                      value={manualFormHometown}
                      onChange={(e) => setManualFormHometown(e.target.value)}
                      placeholder="e.g. Ba Đình, Hà Nội"
                      className="w-full px-3 py-1.5 text-sm bg-slate-50 dark:bg-slate-950 border border-gray-300 dark:border-slate-800 rounded-lg focus:outline-none focus:ring-1 focus:ring-blue-500 text-slate-900 dark:text-white font-medium"
                    />
                  </div>

                  {/* Province / City */}
                  <div>
                    <label className="block text-[11px] font-semibold text-gray-500 dark:text-gray-450 uppercase mb-1">
                      {language === "en" ? "Current Province / City:" : "Tỉnh / Thành phố hiện tại:"}
                    </label>
                    <select
                      value={manualFormProvince && !VIETNAM_PROVINCES.includes(manualFormProvince) ? "Khác" : manualFormProvince}
                      onChange={(e) => {
                        const val = e.target.value;
                        if (val === "Khác") {
                          setManualFormProvince("Nước Ngoài");
                        } else {
                          setManualFormProvince(val);
                        }
                      }}
                      className="w-full px-3 py-1.5 text-sm bg-slate-50 dark:bg-slate-950 border border-gray-300 dark:border-slate-800 rounded-lg focus:outline-none focus:ring-1 focus:ring-blue-500 font-bold text-slate-900 dark:text-white"
                    >
                      <option value="">-- Chọn Tỉnh / Thành phố --</option>
                      {VIETNAM_PROVINCES.map((prov) => (
                        <option key={prov} value={prov}>{prov}</option>
                      ))}
                      <option value="Khác">Khác (Tự nhập)</option>
                    </select>
                    {(manualFormProvince === "Khác" || (manualFormProvince && !VIETNAM_PROVINCES.includes(manualFormProvince))) && (
                      <input
                        type="text"
                        value={manualFormProvince === "Khác" ? "" : manualFormProvince}
                        onChange={(e) => setManualFormProvince(e.target.value)}
                        placeholder="Nhập tỉnh thành khác..."
                        className="mt-2 w-full px-3 py-1.5 text-sm bg-slate-50 dark:bg-slate-950 border border-gray-300 dark:border-slate-800 rounded-lg focus:outline-none focus:ring-1 focus:ring-blue-500 font-bold text-slate-900 dark:text-white"
                      />
                    )}
                  </div>

                  {/* Country with flag selector */}
                  <div>
                    <label className="block text-[11px] font-semibold text-gray-500 dark:text-gray-450 uppercase mb-1 flex items-center gap-1">
                      {language === "en" ? "Country:" : "Quốc gia:"} {getCountryEmoji(manualFormCountryCode)}
                    </label>
                    <select
                      value={manualFormCountryCode}
                      onChange={(e) => {
                        const code = e.target.value;
                        setManualFormCountryCode(code);
                        if (code === "OTHER") {
                          setManualFormCountry("");
                        } else {
                          const countryObj = PRESET_COUNTRIES.find(c => c.code === code);
                          if (countryObj) {
                            setManualFormCountry(countryObj.name);
                          }
                        }
                      }}
                      className="w-full px-3 py-1.5 text-sm bg-slate-50 dark:bg-slate-950 border border-gray-300 dark:border-slate-800 rounded-lg focus:outline-none focus:ring-1 focus:ring-blue-500 text-slate-900 dark:text-white font-medium"
                    >
                      {PRESET_COUNTRIES.map((c) => (
                        <option key={c.code} value={c.code}>
                          {c.emoji} {c.name}
                        </option>
                      ))}
                    </select>

                    {manualFormCountryCode === "OTHER" && (
                      <div className="mt-2 animate-fadeIn">
                        <label className="block text-[10px] text-gray-400 mb-1 font-semibold">
                          Tự nhập tên quốc gia:
                        </label>
                        <input
                          type="text"
                          value={manualFormCountry}
                          onChange={(e) => setManualFormCountry(e.target.value)}
                          placeholder="e.g. Vương quốc Anh, Canada..."
                          required
                          className="w-full px-3 py-1.5 text-sm bg-slate-50 dark:bg-slate-950 border border-blue-400 dark:border-blue-900 rounded-lg focus:outline-none focus:ring-1 focus:ring-blue-500 font-bold text-slate-900 dark:text-white"
                        />
                      </div>
                    )}
                  </div>

                  {/* Attendance Status */}
                  <div>
                    <label className="block text-[11px] font-semibold text-gray-500 dark:text-gray-450 uppercase mb-1">
                      {language === "en" ? "Status:" : "Trạng thái điểm danh:"}
                    </label>
                    <select
                      value={manualFormStatus}
                      onChange={(e) => setManualFormStatus(e.target.value)}
                      className="w-full px-3 py-1.5 text-sm bg-slate-50 dark:bg-slate-950 border border-gray-300 dark:border-slate-800 rounded-lg focus:outline-none focus:ring-1 focus:ring-blue-500 font-bold text-slate-900 dark:text-white"
                    >
                      <option value="Thi đấu">{language === "en" ? "Active" : "Thi đấu"}</option>
                      <option value="Bỏ thi">{language === "en" ? "Absent" : "Bỏ thi"}</option>
                      <option value="Dự bị">{language === "en" ? "Reserve" : "Dự bị"}</option>
                    </select>
                  </div>

                  {/* Category Selection */}
                  <div>
                    <label className="block text-[11px] font-semibold text-gray-500 dark:text-gray-450 uppercase mb-1 text-indigo-600">
                      {language === "en" ? "Category:" : "Phân hạng thi đấu:"}
                    </label>
                    <select
                      value={manualFormCategory}
                      onChange={(e) => setManualFormCategory(e.target.value)}
                      className="w-full px-3 py-1.5 text-sm bg-slate-50 dark:bg-slate-950 border border-indigo-300 dark:border-indigo-800 rounded-lg focus:outline-none focus:ring-1 focus:ring-indigo-500 font-bold text-indigo-800 dark:text-indigo-300"
                    >
                      <option value="Nghiệp dư">{language === "en" ? "Amateur" : "Nghiệp dư"}</option>
                      <option value="Chuyên nghiệp">{language === "en" ? "Pro" : "Chuyên nghiệp"}</option>
                      <option value="Lão tướng">{language === "en" ? "Veteran" : "Lão tướng"}</option>
                      <option value="Trẻ em">{language === "en" ? "Kids" : "Trẻ em"}</option>
                    </select>
                  </div>

                </div>

              </div>

              {/* Bottom Actions Form */}
              <div className="pt-4 border-t border-gray-150 dark:border-slate-800 flex justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setIsAddManualModalOpen(false)}
                  className="py-1.5 px-4 border border-gray-300 dark:border-slate-800 text-slate-700 dark:text-slate-300 rounded-lg text-sm font-semibold hover:bg-slate-50 hover:text-slate-900 transition-all cursor-pointer bg-transparent"
                >
                  {language === "en" ? "Cancel" : "Hủy"}
                </button>
                <button
                  type="submit"
                  className="py-1.5 px-6 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm font-bold flex items-center gap-1.5 shadow-sm transition-all cursor-pointer border-none"
                >
                  <Check className="w-4 h-4" /> 
                  {language === "en" ? "Register Athlete" : "Đăng ký vận động viên"}
                </button>
              </div>
            </form>
          </div>
        </div>,
        document.body
      )}
    </>
  );
}

/** Thêm VĐV từ hệ thống */
export function VsAddSystemAthleteModal(props: Record<string, any>) {
  const { athletes, cupAthletes, handleAddVscToCup, isAddSystemAthleteModalOpen, language, setIsAddSystemAthleteModalOpen, setSysAthCategories, setSysAthIsPrimary, setSystemAthleteSearchTerm, sysAthCategories, sysAthIsPrimary, systemAthleteSearchTerm, vscSystemAthletes } = props;
  return (
    <>
      {isAddSystemAthleteModalOpen && typeof document !== "undefined" && createPortal(
        <div 
          className="fixed inset-0 bg-slate-950/75 backdrop-blur-xs flex items-center justify-center p-4 z-[9999] animate-fadeIn text-slate-800 dark:text-slate-100"
          onClick={() => setIsAddSystemAthleteModalOpen(false)}
        >
          <div 
            className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl max-w-2xl w-full border border-slate-200 dark:border-slate-800 animate-scaleUp flex flex-col max-h-[85vh] overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="p-4 sm:p-5 border-b border-slate-150 dark:border-slate-800 flex items-center justify-between bg-slate-50 dark:bg-slate-950/40">
              <div className="flex items-center gap-2.5">
                <div className="p-2 bg-indigo-50 dark:bg-indigo-950/30 text-indigo-600 dark:text-indigo-400 rounded-xl">
                  <UserCheck className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-sm sm:text-base font-black text-slate-900 dark:text-white uppercase tracking-wide">
                    {language === "en" ? "Add System Athletes to Cup" : "Thêm VĐV Hệ Thống Vào Cúp"}
                  </h3>
                  <p className="text-[10.5px] text-slate-400 dark:text-slate-500 mt-0.5">
                    {language === "en" ? "Select registered VSC athletes to join this cup roster" : "Chọn các VĐV chính thức từ cơ sở dữ liệu VSC để thêm vào giải đấu Cúp"}
                  </p>
                </div>
              </div>
              <button 
                onClick={() => setIsAddSystemAthleteModalOpen(false)}
                className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer transition-colors border-none bg-transparent"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Filter Search Field */}
            <div className="p-4 border-b border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-900 shrink-0">
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder={language === "en" ? "Search system athletes..." : "Tìm kiếm VĐV hệ thống theo Tên, Mã số, Tỉnh thành..."}
                  value={systemAthleteSearchTerm}
                  onChange={(e) => setSystemAthleteSearchTerm(e.target.value)}
                  className="w-full pl-9 pr-8 py-2.5 text-xs bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-800 rounded-xl focus:outline-none focus:ring-1 focus:ring-indigo-500 focus:bg-white dark:focus:bg-slate-950 transition-all font-bold dark:text-white"
                />
                {systemAthleteSearchTerm && (
                  <button 
                    onClick={() => setSystemAthleteSearchTerm("")}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 p-0.5 hover:bg-slate-200 dark:hover:bg-slate-800 text-slate-400 rounded border-none bg-transparent"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>

            {/* Scrollable List container */}
            <div className="p-4 overflow-y-auto flex-1 bg-slate-50/50 dark:bg-slate-950/20 max-h-[50vh] min-h-[300px] space-y-2">
              {vscSystemAthletes.length === 0 ? (
                <div className="py-12 text-center text-slate-400 italic text-xs">
                  {language === "en" ? "VSC Database is currently empty" : "Danh sách VĐV hệ thống VSC đang trống"}
                </div>
              ) : (() => {
                const queryStr = systemAthleteSearchTerm.toLowerCase().trim();
                const filteredList = vscSystemAthletes.filter(ath => 
                  ath.name.toLowerCase().includes(queryStr) ||
                  ath.id.toLowerCase().includes(queryStr) ||
                  (ath.province && ath.province.toLowerCase().includes(queryStr)) ||
                  (ath.team && ath.team.toLowerCase().includes(queryStr))
                );

                if (filteredList.length === 0) {
                  return (
                    <div className="py-12 text-center text-slate-400 italic text-xs">
                      {language === "en" ? "No matching athletes found" : "Không tìm thấy vận động viên nào phù hợp"}
                    </div>
                  );
                }

                return filteredList.map(ath => {
                  const isAdded = cupAthletes.some(a => a.id.trim().toLowerCase() === ath.id.trim().toLowerCase());
                  return (
                    <div 
                      key={ath.id} 
                      className="p-3 bg-white dark:bg-slate-900 border border-slate-200/60 dark:border-slate-800 rounded-2xl flex items-center justify-between gap-3 shadow-sm text-slate-800 dark:text-white"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <img 
                          src={ath.avatarUrl || "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'><rect width='100' height='100' fill='%23f1f5f9'/><circle cx='50' cy='38' r='20' fill='%2364748b'/><path d='M22 85c0-14 11-22 28-22s28 8 28 22z' fill='%2364748b'/></svg>"} 
                          alt={ath.name} 
                          className="w-11 h-11 rounded-full object-cover border border-slate-200 dark:border-slate-800 shrink-0"
                          referrerPolicy="no-referrer"
                        />
                        <div className="min-w-0 text-left">
                          <h4 className="text-xs sm:text-sm font-extrabold text-slate-800 dark:text-slate-100 truncate flex items-center gap-1.5">
                            {ath.name}
                            <span className="text-[10px] text-indigo-500 font-extrabold bg-indigo-50 dark:bg-indigo-950/40 px-1.5 py-0.5 rounded-lg border border-indigo-100/30">
                              {ath.id}
                            </span>
                          </h4>
                          <div className="flex items-center gap-x-2 text-[10px] text-slate-400 mt-1">
                            <span>🛡️ {ath.team || (language === "en" ? "Independent" : "Tự do")}</span>
                            <span>•</span>
                            <span>📍 {ath.province || "---"}</span>
                          </div>
                        </div>
                      </div>

                      <div className="shrink-0 flex items-center gap-3.5 flex-wrap sm:flex-nowrap">
                        {!isAdded && (
                          <>
                            {/* Option Phân hạng thi đấu */}
                            <div className="flex flex-col gap-0.5 min-w-[120px] text-left">
                              <span className="text-[9px] uppercase font-extrabold text-slate-400 dark:text-slate-500">
                                {language === "en" ? "Category" : "Phân hạng"}
                              </span>
                              <select
                                value={sysAthCategories[ath.id] || "Nghiệp dư"}
                                onChange={(e) => {
                                  const val = e.target.value;
                                  setSysAthCategories(prev => ({ ...prev, [ath.id]: val }));
                                }}
                                className="px-2 py-1 text-[11px] bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-800 rounded-lg focus:outline-none font-bold text-indigo-700 dark:text-indigo-400 cursor-pointer"
                              >
                                <option value="Nghiệp dư">{language === "en" ? "Amateur" : "Nghiệp dư"}</option>
                                <option value="Chuyên nghiệp">{language === "en" ? "Pro" : "Chuyên nghiệp"}</option>
                                <option value="Lão tướng">{language === "en" ? "Veteran" : "Lão tướng"}</option>
                                <option value="Trẻ em">{language === "en" ? "Kids" : "Trẻ em"}</option>
                              </select>
                            </div>

                            {/* Nút tích BẮN CHÍNH */}
                            <label className="flex items-center gap-1.5 cursor-pointer text-[11px] font-extrabold text-slate-600 dark:text-slate-300 select-none bg-slate-50 dark:bg-slate-950 px-2 py-1.5 rounded-lg border border-slate-200 dark:border-slate-800">
                              <input
                                type="checkbox"
                                checked={sysAthIsPrimary[ath.id] || false}
                                onChange={(e) => {
                                  const val = e.target.checked;
                                  setSysAthIsPrimary(prev => ({ ...prev, [ath.id]: val }));
                                }}
                                className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 w-3.5 h-3.5 cursor-pointer"
                              />
                              <span>{language === "en" ? "PRIMARY" : "BẮN CHÍNH"}</span>
                            </label>
                          </>
                        )}

                        <div>
                          {isAdded ? (
                            <span className="inline-flex items-center gap-1 px-3 py-1.5 bg-slate-100 dark:bg-slate-800 text-slate-450 dark:text-slate-500 text-xs font-bold rounded-xl border border-slate-200/50 dark:border-slate-700/50">
                              <Check className="w-3.5 h-3.5" /> {language === "en" ? "Added" : "Đã thêm"}
                            </span>
                          ) : (
                            <button
                              type="button"
                              onClick={() => handleAddVscToCup(
                                ath, 
                                sysAthCategories[ath.id] || "Nghiệp dư", 
                                sysAthIsPrimary[ath.id] || false
                              )}
                              className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-xl transition-all shadow-xs border-none cursor-pointer active:scale-95 flex items-center gap-1"
                            >
                              <PlusCircle className="w-3.5 h-3.5" />
                              {language === "en" ? "Add" : "Thêm"}
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                });
              })()}
            </div>

            {/* Modal Footer */}
            <div className="p-4 border-t border-slate-150 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/40 flex justify-end shrink-0 rounded-b-2xl">
              <button
                type="button"
                onClick={() => setIsAddSystemAthleteModalOpen(false)}
                className="px-4 py-2 bg-slate-200 dark:bg-slate-800 hover:bg-slate-300 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 text-xs font-black rounded-xl cursor-pointer border-none"
              >
                {language === "en" ? "Close" : "Đóng"}
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}
    </>
  );
}
