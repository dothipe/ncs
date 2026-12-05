import { ArrowDown, ArrowUp, Building, Edit3, GripVertical, MapPin, PlusCircle, Search, Trash2, UserCheck, UserPlus, Users } from "lucide-react";
import { AVATAR_MALE } from "../utils/avatars";
import React from "react";
import { VSC_DEFAULT_LOGO } from "../types";
import { compressImage } from "../utils/imageCompress";

/** Cột trái: danh sách VĐV và CLB */
export function AmAthleteListPanel(props: Record<string, any>) {
  const { athletes, canModifyClub, clubs, currentRoster, editingClubAvatarUrl, editingClubId, editingClubName, editingClubProvince, filteredAthletes, getCountryEmoji, handleAddClub, handleAddVscToTournament, handleDelete, handleDeleteClub, handleSaveEditClub, handleStartCreate, handleStartEdit, handleStartEditClub, hideVscSystemTab, isVscTab, language, leftTab, moveAthleteDown, moveAthleteUp, newClubName, newClubProvince, resetConfirmStep, searchTerm, selectedAthlete, setAthletes, setEditingClubAvatarUrl, setEditingClubId, setEditingClubName, setEditingClubProvince, setIsAddSystemAthleteModalOpen, setLeftTab, setNewClubName, setNewClubProvince, setNotification, setResetConfirmStep, setSearchTerm, setSelectedAthlete, updateVscSystemAthletesAndKeepSync, vscSystemAthletes } = props;
  return (
    <div className="w-full lg:w-[60%] bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 rounded-2xl p-4 shadow-sm flex flex-col gap-4">
        
        {/* Tab Selector */}
        <div className="flex bg-slate-100 dark:bg-slate-950 p-1 rounded-xl border border-slate-200 dark:border-slate-800 w-full mb-1 shrink-0 gap-1">
          <button
            type="button"
            onClick={() => setLeftTab("athletes")}
            className={`flex-1 py-1.5 text-xs font-bold rounded-lg transition-all cursor-pointer text-center ${
              leftTab === "athletes"
                ? "bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-sm border border-slate-200 dark:border-slate-805/80 font-extrabold"
                : "text-slate-500 hover:text-slate-800 dark:hover:text-slate-300 font-medium"
            }`}
          >
            👥 {language === "en" ? "Roster" : "VĐV giải"} ({athletes.length})
          </button>
          {/* Removed Clubs tab button per request */}
          {!hideVscSystemTab && (
            <button
              type="button"
              onClick={() => setLeftTab("vsc_system")}
              className={`flex-1 py-1.5 text-xs font-bold rounded-lg transition-all cursor-pointer text-center ${
                leftTab === "vsc_system"
                  ? "bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-sm border border-slate-200 dark:border-slate-805/80 font-extrabold"
                  : "text-slate-500 hover:text-slate-800 dark:hover:text-slate-300 font-medium"
              }`}
            >
              🎖️ {language === "en" ? "VSC Database" : "Hệ thống VSC"} ({vscSystemAthletes.length})
            </button>
          )}
        </div>

        {(leftTab === "athletes" || leftTab === "vsc_system") ? (
          <>
            <div className="flex justify-between items-center pb-2 border-b">
              <h2 className="text-base font-bold text-slate-900 flex items-center gap-2 dark:text-slate-100">
                <Users className="w-5 h-5 text-blue-600" />
                {isVscTab 
                  ? (language === "en" ? "VSC Database Athletes" : "VĐV Hệ Thống VSC") 
                  : (language === "en" ? "Tournament Athletes" : "Vận Động Viên Giải")} ({currentRoster.length})
              </h2>
            </div>

        {/* Search */}
        <div className="relative">
          <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder={language === "en" ? "Search by Name, ID, Province..." : "Tìm theo Tên, Mã, Tỉnh..."}
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-9 pr-3 py-1.5 text-xs bg-slate-50 border border-gray-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-blue-500 focus:bg-white transition-all"
          />
        </div>

        {/* Add New & Reset list options */}
        {!isVscTab && (
          <div className="pt-1.5 flex flex-col gap-1.5 border-b border-gray-150 dark:border-slate-800/60 pb-2.5">
            <div className="flex flex-wrap gap-2 items-center">
              <button
                type="button"
                onClick={handleStartCreate}
                className="flex-1 min-w-[100px] py-1.5 px-3 text-xs bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer shadow-sm active:scale-[0.98]"
                title={language === "en" ? "Add new tournament athlete" : "Thêm VĐV giải mới"}
              >
                <UserPlus className="w-3.5 h-3.5" /> {language === "en" ? "Add New" : "Thêm mới"}
              </button>

              <button
                type="button"
                onClick={() => setIsAddSystemAthleteModalOpen(true)}
                className="flex-1 min-w-[140px] py-1.5 px-3 text-xs bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer shadow-sm active:scale-[0.98]"
                title={language === "en" ? "Add system athletes" : "Thêm VĐV từ hệ thống VSC"}
              >
                <UserCheck className="w-3.5 h-3.5" /> {language === "en" ? "Add System Athlete" : "Thêm VĐV Hệ Thống"}
              </button>

              {currentRoster.length > 0 && resetConfirmStep === 0 && (
                <button
                  type="button"
                  onClick={() => setResetConfirmStep(1)}
                  className="flex-1 min-w-[100px] py-1.5 px-3 text-xs font-bold bg-rose-50 hover:bg-rose-100 text-rose-700 dark:bg-rose-950/20 dark:text-rose-400 rounded-lg border border-rose-200 dark:border-rose-900/40 transition-all flex items-center justify-center gap-1.5 cursor-pointer shadow-sm active:scale-[0.98]"
                >
                  <Trash2 className="w-3.5 h-3.5" /> 
                  Xóa tất cả ({currentRoster.length})
                </button>
              )}
            </div>

            {currentRoster.length > 0 && resetConfirmStep === 1 && (
              <div className="bg-amber-50 dark:bg-amber-950/20 border border-amber-300 dark:border-amber-800 p-2.5 rounded-xl flex flex-col gap-1.5 text-xs text-amber-900 dark:text-amber-300 animate-fadeIn font-extrabold shadow-sm">
                <span className="text-center font-bold text-[10px] text-amber-800 dark:text-amber-400 leading-snug">
                  ⚠️ XÁC NHẬN LẦN 1: Bạn có chắc chắn muốn xóa hết {currentRoster.length} VĐV?
                </span>
                <div className="flex gap-1.5 w-full">
                  <button
                    type="button"
                    onClick={() => setResetConfirmStep(2)}
                    className="flex-1 py-1 bg-amber-600 hover:bg-amber-700 text-white rounded font-black text-[10.5px] cursor-pointer shadow-sm transition-colors"
                  >
                    Xác nhận lần 1
                  </button>
                  <button
                    type="button"
                    onClick={() => setResetConfirmStep(0)}
                    className="py-1 px-3 bg-gray-250 text-slate-700 dark:text-slate-350 rounded font-bold text-[10.5px] cursor-pointer transition-colors"
                  >
                    Hủy
                  </button>
                </div>
              </div>
            )}

            {currentRoster.length > 0 && resetConfirmStep === 2 && (
              <div className="bg-red-50 dark:bg-red-950/20 border border-red-300 dark:border-red-900 p-2.5 rounded-xl flex flex-col gap-1.5 text-xs text-red-900 dark:text-red-300 animate-fadeIn font-extrabold shadow-sm">
                <span className="text-center font-bold text-[10.5px] text-red-700 dark:text-red-400 leading-snug">
                  🚨 XÁC NHẬN LẦN 2 (CẢNH BÁO): Chắc chắn xóa VĨNH VIỄN?
                </span>
                <div className="flex gap-1.5 w-full">
                  <button
                    type="button"
                    onClick={() => {
                      if (isVscTab) {
                        updateVscSystemAthletesAndKeepSync([]);
                      } else {
                        setAthletes([]);
                      }
                      setResetConfirmStep(0);
                      setNotification({
                        type: "success",
                        message: "Đã reset sạch sẽ danh sách vận động viên!"
                      });
                      setTimeout(() => setNotification(null), 3500);
                    }}
                    className="flex-1 py-1.5 bg-red-650 hover:bg-red-700 text-white rounded font-black text-[10.5px] cursor-pointer shadow-md transition-colors"
                  >
                    CÓ, XÓA TOÀN BỘ VĐV
                  </button>
                  <button
                    type="button"
                    onClick={() => setResetConfirmStep(0)}
                    className="py-1.5 px-3 bg-gray-250 text-slate-700 rounded font-bold text-[10.5px] cursor-pointer transition-colors"
                  >
                    Hủy
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Athletes roster */}
        <div className="flex-1 overflow-y-auto space-y-1 my-1 max-h-[500px] pr-1">
          {filteredAthletes.length === 0 ? (
            <div className="text-center py-10 text-gray-400 text-xs italic">
              Không tìm thấy hồ sơ nào trùng khớp.
            </div>
          ) : (
            filteredAthletes.map((ath, idx) => {
              const isActive = selectedAthlete && selectedAthlete.id === ath.id;
              const isSysAth = (window as any).isVscSystemAthlete?.(ath.id) || (window as any).isVscSystemAthlete?.(ath.name);
              const systemProfile = vscSystemAthletes.find(
                a => (a.id && ath.id && a.id.trim().toLowerCase() === ath.id.trim().toLowerCase()) ||
                     (a.name && ath.name && a.name.trim().toLowerCase() === ath.name.trim().toLowerCase())
              );
              const effectiveAvatarUrl = systemProfile?.avatarUrl || ath.avatarUrl || AVATAR_MALE;
              const handleViewProfile = (e: React.MouseEvent) => {
                if (isSysAth) {
                  e.stopPropagation();
                  (window as any).triggerViewAthleteProfile?.(ath.id || ath.name);
                }
              };

              return (
                <div
                  key={ath.id}
                  onClick={() => setSelectedAthlete(ath)}
                  className={`flex items-center justify-between p-3 rounded-xl border transition-all cursor-pointer select-none ${
                    isActive
                      ? "bg-blue-50/50 dark:bg-blue-950/20 border-blue-200 dark:border-blue-900 shadow-sm"
                      : "bg-white dark:bg-slate-900 border-slate-100 dark:border-slate-800/80 hover:bg-slate-50 dark:hover:bg-slate-800"
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <GripVertical className="w-3.5 h-3.5 text-slate-300 dark:text-slate-600 shrink-0 cursor-grab" />

                    <div className="relative shrink-0">
                      <img 
                        src={effectiveAvatarUrl} 
                        alt={ath.name}
                        referrerPolicy="no-referrer"
                        className={`w-10 h-10 rounded-full object-cover border border-slate-200 aspect-square shrink-0 ${isSysAth ? "cursor-pointer hover:scale-105 transition-transform" : ""}`}
                        onClick={handleViewProfile}
                      />
                      {isSysAth && (
                        <span className="absolute bottom-0 right-0 bg-blue-600 text-white w-3.5 h-3.5 rounded-full border border-white text-[8px] font-bold flex items-center justify-center shadow-xs">
                          ✓
                        </span>
                      )}
                    </div>

                    <div className="min-w-0">
                      <div className="font-bold text-xs text-slate-800 dark:text-slate-200 flex items-center gap-1.5 flex-wrap">
                        <span 
                          className={`truncate ${isSysAth ? "cursor-pointer hover:text-blue-600 dark:hover:text-blue-400 hover:underline transition-colors" : ""}`}
                          onClick={handleViewProfile}
                        >
                          {ath.name}
                        </span>
                        <span className="text-[10px] font-mono text-gray-400 shrink-0">({ath.id})</span>
                        {ath.isPrimaryTeam && (
                          <span className="px-1 text-[8.5px] font-extrabold uppercase bg-indigo-50 text-indigo-700 rounded border border-indigo-200 shadow-xs shrink-0 select-none">
                            Bắn chính
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-1.5 mt-0.5 text-[10px] text-gray-400 truncate">
                        <span>{ath.team || "VĐV Tự do"}</span>
                        {ath.province && (
                          <>
                            <span>&bull;</span>
                            <span className="flex items-center gap-0.5">
                              <MapPin className="w-2.5 h-2.5" />
                              {ath.province}
                            </span>
                          </>
                        )}
                        <span>&bull;</span>
                        <span>{getCountryEmoji(ath.countryCode)}</span>
                        {ath.status === "Bỏ thi" ? (
                          <span className="ml-[3px] px-1 py-0.2 bg-red-50 text-red-600 font-bold text-[8.5px] rounded border border-red-150 shrink-0 dark:bg-rose-950/25 dark:text-rose-400 dark:border-rose-900/10">Bỏ thi</span>
                        ) : (
                          <span className="ml-[3px] px-1 py-0.2 bg-emerald-50 text-emerald-600 font-bold text-[8.5px] rounded border border-emerald-150 shrink-0 dark:bg-emerald-950/25 dark:text-emerald-400 dark:border-emerald-900/10 font-medium">Thi đấu</span>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Reordering & Options Panel */}
                  <div className="flex items-center gap-1.5 shrink-0">
                    <div className="flex flex-col gap-0.5">
                      <button
                        type="button"
                        onClick={(e) => moveAthleteUp(ath, e)}
                        className="p-1 hover:bg-slate-150 dark:hover:bg-slate-800 rounded text-slate-400 hover:text-blue-600 transition-colors cursor-pointer"
                        title="Di chuyển lên"
                      >
                        <ArrowUp className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={(e) => moveAthleteDown(ath, e)}
                        className="p-1 hover:bg-slate-150 dark:hover:bg-slate-800 rounded text-slate-400 hover:text-blue-600 transition-colors cursor-pointer"
                        title="Di chuyển xuống"
                      >
                        <ArrowDown className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    {isVscTab ? (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleAddVscToTournament(ath);
                        }}
                        className="p-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg transition-all cursor-pointer flex items-center justify-center text-[10px] font-bold gap-0.5 shadow-sm hover:scale-105 active:scale-95"
                        title={language === "en" ? "Add this athlete to the current active tournament roster" : "Thêm VĐV này vào danh sách giải thi đấu hiện tại"}
                      >
                        <PlusCircle className="w-3.5 h-3.5" /> {language === "en" ? "Add to Tournament" : "Thêm vào giải"}
                      </button>
                    ) : (
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedAthlete(ath);
                            handleStartEdit(ath);
                          }}
                          className="p-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg transition-all cursor-pointer flex items-center justify-center text-[10px] font-bold gap-0.5 shadow-sm hover:scale-105 active:scale-95"
                          title={language === "en" ? "Edit Profile" : "Chỉnh sửa hồ sơ"}
                        >
                          <Edit3 className="w-3.5 h-3.5" /> {language === "en" ? "Edit" : "Chỉnh sửa"}
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleDelete(ath);
                          }}
                          className="p-1.5 bg-rose-600 hover:bg-rose-700 text-white rounded-lg transition-all cursor-pointer flex items-center justify-center text-[10px] font-bold gap-0.5 shadow-sm hover:scale-105 active:scale-95"
                          title={language === "en" ? "Delete this athlete" : "Xóa VĐV"}
                        >
                          <Trash2 className="w-3.5 h-3.5" /> {language === "en" ? "Delete Athlete" : "Xóa VĐV"}
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>
          </>
        ) : (
          <>
            {/* Tab 2: Câu Lạc Bộ */}
            <div className="flex flex-col gap-4 animate-fadeIn font-sans">
              <div className="flex flex-col border-b dark:border-slate-800 pb-2">
                <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
                  <Building className="w-5 h-5 text-indigo-600" />
                  Danh Sách Câu Lạc Bộ ({clubs.length})
                </h3>
                <p className="text-[11px] text-gray-400 dark:text-gray-500 mt-0.5 leading-snug">
                  Quản lý logo, tên danh nghĩa hoặc tỉnh địa phương cho các câu lạc bộ bắn ná.
                </p>
              </div>

              {/* Quick Add Club Form inside left column */}
              <form onSubmit={handleAddClub} className="bg-slate-50 dark:bg-slate-950/40 border border-gray-200 dark:border-slate-800 rounded-xl p-3.5 flex flex-col gap-2.5 shadow-2xs">
                <div className="w-full">
                  <label className="block text-[9.5px] font-black uppercase text-slate-500 tracking-wider mb-1">Tên Câu Lạc Bộ / Đội Tuyển <span className="text-red-500">*</span></label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Sài Gòn Slingshot"
                    value={newClubName}
                    onChange={(e) => setNewClubName(e.target.value)}
                    className="w-full px-2.5 py-1.5 text-xs bg-white dark:bg-slate-850 border border-gray-300 dark:border-slate-700 rounded-lg focus:outline-none focus:ring-1 focus:ring-indigo-500 font-bold text-slate-900 dark:text-white"
                  />
                </div>
                <div className="w-full">
                  <label className="block text-[9.5px] font-black uppercase text-slate-500 tracking-wider mb-1">Tỉnh / Thành Phố</label>
                  <input
                    type="text"
                    placeholder="e.g. TP. Hồ Chí Minh"
                    value={newClubProvince}
                    onChange={(e) => setNewClubProvince(e.target.value)}
                    className="w-full px-2.5 py-1.5 text-xs bg-white dark:bg-slate-850 border border-gray-300 dark:border-slate-705 rounded-lg focus:outline-none focus:ring-1 focus:ring-indigo-550 text-slate-900 dark:text-white font-medium"
                  />
                </div>
                <button
                  type="submit"
                  className="w-full px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-black shadow-sm transition-all flex items-center justify-center gap-1 cursor-pointer active:scale-[0.98]"
                >
                  <PlusCircle className="w-4 h-4" /> Thêm CLB
                </button>
              </form>

              {/* Clubs list */}
              {clubs.length === 0 ? (
                <div className="text-center py-8 text-gray-400 dark:text-gray-500 text-xs italic border border-dashed rounded-xl">
                  Chưa có CLB nào. Hãy thêm ở trên.
                </div>
              ) : (
                <div className="flex flex-col gap-2 max-h-[350px] overflow-y-auto pr-1">
                  {clubs.map((club, idx) => {
                    const isEditingClub = editingClubId === club.id;
                    const athleteCount = athletes.filter(a => a.team?.trim().toLowerCase() === club.name.trim().toLowerCase()).length;
                    
                    return (
                      <div
                        key={`club-d-${club.id || "idx"}-${idx}`}
                        className="border border-slate-200 dark:border-slate-800 rounded-xl p-2.5 bg-white dark:bg-slate-950/25 flex items-center justify-between gap-3 hover:border-indigo-300 dark:hover:border-indigo-900 transition-all shadow-3xs"
                      >
                        {/* Avatar & Info */}
                        <div className="flex items-center gap-2.5 flex-1 min-w-0">
                          {/* Club Avatar with click to upload */}
                          <div className="relative group shrink-0 w-9.5 h-9.5 rounded-xl overflow-hidden border border-slate-200/80 bg-slate-50 dark:bg-slate-900 dark:border-slate-800 flex items-center justify-center">
                            {isEditingClub ? (
                              <>
                                <img
                                  src={editingClubAvatarUrl || VSC_DEFAULT_LOGO}
                                  alt="Uploading club logo"
                                  className="w-full h-full object-cover animate-pulse"
                                />
                                <label className="absolute inset-0 bg-black/40 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer text-[8px] font-black uppercase text-center leading-none">
                                  Đổi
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
                                            compressImage(reader.result, 80, 80).then((compressed) => {
                                              setEditingClubAvatarUrl(compressed);
                                            });
                                          }
                                        };
                                        reader.readAsDataURL(file);
                                      }
                                    }}
                                  />
                                </label>
                              </>
                            ) : (
                              <img
                                src={club.avatarUrl || VSC_DEFAULT_LOGO}
                                alt={club.name}
                                className="w-full h-full object-cover"
                                referrerPolicy="no-referrer"
                              />
                            )}
                          </div>

                          {/* Text fields */}
                          <div className="flex-1 min-w-0 font-sans">
                            {isEditingClub ? (
                              <div className="flex flex-col gap-1">
                                <input
                                  type="text"
                                  value={editingClubName}
                                  onChange={(e) => setEditingClubName(e.target.value)}
                                  className="px-2 py-0.5 text-xs font-bold border rounded focus:ring-1 focus:ring-indigo-500 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 border-slate-300 dark:border-slate-700 font-sans"
                                  placeholder="Tên câu lạc bộ"
                                />
                                <input
                                  type="text"
                                  value={editingClubProvince}
                                  onChange={(e) => setEditingClubProvince(e.target.value)}
                                  className="px-2 py-0.5 text-[10px] border rounded focus:ring-1 focus:ring-indigo-500 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200 border-slate-300 dark:border-slate-700"
                                  placeholder="Tỉnh / Thành phố"
                                />
                              </div>
                            ) : (
                              <>
                                <span className="text-xs font-extrabold text-slate-800 dark:text-slate-200 block truncate leading-snug">
                                  {club.name}
                                </span>
                                <span className="text-[9.5px] text-gray-400 dark:text-gray-500 flex items-center gap-0.5 mt-0.5 leading-none">
                                  <MapPin className="w-2.5 h-2.5 text-gray-400" />
                                  {club.province || "Chưa rõ tỉnh"} &bull;{" "}
                                  <strong className="text-indigo-600 dark:text-indigo-400 font-bold">
                                    {athleteCount} VĐV
                                  </strong>
                                </span>
                              </>
                            )}
                          </div>
                        </div>

                        {/* Actions */}
                        <div className="flex items-center gap-0.5 shrink-0 ml-1">
                          {isEditingClub ? (
                            <>
                              <button
                                type="button"
                                onClick={() => handleSaveEditClub(club.id)}
                                className="p-1 px-2.5 bg-emerald-600 hover:bg-emerald-750 text-white rounded text-[10px] font-bold cursor-pointer transition-all shrink-0 font-sans"
                              >
                                Lưu
                              </button>
                              <button
                                type="button"
                                onClick={() => setEditingClubId(null)}
                                className="p-1 px-2 bg-gray-105 hover:bg-gray-200 dark:bg-slate-850 dark:hover:bg-slate-800 text-slate-705 dark:text-slate-300 rounded text-[10px] cursor-pointer font-sans"
                              >
                                Hủy
                              </button>
                            </>
                          ) : (
                            <>
                              {canModifyClub(club) && (
                                <button
                                  type="button"
                                  onClick={() => handleStartEditClub(club)}
                                  className="p-1 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 dark:hover:bg-indigo-950/20 rounded transition-all cursor-pointer"
                                  title="Sửa CLB"
                                >
                                  <Edit3 className="w-3.5 h-3.5" />
                                </button>
                              )}
                              {canModifyClub(club) && (
                                <button
                                  type="button"
                                  onClick={() => handleDeleteClub(club)}
                                  className="p-1 text-rose-500 hover:text-rose-700 hover:bg-rose-50 dark:hover:bg-rose-950/20 rounded transition-all cursor-pointer"
                                  title="Xóa CLB"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              )}
                            </>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </>
        )}
      </div>
  );
}
