import { Calendar, Camera, Check, CheckCircle, CreditCard, Edit3, Eye, MapPin, PlusCircle, RefreshCw, Search, Trash2, Trophy, UserCheck, Users, X } from "lucide-react";
import { StoredAthleteList } from "../types";
import { createPortal } from "react-dom";
import { AVATAR_MALE, PRESET_AVATARS } from "../utils/avatars";
import { compressImage } from "../utils/imageCompress";
import { findLinkedEmailAndAvatarForAthlete } from "../lib/firebaseService";
import { VIETNAM_PROVINCES } from "../utils/provinces";
import { PRESET_COUNTRIES } from "../utils/countries";

/** Thêm VĐV từ hệ thống */
export function AmAddSystemAthleteModal(props: Record<string, any>) {
  const { athletes, currentActiveAthletes, handleAddVscToTournament, isAddSystemAthleteModalOpen, language, setIsAddSystemAthleteModalOpen, setSysAthCategories, setSysAthIsPrimary, setSystemAthleteSearchTerm, sysAthCategories, sysAthIsPrimary, systemAthleteSearchTerm, vscSystemAthletes } = props;
  return (
    <>{isAddSystemAthleteModalOpen && typeof document !== "undefined" && createPortal(
        <div 
          className="fixed inset-0 bg-slate-950/75 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-fadeIn text-slate-800 dark:text-slate-100"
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
                    {language === "en" ? "Add System Athlete" : "Thêm VĐV Hệ Thống Vào Giải"}
                  </h3>
                  <p className="text-[10.5px] text-slate-400 dark:text-slate-500 mt-0.5">
                    {language === "en" ? "Select registered athletes from VSC database to join this tournament" : "Chọn các VĐV chính thức từ cơ sở dữ liệu VSC để thêm vào giải đấu"}
                  </p>
                </div>
              </div>
              <button 
                onClick={() => setIsAddSystemAthleteModalOpen(false)}
                className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer transition-colors"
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
                  placeholder={language === "en" ? "Search system athletes by Name, ID, Province..." : "Tìm kiếm VĐV hệ thống theo Tên, Mã số, Tỉnh thành..."}
                  value={systemAthleteSearchTerm}
                  onChange={(e) => setSystemAthleteSearchTerm(e.target.value)}
                  className="w-full pl-9 pr-8 py-2 text-xs bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-800 rounded-xl focus:outline-none focus:ring-1 focus:ring-indigo-500 focus:bg-white dark:focus:bg-slate-950 transition-all text-slate-800 dark:text-slate-100"
                />
                {systemAthleteSearchTerm && (
                  <button 
                    onClick={() => setSystemAthleteSearchTerm("")}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 p-0.5 hover:bg-slate-200 dark:hover:bg-slate-800 text-slate-400 rounded"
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
                const query = systemAthleteSearchTerm.toLowerCase().trim();
                const filteredList = vscSystemAthletes.filter(ath => 
                  ath.name.toLowerCase().includes(query) ||
                  ath.id.toLowerCase().includes(query) ||
                  (ath.province && ath.province.toLowerCase().includes(query)) ||
                  (ath.team && ath.team.toLowerCase().includes(query))
                );

                if (filteredList.length === 0) {
                  return (
                    <div className="py-12 text-center text-slate-400 italic text-xs">
                      {language === "en" ? "No matching athletes found" : "Không tìm thấy vận động viên nào phù hợp"}
                    </div>
                  );
                }

                return filteredList.map(ath => {
                  const isAdded = currentActiveAthletes.some(a => a.id.trim().toLowerCase() === ath.id.trim().toLowerCase()) ||
                                  athletes.some(a => a.id.trim().toLowerCase() === ath.id.trim().toLowerCase());
                  return (
                    <div 
                      key={ath.id} 
                      className="p-3 bg-white dark:bg-slate-900 border border-slate-200/60 dark:border-slate-800 rounded-2xl flex items-center justify-between gap-3 shadow-sm"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <img 
                          src={ath.avatarUrl || AVATAR_MALE} 
                          alt={ath.name} 
                          className="w-11 h-11 rounded-full object-cover border border-slate-200 dark:border-slate-800 shrink-0"
                          referrerPolicy="no-referrer"
                        />
                        <div className="min-w-0">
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
                            <div className="flex flex-col gap-0.5 min-w-[120px]">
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
                              onClick={() => handleAddVscToTournament(
                                ath, 
                                sysAthCategories[ath.id] || "Nghiệp dư", 
                                sysAthIsPrimary[ath.id] || false
                              )}
                              className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-xl transition-all shadow-xs cursor-pointer active:scale-95 flex items-center gap-1"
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
            <div className="p-4 border-t border-slate-150 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/40 flex justify-end shrink-0">
              <button
                type="button"
                onClick={() => setIsAddSystemAthleteModalOpen(false)}
                className="px-4 py-2 bg-slate-200 dark:bg-slate-800 hover:bg-slate-300 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 text-xs font-bold rounded-xl cursor-pointer transition-all"
              >
                {language === "en" ? "Close" : "Đóng"}
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}</>
  );
}

/** Hộp thoại tạo / sửa / xem hồ sơ VĐV */
export function AmAthleteFormModal(props: Record<string, any>) {
  const { clubs, currentActiveAthletes, currentRoster, currentUser, detailAvatarUrl, duplicateSysMatch, formAvatarUrl, formCategory, formCountry, formCountryCode, formDob, formEmail, formGender, formHometown, formId, formIdCard, formIsPrimaryTeam, formName, formProvince, formStatus, formTeam, getCountryEmoji, handleAddVscToTournament, handleCountryChange, handleLoadCloudProfile, handleNotifyAthlete, handleSave, handleStartEdit, isConfirmingDelete, isCreating, isEditing, isVscTab, language, selectedAthlete, selectedAthleteSystemProfile, setAthletes, setCurrentActiveAthletes, setDuplicateSysMatch, setFormAvatarUrl, setFormCategory, setFormCountry, setFormDob, setFormEmail, setFormGender, setFormHometown, setFormId, setFormIdCard, setFormIsPrimaryTeam, setFormName, setFormProvince, setFormStatus, setFormTeam, setIsConfirmingDelete, setIsCreating, setIsEditing, setLeftTab, setSelectedAthlete, setValidationError, validationError, vscSystemAthletes } = props;
  return (
    <>{(isCreating || isEditing || selectedAthlete) && typeof document !== "undefined" && createPortal(
        <div 
          className="fixed inset-0 bg-slate-950/70 backdrop-blur-sm flex items-center justify-center p-4 z-50 animate-fadeIn"
          onClick={() => {
            setIsCreating(false);
            setSelectedAthlete(null);
            setIsEditing(false);
            setIsConfirmingDelete(false);
          }}
        >
          <div 
            className="bg-white dark:bg-slate-900 rounded-3xl shadow-2xl max-w-2xl w-full max-h-[92vh] overflow-y-auto border border-slate-210 dark:border-slate-800 animate-scaleUp relative p-5 sm:p-7 flex flex-col gap-4 text-slate-800 dark:text-slate-200"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Top Close Button for convenient mobile touch */}
            <button
              type="button"
              onClick={() => {
                setIsCreating(false);
                setSelectedAthlete(null);
                setIsEditing(false);
                setIsConfirmingDelete(false);
              }}
              className="absolute top-4 right-4 p-2 rounded-full text-slate-400 hover:text-slate-650 dark:hover:text-slate-202 hover:bg-slate-105 dark:hover:bg-slate-800 transition-all z-20 cursor-pointer"
              title="Đóng cửa sổ"
            >
              <X className="w-5 h-5 font-bold" />
            </button>

            {/* NESTED CONTENT FORM OR VIEW CARD */}
            {(isCreating || isEditing) ? (
              <form 
                onSubmit={handleSave}
                className="flex flex-col gap-5 mt-2"
              >
            <div className="flex justify-between items-center pb-2 border-b border-gray-100">
              <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <Edit3 className="w-4.5 h-4.5 text-blue-600" />
                {isCreating ? "Thêm Hồ Sơ Vận Động Viên Mới" : "Cập Nhật Chi Tiết Hồ Sơ"}
              </h3>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setIsCreating(false);
                    setIsEditing(false);
                  }}
                  className="p-1 px-3 bg-gray-100 hover:bg-gray-200 text-gray-600 rounded text-xs font-semibold flex items-center gap-1 transition-all"
                >
                  <X className="w-3 h-3" /> Hủy bỏ
                </button>
              </div>
            </div>

            {validationError && (
              <div className="p-3 bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-900 text-rose-800 dark:text-rose-200 rounded-xl text-xs font-semibold leading-relaxed shadow-sm animate-fadeIn flex flex-col gap-2">
                <div className="flex items-start gap-2">
                  <span className="text-base leading-none">⚠️</span>
                  <div className="flex-1">{validationError}</div>
                </div>
                {duplicateSysMatch && !isVscTab && (
                  <div className="mt-1 pt-2 border-t border-rose-200 dark:border-rose-800/60 flex flex-wrap items-center justify-between gap-2">
                    <span className="text-[11px] font-bold text-slate-700 dark:text-slate-300">
                      👉 Gợi ý: Nạp trực tiếp VĐV <strong>"{duplicateSysMatch.name}"</strong> (ID: {duplicateSysMatch.id}) vào giải đấu:
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        handleAddVscToTournament(duplicateSysMatch);
                        setIsCreating(false);
                        setDuplicateSysMatch(null);
                        setValidationError("");
                      }}
                      className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-extrabold flex items-center gap-1.5 shadow transition-all cursor-pointer hover:scale-105 active:scale-95"
                    >
                      <PlusCircle className="w-4 h-4" /> Thêm ngay VĐV này vào giải
                    </button>
                  </div>
                )}
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              
              {/* Avatar section selection */}
              <div className="flex flex-col items-center text-center gap-3 md:border-r md:pr-4 border-gray-100">
                <span className="text-[11px] font-bold text-gray-500 uppercase tracking-wider">Hình ảnh đại diện</span>
                
                <div className="relative group cursor-pointer w-24 h-24 rounded-full overflow-hidden border-2 border-blue-500 shadow-md shrink-0 flex items-center justify-center bg-slate-50">
                  <img 
                    src={formAvatarUrl || AVATAR_MALE} 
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
                                setFormAvatarUrl(compressed);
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
                    <span>Chọn ảnh từ thiết bị</span>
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
                                setFormAvatarUrl(compressed);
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
                      if (!formEmail || !formEmail.trim()) {
                        alert(language === "en" 
                          ? "Please enter/provide the athlete's Email first!" 
                          : "Vui lòng nhập Email của hồ sơ vận động viên trước để đồng bộ ảnh đại diện!"
                        );
                        return;
                      }
                      const emailTrimmed = formEmail.trim().toLowerCase();

                      try {
                        const result = await findLinkedEmailAndAvatarForAthlete(formId, formName, emailTrimmed);
                        if (result && result.avatarUrl) {
                          setFormAvatarUrl(result.avatarUrl);
                          alert(language === "en" 
                            ? `Successfully synced Google avatar for email "${emailTrimmed}"!` 
                            : `Đã đồng bộ thành công ảnh đại diện Google từ email "${emailTrimmed}"!`
                          );
                        } else {
                          // Fallback to active user session if emails match and user has photoURL
                          if (currentUser?.email && emailTrimmed === currentUser.email.toLowerCase() && currentUser.photoURL) {
                            setFormAvatarUrl(currentUser.photoURL);
                            alert(language === "en" 
                              ? `Successfully synced Google avatar from your active session!` 
                              : `Đã đồng bộ thành công ảnh đại diện Google từ phiên đăng nhập hiện tại của bạn!`
                            );
                            return;
                          }
                          alert(language === "en" 
                            ? `Could not find any Google account or avatar linked with email "${emailTrimmed}".` 
                            : `Không tìm thấy tài khoản Google hoặc ảnh đại diện nào khớp với email "${emailTrimmed}".`
                          );
                        }
                      } catch (e) {
                        console.error(e);
                        alert(language === "en" ? "Error syncing Google avatar." : "Lỗi khi đồng bộ ảnh đại diện Google.");
                      }
                    }}
                    title={language === "en" ? "Sync Google avatar" : "Đồng bộ ảnh đại diện từ Google"}
                    className="p-1 rounded bg-blue-50 hover:bg-blue-100 text-blue-600 transition-colors flex items-center justify-center active:scale-95 transition-all"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                  </button>
                </div>

                <div className="w-full mt-1">
                  <span className="text-[10px] text-gray-400 block mb-1">
                    Hoặc nhập URL ảnh phía dưới:
                  </span>
                  <input
                    type="text"
                    value={formAvatarUrl}
                    onChange={(e) => setFormAvatarUrl(e.target.value)}
                    placeholder="https://example.com/avatar.jpg"
                    className="w-full px-2 py-1 text-[11px] bg-slate-50 border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-blue-500"
                  />
                </div>

                {/* Preset Avatar Selection */}
                <span className="text-[10px] text-gray-400 block mt-3 mb-1">
                  Chọn ảnh mẫu trống (Nam/Nữ):
                </span>
                <div className="flex gap-4 justify-center w-full mt-1">
                  {PRESET_AVATARS.map((url, i) => {
                    const isMale = i === 0;
                    return (
                      <button
                        key={i}
                        type="button"
                        onClick={() => setFormAvatarUrl(url)}
                        className={`relative rounded-xl p-2 flex flex-col items-center gap-1 border transition-all w-24 ${
                          formAvatarUrl === url 
                            ? "border-blue-500 bg-blue-50 text-blue-700 font-bold" 
                            : "border-slate-250 hover:bg-slate-50 text-slate-500"
                        }`}
                      >
                        <img 
                          src={url} 
                          alt={isMale ? "Nam" : "Nữ"} 
                          referrerPolicy="no-referrer" 
                          className="w-10 h-10 rounded-full object-cover border border-slate-200 shadow-sm" 
                        />
                        <span className="text-[10px] font-semibold">{isMale ? "Trống Nam" : "Trống Nữ"}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Form Input fields */}
              <div className="md:col-span-2 grid grid-cols-1 sm:grid-cols-2 gap-4">
                
                {/* ID code */}
                <div>
                  <label className="block text-[11px] font-semibold text-gray-500 uppercase mb-1 flex items-center gap-1">
                    Mã số VĐV (ID): <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={formId}
                    onChange={(e) => {
                      setFormId(e.target.value);
                      setValidationError("");
                      setDuplicateSysMatch(null);
                    }}
                    placeholder="e.g. 0004"
                    disabled={!isVscTab}
                    className={`w-full px-3 py-1.5 text-sm border rounded-lg focus:outline-none focus:ring-1 focus:ring-blue-500 font-mono font-bold ${
                      !isVscTab
                        ? "bg-slate-100 text-slate-500 border-gray-200 cursor-not-allowed select-none opacity-80"
                        : "bg-slate-50 border border-gray-300 text-slate-900"
                    }`}
                  />
                  {(() => {
                    if (!formId.trim()) return null;
                    const trimmedId = formId.trim().toLowerCase();
                    const liveSys = vscSystemAthletes.find(
                      (a) => a.id.trim().toLowerCase() === trimmedId && (!selectedAthlete || selectedAthlete.id.trim().toLowerCase() !== a.id.trim().toLowerCase())
                    );
                    const liveRoster = currentRoster.find(
                      (a) => a.id.trim().toLowerCase() === trimmedId && (!selectedAthlete || selectedAthlete.id.trim().toLowerCase() !== a.id.trim().toLowerCase())
                    );
                    const liveActive = (currentActiveAthletes || []).find(
                      (a) => a.id.trim().toLowerCase() === trimmedId && (!selectedAthlete || selectedAthlete.id.trim().toLowerCase() !== a.id.trim().toLowerCase())
                    );

                    if (isCreating && liveSys && !isVscTab) {
                      return (
                        <div className="mt-2 p-2 bg-amber-50 dark:bg-amber-950/60 border border-amber-300 dark:border-amber-800 rounded-lg text-[11px] text-amber-900 dark:text-amber-200 flex flex-col gap-1.5 shadow-sm">
                          <div>
                            ⚠️ ID <strong>"{liveSys.id}"</strong> trùng với VĐV <strong>"{liveSys.name}"</strong> ({liveSys.team || "Chưa có CLB"}) trên Hệ thống VSC.
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              handleAddVscToTournament(liveSys);
                              setIsCreating(false);
                              setDuplicateSysMatch(null);
                              setValidationError("");
                            }}
                            className="py-1 px-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded font-bold text-[11px] flex items-center justify-center gap-1 cursor-pointer transition-all active:scale-95 shadow"
                          >
                            <PlusCircle className="w-3.5 h-3.5" /> Nạp VĐV "{liveSys.name}" vào giải ngay
                          </button>
                        </div>
                      );
                    }

                    if (isCreating && liveSys && isVscTab) {
                      return (
                        <p className="mt-1 text-[11px] font-bold text-rose-600 dark:text-rose-400">
                          ⚠️ Mã ID này đã thuộc về VĐV "{liveSys.name}" trên Hệ thống VSC. Vui lòng đổi ID khác.
                        </p>
                      );
                    }

                    if (isCreating && !liveSys && (liveRoster || liveActive)) {
                      const matchName = (liveRoster || liveActive)?.name;
                      return (
                        <p className="mt-1 text-[11px] font-bold text-rose-600 dark:text-rose-400">
                          ⚠️ Mã ID này đã thuộc về VĐV "{matchName}" trong danh sách giải đấu. Vui lòng đổi ID khác.
                        </p>
                      );
                    }

                    if (isEditing && selectedAthlete && selectedAthlete.id.trim().toLowerCase() !== trimmedId && (liveSys || liveRoster || liveActive)) {
                      const matchName = (liveSys || liveRoster || liveActive)?.name;
                      return (
                        <p className="mt-1 text-[11px] font-bold text-rose-600 dark:text-rose-400">
                          ⚠️ Mã ID này đã thuộc về VĐV "{matchName}". Vui lòng đổi ID khác.
                        </p>
                      );
                    }

                    return null;
                  })()}
                </div>

                {/* Full name */}
                <div>
                  <label className="block text-[11px] font-semibold text-gray-500 uppercase mb-1 flex items-center gap-1">
                    Họ và Tên: <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={formName}
                    onChange={(e) => setFormName(e.target.value)}
                    placeholder="Nguyễn Văn A"
                    className="w-full px-3 py-1.5 text-sm bg-slate-50 border border-gray-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-blue-500 font-bold"
                  />
                </div>

                {/* Email liên kết (Tra cứu Cloud) */}
                <div className="col-span-1 sm:col-span-2 bg-slate-100/50 dark:bg-slate-900/60 p-3.5 rounded-xl border border-slate-200 dark:border-slate-800">
                  <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">
                    Email tài khoản Cloud (Tùy chọn):
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="email"
                      value={formEmail}
                      onChange={(e) => setFormEmail(e.target.value)}
                      placeholder="vdv_clb@gmail.com"
                      className="flex-1 px-3 py-1.5 text-sm bg-white dark:bg-slate-950 border border-slate-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-blue-500"
                    />
                    <button
                      type="button"
                      onClick={() => handleLoadCloudProfile(formEmail)}
                      className="px-3 bg-indigo-55 hover:bg-indigo-600 text-indigo-100 dark:bg-indigo-950 dark:hover:bg-indigo-900 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800 rounded-lg text-xs font-bold flex items-center gap-1 transition-all active:scale-95 cursor-pointer"
                    >
                      <RefreshCw className="w-3.5 h-3.5 text-indigo-200 animate-pulse" /> Tra cứu Cloud
                    </button>
                  </div>
                  <p className="text-[10px] text-gray-500 mt-1">
                    Nếu vận động viên đã có hồ sơ cá nhân trên Cloud, nhấp <strong>"Tra cứu Cloud"</strong> để tự động điền nhanh toàn bộ ảnh đại diện, số CCCD, ngày sinh, địa chỉ, tỉnh thành và câu lạc bộ!
                  </p>
                </div>

                {/* Gender */}
                <div>
                  <label className="block text-[11px] font-semibold text-gray-500 uppercase mb-1">
                    Giới tính:
                  </label>
                  <select
                    value={formGender}
                    onChange={(e) => setFormGender(e.target.value)}
                    className="w-full px-3 py-1.5 text-sm bg-slate-50 border border-gray-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-blue-500 font-bold"
                  >
                    <option value="Nam">Nam</option>
                    <option value="Nữ">Nữ</option>
                  </select>
                </div>

                {/* Team CLB */}
                <div>
                  <label className="block text-[11px] font-semibold text-gray-500 uppercase mb-1">
                    Câu lạc bộ / Đội tuyển:
                  </label>
                  {clubs.length === 0 ? (
                    <div className="text-xs text-amber-600 dark:text-amber-400 font-medium bg-amber-50 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-900 rounded-lg p-2.5 flex flex-col gap-1.5 font-sans leading-relaxed">
                      <span>⚠️ Chưa có câu lạc bộ nào trong danh sách.</span>
                      <button
                        type="button"
                        onClick={() => {
                          setLeftTab("clubs");
                          setIsCreating(false);
                          setIsEditing(false);
                          setSelectedAthlete(null);
                        }}
                        className="text-left text-indigo-600 dark:text-indigo-400 hover:underline font-extrabold cursor-pointer"
                      >
                        Nhấp vào đây để sang thẻ Câu Lạc Bộ tạo trước!
                      </button>
                    </div>
                  ) : (
                    <select
                      value={formTeam}
                      onChange={(e) => setFormTeam(e.target.value)}
                      className="w-full px-3 py-1.5 text-sm bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-800 rounded-lg focus:outline-none focus:ring-1 focus:ring-blue-500 font-extrabold text-slate-800 dark:text-slate-100"
                    >
                      <option value="">-- Chọn Câu lạc bộ --</option>
                      {clubs.map(c => (
                        <option key={c.id} value={c.name}>
                          {c.name} {c.province ? `(${c.province})` : ""}
                        </option>
                      ))}
                    </select>
                  )}
                  <div className="mt-1.5 flex items-center">
                    <label className="flex items-center gap-1.5 cursor-pointer text-[11px] font-semibold text-indigo-800 bg-indigo-50/70 dark:bg-slate-900/40 border border-indigo-150 py-1 px-2 rounded-lg leading-none select-none">
                      <input
                        type="checkbox"
                        checked={formIsPrimaryTeam}
                        onChange={(e) => setFormIsPrimaryTeam(e.target.checked)}
                        className="rounded border-indigo-300 text-indigo-600 focus:ring-indigo-500 w-3.5 h-3.5 cursor-pointer"
                      />
                      <span>Bắn chính cho Đội/CLB</span>
                    </label>
                  </div>
                </div>

                {/* ID Card / Passport */}
                <div>
                  <label className="block text-[11px] font-semibold text-gray-500 uppercase mb-1">
                    Căn cước / Hộ chiếu:
                  </label>
                  <input
                    type="text"
                    value={formIdCard}
                    onChange={(e) => setFormIdCard(e.target.value)}
                    placeholder="Số CMND/CCCD/Passport"
                    className="w-full px-3 py-1.5 text-sm bg-slate-50 border border-gray-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-blue-500 font-mono"
                  />
                </div>

                {/* DOB */}
                <div>
                  <label className="block text-[11px] font-semibold text-gray-500 uppercase mb-1">
                    Ngày tháng năm sinh:
                  </label>
                  <div className="relative">
                    <Calendar className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="date"
                      value={formDob}
                      onChange={(e) => setFormDob(e.target.value)}
                      className="w-full pl-9 pr-3 py-1.5 text-sm bg-slate-50 border border-gray-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-blue-500"
                    />
                  </div>
                </div>

                {/* Hometown */}
                <div>
                  <label className="block text-[11px] font-semibold text-gray-500 uppercase mb-1">
                    Quê quán / Nguyên quán:
                  </label>
                  <input
                    type="text"
                    value={formHometown}
                    onChange={(e) => setFormHometown(e.target.value)}
                    placeholder="Trực Ninh, Nam Định"
                    className="w-full px-3 py-1.5 text-sm bg-slate-50 border border-gray-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-blue-500"
                  />
                </div>

                {/* Province / City */}
                <div>
                  <label className="block text-[11px] font-semibold text-gray-500 uppercase mb-1">
                    Tỉnh / Thành phố hiện tại:
                  </label>
                  <select
                    value={formProvince && !VIETNAM_PROVINCES.includes(formProvince) ? "Khác" : formProvince}
                    onChange={(e) => {
                      const val = e.target.value;
                      if (val === "Khác") {
                        setFormProvince("Nước Ngoài");
                      } else {
                        setFormProvince(val);
                      }
                    }}
                    className="w-full px-3 py-1.5 text-sm bg-slate-50 border border-gray-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-blue-500 font-bold"
                  >
                    <option value="">-- Chọn Tỉnh / Thành phố --</option>
                    {VIETNAM_PROVINCES.map((prov) => (
                      <option key={prov} value={prov}>{prov}</option>
                    ))}
                    <option value="Khác">Khác (Tự nhập)</option>
                  </select>
                  {(formProvince === "Khác" || (formProvince && !VIETNAM_PROVINCES.includes(formProvince))) && (
                    <input
                      type="text"
                      value={formProvince === "Khác" ? "" : formProvince}
                      onChange={(e) => setFormProvince(e.target.value)}
                      placeholder="Nhập tỉnh thành khác..."
                      className="mt-2 w-full px-3 py-1.5 text-sm bg-slate-50 border border-gray-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-blue-500 font-bold"
                    />
                  )}
                </div>

                {/* Country with mini flag selector */}
                <div>
                  <label className="block text-[11px] font-semibold text-gray-500 uppercase mb-1 flex items-center gap-1">
                    Quốc gia: {getCountryEmoji(formCountryCode)}
                  </label>
                  <select
                    value={formCountryCode}
                    onChange={handleCountryChange}
                    className="w-full px-3 py-1.5 text-sm bg-slate-50 border border-gray-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-blue-500"
                  >
                    {PRESET_COUNTRIES.map((c) => (
                      <option key={c.code} value={c.code}>
                        {c.emoji} {c.name}
                      </option>
                    ))}
                  </select>

                  {formCountryCode === "OTHER" && (
                    <div className="mt-2 animate-fadeIn">
                      <label className="block text-[10px] text-gray-400 mb-1 font-semibold">
                        Tự nhập tên quốc gia:
                      </label>
                      <input
                        type="text"
                        value={formCountry}
                        onChange={(e) => setFormCountry(e.target.value)}
                        placeholder="e.g. Vương quốc Anh, Canada..."
                        required
                        className="w-full px-3 py-1.5 text-sm bg-slate-50 border border-blue-400 rounded-lg focus:outline-none focus:ring-1 focus:ring-blue-500 font-bold"
                      />
                    </div>
                  )}
                </div>

                {/* Attendance Status */}
                <div>
                  <label className="block text-[11px] font-semibold text-gray-500 uppercase mb-1 flex items-center gap-1">
                    Trạng thái điểm danh:
                  </label>
                  <select
                    value={formStatus}
                    onChange={(e) => setFormStatus(e.target.value)}
                    className="w-full px-3 py-1.5 text-sm bg-slate-50 border border-gray-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-blue-500 font-bold"
                  >
                    <option value="Thi đấu">Thi đấu</option>
                    <option value="Bỏ thi">Bỏ thi</option>
                  </select>
                </div>

                {/* Category Selection */}
                <div>
                  <label className="block text-[11px] font-semibold text-gray-500 uppercase mb-1 flex items-center gap-1 text-indigo-600">
                    Phân hạng thi đấu:
                  </label>
                  <select
                    value={formCategory}
                    onChange={(e) => setFormCategory(e.target.value)}
                    className="w-full px-3 py-1.5 text-sm bg-slate-50 border border-indigo-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-indigo-500 font-bold text-indigo-800"
                  >
                    <option value="Nghiệp dư">Nghiệp dư</option>
                    <option value="Chuyên nghiệp">Chuyên nghiệp</option>
                    <option value="Lão tướng">Lão tướng</option>
                    <option value="Trẻ em">Trẻ em</option>
                  </select>
                </div>



              </div>

            </div>

            {/* Bottom Actions Form */}
            <div className="pt-4 border-t border-gray-100 flex justify-end gap-2.5">
              <button
                type="button"
                onClick={() => {
                  setIsCreating(false);
                  setIsEditing(false);
                }}
                className="py-1.5 px-4 border border-gray-300 text-slate-700 rounded-lg text-sm font-semibold hover:bg-slate-50 hover:text-slate-900 transition-all cursor-pointer"
              >
                Hủy
              </button>
              <button
                type="submit"
                className="py-1.5 px-6 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm font-bold flex items-center gap-1.5 shadow-sm transition-all cursor-pointer"
              >
                <Check className="w-4 h-4" /> 
                {isCreating ? "Đăng ký vận động viên" : "Lưu Thay Đổi"}
              </button>
            </div>
          </form>
        ) : selectedAthlete ? (
          /* Profile Detail View card - clean elegant display */
          <div className="bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 rounded-2xl p-5 sm:p-6 shadow-sm flex flex-col gap-6">
              
              {/* Core Header with Controls */}
              <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center border-b pb-4 gap-3">
                <div className="flex items-center gap-4">
                  <img 
                    src={detailAvatarUrl} 
                    alt={selectedAthlete.name} 
                    referrerPolicy="no-referrer"
                    className="w-16 h-16 rounded-full object-cover border-2 border-indigo-100 shadow-md shrink-0"
                  />

                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-bold font-mono text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded">
                      ID: {selectedAthlete.id}
                    </span>
                    <span className="text-sm bg-slate-50 text-slate-500 font-mono">
                      {getCountryEmoji(selectedAthlete.countryCode)} {selectedAthlete.country || "Việt Nam"}
                    </span>
                  </div>
                  <h3 className="text-xl font-extrabold text-slate-900 mt-1">
                    {selectedAthlete.name}
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5 font-medium flex items-center gap-2">
                    <span>{selectedAthlete.team ? `Đơn vị: ${selectedAthlete.team}` : "Vận động viên tự do"}</span>
                    <span className="text-gray-300">•</span>
                    <span>Giới tính: <strong className="font-bold text-slate-700">{selectedAthlete.gender || "Nam"}</strong></span>
                  </p>
                </div>
              </div>

              {/* Action buttons */}
              <div className="flex flex-wrap items-center gap-2 ml-auto sm:ml-0 self-end sm:self-center">
                {isVscTab ? (
                  <button
                    type="button"
                    onClick={() => handleAddVscToTournament(selectedAthlete)}
                    className="py-1.5 px-3 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold flex items-center gap-1 transition-colors cursor-pointer shadow-sm"
                    title={language === "en" ? "Add this athlete to the current active tournament roster" : "Thêm VĐV này vào danh sách giải thi đấu hiện tại"}
                  >
                    <PlusCircle className="w-3.5 h-3.5" /> {language === "en" ? "Add to Active" : "Thêm vào giải"}
                  </button>
                ) : isConfirmingDelete ? (
                  <div className="flex items-center gap-1.5 bg-rose-50 border border-rose-200 p-1 px-1.5 rounded-lg animate-fadeIn text-[11px] font-bold text-rose-800">
                    <span className="uppercase tracking-wider mr-1 text-[10px]">Xác nhận xóa?</span>
                    <button
                      type="button"
                      onClick={() => {
                        setAthletes((prev) => prev.filter((a) => a.id !== selectedAthlete.id));
                        setCurrentActiveAthletes((prev) => prev.filter((a) => a.id !== selectedAthlete.id));
                        
                        // Send real-time notification to the removed athlete
                        if (selectedAthlete.email) {
                          handleNotifyAthlete(selectedAthlete.email, "removed");
                        }

                        setSelectedAthlete(null);
                        setIsEditing(false);
                        setIsCreating(false);
                        setIsConfirmingDelete(false);
                      }}
                      className="py-1 px-2.5 bg-rose-600 hover:bg-rose-700 text-white rounded text-[11px] font-black cursor-pointer leading-none transition-colors"
                    >
                      {language === "en" ? "Delete" : "Xóa"}
                    </button>
                    <button
                      type="button"
                      onClick={() => setIsConfirmingDelete(false)}
                      className="py-1 px-2.5 bg-gray-200 hover:bg-gray-300 text-slate-700 rounded text-[11px] font-bold cursor-pointer leading-none transition-colors"
                    >
                      {language === "en" ? "Cancel" : "Hủy"}
                    </button>
                  </div>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={() => handleStartEdit(selectedAthlete)}
                      className="py-1.5 px-3 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 rounded-lg text-xs font-bold flex items-center gap-1 border border-indigo-150 transition-colors cursor-pointer"
                    >
                      <Edit3 className="w-3.5 h-3.5" /> {language === "en" ? "Edit Profile" : "Chỉnh sửa hồ sơ"}
                    </button>
                    
                    <button
                      type="button"
                      onClick={() => setIsConfirmingDelete(true)}
                      className="py-1.5 px-3 bg-rose-50 hover:bg-rose-100 text-rose-600 rounded-lg text-xs font-bold flex items-center gap-1 border border-rose-150 transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" /> Xóa hồ sơ
                    </button>
                  </>
                )}
              </div>
            </div>

            {/* Structured details display */}
            <div>
              <h4 className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-3">Thông tin chi tiết pháp lý & cá nhân</h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-4">
                
                {/* ID Card */}
                <div className="flex items-start gap-2.5">
                  <CreditCard className="w-4.5 h-4.5 text-gray-400 mt-0.5 shrink-0" />
                  <div>
                    <span className="text-[10px] uppercase font-bold text-gray-400 block tracking-wide">Giấy tờ tùy thân (Căn cước / Passport)</span>
                    <span className="text-sm text-slate-800 font-semibold font-mono">
                      {selectedAthlete.idCard || <span className="text-gray-300 italic font-mono font-normal">Chưa cập nhật</span>}
                    </span>
                  </div>
                </div>

                {/* Day of birth */}
                <div className="flex items-start gap-2.5">
                  <Calendar className="w-4.5 h-4.5 text-gray-400 mt-0.5 shrink-0" />
                  <div>
                    <span className="text-[10px] uppercase font-bold text-gray-400 block tracking-wide">Ngày tháng năm sinh</span>
                    <span className="text-sm text-slate-800 font-semibold">
                      {selectedAthlete.dob ? (
                        new Date(selectedAthlete.dob).toLocaleDateString("vi-VN", {
                          day: "2-digit",
                          month: "2-digit",
                          year: "numeric"
                        })
                      ) : (
                        <span className="text-gray-300 italic font-normal">Chưa cập nhật</span>
                      )}
                    </span>
                  </div>
                </div>

                {/* Hometown */}
                <div className="flex items-start gap-2.5">
                  <MapPin className="w-4.5 h-4.5 text-gray-400 mt-0.5 shrink-0" />
                  <div>
                    <span className="text-[10px] uppercase font-bold text-gray-400 block tracking-wide">Quê quán (Nguyên quán)</span>
                    <span className="text-sm text-slate-800 font-semibold">
                      {selectedAthlete.hometown || <span className="text-gray-300 italic font-normal">Chưa cập nhật</span>}
                    </span>
                  </div>
                </div>

                 {/* Province / city */}
                <div className="flex items-start gap-2.5">
                  <MapPin className="w-4.5 h-4.5 text-gray-400 mt-0.5 shrink-0" />
                  <div>
                    <span className="text-[10px] uppercase font-bold text-gray-400 block tracking-wide">Tỉnh / Thành phố đang thi đấu</span>
                    <span className="text-sm text-slate-800 font-semibold">
                      {selectedAthlete.province || <span className="text-gray-300 italic font-normal">Chưa cập nhật</span>}
                    </span>
                  </div>
                </div>

                {/* Attendance Status */}
                <div className="flex items-start gap-2.5">
                  <UserCheck className="w-4.5 h-4.5 text-gray-400 mt-0.5 shrink-0" />
                  <div>
                    <span className="text-[10px] uppercase font-bold text-gray-400 block tracking-wide">Trạng thái điểm danh</span>
                    <span className={`text-sm font-bold inline-block rounded ${
                      selectedAthlete.status === "Bỏ thi" 
                        ? "text-rose-600 bg-rose-50 px-1.5 py-0.5 dark:bg-rose-950/20 dark:text-rose-400" 
                        : "text-emerald-700 bg-emerald-50 px-1.5 py-0.5 dark:bg-emerald-950/20 dark:text-emerald-400"
                    }`}>
                      {selectedAthlete.status || "Thi đấu"}
                    </span>
                  </div>
                </div>

              </div>
            </div>

            {/* Cấu hình Trang bị & Kỹ thuật */}
            <div className="mt-6 pt-5 border-t border-slate-100 dark:border-slate-800">
              <h4 className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-3 flex items-center gap-1.5">
                🎯 Cấu hình Trang bị & Kỹ thuật (Gear & Tech)
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-4">
                {/* Tên loại ná */}
                <div>
                  <span className="text-[10px] uppercase font-bold text-gray-400 block tracking-wide">Tên loại ná</span>
                  <span className="text-sm text-indigo-600 dark:text-indigo-400 font-bold">
                    {selectedAthleteSystemProfile?.gearSlingName || selectedAthlete.gearSlingName || <span className="text-gray-300 italic font-normal">Chưa cập nhật</span>}
                  </span>
                </div>

                {/* Độ rộng chạc */}
                <div>
                  <span className="text-[10px] uppercase font-bold text-gray-400 block tracking-wide">Độ rộng chạc</span>
                  <span className="text-sm text-slate-800 dark:text-slate-200 font-semibold">
                    {selectedAthleteSystemProfile?.gearForkWidth ? `${selectedAthleteSystemProfile.gearForkWidth} cm` : (selectedAthlete.gearForkWidth ? `${selectedAthlete.gearForkWidth} cm` : <span className="text-gray-300 italic font-normal">Chưa cập nhật</span>)}
                  </span>
                </div>

                {/* Khổ thun sử dụng */}
                <div>
                  <span className="text-[10px] uppercase font-bold text-gray-400 block tracking-wide">Khổ thun sử dụng</span>
                  <span className="text-sm text-slate-800 dark:text-slate-200 font-semibold">
                    {selectedAthleteSystemProfile?.gearBandSpec || selectedAthlete.gearBandSpec || <span className="text-gray-300 italic font-normal">Chưa cập nhật</span>}
                  </span>
                </div>

                {/* Bi sử dụng */}
                <div>
                  <span className="text-[10px] uppercase font-bold text-gray-400 block tracking-wide">Bi sử dụng</span>
                  <span className="text-sm text-slate-800 dark:text-slate-200 font-semibold">
                    {selectedAthleteSystemProfile?.gearAmmoSize ? `${selectedAthleteSystemProfile.gearAmmoSize} mm` : (selectedAthlete.gearAmmoSize ? `${selectedAthlete.gearAmmoSize} mm` : <span className="text-gray-300 italic font-normal">Chưa cập nhật</span>)}
                  </span>
                </div>

                {/* Tư thế bắn */}
                <div className="sm:col-span-2">
                  <span className="text-[10px] uppercase font-bold text-gray-400 block tracking-wide">Tư thế bắn</span>
                  <span className="text-sm text-slate-800 dark:text-slate-200 font-semibold">
                    {selectedAthleteSystemProfile?.gearStance || selectedAthlete.gearStance || <span className="text-gray-300 italic font-normal">Chưa cập nhật</span>}
                  </span>
                </div>
              </div>
            </div>

          </div>
            ) : null}
          </div>
        </div>,
        document.body
      )}</>
  );
}

/** Xác nhận xóa VĐV */
export function AmDeleteAthleteConfirm(props: Record<string, any>) {
  const { activeHistoryId, athleteToDelete, currentTournamentDoc, handleNotifyAthlete, selectedAthlete, setActiveIndividualAthletes, setAthleteToDelete, setAthletes, setCurrentActiveAthletes, setInputAthletes, setIsCreating, setIsEditing, setNotification, setSelectedAthlete, setTeamAthletes, setTeamInputAthletes, updateOnlineTournament } = props;
  return (
    <>{athleteToDelete && typeof document !== "undefined" && createPortal(
        <div 
          className="fixed inset-0 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-fadeIn"
          onClick={() => setAthleteToDelete(null)}
        >
          <div 
            className="bg-white dark:bg-slate-900 rounded-2xl shadow-xl max-w-md w-full border border-slate-200 dark:border-slate-800 animate-scaleUp p-6 flex flex-col gap-4 text-slate-800 dark:text-slate-200"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-3 text-rose-600">
              <div className="p-2 bg-rose-50 dark:bg-rose-950/30 rounded-full">
                <Trash2 className="w-6 h-6" />
              </div>
              <h3 className="text-sm sm:text-base font-extrabold text-slate-900 dark:text-slate-101 uppercase tracking-wide">Xác nhận xóa Vận động viên?</h3>
            </div>
            
            <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed font-sans">
              Bạn có chắc chắn muốn xóa vĩnh viễn hồ sơ và điểm số của VĐV <strong>{athleteToDelete.name}</strong> không? Hành động này không thể khôi phục.
            </p>

            <div className="flex gap-2.5 justify-end font-sans mt-2">
              <button
                type="button"
                onClick={() => setAthleteToDelete(null)}
                className="px-3 py-1.5 border border-slate-205 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 rounded-lg text-xs font-bold transition-all cursor-pointer"
              >
                Hủy bỏ
              </button>
              <button
                type="button"
                onClick={() => {
                  // 1. Remove from masterAthletes (global roster)
                  setAthletes(prev => prev.filter(a => a.id !== athleteToDelete.id));

                  // 2. Remove from active individual competitors list
                  if (setActiveIndividualAthletes) {
                    setActiveIndividualAthletes(prev => prev.filter(a => a.id !== athleteToDelete.id));
                  } else {
                    setCurrentActiveAthletes(prev => prev.filter(a => a.id !== athleteToDelete.id));
                  }

                  // 3. Remove from active team competitors list
                  if (setTeamAthletes) {
                    setTeamAthletes(prev => prev.filter(a => a.id !== athleteToDelete.id));
                  } else {
                    setCurrentActiveAthletes(prev => prev.filter(a => a.id !== athleteToDelete.id));
                  }

                  // 4. Remove from live inputAthletes / teamInputAthletes lists
                  if (setInputAthletes) {
                    setInputAthletes(prev => prev.filter(a => a.id !== athleteToDelete.id));
                  }
                  if (setTeamInputAthletes) {
                    setTeamInputAthletes(prev => prev.filter(a => a.id !== athleteToDelete.id));
                  }

                  if (selectedAthlete && selectedAthlete.id === athleteToDelete.id) {
                    setSelectedAthlete(null);
                  }
                  setIsEditing(false);
                  setIsCreating(false);
                  
                  // Send real-time notification to the removed athlete
                  if (athleteToDelete.email) {
                    handleNotifyAthlete(athleteToDelete.email, "removed");
                  }

                  // Cleanup and write everything atomically to online database immediately if in an active online tournament
                  if (activeHistoryId && activeHistoryId.startsWith("tour-") && currentTournamentDoc && updateOnlineTournament) {
                    const cleanMasterAthletes = (currentTournamentDoc.masterAthletes || []).filter((a: any) => a.id !== athleteToDelete.id);
                    const cleanAthletes = (currentTournamentDoc.athletes || []).filter((a: any) => a.id !== athleteToDelete.id);
                    const cleanTeamAthletes = (currentTournamentDoc.teamAthletes || []).filter((a: any) => a.id !== athleteToDelete.id);
                    const cleanInputAthletes = (currentTournamentDoc.inputAthletes || []).filter((a: any) => a.id !== athleteToDelete.id);
                    const cleanTeamInputAthletes = (currentTournamentDoc.teamInputAthletes || []).filter((a: any) => a.id !== athleteToDelete.id);

                    const nextDrawnNumbers = { ...(currentTournamentDoc.drawnNumbers || {}) };
                    const nextDrawMethods = { ...(currentTournamentDoc.drawMethods || {}) };
                    
                    if (nextDrawnNumbers[athleteToDelete.id] !== undefined) {
                      delete nextDrawnNumbers[athleteToDelete.id];
                    }
                    if (nextDrawMethods[athleteToDelete.id] !== undefined) {
                      delete nextDrawMethods[athleteToDelete.id];
                    }
                    
                    updateOnlineTournament(activeHistoryId, {
                      masterAthletes: cleanMasterAthletes,
                      athletes: cleanAthletes,
                      teamAthletes: cleanTeamAthletes,
                      inputAthletes: cleanInputAthletes,
                      teamInputAthletes: cleanTeamInputAthletes,
                      drawnNumbers: nextDrawnNumbers,
                      drawMethods: nextDrawMethods,
                    }, true).catch((err: any) => console.error("Failed to atomic update during athlete deletion:", err));
                  }

                  setAthleteToDelete(null);
                  setNotification({ type: "success", message: `Đã xóa hồ sơ VĐV thành công!` });
                  setTimeout(() => setNotification(null), 3000);
                }}
                className="px-4 py-1.5 bg-rose-600 hover:bg-rose-700 text-white rounded-lg text-xs font-bold transition-all cursor-pointer shadow-xs active:scale-95"
              >
                Đồng ý xóa
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}</>
  );
}

/** Cột danh sách VĐV của giải */
export function AmRosterPanel(props: Record<string, any>) {
  const { applyConfirmStep, athletes, customSaveName, distances, expandedListId, listIdToConfirmApply, listIdToConfirmDelete, matchName, setApplyConfirmStep, setAthletes, setCustomSaveName, setExpandedListId, setListIdToConfirmApply, setListIdToConfirmDelete, setListToDelete, setNotification, setStoredAthleteLists, shotsCount, storedAthleteLists } = props;
  return (
    <div className="w-full lg:w-[40%] flex flex-col gap-6">
        
        {/* Persistent Roster Panel - clubs are managed in Tab 2 on the left side */}
        { (
          /* Persistent Roster List */
          <div className="bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 rounded-2xl p-5 sm:p-6 shadow-sm flex flex-col gap-5 animate-fadeIn">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center border-b dark:border-slate-800 pb-3 gap-2">
              <div>
                <h3 className="text-base font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
                  <Trophy className="w-5 h-5 text-indigo-600" />
                  Danh sách VĐV theo Giải đã lưu ({storedAthleteLists?.length || 0})
                </h3>
                <p className="text-[11px] text-gray-400 dark:text-gray-500 mt-0.5">
                  Chọn danh sách đã lưu từ các giải trước để áp dụng lại nhanh cho giải đấu đang chơi.
                </p>
              </div>
            </div>

            {/* Manual Save Current Active Athletes structure as requested */}
            {athletes && athletes.length > 0 && (
              <div className="bg-indigo-50/45 dark:bg-indigo-950/20 border border-indigo-150 dark:border-indigo-900 rounded-xl p-4 flex flex-col sm:flex-row justify-between items-center gap-4">
                <div className="text-left w-full sm:w-auto">
                  <span className="text-[11px] font-bold text-indigo-805 dark:text-indigo-400 flex items-center gap-1 uppercase tracking-wide">
                    <CheckCircle className="w-4 h-4 text-indigo-650" />
                    Giải hiện hành đang có {athletes.length} VĐV trong danh sách
                  </span>
                  <p className="text-[11px] text-slate-505 dark:text-slate-400 mt-1 leading-relaxed">
                    Hệ thống sẽ <strong>tự động đồng bộ và lưu đè</strong> danh sách này trùng với tên giải đấu <strong className="text-indigo-605">"{matchName || "Giải đấu hiện tại"}"</strong> bất cứ khi nào có thay đổi, hoặc bạn có thể lưu với tên tùy chỉnh khác dưới đây.
                  </p>
                </div>
                <div className="flex gap-2 w-full sm:w-auto">
                  <input
                    type="text"
                    placeholder="Nhập tên lưu (e.g. Giải Bán kết)..."
                    value={customSaveName}
                    onChange={(e) => setCustomSaveName(e.target.value)}
                    className="px-3 py-1.5 text-xs bg-white dark:bg-slate-850 border border-gray-305 dark:border-slate-705 rounded-lg focus:outline-none focus:ring-1 focus:ring-indigo-505 font-bold flex-1 sm:flex-none sm:w-48 text-slate-800 dark:text-slate-100"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      const nameToUse = customSaveName.trim() || matchName;
                      if (!nameToUse) {
                        setNotification({ type: "error", message: "Vui lòng nhập tên cho danh sách lưu trữ!" });
                        setTimeout(() => setNotification(null), 3005);
                        return;
                      }
                      const newListRecord: StoredAthleteList = {
                        id: `list-${Date.now()}`,
                        name: nameToUse,
                        createdAt: new Date().toISOString(),
                        athletes: JSON.parse(JSON.stringify(athletes)),
                      };
                      setStoredAthleteLists((prev) => {
                        const filtered = prev.filter((item) => item.name.toLowerCase() !== nameToUse.toLowerCase());
                        return [newListRecord, ...filtered];
                      });
                      setCustomSaveName("");
                      setNotification({ type: "success", message: `Đã lưu danh sách "${nameToUse}" thành công!` });
                      setTimeout(() => setNotification(null), 4000);
                    }}
                    className="bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-black px-4 py-2 rounded-lg transition-all shadow-sm shrink-0 cursor-pointer"
                  >
                    Lưu Roster
                  </button>
                </div>
              </div>
            )}

            {/* Stored Lists collection */}
            {!storedAthleteLists || storedAthleteLists.length === 0 ? (
              <div className="text-center py-8 bg-slate-55 dark:bg-slate-950/20 border border-dashed rounded-xl p-6 text-gray-400 dark:text-gray-500 text-xs italic">
                Không có danh sách lưu trữ nào. Các danh sách sẽ tự động được thu lại khi một giải đấu mới được thiết lập.
              </div>
            ) : (
              <div className="flex flex-col gap-3 max-h-[350px] overflow-y-auto pr-1">
                {storedAthleteLists.map((item, idx) => {
                  const isExpanded = expandedListId === item.id;
                  const isConfirmingD = listIdToConfirmDelete === item.id;
                  const isConfirmingA = listIdToConfirmApply === item.id;

                  return (
                    <div 
                      key={`stored-list-a-${item.id || "idx"}-${idx}`}
                      className="border border-slate-200 dark:border-slate-800 rounded-xl p-3 bg-white dark:bg-slate-950/50 flex flex-col gap-3 hover:border-indigo-300 dark:hover:border-indigo-900 transition-all shadow-sm"
                    >
                      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
                        <div className="min-w-0">
                          <span className="text-xs font-extrabold text-slate-800 dark:text-slate-200 block truncate font-sans">
                            {item.name}
                          </span>
                          <span className="text-[10px] text-gray-400 block mt-0.5">
                            Tạo ngày: {new Date(item.createdAt).toLocaleString("vi-VN")} &bull;{" "}
                            <strong className="text-indigo-605 dark:text-indigo-400 font-bold">
                              {item.athletes?.length || 0} vận động viên
                            </strong>
                          </span>
                        </div>

                        <div className="flex flex-wrap items-center gap-1.5 shrink-0 w-full sm:w-auto justify-end">
                          <button
                            type="button"
                            onClick={() => setExpandedListId(isExpanded ? null : item.id)}
                            className="p-1.5 text-slate-500 hover:text-indigo-650 hover:bg-indigo-50 dark:hover:bg-indigo-950/20 rounded-lg transition-all text-xs flex items-center gap-1 font-bold cursor-pointer"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            <span className="hidden sm:inline">Xem ({item.athletes?.length || 0})</span>
                          </button>

                          {!isConfirmingA ? (
                            <button
                              type="button"
                              onClick={() => {
                                setListIdToConfirmApply(item.id);
                                setApplyConfirmStep(1);
                                setListIdToConfirmDelete(null);
                              }}
                              className="p-1.5 px-3 bg-emerald-600 hover:bg-emerald-700 hover:scale-[1.01] text-white rounded-lg text-[11px] font-black transition-all flex items-center gap-1 cursor-pointer shadow-sm shadow-emerald-250"
                            >
                              <RefreshCw className="w-3" />
                              <span>Áp dụng</span>
                            </button>
                          ) : applyConfirmStep === 1 ? (
                            <div className="flex items-center gap-1.5 bg-amber-50 dark:bg-amber-955 px-2 py-1 rounded border border-amber-300">
                              <span className="text-[10px] text-amber-805 dark:text-amber-450 font-bold whitespace-nowrap">
                                ⚠️ Nạp bốc thăm?
                              </span>
                              <button
                                type="button"
                                onClick={() => setApplyConfirmStep(2)}
                                className="px-2 py-0.5 bg-amber-600 hover:bg-amber-700 text-white rounded font-bold text-[9px] cursor-pointer"
                              >
                                Tiếp tục
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setListIdToConfirmApply(null);
                                  setApplyConfirmStep(0);
                                }}
                                className="px-2 py-0.5 bg-gray-255 text-slate-705 rounded font-normal text-[9px] cursor-pointer"
                              >
                                Hủy
                              </button>
                            </div>
                          ) : (
                            <div className="flex items-center gap-1.5 bg-rose-50 dark:bg-rose-955 px-2 py-1 rounded border border-rose-300">
                              <span className="text-[10px] text-rose-800 dark:text-rose-400 font-bold animate-pulse whitespace-nowrap">
                                🚨 Điểm giải đấu đang chơi sẽ RESET! Đánh đổi?
                              </span>
                              <button
                                type="button"
                                onClick={() => {
                                  const applied = item.athletes.map(a => {
                                    const freshScores: Record<string, (boolean | null)[]> = {};
                                    distances.forEach(d => {
                                      const dShots = (d.shotCount !== undefined && d.shotCount !== null && d.shotCount !== "")
                                        ? Number(d.shotCount)
                                        : ((d.teamShotCount !== undefined && d.teamShotCount !== null && d.teamShotCount !== "") ? Number(d.teamShotCount) : shotsCount);
                                      freshScores[d.id] = Array(dShots).fill(null);
                                    });
                                    return {
                                      ...a,
                                      scores: freshScores
                                    };
                                  });
                                  setAthletes(applied);
                                  setListIdToConfirmApply(null);
                                  setApplyConfirmStep(0);
                                  setNotification({
                                    type: "success",
                                    message: `Đã nạp thành công ${applied.length} vận động viên vào giải hiện hành!`
                                  });
                                  setTimeout(() => setNotification(null), 4000);
                                }}
                                className="px-2 py-0.5 bg-rose-600 text-white rounded font-bold text-[9px] cursor-pointer"
                              >
                                NẠP NGAY
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setListIdToConfirmApply(null);
                                  setApplyConfirmStep(0);
                                }}
                                className="px-2 py-0.5 bg-gray-250 text-slate-700 rounded font-normal text-[9px]"
                              >
                                Hủy
                              </button>
                            </div>
                          )}

                          <button
                            type="button"
                            onClick={() => {
                              setListToDelete(item);
                            }}
                            className="p-1.5 text-rose-500 hover:text-white bg-rose-50 dark:bg-rose-950/20 hover:bg-rose-600 rounded-lg transition-all cursor-pointer shadow-sm"
                            title="Xóa danh sách"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      {isExpanded && (
                        <div className="mt-2 p-2 bg-slate-50 dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-lg animate-fadeIn text-[11px] flex flex-col gap-1 text-slate-650 dark:text-slate-300">
                          <span className="font-bold border-b dark:border-slate-800 pb-1 text-gray-500 block mb-1">
                            Thành viên trong lưu trữ ({item.athletes?.length || 0}):
                          </span>
                          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-1.5 max-h-45 overflow-y-auto">
                            {(item.athletes || []).map((ath, idx) => {
                              if (!ath) return null;
                              return (
                                <div key={`${ath.id || idx}-${idx}`} className="flex items-center gap-1.5 bg-white dark:bg-slate-950 p-1 px-2 rounded border border-gray-150 dark:border-slate-850">
                                  <span className="font-mono text-indigo-650 dark:text-indigo-400 font-bold font-sans">#{idx + 1}</span>
                                  <span className="font-semibold text-slate-815 dark:text-slate-200 truncate flex-1">{ath.name || "Không rõ"}</span>
                                  <span className="text-[9px] text-gray-400 px-1">({ath.team || "Tự do"})</span>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* Informational Guidance card */}
        <div className="bg-slate-50 dark:bg-slate-900/40 border border-gray-200 dark:border-slate-800 p-6 rounded-2xl flex flex-col md:flex-row items-center gap-5">
          <div className="w-14 h-14 rounded-full bg-indigo-50 dark:bg-indigo-950/40 border border-indigo-100 dark:border-indigo-900 text-indigo-650 flex items-center justify-center shrink-0 shadow-sm shadow-indigo-100">
            <Users className="w-7 h-7" />
          </div>
          <div className="text-center md:text-left">
            <h3 className="text-xs sm:text-sm font-bold text-slate-808 dark:text-slate-200 uppercase tracking-widest leading-none">HỆ THỐNG QUẢN LÝ VĐV SLINGSHOT</h3>
            <p className="text-[11px] text-slate-505 dark:text-slate-400 mt-1 leading-relaxed max-w-xl">
              Chọn bất kỳ đấu thủ nào bên trái hoặc bấm <strong>&quot;+ Thêm mới&quot;</strong> để mở ngay popup hồ sơ chi tiết. Dữ liệu roster giải đấu của bạn luôn lưu trữ cực kỳ bền bỉ và thuận tiện quản lý.
            </p>
          </div>
        </div>

      </div>
  );
}
