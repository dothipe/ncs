import { AlertCircle, AlertTriangle, Check, CheckCircle, ChevronRight, ExternalLink, Flame, Key, Sword, Target, Trophy, Tv, User, X } from "lucide-react";
import { createPortal } from "react-dom";
import { getLatestAvatar } from "../utils/avatarHelpers";
import { getChallengeTargetLabel } from "../lib/vscPointsHelper";
import { motion } from "motion/react";
import { cleanFacebookUrlForEmbed } from "../utils/facebook";
import { ChatWidget } from "./ChatWidget";
import { SmartGuideTrigger } from "./GuidesView";
import { FacebookUrlWarning } from "./FacebookUrlWarning";

/** Hộp thoại tạo kèo PK */
export function PkCreateChallengeModal(props: Record<string, any>) {
  const { actionLoading, filteredFormAthletes, filteredFormReferees, formChallengerLiveUrl, formDateTime, formDescription, formDesignateOpponent, formDesignatedOpponentClubId, formDistance, formLocation, formOpponentSearch, formPin, formRefereeSearch, formRules, formSetsCountCustom, formSetsCountOption, formShotsPerSet, formTargetDetail, formTargetTouchShots, formTargetType, formTeamSize, formTitle, formType, formVscWager, formWinMechanism, handleCreateChallenge, handleFormTargetTouchShotsChange, handleWinMechanismChange, isCreateModalOpen, language, loggedInAthlete, loggedInClubs, selectedAthleteId, selectedAthleteVscPoints, selectedClubId, setFormChallengerLiveUrl, setFormDateTime, setFormDescription, setFormDesignateOpponent, setFormDesignatedOpponentAthleteId, setFormDesignatedOpponentClubId, setFormDistance, setFormLocation, setFormOpponentSearch, setFormPin, setFormRefereeEmail, setFormRefereeSearch, setFormRules, setFormSetsCountCustom, setFormSetsCountOption, setFormShotsPerSet, setFormTargetDetail, setFormTargetType, setFormTeamSize, setFormTitle, setFormType, setFormVscWager, setIsCreateModalOpen, setSelectedAthleteId, setSelectedClubId, setShowFormOpponentSuggestions, setShowFormRefereeSuggestions, showFormOpponentSuggestions, showFormRefereeSuggestions, systemAthletes, systemClubs } = props;
  return (
    <>
      {isCreateModalOpen && typeof document !== "undefined" && createPortal(
        <div className="fixed inset-0 z-[99999] bg-black/60 backdrop-blur-xs flex flex-col items-center justify-center p-4 overflow-y-auto">
          <motion.div 
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-white rounded-2xl w-full max-w-xl shadow-2xl overflow-hidden my-auto flex flex-col max-h-[90vh]"
          >
            {/* Modal Header */}
            <div className="bg-rose-900 text-white px-6 py-4 flex items-center justify-between shrink-0">
              <div className="flex items-center gap-3">
                <h3 className="font-bold text-base flex items-center gap-2">
                  <Sword className="w-5 h-5 text-rose-400" />
                  <span>{language === "en" ? "Host New PK Challenge" : "Đăng Kèo PK Thách Đấu Mới"}</span>
                </h3>
                <SmartGuideTrigger guideId="pk_challenge" className="bg-rose-850/60 hover:bg-rose-800 border-rose-700/50 text-white font-black hover:text-white" />
              </div>
              <button 
                onClick={() => setIsCreateModalOpen(false)}
                className="text-white/80 hover:text-white p-1.5 hover:bg-rose-800 rounded-lg transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Form */}
            <form onSubmit={handleCreateChallenge} className="flex-1 overflow-y-auto p-6 space-y-4">

              {/* Challenge Title */}
              <div>
                <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1.5">
                  {language === "en" ? "Challenge Title *" : "Tiêu đề kèo thách đấu *"}
                </label>
                <input
                  type="text"
                  required
                  placeholder={language === "en" ? "e.g., Evening friendly slingshot clash" : "vd: Kèo giao lưu trà đá tối thứ 7"}
                  value={formTitle}
                  onChange={(e) => setFormTitle(e.target.value)}
                  className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-rose-500/20 focus:border-rose-500 transition-all"
                />
              </div>

              {/* Form Type, Target Type & Size */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1.5">
                    {language === "en" ? "Challenge Format *" : "Thể thức thi đấu *"}
                  </label>
                  <select
                    value={formType}
                    onChange={(e) => setFormType(e.target.value as any)}
                    className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-rose-500/20 focus:border-rose-500 transition-all"
                  >
                    <option value="solo_1v1">{language === "en" ? "Solo 1v1" : "Đấu đơn cá nhân 1v1"}</option>
                    <option value="team_vs_team">{language === "en" ? "Club / Team vs Team" : "Đấu đồng đội CLB"}</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1.5">
                    {language === "en" ? "Target Type *" : "Mục tiêu *"}
                  </label>
                  <select
                    value={formTargetType}
                    onChange={(e) => {
                      const val = e.target.value as "bia_muc_tieu" | "bia_giay_tinh_diem";
                      setFormTargetType(val);
                      if (val === "bia_giay_tinh_diem") {
                        setFormTargetDetail("Bia giấy VSC 10 vòng đường kính 19.5cm tâm 1.5cm");
                      } else {
                        setFormTargetDetail("Bia đường kính 4cm");
                      }
                    }}
                    className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-rose-500/20 focus:border-rose-500 transition-all"
                  >
                    <option value="bia_muc_tieu">{language === "en" ? "Target Plate (Default)" : "Bia mục tiêu (mặc định)"}</option>
                    <option value="bia_giay_tinh_diem">{language === "en" ? "Paper Scoreboard" : "Bia giấy tính điểm"}</option>
                  </select>
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1.5">
                    {language === "en" ? "Target Name / Specification *" : "Tên / Quy cách Mục tiêu thi đấu *"}
                  </label>
                  <input
                    type="text"
                    placeholder="Ví dụ: Bia đường kính 4cm, Bia nắp chai 3cm, Bia mini 2.5cm..."
                    value={formTargetDetail}
                    onChange={(e) => setFormTargetDetail(e.target.value)}
                    className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-rose-500/20 focus:border-rose-500 transition-all font-semibold text-gray-800"
                  />
                  <p className="text-[10px] text-gray-400 mt-1">
                    {language === "en" ? "Default: 'Bia đường kính 4cm'. You can change the target name/size as agreed." : "Mặc định: 'Bia đường kính 4cm'. Bạn có thể thay đổi tên hoặc kích thước mục tiêu thỏa thuận."}
                  </p>
                </div>

                {formType === "team_vs_team" && (
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1.5">
                      {language === "en" ? "Team size *" : "Số lượng VĐV mỗi bên *"}
                    </label>
                    <select
                      value={formTeamSize}
                      onChange={(e) => setFormTeamSize(Number(e.target.value))}
                      className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-rose-500/20 focus:border-rose-500 transition-all"
                    >
                      <option value={2}>2v2</option>
                      <option value={3}>3v3</option>
                      <option value={4}>4v4</option>
                      <option value={5}>5v5</option>
                    </select>
                  </div>
                )}
              </div>

              {/* Linked Athlete Profile Selection */}
              {formType === "solo_1v1" && (
                <div>
                  <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1.5">
                    {language === "en" ? "Select Athlete Profile *" : "Đại diện hồ sơ VĐV thi đấu *"}
                  </label>
                  <select
                    value={selectedAthleteId}
                    onChange={(e) => setSelectedAthleteId(e.target.value)}
                    className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-rose-500/20"
                  >
                    {loggedInAthlete ? (
                      <option value={loggedInAthlete.id}>
                        {loggedInAthlete.name} ({loggedInAthlete.id.startsWith("VSC-") ? loggedInAthlete.id : `VSC-${loggedInAthlete.id}`}) - Linked Account
                      </option>
                    ) : (
                      systemAthletes.map((ath) => (
                        <option key={ath.id} value={ath.id}>
                          {ath.name} ({ath.id.startsWith("VSC-") ? ath.id : `VSC-${ath.id}`})
                        </option>
                      ))
                    )}
                  </select>
                  {!loggedInAthlete && (
                    <p className="text-[10px] text-gray-400 mt-1">
                      {language === "en" 
                        ? "Note: Your account is not linked to a system athlete. Linking email in VSC System directory will lock this automatically." 
                        : "Lưu ý: Tài khoản của bạn chưa được liên kết với hồ sơ VĐV. Bạn có thể chọn tạm hồ sơ VĐV đại diện thi đấu."}
                    </p>
                  )}
                </div>
              )}

              {/* Thách Đấu Bằng Điểm VSC */}
              {formType === "solo_1v1" && (
                <div className="bg-amber-500/5 dark:bg-amber-950/10 border border-amber-300 dark:border-amber-900/30 rounded-2xl p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <label className="block text-xs font-black text-amber-800 dark:text-amber-400 uppercase tracking-wider">
                      ⚡ THÁCH ĐẤU BẰNG ĐIỂM VSC
                    </label>
                    <span className="text-xs font-black text-amber-700 bg-amber-200/50 dark:bg-amber-550/35 px-2 py-0.5 rounded">
                      Số dư: {selectedAthleteVscPoints} VSC
                    </span>
                  </div>

                  {selectedAthleteVscPoints === 0 ? (
                    <div className="space-y-2">
                      <input
                        type="number"
                        disabled={true}
                        value=""
                        placeholder="0"
                        className="w-full px-4 py-2.5 bg-gray-100 dark:bg-slate-900/50 border border-gray-200 dark:border-slate-850 rounded-xl text-sm opacity-50 cursor-not-allowed text-gray-400"
                      />
                      <p className="text-xs font-black text-rose-600 dark:text-rose-400">
                        ⚠️ Liên hệ admin để nhận điểm VSC
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-1.5">
                      <input
                        type="number"
                        min={0}
                        max={selectedAthleteVscPoints}
                        placeholder="Nhập số điểm VSC muốn thách đấu (đặt cược)..."
                        value={formVscWager || ""}
                        onChange={(e) => setFormVscWager(Math.min(selectedAthleteVscPoints, Math.max(0, parseInt(e.target.value) || 0)))}
                        className="w-full px-4 py-2.5 bg-white dark:bg-slate-950 border border-amber-300 dark:border-amber-800 rounded-xl text-sm font-black text-amber-800 dark:text-amber-300 focus:outline-none focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500 transition-all"
                      />
                      <p className="text-[10px] text-amber-600 dark:text-amber-400/80 font-medium">
                        Điểm VSC cược này sẽ bị trừ khỏi người THUA và cộng cho người THẮNG. Kết quả HÒA giữ nguyên điểm. Hết số điểm này bạn cần phải liên hệ Admin để cấp điểm.
                        {" "}Tối đa: <b>{selectedAthleteVscPoints} VSC</b> (số điểm bạn đang có).
                      </p>
                    </div>
                  )}
                </div>
              )}

              {/* Linked Club Selection */}
              {formType === "team_vs_team" && (
                <div>
                  <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1.5">
                    {language === "en" ? "Select Club *" : "Đại diện Câu lạc bộ thi đấu *"}
                  </label>
                  <select
                    value={selectedClubId}
                    onChange={(e) => setSelectedClubId(e.target.value)}
                    className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-rose-500/20"
                  >
                    {loggedInClubs.length > 0 ? (
                      loggedInClubs.map((club) => (
                        <option key={club.id} value={club.id}>
                          {club.name} (CLB-{club.id})
                        </option>
                      ))
                    ) : (
                      systemClubs.map((club) => (
                        <option key={club.id} value={club.id}>
                          {club.name}
                        </option>
                      ))
                    )}
                  </select>
                </div>
              )}

              {/* Direct Opponent Assignment option */}
              <div className="bg-gray-50/50 p-4 rounded-xl border border-gray-150 space-y-3">
                <div className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    id="designateOpponent"
                    checked={formDesignateOpponent}
                    onChange={(e) => {
                      setFormDesignateOpponent(e.target.checked);
                      if (e.target.checked) {
                        if (formType === "solo_1v1") {
                          const firstOpp = systemAthletes.find(a => a.id !== selectedAthleteId);
                          setFormDesignatedOpponentAthleteId(firstOpp?.id || "");
                        } else {
                          const firstClub = systemClubs.find(c => c.id !== selectedClubId);
                          setFormDesignatedOpponentClubId(firstClub?.id || "");
                        }
                      }
                    }}
                    className="w-4 h-4 text-rose-600 focus:ring-rose-500 border-gray-300 rounded"
                  />
                  <label htmlFor="designateOpponent" className="text-xs font-bold text-gray-700 uppercase tracking-wider cursor-pointer">
                    {language === "en" ? "Designate Direct Opponent" : "Chỉ định đối thủ trực tiếp ⚔️"}
                  </label>
                </div>

                {formDesignateOpponent && (
                  <div>
                    {formType === "solo_1v1" ? (
                      <div className="relative">
                        <label className="block text-[11px] font-semibold text-gray-600 mb-1">
                          {language === "en" ? "Select Target Opponent Athlete" : "Tìm/Chọn VĐV Đối Thủ chỉ định:"}
                        </label>
                        <div className="relative">
                          <input
                            type="text"
                            placeholder={language === "en" ? "Search opponent by ID or Name..." : "Gõ tìm đối thủ theo ID hoặc Tên..."}
                            value={formOpponentSearch}
                            onChange={(e) => {
                              const val = e.target.value;
                              setFormOpponentSearch(val);
                              setShowFormOpponentSuggestions(true);
                              if (!val) {
                                setFormDesignatedOpponentAthleteId("");
                              }
                            }}
                            onFocus={() => setShowFormOpponentSuggestions(true)}
                            onBlur={() => {
                              setTimeout(() => setShowFormOpponentSuggestions(false), 200);
                            }}
                            className="w-full px-3 py-2 bg-white border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-rose-500/20 pr-8"
                          />
                          {formOpponentSearch && (
                            <button
                              type="button"
                              onClick={() => {
                                setFormOpponentSearch("");
                                setFormDesignatedOpponentAthleteId("");
                              }}
                              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 cursor-pointer"
                            >
                              ✕
                            </button>
                          )}
                        </div>

                        {showFormOpponentSuggestions && filteredFormAthletes.length > 0 && (
                          <div className="absolute z-50 left-0 right-0 mt-1 max-h-60 overflow-y-auto bg-white border border-gray-200 rounded-lg shadow-lg">
                            {filteredFormAthletes.map((ath) => (
                              <div
                                key={ath.id}
                                onMouseDown={() => {
                                  setFormDesignatedOpponentAthleteId(ath.id);
                                  setFormOpponentSearch(`${ath.name} (${ath.id.startsWith("VSC-") ? ath.id : `VSC-${ath.id}`})`);
                                  setShowFormOpponentSuggestions(false);
                                }}
                                className="px-3 py-2 text-sm hover:bg-rose-50 cursor-pointer flex items-center justify-between border-b border-gray-50 last:border-0"
                              >
                                <span className="font-semibold text-gray-800">{ath.name}</span>
                                <span className="text-xs font-mono text-gray-400 bg-gray-100 px-1.5 py-0.5 rounded">VSC-{ath.id}</span>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    ) : (
                      <div>
                        <label className="block text-[11px] font-semibold text-gray-600 mb-1">
                          {language === "en" ? "Select Target Opponent Club" : "Tìm/Chọn CLB Đối Thủ chỉ định:"}
                        </label>
                        <select
                          value={formDesignatedOpponentClubId}
                          onChange={(e) => setFormDesignatedOpponentClubId(e.target.value)}
                          className="w-full px-3 py-2 bg-white border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-rose-500/20"
                        >
                          <option value="">-- {language === "en" ? "Select Club" : "Chọn Câu lạc bộ đối thủ"} --</option>
                          {systemClubs
                            .filter(c => c.id !== selectedClubId)
                            .map((club) => (
                              <option key={club.id} value={club.id}>
                                {club.name}
                              </option>
                            ))}
                        </select>
                      </div>
                    )}
                    <p className="text-[10px] text-emerald-600 mt-1 font-medium">
                      💡 {language === "en" ? "Match will start immediately upon posting. No waiting required." : "Ghép trận tự động bắt đầu ngay sau khi đăng kèo, không cần chờ đợi đối thủ nhận."}
                    </p>
                  </div>
                )}
              </div>

              {/* Match Security PIN */}
              <div>
                <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1.5 flex items-center justify-between">
                  <span>{language === "en" ? "Set Match Security PIN (Optional)" : "Đặt mã PIN bảo mật cho kèo đấu"}</span>
                  <span className="text-[10px] text-gray-400 normal-case font-medium">{language === "en" ? "Optional" : "Không bắt buộc"}</span>
                </label>
                <div className="relative">
                  <Key className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    maxLength={10}
                    placeholder={language === "en" ? "e.g., 1234 (Only players with PIN can join)" : "vd: 1234 (Chỉ đối thủ có PIN mới có thể nhận kèo)"}
                    value={formPin}
                    onChange={(e) => setFormPin(e.target.value)}
                    className="w-full pl-9 pr-4 py-2 bg-gray-50 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-rose-500/20 focus:border-rose-500 transition-all"
                  />
                </div>
              </div>

              {/* Dynamic Game Parameters: Distance, Shots per round, Rounds count */}
              <div className="bg-rose-50/30 p-4 rounded-xl border border-rose-100/50 space-y-3.5">
                <span className="text-xs font-bold text-rose-900 uppercase tracking-widest block mb-1 border-b border-rose-100 pb-1">
                  {language === "en" ? "Match Settings" : "Cấu hình KÈO ĐẤU"}
                </span>

                {/* Win Mechanism */}
                <div>
                  <label className="block text-[11px] font-bold text-gray-700 uppercase mb-1">
                    {language === "en" ? "Win Mechanism *" : "Cách phân định thắng bại *"}
                  </label>
                  <select
                    value={formWinMechanism}
                    onChange={(e) => handleWinMechanismChange(e.target.value as any)}
                    className="w-full px-3 py-2 bg-white border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-rose-500/20"
                  >
                    <option value="by_sets">
                      {language === "en" ? "Set-by-Set (Compare won rounds)" : "Tính theo Hiệp đấu (So sánh số hiệp thắng)"}
                    </option>
                    <option value="by_total_points">
                      {language === "en" ? "Cumulative Points (Sum of all sets)" : "Cộng tổng điểm (Cộng dồn tất cả các hiệp)"}
                    </option>
                    <option value="by_target_shots">
                      {language === "en" ? "Target Shots (Bắn chạm X viên)" : "Bắn chạm X viên"}
                    </option>
                  </select>
                </div>

                {/* Target Touch Shots Textbox */}
                {formWinMechanism === "by_target_shots" && (
                  <div>
                    <label className="block text-[11px] font-bold text-gray-700 uppercase mb-1">
                      {language === "en" ? "Target Touch Shots (Point to win) *" : "Số viên chạm thắng *"}
                    </label>
                    <input
                      type="number"
                      required
                      min={1}
                      max={100}
                      value={formTargetTouchShots}
                      onChange={(e) => handleFormTargetTouchShotsChange(Math.max(1, Number(e.target.value)))}
                      className="w-full px-3 py-2 bg-white border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-rose-500/20"
                    />
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {/* Shots per Set */}
                  <div>
                    <label className="block text-[11px] font-bold text-gray-700 uppercase mb-1">
                      {formWinMechanism === "by_target_shots"
                        ? (language === "en" ? "Max Shots Limit *" : "Max số viên sẽ bắn *")
                        : (language === "en" ? "Shots per Round *" : "Số viên / mỗi Hiệp *")}
                    </label>
                    <input
                      type="number"
                      required
                      min={1}
                      max={100}
                      value={formShotsPerSet}
                      onChange={(e) => setFormShotsPerSet(Math.max(1, Number(e.target.value)))}
                      className="w-full px-3 py-2 bg-white border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-rose-500/20"
                    />
                  </div>

                  {/* Distance */}
                  <div>
                    <label className="block text-[11px] font-bold text-gray-700 uppercase mb-1">
                      {language === "en" ? "Distance (e.g. 10m, 15m) *" : "Cự ly (m) *"}
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="vd: 10m"
                      value={formDistance}
                      onChange={(e) => setFormDistance(e.target.value)}
                      className="w-full px-3 py-2 bg-white border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-rose-500/20"
                    />
                  </div>
                </div>

                {/* Rounds Count */}
                <div>
                  <label className="block text-[11px] font-bold text-gray-700 uppercase mb-1">
                    {language === "en" ? "Number of Rounds (Sets) *" : "Hiệp đấu (Số hiệp) *"}
                  </label>
                  <div className="flex gap-2">
                    <select
                      disabled={formWinMechanism === "by_target_shots"}
                      value={formWinMechanism === "by_target_shots" ? "1" : formSetsCountOption}
                      onChange={(e) => setFormSetsCountOption(e.target.value)}
                      className="flex-1 px-3 py-2 bg-white border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-rose-500/20 disabled:bg-gray-100 disabled:text-gray-400"
                    >
                      {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((num) => (
                        <option key={num} value={String(num)}>
                          {language === "en" ? `${num} Round(s)` : `${num} Hiệp`}
                        </option>
                      ))}
                      <option value="custom">{language === "en" ? "Custom value..." : "Khác (tự nhập số hiệp)..."}</option>
                    </select>

                    {formSetsCountOption === "custom" && formWinMechanism !== "by_target_shots" && (
                      <input
                        type="number"
                        required
                        min={1}
                        max={50}
                        placeholder="vd: 12"
                        value={formSetsCountCustom}
                        onChange={(e) => setFormSetsCountCustom(String(Math.max(1, Number(e.target.value))))}
                        className="w-24 px-3 py-2 bg-white border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-rose-500/20"
                      />
                    )}
                  </div>
                  {formWinMechanism === "by_target_shots" && (
                    <p className="text-[10px] text-rose-600 mt-1 font-semibold">
                      {language === "en" ? "Locked to 1 round for Target Shots format" : "Mặc định 1 hiệp cho thể thức Bắn chạm X viên"}
                    </p>
                  )}
                </div>
              </div>

              {/* Match Rules Rule Selection */}
              <div>
                <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1.5 flex items-center justify-between">
                  <span>{language === "en" ? "Match Rule & Point Format (Optional Note)" : "Ghi chú quy định luật chơi & Cách phân thắng bại"}</span>
                  <span className="text-[10px] text-gray-400 normal-case font-medium">{language === "en" ? "Optional Note" : "Không bắt buộc (Ghi chú)"}</span>
                </label>
                <input
                  type="text"
                  placeholder={language === "en" ? "e.g., Best of 3, Chạm 11 trước, hoặc Bắn 10 viên" : "vd: Trọng tài chấm điểm, chạm 11 trước, hay Best of 3..."}
                  value={formRules}
                  onChange={(e) => setFormRules(e.target.value)}
                  className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-rose-500/20 focus:border-rose-500 transition-all"
                />
              </div>

              {/* Date & Location */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1.5">
                    {language === "en" ? "Scheduled DateTime *" : "Thời gian hẹn thi đấu *"}
                  </label>
                  <input
                    type="datetime-local"
                    required
                    value={formDateTime}
                    onChange={(e) => setFormDateTime(e.target.value)}
                    className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-rose-500/20 focus:border-rose-500 transition-all"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1.5">
                    {language === "en" ? "Venue / Location *" : "Địa điểm / Sân thi đấu *"}
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g., Sân ĐH Y Hà Nội"
                    value={formLocation}
                    onChange={(e) => setFormLocation(e.target.value)}
                    className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-rose-500/20 focus:border-rose-500 transition-all"
                  />
                </div>
              </div>

              {/* Optional Referee */}
              <div className="relative">
                <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1.5">
                  {language === "en" ? "Referee (Optional - ID, Name, or Email)" : "Trọng tài chỉ định (ID, Tên hoặc Email - Không bắt buộc)"}
                </label>
                <div className="relative">
                  <input
                    type="text"
                    placeholder={language === "en" ? "Type ID, Name or Email..." : "Nhập ID, tên hoặc email trọng tài..."}
                    value={formRefereeSearch}
                    onChange={(e) => {
                      const val = e.target.value;
                      setFormRefereeSearch(val);
                      setShowFormRefereeSuggestions(true);
                      if (val.includes("@")) {
                        setFormRefereeEmail(val.trim().toLowerCase());
                      } else if (!val) {
                        setFormRefereeEmail("");
                      }
                    }}
                    onFocus={() => setShowFormRefereeSuggestions(true)}
                    onBlur={() => {
                      setTimeout(() => setShowFormRefereeSuggestions(false), 200);
                    }}
                    className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-rose-500/20 focus:border-rose-500 pr-8 transition-all"
                  />
                  {formRefereeSearch && (
                    <button
                      type="button"
                      onClick={() => {
                        setFormRefereeSearch("");
                        setFormRefereeEmail("");
                      }}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 cursor-pointer"
                    >
                      ✕
                    </button>
                  )}
                </div>

                {showFormRefereeSuggestions && filteredFormReferees.length > 0 && (
                  <div className="absolute z-50 left-0 right-0 mt-1 max-h-60 overflow-y-auto bg-white border border-gray-200 rounded-lg shadow-lg">
                    {filteredFormReferees.map((ath) => (
                      <div
                        key={ath.id}
                        onMouseDown={() => {
                          setFormRefereeEmail(ath.email || "");
                          setFormRefereeSearch(`${ath.name} (${ath.email || 'VSC-' + ath.id})`);
                          setShowFormRefereeSuggestions(false);
                        }}
                        className="px-3 py-2 text-sm hover:bg-rose-50 cursor-pointer flex flex-col border-b border-gray-50 last:border-0"
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-semibold text-gray-800">{ath.name}</span>
                          <span className="text-xs font-mono text-gray-400 bg-gray-100 px-1.5 py-0.5 rounded">VSC-{ath.id}</span>
                        </div>
                        {ath.email && <span className="text-xs text-gray-400 mt-0.5">{ath.email}</span>}
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Challenge Description / Notes */}
              <div>
                <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1.5">
                  {language === "en" ? "Notes / Extra description" : "Mô tả thêm / Ghi chú kèo nước"}
                </label>
                <textarea
                  rows={2}
                  placeholder="vd: Kèo bia giao lưu trà đá chia tiền sân vui vẻ..."
                  value={formDescription}
                  onChange={(e) => setFormDescription(e.target.value)}
                  className="w-full px-4 py-2.5 bg-gray-55 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-rose-500/20 focus:border-rose-500 transition-all"
                />
              </div>

              {/* Optional Challenger Livestream/Video link */}
              <div className="border-t border-gray-100 pt-4">
                <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1.5 flex items-center justify-between">
                  <span>{language === "en" ? "Challenger Live/Video URL (Optional)" : "Đường dẫn Livestream / Video Thách Đấu (Không bắt buộc)"}</span>
                  <span className="text-[10px] text-gray-400 normal-case font-medium">{language === "en" ? "Optional" : "Tùy chọn"}</span>
                </label>
                <input
                  type="text"
                  placeholder="https://facebook.com/..."
                  value={formChallengerLiveUrl}
                  onChange={(e) => setFormChallengerLiveUrl(e.target.value)}
                  className="w-full px-4 py-2.5 bg-gray-55 border border-gray-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-rose-500/20 focus:border-rose-500 transition-all"
                />
                <FacebookUrlWarning url={formChallengerLiveUrl} language={language} />
              </div>

              {/* Buttons */}
              <div className="flex items-center justify-end gap-3 pt-4 border-t border-gray-100">
                <button
                  type="button"
                  onClick={() => setIsCreateModalOpen(false)}
                  className="px-4 py-2.5 text-xs font-semibold text-gray-700 hover:bg-gray-150 rounded-xl transition-colors cursor-pointer"
                >
                  {language === "en" ? "Discard" : "Hủy bỏ"}
                </button>
                <button
                  type="submit"
                  disabled={actionLoading}
                  className="bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold px-5 py-2.5 rounded-xl shadow-md cursor-pointer transition-colors flex items-center gap-2"
                >
                  {actionLoading ? (
                    <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                  ) : null}
                  <span>{language === "en" ? "Post Challenge" : "Đăng Kèo Ngay"}</span>
                </button>
              </div>

            </form>

          </motion.div>
        </div>,
        document.body
      )}
    </>
  );
}

/** Hộp thoại sửa kèo PK */
export function PkEditChallengeModal(props: Record<string, any>) {
  const { actionLoading, editChallengerLiveUrl, editDateTime, editDescription, editDesignateOpponent, editDesignatedOpponentClubId, editDistance, editLocation, editOpponentLiveUrl, editOpponentSearch, editPin, editRefereeSearch, editRules, editSelectedAthleteId, editSelectedAthleteVscPoints, editSelectedClubId, editSetsCountCustom, editSetsCountOption, editShotsPerSet, editTargetDetail, editTargetTouchShots, editTargetType, editTeamSize, editTitle, editType, editVscWager, editWinMechanism, editingChallenge, filteredEditAthletes, filteredEditReferees, handleEditTargetTouchShotsChange, handleEditWinMechanismChange, handleUpdateChallengeSettings, isEditModalOpen, language, loggedInAthlete, loggedInClubs, setEditChallengerLiveUrl, setEditDateTime, setEditDescription, setEditDesignateOpponent, setEditDesignatedOpponentAthleteId, setEditDesignatedOpponentClubId, setEditDistance, setEditLocation, setEditOpponentLiveUrl, setEditOpponentSearch, setEditPin, setEditRefereeEmail, setEditRefereeSearch, setEditRules, setEditSelectedAthleteId, setEditSelectedClubId, setEditSetsCountCustom, setEditSetsCountOption, setEditShotsPerSet, setEditTargetDetail, setEditTargetType, setEditTeamSize, setEditTitle, setEditType, setEditVscWager, setEditingChallenge, setIsEditModalOpen, setShowEditOpponentSuggestions, setShowEditRefereeSuggestions, showEditOpponentSuggestions, showEditRefereeSuggestions, systemAthletes, systemClubs } = props;
  return (
    <>
      {isEditModalOpen && editingChallenge && typeof document !== "undefined" && createPortal(
        <div className="fixed inset-0 z-[99999] bg-black/60 backdrop-blur-xs flex flex-col items-center justify-center p-4 overflow-y-auto">
          <motion.div 
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-white rounded-2xl w-full max-w-xl shadow-2xl overflow-hidden my-auto flex flex-col max-h-[90vh]"
          >
            {/* Modal Header */}
            <div className="bg-blue-900 text-white px-6 py-4 flex items-center justify-between shrink-0">
              <h3 className="font-bold text-base flex items-center gap-2">
                <Target className="w-5 h-5 text-blue-400" />
                <span>{language === "en" ? "Edit PK Challenge Settings" : "Sửa Cấu Hình KÈO PK"}</span>
              </h3>
              <button 
                onClick={() => {
                  setIsEditModalOpen(false);
                  setEditingChallenge(null);
                }}
                className="text-white/80 hover:text-white p-1.5 hover:bg-blue-800 rounded-lg transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Form */}
            <form onSubmit={handleUpdateChallengeSettings} className="flex-1 overflow-y-auto p-6 space-y-4">

              {/* Challenge Title */}
              <div>
                <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1.5">
                  {language === "en" ? "Challenge Title *" : "Tiêu đề kèo thách đấu *"}
                </label>
                <input
                  type="text"
                  required
                  value={editTitle}
                  onChange={(e) => setEditTitle(e.target.value)}
                  className="w-full px-4 py-2.5 bg-gray-55 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all"
                />
              </div>

              {/* Form Type, Target Type & Size */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1.5">
                    {language === "en" ? "Challenge Format *" : "Thể thức thi đấu *"}
                  </label>
                  <select
                    value={editType}
                    onChange={(e) => setEditType(e.target.value as any)}
                    className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all"
                  >
                    <option value="solo_1v1">{language === "en" ? "Solo 1v1" : "Đấu đơn cá nhân 1v1"}</option>
                    <option value="team_vs_team">{language === "en" ? "Club / Team vs Team" : "Đấu đồng đội CLB"}</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1.5">
                    {language === "en" ? "Target Type *" : "Mục tiêu *"}
                  </label>
                  <select
                    value={editTargetType}
                    onChange={(e) => {
                      const val = e.target.value as "bia_muc_tieu" | "bia_giay_tinh_diem";
                      setEditTargetType(val);
                      if (val === "bia_giay_tinh_diem") {
                        setEditTargetDetail("Bia giấy VSC 10 vòng đường kính 19.5cm tâm 1.5cm");
                      } else {
                        setEditTargetDetail("Bia đường kính 4cm");
                      }
                    }}
                    className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all"
                  >
                    <option value="bia_muc_tieu">{language === "en" ? "Target Plate (Default)" : "Bia mục tiêu (mặc định)"}</option>
                    <option value="bia_giay_tinh_diem">{language === "en" ? "Paper Scoreboard" : "Bia giấy tính điểm"}</option>
                  </select>
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1.5">
                    {language === "en" ? "Target Name / Specification *" : "Tên / Quy cách Mục tiêu thi đấu *"}
                  </label>
                  <input
                    type="text"
                    placeholder="Ví dụ: Bia đường kính 4cm, Bia nắp chai 3cm, Bia mini 2.5cm..."
                    value={editTargetDetail}
                    onChange={(e) => setEditTargetDetail(e.target.value)}
                    className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all font-semibold text-gray-800"
                  />
                  <p className="text-[10px] text-gray-400 mt-1">
                    {language === "en" ? "Default: 'Bia đường kính 4cm'. You can change the target name/size as agreed." : "Mặc định: 'Bia đường kính 4cm'. Bạn có thể thay đổi tên hoặc kích thước mục tiêu thỏa thuận."}
                  </p>
                </div>

                {editType === "team_vs_team" && (
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1.5">
                      {language === "en" ? "Team size *" : "Số lượng VĐV mỗi bên *"}
                    </label>
                    <select
                      value={editTeamSize}
                      onChange={(e) => setEditTeamSize(Number(e.target.value))}
                      className="w-full px-4 py-2.5 bg-gray-55 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all"
                    >
                      <option value={2}>2v2</option>
                      <option value={3}>3v3</option>
                      <option value={4}>4v4</option>
                      <option value={5}>5v5</option>
                    </select>
                  </div>
                )}
              </div>

              {/* Linked Athlete Profile Selection */}
              {editType === "solo_1v1" && (
                <div className="space-y-4">
                  <div>
                    <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1.5">
                      {language === "en" ? "Select Athlete Profile *" : "Đại diện hồ sơ VĐV thi đấu *"}
                    </label>
                    <select
                      value={editSelectedAthleteId}
                      onChange={(e) => setEditSelectedAthleteId(e.target.value)}
                      className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                    >
                      {loggedInAthlete ? (
                        <option value={loggedInAthlete.id}>
                          {loggedInAthlete.name} ({loggedInAthlete.id.startsWith("VSC-") ? loggedInAthlete.id : `VSC-${loggedInAthlete.id}`}) - Linked Account
                        </option>
                      ) : (
                        systemAthletes.map((ath) => (
                          <option key={ath.id} value={ath.id}>
                            {ath.name} ({ath.id.startsWith("VSC-") ? ath.id : `VSC-${ath.id}`})
                          </option>
                        ))
                      )}
                    </select>
                  </div>

                  {/* Thách Đấu Bằng Điểm VSC (Sửa) */}
                  <div className="bg-amber-500/5 dark:bg-amber-950/10 border border-amber-300 dark:border-amber-900/30 rounded-2xl p-4 space-y-3">
                    <div className="flex items-center justify-between">
                      <label className="block text-xs font-black text-amber-800 dark:text-amber-400 uppercase tracking-wider">
                        ⚡ THÁCH ĐẤU BẰNG ĐIỂM VSC
                      </label>
                      <span className="text-xs font-black text-amber-700 bg-amber-200/50 dark:bg-amber-550/35 px-2 py-0.5 rounded">
                        Số dư: {editSelectedAthleteVscPoints} VSC
                      </span>
                    </div>

                    {editSelectedAthleteVscPoints === 0 ? (
                      <div className="space-y-2">
                        <input
                          type="number"
                          disabled={true}
                          value=""
                          placeholder="0"
                          className="w-full px-4 py-2.5 bg-gray-100 dark:bg-slate-900/50 border border-gray-200 dark:border-slate-850 rounded-xl text-sm opacity-50 cursor-not-allowed text-gray-400"
                        />
                        <p className="text-xs font-black text-rose-600 dark:text-rose-400">
                          ⚠️ Liên hệ admin để nhận điểm VSC
                        </p>
                      </div>
                    ) : (
                      <div className="space-y-1.5">
                        <input
                          type="number"
                          min={0}
                          max={editSelectedAthleteVscPoints}
                          placeholder="Nhập số điểm VSC muốn thách đấu (đặt cược)..."
                          value={editVscWager || ""}
                          onChange={(e) => setEditVscWager(Math.min(editSelectedAthleteVscPoints, Math.max(0, parseInt(e.target.value) || 0)))}
                          className="w-full px-4 py-2.5 bg-white dark:bg-slate-950 border border-amber-300 dark:border-amber-800 rounded-xl text-sm font-black text-amber-800 dark:text-amber-300 focus:outline-none focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500 transition-all"
                        />
                        <p className="text-[10px] text-amber-600 dark:text-amber-400/80 font-medium">
                          Điểm VSC cược này sẽ bị trừ khỏi người THUA và cộng cho người THẮNG. Kết quả HÒA giữ nguyên điểm.
                        </p>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Linked Club Selection */}
              {editType === "team_vs_team" && (
                <div>
                  <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1.5">
                    {language === "en" ? "Select Club *" : "Đại diện Câu lạc bộ thi đấu *"}
                  </label>
                  <select
                    value={editSelectedClubId}
                    onChange={(e) => setEditSelectedClubId(e.target.value)}
                    className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                  >
                    {loggedInClubs.length > 0 ? (
                      loggedInClubs.map((club) => (
                        <option key={club.id} value={club.id}>
                          {club.name} (CLB-{club.id})
                        </option>
                      ))
                    ) : (
                      systemClubs.map((club) => (
                        <option key={club.id} value={club.id}>
                          {club.name}
                        </option>
                      ))
                    )}
                  </select>
                </div>
              )}

              {/* Direct Opponent Assignment option */}
              <div className="bg-gray-50/55 p-4 rounded-xl border border-gray-150 space-y-3">
                <div className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    id="editDesignateOpponent"
                    checked={editDesignateOpponent}
                    onChange={(e) => {
                      setEditDesignateOpponent(e.target.checked);
                      if (e.target.checked) {
                        if (editType === "solo_1v1") {
                          const firstOpp = systemAthletes.find(a => a.id !== editSelectedAthleteId);
                          setEditDesignatedOpponentAthleteId(firstOpp?.id || "");
                        } else {
                          const firstClub = systemClubs.find(c => c.id !== editSelectedClubId);
                          setEditDesignatedOpponentClubId(firstClub?.id || "");
                        }
                      }
                    }}
                    className="w-4 h-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                  />
                  <label htmlFor="editDesignateOpponent" className="text-xs font-bold text-gray-700 uppercase tracking-wider cursor-pointer">
                    {language === "en" ? "Designate Direct Opponent" : "Chỉ định đối thủ trực tiếp ⚔️"}
                  </label>
                </div>

                {editDesignateOpponent && (
                  <div>
                    {editType === "solo_1v1" ? (
                      <div className="relative">
                        <label className="block text-[11px] font-semibold text-gray-600 mb-1">
                          {language === "en" ? "Select Target Opponent Athlete" : "Tìm/Chọn VĐV Đối Thủ chỉ định:"}
                        </label>
                        <div className="relative">
                          <input
                            type="text"
                            placeholder={language === "en" ? "Search opponent by ID or Name..." : "Gõ tìm đối thủ theo ID hoặc Tên..."}
                            value={editOpponentSearch}
                            onChange={(e) => {
                              const val = e.target.value;
                              setEditOpponentSearch(val);
                              setShowEditOpponentSuggestions(true);
                              if (!val) {
                                setEditDesignatedOpponentAthleteId("");
                              }
                            }}
                            onFocus={() => setShowEditOpponentSuggestions(true)}
                            onBlur={() => {
                              setTimeout(() => setShowEditOpponentSuggestions(false), 200);
                            }}
                            className="w-full px-3 py-2 bg-white border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 pr-8"
                          />
                          {editOpponentSearch && (
                            <button
                              type="button"
                              onClick={() => {
                                setEditOpponentSearch("");
                                setEditDesignatedOpponentAthleteId("");
                              }}
                              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 cursor-pointer"
                            >
                              ✕
                            </button>
                          )}
                        </div>

                        {showEditOpponentSuggestions && filteredEditAthletes.length > 0 && (
                          <div className="absolute z-50 left-0 right-0 mt-1 max-h-60 overflow-y-auto bg-white border border-gray-200 rounded-lg shadow-lg">
                            {filteredEditAthletes.map((ath) => (
                              <div
                                key={ath.id}
                                onMouseDown={() => {
                                  setEditDesignatedOpponentAthleteId(ath.id);
                                  setEditOpponentSearch(`${ath.name} (${ath.id.startsWith("VSC-") ? ath.id : `VSC-${ath.id}`})`);
                                  setShowEditOpponentSuggestions(false);
                                }}
                                className="px-3 py-2 text-sm hover:bg-blue-50 cursor-pointer flex items-center justify-between border-b border-gray-50 last:border-0"
                              >
                                <span className="font-semibold text-gray-800">{ath.name}</span>
                                <span className="text-xs font-mono text-gray-400 bg-gray-100 px-1.5 py-0.5 rounded">VSC-{ath.id}</span>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    ) : (
                      <div>
                        <label className="block text-[11px] font-semibold text-gray-600 mb-1">
                          {language === "en" ? "Select Target Opponent Club" : "Tìm/Chọn CLB Đối Thủ chỉ định:"}
                        </label>
                        <select
                          value={editDesignatedOpponentClubId}
                          onChange={(e) => setEditDesignatedOpponentClubId(e.target.value)}
                          className="w-full px-3 py-2 bg-white border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                        >
                          <option value="">-- {language === "en" ? "Select Club" : "Chọn Câu lạc bộ đối thủ"} --</option>
                          {systemClubs
                            .filter(c => c.id !== editSelectedClubId)
                            .map((club) => (
                              <option key={club.id} value={club.id}>
                                {club.name}
                              </option>
                            ))}
                        </select>
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Match Security PIN */}
              <div>
                <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1.5 flex items-center justify-between">
                  <span>{language === "en" ? "Set Match Security PIN (Optional)" : "Đặt mã PIN bảo mật cho kèo đấu"}</span>
                  <span className="text-[10px] text-gray-400 normal-case font-medium">{language === "en" ? "Optional" : "Không bắt buộc"}</span>
                </label>
                <div className="relative">
                  <Key className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    maxLength={10}
                    placeholder={language === "en" ? "e.g., 1234 (Only players with PIN can join)" : "vd: 1234 (Chỉ đối thủ có PIN mới có thể nhận kèo)"}
                    value={editPin}
                    onChange={(e) => setEditPin(e.target.value)}
                    className="w-full pl-9 pr-4 py-2 bg-gray-55 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all"
                  />
                </div>
              </div>

              {/* Dynamic Game Parameters: Distance, Shots per round, Rounds count */}
              <div className="bg-blue-50/30 p-4 rounded-xl border border-blue-100/50 space-y-3.5">
                <span className="text-xs font-bold text-blue-900 uppercase tracking-widest block mb-1 border-b border-blue-100 pb-1">
                  {language === "en" ? "Match Settings" : "Cấu hình KÈO ĐẤU"}
                </span>

                {/* Win Mechanism */}
                <div>
                  <label className="block text-[11px] font-bold text-gray-700 uppercase mb-1">
                    {language === "en" ? "Win Mechanism *" : "Cách phân định thắng bại *"}
                  </label>
                  <select
                    value={editWinMechanism}
                    onChange={(e) => handleEditWinMechanismChange(e.target.value as any)}
                    className="w-full px-3 py-2 bg-white border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                  >
                    <option value="by_sets">
                      {language === "en" ? "Set-by-Set (Compare won rounds)" : "Tính theo Hiệp đấu (So sánh số hiệp thắng)"}
                    </option>
                    <option value="by_total_points">
                      {language === "en" ? "Cumulative Points (Sum of all sets)" : "Cộng tổng điểm (Cộng dồn tất cả các hiệp)"}
                    </option>
                    <option value="by_target_shots">
                      {language === "en" ? "Target Shots (Bắn chạm X viên)" : "Bắn chạm X viên"}
                    </option>
                  </select>
                </div>

                {/* Target Touch Shots Textbox */}
                {editWinMechanism === "by_target_shots" && (
                  <div>
                    <label className="block text-[11px] font-bold text-gray-700 uppercase mb-1">
                      {language === "en" ? "Target Touch Shots (Point to win) *" : "Số viên chạm thắng *"}
                    </label>
                    <input
                      type="number"
                      required
                      min={1}
                      max={100}
                      value={editTargetTouchShots}
                      onChange={(e) => handleEditTargetTouchShotsChange(Math.max(1, Number(e.target.value)))}
                      className="w-full px-3 py-2 bg-white border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                    />
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {/* Shots per Set */}
                  <div>
                    <label className="block text-[11px] font-bold text-gray-700 uppercase mb-1">
                      {editWinMechanism === "by_target_shots"
                        ? (language === "en" ? "Max Shots Limit *" : "Max số viên sẽ bắn *")
                        : (language === "en" ? "Shots per Round *" : "Số viên / mỗi Hiệp *")}
                    </label>
                    <input
                      type="number"
                      required
                      min={1}
                      max={100}
                      value={editShotsPerSet}
                      onChange={(e) => setEditShotsPerSet(Math.max(1, Number(e.target.value)))}
                      className="w-full px-3 py-2 bg-white border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                    />
                  </div>

                  {/* Distance */}
                  <div>
                    <label className="block text-[11px] font-bold text-gray-700 uppercase mb-1">
                      {language === "en" ? "Distance (e.g. 10m, 15m) *" : "Cự ly (m) *"}
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="vd: 10m"
                      value={editDistance}
                      onChange={(e) => setEditDistance(e.target.value)}
                      className="w-full px-3 py-2 bg-white border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                    />
                  </div>
                </div>

                {/* Rounds Count */}
                <div>
                  <label className="block text-[11px] font-bold text-gray-700 uppercase mb-1">
                    {language === "en" ? "Number of Rounds (Sets) *" : "Hiệp đấu (Số hiệp) *"}
                  </label>
                  <div className="flex gap-2">
                    <select
                      disabled={editWinMechanism === "by_target_shots"}
                      value={editWinMechanism === "by_target_shots" ? "1" : editSetsCountOption}
                      onChange={(e) => setEditSetsCountOption(e.target.value)}
                      className="flex-1 px-3 py-2 bg-white border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 disabled:bg-gray-100 disabled:text-gray-400"
                    >
                      {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((num) => (
                        <option key={num} value={String(num)}>
                          {language === "en" ? `${num} Round(s)` : `${num} Hiệp`}
                        </option>
                      ))}
                      <option value="custom">{language === "en" ? "Custom value..." : "Khác (tự nhập số hiệp)..."}</option>
                    </select>

                    {editSetsCountOption === "custom" && editWinMechanism !== "by_target_shots" && (
                      <input
                        type="number"
                        required
                        min={1}
                        max={50}
                        placeholder="vd: 12"
                        value={editSetsCountCustom}
                        onChange={(e) => setEditSetsCountCustom(String(Math.max(1, Number(e.target.value))))}
                        className="w-24 px-3 py-2 bg-white border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                      />
                    )}
                  </div>
                  {editWinMechanism === "by_target_shots" && (
                    <p className="text-[10px] text-rose-600 mt-1 font-semibold">
                      {language === "en" ? "Locked to 1 round for Target Shots format" : "Mặc định 1 hiệp cho thể thức Bắn chạm X viên"}
                    </p>
                  )}
                </div>
              </div>

              {/* Match Rules Selection */}
              <div>
                <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1.5 flex items-center justify-between">
                  <span>{language === "en" ? "Match Rule & Point Format (Optional Note)" : "Ghi chú quy định luật chơi & Cách phân thắng bại"}</span>
                  <span className="text-[10px] text-gray-400 normal-case font-medium">{language === "en" ? "Optional Note" : "Không bắt buộc (Ghi chú)"}</span>
                </label>
                <input
                  type="text"
                  placeholder={language === "en" ? "e.g., Best of 3, Chạm 11 trước, hoặc Bắn 10 viên" : "vd: Trọng tài chấm điểm, chạm 11 trước, hay Best of 3..."}
                  value={editRules}
                  onChange={(e) => setEditRules(e.target.value)}
                  className="w-full px-4 py-2.5 bg-gray-55 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all"
                />
              </div>

              {/* Date & Location */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1.5">
                    {language === "en" ? "Scheduled DateTime *" : "Thời gian hẹn thi đấu *"}
                  </label>
                  <input
                    type="datetime-local"
                    required
                    value={editDateTime}
                    onChange={(e) => setEditDateTime(e.target.value)}
                    className="w-full px-4 py-2.5 bg-gray-55 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1.5">
                    {language === "en" ? "Venue / Location *" : "Địa điểm / Sân thi đấu *"}
                  </label>
                  <input
                    type="text"
                    required
                    value={editLocation}
                    onChange={(e) => setEditLocation(e.target.value)}
                    className="w-full px-4 py-2.5 bg-gray-55 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all"
                  />
                </div>
              </div>

              {/* Optional Referee */}
              <div className="relative">
                <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1.5">
                  {language === "en" ? "Referee (Optional - ID, Name, or Email)" : "Trọng tài chỉ định (ID, Tên hoặc Email - Không bắt buộc)"}
                </label>
                <div className="relative">
                  <input
                    type="text"
                    placeholder={language === "en" ? "Type ID, Name or Email..." : "Nhập ID, tên hoặc email trọng tài..."}
                    value={editRefereeSearch}
                    onChange={(e) => {
                      const val = e.target.value;
                      setEditRefereeSearch(val);
                      setShowEditRefereeSuggestions(true);
                      if (val.includes("@")) {
                        setEditRefereeEmail(val.trim().toLowerCase());
                      } else if (!val) {
                        setEditRefereeEmail("");
                      }
                    }}
                    onFocus={() => setShowEditRefereeSuggestions(true)}
                    onBlur={() => {
                      setTimeout(() => setShowEditRefereeSuggestions(false), 200);
                    }}
                    className="w-full px-4 py-2.5 bg-gray-55 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 pr-8 transition-all"
                  />
                  {editRefereeSearch && (
                    <button
                      type="button"
                      onClick={() => {
                        setEditRefereeSearch("");
                        setEditRefereeEmail("");
                      }}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 cursor-pointer"
                    >
                      ✕
                    </button>
                  )}
                </div>

                {showEditRefereeSuggestions && filteredEditReferees.length > 0 && (
                  <div className="absolute z-50 left-0 right-0 mt-1 max-h-60 overflow-y-auto bg-white border border-gray-200 rounded-lg shadow-lg">
                    {filteredEditReferees.map((ath) => (
                      <div
                        key={ath.id}
                        onMouseDown={() => {
                          setEditRefereeEmail(ath.email || "");
                          setEditRefereeSearch(`${ath.name} (${ath.email || 'VSC-' + ath.id})`);
                          setShowEditRefereeSuggestions(false);
                        }}
                        className="px-3 py-2 text-sm hover:bg-blue-50 cursor-pointer flex flex-col border-b border-gray-50 last:border-0"
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-semibold text-gray-800">{ath.name}</span>
                          <span className="text-xs font-mono text-gray-400 bg-gray-100 px-1.5 py-0.5 rounded">VSC-{ath.id}</span>
                        </div>
                        {ath.email && <span className="text-xs text-gray-400 mt-0.5">{ath.email}</span>}
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Challenge Description / Notes */}
              <div>
                <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1.5">
                  {language === "en" ? "Notes / Extra description" : "Mô tả thêm / Ghi chú kèo nước"}
                </label>
                <textarea
                  rows={2}
                  value={editDescription}
                  onChange={(e) => setEditDescription(e.target.value)}
                  className="w-full px-4 py-2.5 bg-gray-55 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all"
                />
              </div>

              {/* Livestream & Video URLs (Edit) */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 border-t border-gray-100 pt-4">
                <div>
                  <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1.5">
                    {language === "en" ? "Challenger Live/Video URL" : "Link Live/Video Thách Đấu"}
                  </label>
                  <input
                    type="text"
                    placeholder="https://facebook.com/..."
                    value={editChallengerLiveUrl}
                    onChange={(e) => setEditChallengerLiveUrl(e.target.value)}
                    className="w-full px-4 py-2.5 bg-gray-55 border border-gray-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all"
                  />
                  <FacebookUrlWarning url={editChallengerLiveUrl} language={language} />
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1.5">
                    {language === "en" ? "Opponent Live/Video URL" : "Link Live/Video Nhận Kèo"}
                  </label>
                  <input
                    type="text"
                    placeholder="https://facebook.com/..."
                    value={editOpponentLiveUrl}
                    onChange={(e) => setEditOpponentLiveUrl(e.target.value)}
                    className="w-full px-4 py-2.5 bg-gray-55 border border-gray-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all"
                  />
                  <FacebookUrlWarning url={editOpponentLiveUrl} language={language} />
                </div>
              </div>

              {/* Buttons */}
              <div className="flex items-center justify-end gap-3 pt-4 border-t border-gray-100">
                <button
                  type="button"
                  onClick={() => {
                    setIsEditModalOpen(false);
                    setEditingChallenge(null);
                  }}
                  className="px-4 py-2.5 text-xs font-semibold text-gray-700 hover:bg-gray-150 rounded-xl transition-colors cursor-pointer"
                >
                  {language === "en" ? "Cancel" : "Hủy bỏ"}
                </button>
                <button
                  type="submit"
                  disabled={actionLoading}
                  className="bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold px-5 py-2.5 rounded-xl shadow-md cursor-pointer transition-colors flex items-center gap-2"
                >
                  {actionLoading ? (
                    <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                  ) : null}
                  <span>{language === "en" ? "Save Settings" : "Lưu Thay Đổi"}</span>
                </button>
              </div>

            </form>

          </motion.div>
        </div>,
        document.body
      )}
    </>
  );
}

/** Xác nhận xóa kèo */
export function PkDeleteChallengeConfirm(props: Record<string, any>) {
  const { actionLoading, deleteChallengeId, deleteConfirmStep, handleConfirmDeleteFinal, handleConfirmDeleteStep1, language, setDeleteChallengeId, setDeleteConfirmStep } = props;
  return (
    <>
      {deleteConfirmStep > 0 && deleteChallengeId && typeof document !== "undefined" && createPortal(
        <div className="fixed inset-0 z-[99999] bg-black/70 backdrop-blur-xs flex flex-col items-center justify-center p-4 overflow-y-auto">
          <motion.div 
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-white rounded-2xl w-full max-w-md shadow-2xl overflow-hidden my-auto"
          >
            {/* Modal Header */}
            <div className="bg-rose-900 text-white px-5 py-4 flex items-center justify-between">
              <h3 className="font-bold text-sm flex items-center gap-2">
                <AlertCircle className="w-5 h-5 text-rose-300 shrink-0" />
                <span>
                  {deleteConfirmStep === 1 
                    ? (language === "en" ? "Confirm Deletion (Step 1/2)" : "Xác nhận xóa kèo (Bước 1/2)")
                    : (language === "en" ? "CRITICAL CONFIRMATION (Step 2/2)" : "XÁC NHẬN NGUY HIỂM (Bước 2/2)")}
                </span>
              </h3>
              <button 
                onClick={() => {
                  setDeleteConfirmStep(0);
                  setDeleteChallengeId(null);
                }}
                className="text-white/80 hover:text-white p-1 rounded-lg transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-6 space-y-4">
              {deleteConfirmStep === 1 ? (
                <>
                  <p className="text-sm text-gray-700 leading-relaxed">
                    {language === "en" 
                      ? "Are you sure you want to delete this PK challenge? If matches are underway, this will erase temporary logs permanently." 
                      : "Bạn có chắc chắn muốn xóa kèo đấu PK này không? Kèo đấu sẽ biến mất vĩnh viễn khỏi sảnh đấu và lịch sử."}
                  </p>
                  <div className="bg-amber-50 rounded-xl p-3 border border-amber-200 text-xs text-amber-800 flex gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>{language === "en" ? "This action is irreversible." : "Hành động này không thể hoàn tác."}</span>
                  </div>
                </>
              ) : (
                <>
                  <p className="text-sm text-rose-800 font-bold leading-relaxed">
                    {language === "en" 
                      ? "WARNING: You are about to permanently purge this match from the database. This includes any scores registered, and can impact standings." 
                      : "CẢNH BÁO: Bạn đang thực hiện xóa vĩnh viễn trận đấu khỏi hệ thống cơ sở dữ liệu. Tất cả điểm số, hiệp đấu đã lưu sẽ mất hoàn toàn."}
                  </p>
                  <p className="text-xs text-gray-500">
                    {language === "en" 
                      ? "Please click 'Permanently Purge' to proceed, or close this window." 
                      : "Vui lòng bấm 'Có, hãy xóa vĩnh viễn' để tiếp tục hoặc đóng cửa sổ này."}
                  </p>
                </>
              )}

              {/* Action Buttons */}
              <div className="flex items-center justify-end gap-3 pt-3 border-t border-gray-100">
                <button
                  type="button"
                  onClick={() => {
                    setDeleteConfirmStep(0);
                    setDeleteChallengeId(null);
                  }}
                  className="px-4 py-2 text-xs font-semibold text-gray-600 hover:bg-gray-100 rounded-xl transition-colors cursor-pointer"
                >
                  {language === "en" ? "Cancel" : "Hủy bỏ"}
                </button>

                {deleteConfirmStep === 1 ? (
                  <button
                    type="button"
                    onClick={handleConfirmDeleteStep1}
                    className="bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold px-4 py-2 rounded-xl shadow-md cursor-pointer transition-colors"
                  >
                    {language === "en" ? "Continue" : "Tiếp tục bước 2"}
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={actionLoading}
                    onClick={handleConfirmDeleteFinal}
                    className="bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold px-4 py-2 rounded-xl shadow-md cursor-pointer transition-colors flex items-center gap-1"
                  >
                    {actionLoading && <div className="w-3 h-3 border-2 border-white border-t-transparent rounded-full animate-spin"></div>}
                    <span>{language === "en" ? "Permanently Purge 🗑️" : "Có, hãy xóa vĩnh viễn 🗑️"}</span>
                  </button>
                )}
              </div>
            </div>
          </motion.div>
        </div>,
        document.body
      )}
    </>
  );
}

/** Xác nhận hủy yêu cầu tham gia */
export function PkCancelRequestConfirm(props: Record<string, any>) {
  const { actionLoading, cancelRequestTarget, handleConfirmCancelJoinRequest, language, setCancelRequestTarget } = props;
  return (
    <>
      {cancelRequestTarget && typeof document !== "undefined" && createPortal(
        <div className="fixed inset-0 z-[99999] bg-black/70 backdrop-blur-xs flex flex-col items-center justify-center p-4 overflow-y-auto">
          <motion.div 
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-white rounded-2xl w-full max-w-md shadow-2xl overflow-hidden my-auto"
          >
            {/* Modal Header */}
            <div className="bg-amber-900 text-white px-5 py-4 flex items-center justify-between">
              <h3 className="font-bold text-sm flex items-center gap-2">
                <AlertCircle className="w-5 h-5 text-amber-300 shrink-0" />
                <span>
                  {language === "en" ? "Cancel Join Request" : "Xác nhận hủy nhận kèo"}
                </span>
              </h3>
              <button 
                onClick={() => setCancelRequestTarget(null)}
                className="text-white/80 hover:text-white p-1 rounded-lg transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-6 space-y-4">
              <p className="text-sm text-gray-700 leading-relaxed">
                {language === "en" 
                  ? "Are you sure you want to withdraw your join request for this PK challenge?" 
                  : "Bạn có chắc chắn muốn hủy yêu cầu nhận kèo PK này không?"}
              </p>
              <div className="bg-amber-50 rounded-xl p-3 border border-amber-200 text-xs text-amber-800 flex gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>
                  {language === "en" 
                    ? "Your request will be permanently removed from this challenge's waiting list." 
                    : "Yêu cầu của bạn sẽ được gỡ bỏ hoàn toàn khỏi danh sách chờ duyệt của kèo đấu này."}
                </span>
              </div>

              {/* Action Buttons */}
              <div className="flex items-center justify-end gap-3 pt-3 border-t border-gray-100">
                <button
                  type="button"
                  onClick={() => setCancelRequestTarget(null)}
                  className="px-4 py-2 text-xs font-semibold text-gray-600 hover:bg-gray-100 rounded-xl transition-colors cursor-pointer"
                >
                  {language === "en" ? "Cancel" : "Hủy bỏ"}
                </button>

                <button
                  type="button"
                  disabled={actionLoading}
                  onClick={async () => {
                    if (cancelRequestTarget) {
                      await handleConfirmCancelJoinRequest(cancelRequestTarget);
                    }
                  }}
                  className="bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold px-4 py-2 rounded-xl shadow-md cursor-pointer transition-colors flex items-center gap-1"
                >
                  {actionLoading && <div className="w-3 h-3 border-2 border-white border-t-transparent rounded-full animate-spin"></div>}
                  <span>{language === "en" ? "Confirm Withdrawal" : "Xác nhận hủy kèo"}</span>
                </button>
              </div>
            </div>
          </motion.div>
        </div>,
        document.body
      )}
    </>
  );
}

/** Xác nhận xóa hiệp */
export function PkDeleteSetConfirm(props: Record<string, any>) {
  const { actionLoading, deleteSetConfirmStep, deletingSetIndex, handleConfirmDeleteSet, language, setDeleteSetConfirmStep, setDeletingSetIndex } = props;
  return (
    <>
      {deleteSetConfirmStep > 0 && deletingSetIndex !== null && typeof document !== "undefined" && createPortal(
        <div className="fixed inset-0 z-[99999] bg-black/60 backdrop-blur-xs flex flex-col items-center justify-center p-4 overflow-y-auto">
          <motion.div 
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-white rounded-2xl w-full max-w-md shadow-2xl overflow-hidden my-auto"
          >
            {/* Modal Header */}
            <div className="bg-rose-900 text-white px-5 py-4 flex items-center justify-between">
              <h3 className="font-bold text-sm flex items-center gap-2">
                <AlertCircle className="w-5 h-5 text-rose-300 shrink-0" />
                <span>
                  {deleteSetConfirmStep === 1 
                    ? (language === "en" ? "Delete Hiệp Đấu (Step 1/2)" : "Xóa Hiệp Đấu (Cảnh báo 1/2)")
                    : (language === "en" ? "CRITICAL (Step 2/2)" : "CẢNH BÁO NGUY HIỂM (Cảnh báo 2/2)")}
                </span>
              </h3>
              <button 
                onClick={() => {
                  setDeleteSetConfirmStep(0);
                  setDeletingSetIndex(null);
                }}
                className="text-white/80 hover:text-white p-1 rounded-lg transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-6 space-y-4">
              {deleteSetConfirmStep === 1 ? (
                <>
                  <p className="text-sm text-gray-700 leading-relaxed">
                    {language === "en" 
                      ? `Are you sure you want to delete Set ${deletingSetIndex + 1}? All scored shots and points for this set will be removed.` 
                      : `Bạn có chắc chắn muốn xóa Hiệp ${deletingSetIndex + 1} không? Toàn bộ điểm số và lượt bắn của hiệp đấu này sẽ bị loại bỏ hoàn toàn.`}
                  </p>
                  <div className="bg-amber-50 rounded-xl p-3 border border-amber-200 text-xs text-amber-800 flex gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>{language === "en" ? "The remaining sets will be re-numbered." : "Các hiệp đấu còn lại sẽ được tự động đánh số lại thứ tự."}</span>
                  </div>
                </>
              ) : (
                <>
                  <p className="text-sm text-rose-800 font-bold leading-relaxed">
                    {language === "en" 
                      ? `WARNING: This action is permanent! The scores and shot lists for Set ${deletingSetIndex + 1} cannot be recovered.` 
                      : `CẢNH BÁO NGUY HIỂM: Thao tác này là vĩnh viễn! Điểm số và thông tin bắn trúng/trượt của Hiệp ${deletingSetIndex + 1} sẽ không thể khôi phục.`}
                  </p>
                  <p className="text-xs text-gray-500">
                    {language === "en" 
                      ? "Click 'Confirm Deletion' to proceed, or click 'Cancel' to keep the set." 
                      : "Bấm 'Tôi đồng ý xóa vĩnh viễn hiệp đấu' để tiến hành xóa, hoặc chọn 'Hủy bỏ' để giữ lại hiệp đấu."}
                  </p>
                </>
              )}

              {/* Action Buttons */}
              <div className="flex items-center justify-end gap-3 pt-3 border-t border-gray-100">
                <button
                  type="button"
                  onClick={() => {
                    setDeleteSetConfirmStep(0);
                    setDeletingSetIndex(null);
                  }}
                  className="px-4 py-2 text-xs font-semibold text-gray-600 hover:bg-gray-100 rounded-xl transition-colors cursor-pointer"
                >
                  {language === "en" ? "Cancel" : "Hủy bỏ"}
                </button>

                {deleteSetConfirmStep === 1 ? (
                  <button
                    type="button"
                    onClick={() => setDeleteSetConfirmStep(2)}
                    className="bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold px-4 py-2 rounded-xl shadow-md cursor-pointer transition-colors"
                  >
                    {language === "en" ? "Next Warning" : "Tiếp tục cảnh báo 2"}
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={actionLoading}
                    onClick={handleConfirmDeleteSet}
                    className="bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold px-4 py-2 rounded-xl shadow-md cursor-pointer transition-colors flex items-center gap-1"
                  >
                    {actionLoading && <div className="w-3 h-3 border-2 border-white border-t-transparent rounded-full animate-spin"></div>}
                    <span>{language === "en" ? "Confirm Deletion 🗑️" : "Tôi đồng ý xóa vĩnh viễn hiệp đấu 🗑️"}</span>
                  </button>
                )}
              </div>
            </div>
          </motion.div>
        </div>,
        document.body
      )}
    </>
  );
}

/** Chi tiết kèo PK */
export function PkChallengeDetailModal(props: Record<string, any>) {
  const { currentUser, detailChallengerRatio, detailOpponentRatio, formatDate, handleViewAthleteProfile, language, onOpenAuthModal, selectedDetailChallenge, setDetailChallengerRatio, setDetailOpponentRatio, setSelectedDetailChallenge, setShowDetailedVideos, showDetailedVideos, systemAthletes, systemClubs } = props;
  return (
    <>
      {selectedDetailChallenge !== null && typeof document !== "undefined" && createPortal(
        <div className="fixed inset-0 z-[99999] bg-black/60 backdrop-blur-xs flex flex-col items-center justify-center p-4 overflow-y-auto">
          <motion.div 
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-white rounded-2xl w-full max-w-2xl shadow-2xl overflow-hidden my-auto flex flex-col max-h-[90vh]"
          >
            {/* Modal Header */}
            <div className="bg-indigo-900 text-white px-6 py-4 flex items-center justify-between shrink-0">
              <h3 className="font-bold text-base flex items-center gap-2">
                <Trophy className="w-5 h-5 text-indigo-400" />
                <span>{language === "en" ? "Match Scorecard Details" : "Chi Tiết Kết Quả Kèo Đấu"}</span>
              </h3>
              <button 
                onClick={() => setSelectedDetailChallenge(null)}
                className="text-indigo-200 hover:text-white p-1.5 hover:bg-indigo-800 rounded-lg transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="flex-1 overflow-y-auto p-6 space-y-6">
              <div className="text-center">
                <h4 className="font-extrabold text-base text-gray-900">{selectedDetailChallenge.title}</h4>
                <p className="text-xs text-gray-500 mt-1 flex justify-center gap-4">
                  <span>{formatDate(selectedDetailChallenge.dateTime)}</span>
                  <span>•</span>
                  <span>{selectedDetailChallenge.location}</span>
                  <span>•</span>
                  <span>{language === "en" ? `Distance: ${selectedDetailChallenge.distance || "10m"}` : `Cự ly: ${selectedDetailChallenge.distance || "10m"}`}</span>
                </p>
                <div className="inline-block mt-2 px-3 py-1 bg-indigo-50 text-indigo-700 text-xs font-semibold rounded-full border border-indigo-100">
                  {selectedDetailChallenge.winMechanism === "by_total_points" 
                    ? (language === "en" ? "Rule: Cumulative Points" : "Luật: Cộng dồn tổng điểm")
                    : selectedDetailChallenge.winMechanism === "by_target_shots"
                    ? (language === "en" ? `Rule: Target Touch (${selectedDetailChallenge.targetTouchShots || 0} Shots)` : `Luật: Bắn chạm (${selectedDetailChallenge.targetTouchShots || 0} viên)`)
                    : (language === "en" ? "Rule: Set-by-Set Wins" : "Luật: Tính theo số hiệp thắng")}
                </div>
              </div>

              {/* Match Information Grid */}
              <div className="bg-indigo-50/40 p-4 rounded-xl border border-indigo-100/50 grid grid-cols-2 sm:grid-cols-3 gap-4 text-xs">
                <div>
                  <span className="block text-[10px] text-indigo-800 font-bold uppercase tracking-wider mb-0.5">
                    {language === "en" ? "Target Type" : "Mục tiêu"}
                  </span>
                  <span className="font-semibold text-gray-800">
                    {getChallengeTargetLabel(selectedDetailChallenge.targetType, selectedDetailChallenge.targetDetail, selectedDetailChallenge.targetName, language)}
                  </span>
                </div>
                <div>
                  <span className="block text-[10px] text-indigo-800 font-bold uppercase tracking-wider mb-0.5">
                    {language === "en" ? "Shots Per Round" : "Số viên mỗi hiệp"}
                  </span>
                  <span className="font-semibold text-gray-800">
                    {selectedDetailChallenge.shotsPerSet || 5} {language === "en" ? "shots" : "viên"}
                  </span>
                </div>
                <div className="col-span-2 sm:col-span-1">
                  <span className="block text-[10px] text-indigo-800 font-bold uppercase tracking-wider mb-0.5">
                    {language === "en" ? "Rounds Count" : "Hiệp đấu"}
                  </span>
                  <span className="font-semibold text-gray-800">
                    {selectedDetailChallenge.setsCount || 3} {language === "en" ? "rounds" : "hiệp"}
                  </span>
                </div>
                {selectedDetailChallenge.description && (
                  <div className="col-span-2 sm:col-span-3 border-t border-indigo-100/40 pt-3 mt-1">
                    <span className="block text-[10px] text-indigo-800 font-bold uppercase tracking-wider mb-1">
                      {language === "en" ? "Match Description" : "Mô tả kèo đấu"}
                    </span>
                    <p className="text-gray-700 leading-relaxed font-normal bg-white/75 p-2.5 rounded-lg border border-indigo-100/20 whitespace-pre-wrap">
                      {selectedDetailChallenge.description}
                    </p>
                  </div>
                )}
              </div>

              {/* Head-to-Head display */}
              {(() => {
                const chScores = selectedDetailChallenge.scores?.challengerScores || [];
                const opScores = selectedDetailChallenge.scores?.opponentScores || [];
                const chSum = chScores.reduce((a, b) => Number(a) + Number(b), 0);
                const opSum = opScores.reduce((a, b) => Number(a) + Number(b), 0);

                let chSetsWon = 0;
                let opSetsWon = 0;
                const len = Math.max(chScores.length, opScores.length);
                for (let i = 0; i < len; i++) {
                  const chS = Number(chScores[i]) || 0;
                  const opS = Number(opScores[i]) || 0;
                  if (chS > opS) chSetsWon++;
                  else if (opS > chS) opSetsWon++;
                }

                const isBySets = selectedDetailChallenge.winMechanism === "by_sets" || !selectedDetailChallenge.winMechanism;
                const chWin = isBySets ? (chSetsWon > opSetsWon) : (chSum > opSum);
                const opWin = isBySets ? (opSetsWon > chSetsWon) : (opSum > chSum);

                let challengerShots: boolean[][] = [];
                let opponentShots: boolean[][] = [];
                if (typeof selectedDetailChallenge.scores?.challengerShots === "string") {
                  try { challengerShots = JSON.parse(selectedDetailChallenge.scores.challengerShots); } catch (e) {}
                } else if (Array.isArray(selectedDetailChallenge.scores?.challengerShots)) {
                  challengerShots = selectedDetailChallenge.scores.challengerShots;
                }
                if (typeof selectedDetailChallenge.scores?.opponentShots === "string") {
                  try { opponentShots = JSON.parse(selectedDetailChallenge.scores.opponentShots); } catch (e) {}
                } else if (Array.isArray(selectedDetailChallenge.scores?.opponentShots)) {
                  opponentShots = selectedDetailChallenge.scores.opponentShots;
                }

                return (
                  <>
                    <div className="flex items-center justify-around gap-4 bg-gray-50 p-5 rounded-2xl border border-gray-100">
                      {/* Challenger */}
                      <div className="flex flex-col items-center text-center w-5/12">
                        <div className="w-12 h-12 rounded-full overflow-hidden border-2 border-indigo-200 bg-white flex items-center justify-center shadow-md">
                          {selectedDetailChallenge.challengerAvatar ? (
                            <img src={selectedDetailChallenge.challengerAvatar} alt={selectedDetailChallenge.challengerName} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                          ) : (
                            <User className="w-6 h-6 text-gray-300" />
                          )}
                        </div>
                        <span className="text-sm font-bold text-gray-950 mt-2">{selectedDetailChallenge.challengerName}</span>
                        {chWin && (
                          <span className="text-[10px] font-black uppercase text-green-700 bg-green-100 border border-green-200 px-2 py-0.5 rounded-md mt-1">Winner</span>
                        )}
                      </div>

                      {/* Main Score Display */}
                      <div className="text-center shrink-0">
                        <div className="font-extrabold text-2xl text-gray-950">
                          {isBySets ? `${chSetsWon} - ${opSetsWon}` : `${chSum} - ${opSum}`}
                        </div>
                        <span className="text-[10px] text-gray-500 font-bold uppercase block mt-1 tracking-wider">
                          {isBySets ? (language === "en" ? "Sets Score" : "Tỷ số Hiệp") : (language === "en" ? "Points Score" : "Tỷ số Điểm")}
                        </span>
                        <div className="text-[10px] text-gray-400 mt-1 font-semibold">
                          {isBySets 
                            ? (language === "en" ? `Total points: ${chSum} - ${opSum}` : `Tổng điểm: ${chSum} - ${opSum}`) 
                            : (language === "en" ? `Sets won: ${chSetsWon} - ${opSetsWon}` : `Số hiệp thắng: ${chSetsWon} - ${opSetsWon}`)
                          }
                        </div>
                      </div>

                      {/* Opponent */}
                      <div className="flex flex-col items-center text-center w-5/12">
                        <div className="w-12 h-12 rounded-full overflow-hidden border-2 border-indigo-200 bg-white flex items-center justify-center shadow-md">
                          {selectedDetailChallenge.opponentAvatar ? (
                            <img src={selectedDetailChallenge.opponentAvatar} alt={selectedDetailChallenge.opponentName} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                          ) : (
                            <User className="w-6 h-6 text-gray-300" />
                          )}
                        </div>
                        <span className="text-sm font-bold text-gray-950 mt-2">{selectedDetailChallenge.opponentName || "Guest"}</span>
                        {opWin && (
                          <span className="text-[10px] font-black uppercase text-green-700 bg-green-100 border border-green-200 px-2 py-0.5 rounded-md mt-1">Winner</span>
                        )}
                      </div>
                    </div>

                    {/* Sets Breakdown */}
                    <div className="space-y-4">
                      <h5 className="font-bold text-xs text-gray-700 uppercase tracking-widest border-b border-gray-100 pb-1">
                        {language === "en" ? "Rounds Breakdown" : "Chi tiết từng hiệp đấu"}
                      </h5>

                      <div className="space-y-3">
                        {Array.from({ length: selectedDetailChallenge.setsCount || 3 }).map((_, setIdx) => {
                          const chSetScore = chScores[setIdx] ?? 0;
                          const opSetScore = opScores[setIdx] ?? 0;
                          const shotsLimit = selectedDetailChallenge.shotsPerSet || 5;

                          const chRowShots = challengerShots[setIdx] || [];
                          const opRowShots = opponentShots[setIdx] || [];

                          return (
                            <div key={setIdx} className="bg-gray-50/50 p-3.5 rounded-xl border border-gray-100 flex flex-col sm:flex-row items-center justify-between gap-3">
                              {/* Round Number */}
                              <span className="font-extrabold text-xs text-indigo-900 uppercase shrink-0">
                                {language === "en" ? `Set ${setIdx + 1}` : `Hiệp ${setIdx + 1}`}
                              </span>

                              {/* Challenger shots & score */}
                              <div className="flex flex-col items-end gap-1.5 flex-1 w-full sm:w-auto">
                                <span className="text-[10px] font-extrabold text-rose-600 truncate max-w-full flex items-center gap-1">
                                  <span className="w-1.5 h-1.5 rounded-full bg-rose-500 shrink-0"></span>
                                  {selectedDetailChallenge.challengerName}
                                </span>
                                <div className="flex items-center gap-2">
                                  {selectedDetailChallenge.targetType !== "bia_giay_tinh_diem" && (
                                    <div className="grid grid-cols-5 gap-1 w-fit">
                                      {Array.from({ length: shotsLimit }).map((_, shotIdx) => {
                                        const shotVal = chRowShots[shotIdx];
                                        let cellClass = "bg-gray-50 border-gray-200 text-gray-400";
                                        let cellTitle = "Untapped";
                                        if (shotVal === true) {
                                          cellClass = "bg-green-600 border-green-700 text-white";
                                          cellTitle = "Hit";
                                        } else if (shotVal === false) {
                                          cellClass = "bg-rose-600 border-rose-700 text-white";
                                          cellTitle = "Miss";
                                        }
                                        return (
                                          <div 
                                            key={shotIdx} 
                                            className={`w-5 h-5 rounded text-[8px] font-black flex items-center justify-center border ${cellClass}`}
                                            title={cellTitle}
                                          >
                                            {shotIdx + 1}
                                          </div>
                                        );
                                      })}
                                    </div>
                                  )}
                                  <span className="font-black text-sm text-gray-800 bg-white px-2 py-0.5 rounded border border-gray-150 min-w-[28px] text-center">
                                    {chSetScore}
                                  </span>
                                </div>
                              </div>

                              <span className="font-bold text-gray-300 hidden sm:inline">:</span>

                              {/* Opponent shots & score */}
                              <div className="flex flex-col items-start gap-1.5 flex-1 w-full sm:w-auto">
                                <span className="text-[10px] font-extrabold text-indigo-600 truncate max-w-full flex items-center gap-1">
                                  <span className="w-1.5 h-1.5 rounded-full bg-indigo-500 shrink-0"></span>
                                  {selectedDetailChallenge.opponentName || "Guest"}
                                </span>
                                <div className="flex items-center gap-2">
                                  <span className="font-black text-sm text-gray-800 bg-white px-2 py-0.5 rounded border border-gray-150 min-w-[28px] text-center">
                                    {opSetScore}
                                  </span>
                                  {selectedDetailChallenge.targetType !== "bia_giay_tinh_diem" && (
                                    <div className="grid grid-cols-5 gap-1 w-fit">
                                      {Array.from({ length: shotsLimit }).map((_, shotIdx) => {
                                        const shotVal = opRowShots[shotIdx];
                                        let cellClass = "bg-gray-50 border-gray-200 text-gray-400";
                                        let cellTitle = "Untapped";
                                        if (shotVal === true) {
                                          cellClass = "bg-green-600 border-green-700 text-white";
                                          cellTitle = "Hit";
                                        } else if (shotVal === false) {
                                          cellClass = "bg-rose-600 border-rose-700 text-white";
                                          cellTitle = "Miss";
                                        }
                                        return (
                                          <div 
                                            key={shotIdx} 
                                            className={`w-5 h-5 rounded text-[8px] font-black flex items-center justify-center border ${cellClass}`}
                                            title={cellTitle}
                                          >
                                            {shotIdx + 1}
                                          </div>
                                        );
                                      })}
                                    </div>
                                  )}
                                </div>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  </>
                );
              })()}

              {/* Referee email and system stats */}
              {selectedDetailChallenge.refereeEmail && (
                <div className="bg-amber-50 rounded-xl p-3 border border-amber-100 text-xs text-amber-900 flex items-center justify-between">
                  <span className="font-bold">{language === "en" ? "Referee:" : "Trọng tài giám sát:"}</span>
                  <span className="font-medium bg-amber-100/50 px-2.5 py-0.5 rounded-lg border border-amber-200/50">{selectedDetailChallenge.refereeEmail}</span>
                </div>
              )}

              {/* Embedded Videos section */}
              {(() => {
                const isOlderThan15Days = (() => {
                  const matchDateStr = selectedDetailChallenge.completedAt || selectedDetailChallenge.dateTime || selectedDetailChallenge.createdAt;
                  if (!matchDateStr) return false;
                  try {
                    const matchTime = new Date(matchDateStr).getTime();
                    const fifteenDaysInMs = 15 * 24 * 60 * 60 * 1000;
                    return (Date.now() - matchTime) > fifteenDaysInMs;
                  } catch (e) {
                    return false;
                  }
                })();

                const hasNoVideoAtAll = !selectedDetailChallenge.challengerLiveUrl && !selectedDetailChallenge.opponentLiveUrl;
                const shouldCollapseVideos = isOlderThan15Days || hasNoVideoAtAll;

                const getCollapseButtonText = () => {
                  if (hasNoVideoAtAll) {
                    return language === "en" 
                      ? "Show Match Videos (No proof video links provided yet)" 
                      : "Xem Video Trận Đấu (Cả 2 VĐV chưa cập nhật video minh chứng)";
                  }
                  return language === "en" 
                    ? "Show Match Videos (Completed > 15 days ago)" 
                    : "Xem Video Trận Đấu (Đã xong > 15 ngày)";
                };

                const renderVideosContent = () => (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {/* Challenger Feed */}
                    <div className="bg-white p-3.5 rounded-xl border border-gray-150 flex flex-col justify-between">
                      <div>
                        <div className="flex items-center justify-between mb-2">
                          <span className="text-[10px] font-black uppercase tracking-wider text-rose-800 bg-rose-50 border border-rose-100 px-2 py-0.5 rounded-md">
                            {language === "en" ? "Challenger Feed" : "Kênh VĐV Thách Đấu"}
                          </span>
                          <div className="flex items-center gap-1.5">
                            {/* Ratio Selector */}
                            <div className="flex bg-gray-100 p-0.5 rounded-md text-[9px] font-bold">
                              <button
                                type="button"
                                onClick={() => setDetailChallengerRatio("9:16")}
                                className={`px-1.5 py-0.5 rounded transition-all ${detailChallengerRatio === "9:16" ? "bg-white text-rose-600 shadow-3xs" : "text-gray-500"}`}
                              >
                                9:16
                              </button>
                              <button
                                type="button"
                                onClick={() => setDetailChallengerRatio("16:9")}
                                className={`px-1.5 py-0.5 rounded transition-all ${detailChallengerRatio === "16:9" ? "bg-white text-rose-600 shadow-3xs" : "text-gray-500"}`}
                              >
                                16:9
                              </button>
                            </div>

                            {selectedDetailChallenge.challengerLiveUrl && (
                              <a 
                                href={selectedDetailChallenge.challengerLiveUrl} 
                                target="_blank" 
                                rel="noreferrer" 
                                className="text-[10px] text-blue-600 hover:text-blue-850 font-bold flex items-center"
                              >
                                <ExternalLink className="w-2.5 h-2.5" />
                              </a>
                            )}
                          </div>
                        </div>
                        <span className="block text-[11px] font-bold text-gray-750 mb-2 truncate">
                          👤 {selectedDetailChallenge.challengerName}
                        </span>

                        {selectedDetailChallenge.challengerLiveUrl ? (
                          <div className={`${detailChallengerRatio === "9:16" ? "aspect-[9/16]" : "aspect-video"} w-full bg-black rounded-lg overflow-hidden border border-gray-200 transition-all duration-300`}>
                            <iframe 
                              src={`https://www.facebook.com/plugins/video.php?href=${encodeURIComponent(cleanFacebookUrlForEmbed(selectedDetailChallenge.challengerLiveUrl))}&show_text=0&width=560`}
                              width="100%"
                              height="100%"
                              style={{ border: "none", overflow: "hidden" }}
                              scrolling="no"
                              frameBorder="0"
                              allowFullScreen={true}
                              allow="autoplay; clipboard-write; encrypted-media; picture-in-picture; web-share"
                            />
                          </div>
                        ) : (
                          <div className="aspect-[9/16] w-full bg-gray-50 rounded-lg border border-dashed border-gray-200 flex flex-col items-center justify-center text-center p-4">
                            <Tv className="w-6 h-6 text-gray-300 mb-1" />
                            <span className="text-[9px] text-gray-400 font-bold leading-tight block">
                              {language === "en" ? "No video mapped" : "Chưa cấu hình video"}
                            </span>
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Opponent Feed */}
                    <div className="bg-white p-3.5 rounded-xl border border-gray-150 flex flex-col justify-between">
                      <div>
                        <div className="flex items-center justify-between mb-2">
                          <span className="text-[10px] font-black uppercase tracking-wider text-indigo-800 bg-indigo-50 border border-indigo-100 px-2 py-0.5 rounded-md">
                            {language === "en" ? "Opponent Feed" : "Kênh VĐV Nhận Kèo"}
                          </span>
                          <div className="flex items-center gap-1.5">
                            {/* Ratio Selector */}
                            <div className="flex bg-gray-100 p-0.5 rounded-md text-[9px] font-bold">
                              <button
                                type="button"
                                onClick={() => setDetailOpponentRatio("9:16")}
                                className={`px-1.5 py-0.5 rounded transition-all ${detailOpponentRatio === "9:16" ? "bg-white text-indigo-650 shadow-3xs" : "text-gray-500"}`}
                              >
                                9:16
                              </button>
                              <button
                                type="button"
                                onClick={() => setDetailOpponentRatio("16:9")}
                                className={`px-1.5 py-0.5 rounded transition-all ${detailOpponentRatio === "16:9" ? "bg-white text-indigo-650 shadow-3xs" : "text-gray-500"}`}
                              >
                                16:9
                              </button>
                            </div>

                            {selectedDetailChallenge.opponentLiveUrl && (
                              <a 
                                href={selectedDetailChallenge.opponentLiveUrl} 
                                target="_blank" 
                                rel="noreferrer" 
                                className="text-[10px] text-blue-600 hover:text-blue-850 font-bold flex items-center"
                              >
                                <ExternalLink className="w-2.5 h-2.5" />
                              </a>
                            )}
                          </div>
                        </div>
                        <span className="block text-[11px] font-bold text-gray-750 mb-2 truncate">
                          👤 {selectedDetailChallenge.opponentName || "Guest"}
                        </span>

                        {selectedDetailChallenge.opponentLiveUrl ? (
                          <div className={`${detailOpponentRatio === "9:16" ? "aspect-[9/16]" : "aspect-video"} w-full bg-black rounded-lg overflow-hidden border border-gray-200 transition-all duration-300`}>
                            <iframe 
                              src={`https://www.facebook.com/plugins/video.php?href=${encodeURIComponent(cleanFacebookUrlForEmbed(selectedDetailChallenge.opponentLiveUrl))}&show_text=0&width=560`}
                              width="100%"
                              height="100%"
                              style={{ border: "none", overflow: "hidden" }}
                              scrolling="no"
                              frameBorder="0"
                              allowFullScreen={true}
                              allow="autoplay; clipboard-write; encrypted-media; picture-in-picture; web-share"
                            />
                          </div>
                        ) : (
                          <div className="aspect-[9/16] w-full bg-gray-50 rounded-lg border border-dashed border-gray-200 flex flex-col items-center justify-center text-center p-4">
                            <Tv className="w-6 h-6 text-gray-300 mb-1" />
                            <span className="text-[9px] text-gray-400 font-bold leading-tight block">
                              {language === "en" ? "No video mapped" : "Chưa cấu hình video"}
                            </span>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                );

                return (
                  <div className="mt-6 border-t border-gray-150 pt-5">
                    {shouldCollapseVideos ? (
                      <div className="border border-gray-200 rounded-xl overflow-hidden bg-gray-50/30">
                        <button
                          type="button"
                          onClick={() => setShowDetailedVideos(!showDetailedVideos)}
                          className="w-full flex items-center justify-between px-4 py-3 bg-gray-50 hover:bg-gray-100/80 text-xs font-bold text-gray-750 transition-colors cursor-pointer"
                        >
                          <div className="flex items-center gap-2">
                            <Tv className="w-4 h-4 text-indigo-650" />
                            <span>{getCollapseButtonText()}</span>
                          </div>
                          <span className="text-gray-400">{showDetailedVideos ? "▲ Thu gọn" : "▼ Mở rộng"}</span>
                        </button>
                        {showDetailedVideos && (
                          <div className="p-4 bg-white border-t border-gray-150 space-y-4">
                            {renderVideosContent()}
                          </div>
                        )}
                      </div>
                    ) : (
                      <div className="border border-indigo-100 bg-indigo-50/10 rounded-xl p-4 space-y-4">
                        <h5 className="font-bold text-xs text-indigo-950 uppercase tracking-wider flex items-center gap-2">
                          <Tv className="w-4 h-4 text-indigo-600 animate-pulse" />
                          <span>{language === "en" ? "Match Replay Videos" : "Video Livestream & Minh Chứng Trận Đấu"}</span>
                        </h5>
                        {renderVideosContent()}
                      </div>
                    )}
                  </div>
                );
              })()}

              {/* 💬 PK MATCH ROOM CHAT */}
              <div className="mt-4 pt-4 border-t border-gray-150">
                <ChatWidget
                  roomId={`pk_match_${selectedDetailChallenge.id}`}
                  roomType="pk_match"
                  title={language === "en" ? `Match Room Chat: ${selectedDetailChallenge.title}` : `Phòng Giao Lưu Kèo Đấu: ${selectedDetailChallenge.title}`}
                  currentUser={currentUser}
                  language={language}
                  onOpenAuthModal={onOpenAuthModal}
                  isReferee={Boolean(
                    (selectedDetailChallenge.refereeEmail && currentUser?.email && selectedDetailChallenge.refereeEmail.toLowerCase() === currentUser.email.toLowerCase()) ||
                    (currentUser?.email && ["vscvietnamslingshot@gmail.com", "nahnatofficial@gmail.com"].includes(currentUser.email.toLowerCase()))
                  )}
                  challengerUid={selectedDetailChallenge.challengerUid}
                  opponentUid={selectedDetailChallenge.opponentUid}
                  systemClubs={systemClubs}
                  systemAthletes={systemAthletes}
                  onViewAthleteProfile={handleViewAthleteProfile}
                  defaultExpanded={true}
                  className="shadow-sm"
                />
              </div>
            </div>

            {/* Modal Footer */}
            <div className="bg-gray-50 px-6 py-4 border-t border-gray-100 flex items-center justify-end">
              <button
                type="button"
                onClick={() => setSelectedDetailChallenge(null)}
                className="bg-indigo-900 hover:bg-indigo-950 text-white text-xs font-bold px-5 py-2.5 rounded-xl shadow-md cursor-pointer transition-colors"
              >
                {language === "en" ? "Close Scorecard" : "Đóng bảng điểm"}
              </button>
            </div>
          </motion.div>
        </div>,
        document.body
       )}

    </>
  );
}

/** Cập nhật video kèo */
export function PkUpdateVideoModal(props: Record<string, any>) {
  const { actionLoading, handleSaveVideoUrls, language, setTempChallengerUrl, setTempOpponentUrl, setUpdatingVideoChallenge, tempChallengerUrl, tempOpponentUrl, updatingVideoChallenge } = props;
  return (
    <>
      {updatingVideoChallenge !== null && typeof document !== "undefined" && createPortal(
        <div className="fixed inset-0 z-[99999] bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            className="bg-white rounded-2xl w-full max-w-lg shadow-2xl overflow-hidden border border-gray-150 relative flex flex-col"
          >
            {/* Header */}
            <div className="bg-gradient-to-r from-emerald-600 to-teal-700 px-6 py-4 flex items-center justify-between text-white">
              <div className="flex items-center gap-2">
                <Tv className="w-5 h-5 text-emerald-100 animate-pulse" />
                <h3 className="text-xs font-bold uppercase tracking-wider">
                  {language === "en" ? "Update Match Proof Videos" : "Cập nhật Video Minh Chứng Kèo PK"}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setUpdatingVideoChallenge(null)}
                className="text-white hover:text-emerald-100 font-extrabold text-sm focus:outline-none"
              >
                ✕
              </button>
            </div>

            {/* Content Body */}
            <div className="p-6 space-y-4">
              <div className="bg-slate-50 p-3.5 rounded-xl border border-gray-100">
                <span className="block text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-1">
                  {language === "en" ? "Selected Match" : "Kèo đấu đang chọn"}
                </span>
                <span className="text-xs font-bold text-gray-800">
                  {updatingVideoChallenge.title}
                </span>
                <span className="block text-[10px] text-gray-500 mt-1">
                  📅 {updatingVideoChallenge.dateTime || updatingVideoChallenge.createdAt} | 📍 {updatingVideoChallenge.location}
                </span>
              </div>

              {/* Challenger Feed Input */}
              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-rose-800 uppercase tracking-wide">
                  👤 {updatingVideoChallenge.challengerName} ({language === "en" ? "Challenger Video Link" : "Link Video Người Thách Đấu"})
                </label>
                <input
                  type="text"
                  placeholder="https://www.facebook.com/..."
                  value={tempChallengerUrl}
                  onChange={(e) => setTempChallengerUrl(e.target.value)}
                  className="w-full px-4 py-2.5 bg-gray-55 border border-gray-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 transition-all"
                />
                <FacebookUrlWarning url={tempChallengerUrl} language={language} />
                <p className="text-[10px] text-gray-400">
                  {language === "en" ? "Provide any public Facebook video/live stream URL." : "Hỗ trợ dán link video Facebook hoặc livestream chia sẻ."}
                </p>
              </div>

              {/* Opponent Feed Input */}
              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-indigo-800 uppercase tracking-wide">
                  👤 {updatingVideoChallenge.opponentName || "Guest"} ({language === "en" ? "Opponent Video Link" : "Link Video Người Nhận Kèo"})
                </label>
                <input
                  type="text"
                  placeholder="https://www.facebook.com/..."
                  value={tempOpponentUrl}
                  onChange={(e) => setTempOpponentUrl(e.target.value)}
                  className="w-full px-4 py-2.5 bg-gray-55 border border-gray-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 transition-all"
                />
                <FacebookUrlWarning url={tempOpponentUrl} language={language} />
                <p className="text-[10px] text-gray-400">
                  {language === "en" ? "Provide any public Facebook video/live stream URL." : "Hỗ trợ dán link video Facebook hoặc livestream chia sẻ."}
                </p>
              </div>
            </div>

            {/* Footer Buttons */}
            <div className="bg-gray-50 px-6 py-4 border-t border-gray-100 flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setUpdatingVideoChallenge(null)}
                className="bg-gray-200 hover:bg-gray-300 text-gray-700 text-xs font-bold px-4 py-2 rounded-xl transition-colors cursor-pointer"
              >
                {language === "en" ? "Cancel" : "Hủy"}
              </button>
              <button
                type="button"
                onClick={handleSaveVideoUrls}
                disabled={actionLoading}
                className="bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-xs font-bold px-5 py-2 rounded-xl shadow-md transition-colors cursor-pointer"
              >
                {actionLoading ? (language === "en" ? "Saving..." : "Đang lưu...") : (language === "en" ? "Save Videos" : "Xác nhận Lưu Video")}
              </button>
            </div>
          </motion.div>
        </div>,
        document.body
      )}
    </>
  );
}

/** Thông báo chạm */
export function PkTouchAnnouncement(props: Record<string, any>) {
  const { language, setTouchAnnouncement, touchAnnouncement } = props;
  return (
    <>
      {touchAnnouncement !== null && typeof document !== "undefined" && createPortal(
        <div className="fixed inset-0 z-[100000] bg-black/70 backdrop-blur-md flex items-center justify-center p-4">
          <motion.div 
            initial={{ opacity: 0, scale: 0.9, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.9, y: 20 }}
            transition={{ type: "spring", duration: 0.5 }}
            className="bg-white rounded-3xl w-full max-w-md shadow-2xl overflow-hidden border border-amber-200 text-center relative"
          >
            {/* Elegant decorative top pattern */}
            <div className="bg-amber-500 h-2.5 w-full absolute top-0 left-0" />

            <div className="p-8 flex flex-col items-center">
              {/* Animated Target / Trophy Icon inside a golden ripple ring */}
              <div className="relative mb-6">
                <div className="absolute inset-0 rounded-full bg-amber-100 animate-ping opacity-75" />
                <div className="w-20 h-20 rounded-full bg-amber-50 border-4 border-amber-300 flex items-center justify-center relative z-10 shadow-inner">
                  <Trophy className="w-10 h-10 text-amber-500 animate-bounce" />
                </div>
              </div>

              {/* Header text */}
              <h3 className="text-xl font-extrabold text-amber-950 uppercase tracking-widest mb-2">
                {language === "en" ? "Target Reached!" : "Đã Chạm Mục Tiêu!"}
              </h3>

              <div className="bg-amber-50 border border-amber-100 rounded-2xl px-5 py-3 mb-6 w-full">
                <span className="block text-[11px] font-bold text-amber-800 uppercase tracking-wider mb-1">
                  {language === "en" ? "Format: Target Shots Touch" : "Thể thức: Bắn chạm X viên"}
                </span>
                <span className="text-3xl font-black text-amber-600 block leading-none">
                  {touchAnnouncement.target} {language === "en" ? "Shots" : "Viên"}
                </span>
              </div>

              {/* Athlete Name Display with display style typography */}
              <div className="mb-8">
                <p className="text-xs text-gray-400 uppercase tracking-widest font-bold mb-1.5">
                  {language === "en" ? "Athlete Accomplished" : "Vận động viên đạt mốc"}
                </p>
                <h4 className="text-2xl font-black text-gray-900 leading-tight">
                  {touchAnnouncement.name}
                </h4>
              </div>

              {/* Dismiss Action Button */}
              <button
                type="button"
                onClick={() => setTouchAnnouncement(null)}
                className="w-full bg-amber-500 hover:bg-amber-600 text-white font-bold py-3.5 px-6 rounded-2xl shadow-lg hover:shadow-xl transition-all cursor-pointer transform hover:-translate-y-0.5 active:translate-y-0 text-sm tracking-wider uppercase"
              >
                {language === "en" ? "Continue Match" : "Tiếp tục trận đấu"}
              </button>
            </div>
          </motion.div>
        </div>,
        document.body
      )}
    </>
  );
}

/** Xác nhận ký kết quả */
export function PkSignConfirmModal(props: Record<string, any>) {
  const { activeArenaChallenge, challengerScoresInput, handleUpdateScores, isSignConfirmModalOpen, language, opponentScoresInput, setIsSignConfirmModalOpen } = props;
  return (
    <>
      {isSignConfirmModalOpen && activeArenaChallenge && typeof document !== "undefined" && (() => {
        const winMechanism = activeArenaChallenge.winMechanism || "by_sets";
        const isBySets = winMechanism === "by_sets";
        const isByTotal = winMechanism === "by_total_points";
        const isByTarget = winMechanism === "by_target_shots";

        let chScoreDisplay = 0;
        let opScoreDisplay = 0;

        if (isBySets) {
          const len = Math.max(challengerScoresInput.length, opponentScoresInput.length);
          for (let i = 0; i < len; i++) {
            const chS = Number(challengerScoresInput[i]) || 0;
            const opS = Number(opponentScoresInput[i]) || 0;
            if (chS > opS) chScoreDisplay++;
            else if (opS > chS) opScoreDisplay++;
          }
        } else {
          chScoreDisplay = challengerScoresInput.reduce((a, b) => Number(a) + Number(b), 0);
          opScoreDisplay = opponentScoresInput.reduce((a, b) => Number(a) + Number(b), 0);
        }

        return createPortal(
          <div className="fixed inset-0 z-[100001] bg-black/75 backdrop-blur-xs flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              className="bg-white rounded-3xl w-full max-w-md shadow-2xl overflow-hidden border border-gray-100"
            >
              {/* Modal Header */}
              <div className="bg-green-700 text-white px-6 py-5 flex items-center justify-between">
                <h3 className="font-bold text-base flex items-center gap-2">
                  <CheckCircle className="w-5 h-5 text-green-200 shrink-0" />
                  <span>{language === "en" ? "Sign & Lock Scoreboard" : "Ký Xác Nhận Tỉ Số"}</span>
                </h3>
                <button 
                  onClick={() => setIsSignConfirmModalOpen(false)}
                  className="text-white/80 hover:text-white p-1 rounded-lg transition-colors cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Modal Body */}
              <div className="p-6 space-y-5 max-h-[80vh] overflow-y-auto">
                <div className="text-center">
                  <p className="text-sm text-gray-600 leading-relaxed">
                    {language === "en" 
                      ? "Please review the scoreboard. Once you sign and confirm, you CANNOT modify any scores or shot ticks anymore." 
                      : "Vui lòng kiểm tra kỹ điểm số trước khi ký. Sau khi ký xác nhận, hệ thống sẽ KHÓA toàn bộ bảng điểm của bạn và không cho phép chỉnh sửa hay tích trúng trượt nữa."}
                  </p>
                </div>

                {/* Match Score Summary Card */}
                <div className="bg-gray-50 rounded-2xl p-5 border border-gray-150 space-y-4">
                  <div className="text-center text-[11px] font-bold uppercase tracking-wider text-gray-400">
                    {language === "en" ? "CALCULATED SCORE SUMMARY" : "KẾT QUẢ TÍNH TOÁN TỈ SỐ"}
                  </div>

                  <div className="flex items-stretch justify-between gap-4">
                    {/* Challenger Column */}
                    <div className="flex-1 text-center bg-white p-3 rounded-xl border border-gray-100 flex flex-col justify-between">
                      <div>
                        <span className="block text-xs font-bold text-gray-700 truncate mb-1">
                          {activeArenaChallenge.challengerName}
                        </span>
                        <span className="text-3xl font-black text-rose-600 block leading-none">
                          {chScoreDisplay}
                        </span>
                      </div>

                      <div className="mt-2 pt-2 border-t border-gray-100">
                        {isBySets ? (
                          <span className="inline-block px-2 py-0.5 rounded-md bg-rose-50 text-[10px] font-bold text-rose-700 uppercase">
                            {language === "en" ? "Sets Won" : "Hiệp Thắng"}
                          </span>
                        ) : isByTotal ? (
                          <span className="inline-block px-2 py-0.5 rounded-md bg-indigo-50 text-[10px] font-bold text-indigo-700 uppercase">
                            {language === "en" ? "Total Pts" : "Tổng Điểm"}
                          </span>
                        ) : (
                          <span className="inline-block px-2 py-0.5 rounded-md bg-amber-50 text-[10px] font-bold text-amber-700 uppercase">
                            {language === "en" ? "Hits" : "Số Chạm"}
                          </span>
                        )}
                        {isBySets && (
                          <span className="block text-[10px] text-gray-400 font-medium mt-1">
                            {language === "en" ? "Total pts: " : "Tổng điểm: "}
                            {challengerScoresInput.reduce((a, b) => Number(a) + Number(b), 0)}
                          </span>
                        )}
                      </div>
                    </div>

                    {/* VS Center Divider */}
                    <div className="flex flex-col items-center justify-center text-gray-300 font-bold text-xs shrink-0 uppercase tracking-widest px-1">
                      <div className="h-4 w-px bg-gray-200 mb-1"></div>
                      <span>VS</span>
                      <div className="h-4 w-px bg-gray-200 mt-1"></div>
                    </div>

                    {/* Opponent Column */}
                    <div className="flex-1 text-center bg-white p-3 rounded-xl border border-gray-100 flex flex-col justify-between">
                      <div>
                        <span className="block text-xs font-bold text-gray-700 truncate mb-1">
                          {activeArenaChallenge.opponentName || (language === "en" ? "Opponent" : "Đối thủ")}
                        </span>
                        <span className="text-3xl font-black text-indigo-600 block leading-none">
                          {opScoreDisplay}
                        </span>
                      </div>

                      <div className="mt-2 pt-2 border-t border-gray-100">
                        {isBySets ? (
                          <span className="inline-block px-2 py-0.5 rounded-md bg-rose-50 text-[10px] font-bold text-rose-700 uppercase">
                            {language === "en" ? "Sets Won" : "Hiệp Thắng"}
                          </span>
                        ) : isByTotal ? (
                          <span className="inline-block px-2 py-0.5 rounded-md bg-indigo-50 text-[10px] font-bold text-indigo-700 uppercase">
                            {language === "en" ? "Total Pts" : "Tổng Điểm"}
                          </span>
                        ) : (
                          <span className="inline-block px-2 py-0.5 rounded-md bg-amber-50 text-[10px] font-bold text-amber-700 uppercase">
                            {language === "en" ? "Hits" : "Số Chạm"}
                          </span>
                        )}
                        {isBySets && (
                          <span className="block text-[10px] text-gray-400 font-medium mt-1">
                            {language === "en" ? "Total pts: " : "Tổng điểm: "}
                            {opponentScoresInput.reduce((a, b) => Number(a) + Number(b), 0)}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Format details bar */}
                  <div className="border-t border-gray-200/60 pt-3 text-center text-xs text-gray-500">
                    <span className="font-semibold uppercase text-gray-400 text-[10px] block mb-0.5">
                      {language === "en" ? "Selected Format" : "Thể thức trận đấu"}
                    </span>
                    <span className="font-bold text-gray-700">
                      {winMechanism === "by_sets" 
                        ? (language === "en" ? "🏆 Set-by-Set format (Highest won sets wins)" : "🏆 Đấu theo Hiệp (Đại diện nào thắng nhiều hiệp hơn sẽ thắng)")
                        : winMechanism === "by_total_points"
                        ? (language === "en" ? "🎯 Cumulative Points format (Sum of scores across all sets)" : "🎯 Đấu Cộng Tổng Điểm (Cộng dồn điểm số của tất cả các hiệp)")
                        : (language === "en" ? `🎯 Target Shots format (First to ${activeArenaChallenge.targetTouchShots} Hits)` : `🎯 Đấu Bắn Chạm (Đấu thủ chạm mốc ${activeArenaChallenge.targetTouchShots} viên trước sẽ thắng)`)}
                    </span>
                  </div>
                </div>

                {/* Detailed Set Breakdown List */}
                <div className="space-y-2">
                  <div className="text-xs font-bold text-gray-400 uppercase tracking-wider px-1">
                    {language === "en" ? "Set Details Breakdown" : "Chi tiết điểm số từng hiệp"}
                  </div>
                  <div className="bg-white border border-gray-150 rounded-xl divide-y divide-gray-100 overflow-hidden max-h-40 overflow-y-auto">
                    {Array.from({ length: Math.max(challengerScoresInput.length, opponentScoresInput.length) }).map((_, idx) => {
                      const chS = Number(challengerScoresInput[idx]) || 0;
                      const opS = Number(opponentScoresInput[idx]) || 0;
                      let winnerLabel = "";
                      if (chS > opS) {
                        winnerLabel = `🏆 ${activeArenaChallenge.challengerName}`;
                      } else if (opS > chS) {
                        winnerLabel = `🏆 ${activeArenaChallenge.opponentName || (language === "en" ? "Opponent" : "Đối thủ")}`;
                      } else {
                        winnerLabel = language === "en" ? "Draw" : "Hòa";
                      }

                      return (
                        <div key={idx} className="p-3 flex items-center justify-between text-xs gap-2 hover:bg-gray-50/50">
                          <span className="font-bold text-gray-400">H{idx + 1}</span>
                          <div className="flex items-center gap-1.5 font-semibold text-gray-800">
                            <span className={chS > opS ? "text-indigo-600 font-black" : ""}>{chS}</span>
                            <span className="text-gray-300">-</span>
                            <span className={opS > chS ? "text-indigo-600 font-black" : ""}>{opS}</span>
                          </div>
                          <span className="text-[10px] text-gray-500 font-medium truncate max-w-[150px]">
                            {winnerLabel}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Directives Checklist */}
                <div className="space-y-2 text-xs text-gray-600 bg-amber-50/60 border border-amber-100 rounded-xl p-3">
                  <div className="flex items-start gap-2">
                    <Check className="w-3.5 h-3.5 text-green-600 mt-0.5 shrink-0" />
                    <span>{language === "en" ? "Accuracy of all sets verified" : "Xác nhận điểm số các hiệp chính xác"}</span>
                  </div>
                  <div className="flex items-start gap-2">
                    <Check className="w-3.5 h-3.5 text-green-600 mt-0.5 shrink-0" />
                    <span>{language === "en" ? "Recalculate ELO on final signature match" : "Cập nhật bảng xếp hạng ELO sau khi khớp"}</span>
                  </div>
                </div>
              </div>

              {/* Modal Footer */}
              <div className="bg-gray-50 px-6 py-4 border-t border-gray-100 flex flex-col sm:flex-row items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setIsSignConfirmModalOpen(false)}
                  className="w-full sm:w-auto border border-gray-200 hover:bg-gray-100 text-gray-700 text-xs font-bold px-5 py-2.5 rounded-xl cursor-pointer transition-colors text-center"
                >
                  {language === "en" ? "Cancel" : "Quay lại kiểm tra"}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setIsSignConfirmModalOpen(false);
                    handleUpdateScores(true);
                  }}
                  className="w-full sm:w-auto bg-green-600 hover:bg-green-700 text-white text-xs font-bold px-5 py-2.5 rounded-xl shadow-md cursor-pointer transition-colors text-center"
                >
                  {language === "en" ? "Agree & Sign ✍️" : "Đồng ý Ký & Khóa kết quả ✍️"}
                </button>
              </div>
            </motion.div>
          </div>,
          document.body
        );
      })()}
    </>
  );
}

/** Nhận kèo (PIN / xác nhận) */
export function PkAcceptChallengeModal(props: Record<string, any>) {
  const { acceptError, acceptPinInput, actionLoading, activeAcceptChallenge, handleImmediateJoinWithPin, handleRequestJoinWithoutPin, language, loggedInAthlete, setAcceptError, setAcceptPinInput, setActiveAcceptChallenge } = props;
  return (
    <>
      {activeAcceptChallenge && typeof document !== "undefined" && (() => {
        const myVscPoints = Math.min(1000, Math.max(0, loggedInAthlete ? (loggedInAthlete.vscPoints !== undefined ? loggedInAthlete.vscPoints : 0) : 0));
        const hasVscWager = Boolean(activeAcceptChallenge.vscWager && activeAcceptChallenge.vscWager > 0);
        const isVscSufficient = !hasVscWager || (Boolean(loggedInAthlete) && myVscPoints >= (activeAcceptChallenge.vscWager || 0));

        return createPortal(
          <div className="fixed inset-0 z-[99999] flex flex-col items-center justify-center overflow-y-auto bg-slate-950/65 backdrop-blur-xs p-4">
            <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 max-w-md w-full border border-slate-100 dark:border-slate-800 shadow-2xl text-slate-800 dark:text-slate-101 my-auto">
              <div className="flex items-center gap-2 border-b border-gray-150 dark:border-slate-800 pb-3 mb-4">
                <Sword className="w-5 h-5 text-rose-500 animate-pulse" />
                <h3 className="font-black text-sm uppercase tracking-wide">
                  {activeAcceptChallenge.pin ? "Nhận Kèo Phòng Mật Khẩu" : "Xác Nhận Nhận Kèo PK"}
                </h3>
              </div>

              {/* CẢNH BÁO KÈO ĐIỂM VSC */}
              {hasVscWager && (
                <div className={`mb-4 p-3.5 rounded-2xl border text-xs font-medium space-y-2 ${
                  isVscSufficient 
                    ? "bg-amber-50 dark:bg-amber-950/30 border-amber-300 dark:border-amber-700 text-amber-900 dark:text-amber-200" 
                    : "bg-rose-50 dark:bg-rose-950/40 border-rose-300 dark:border-rose-800 text-rose-900 dark:text-rose-200"
                }`}>
                  <div className="flex items-center gap-1.5 font-black text-xs uppercase tracking-wide text-amber-600 dark:text-amber-400">
                    <Flame className="w-4 h-4 shrink-0 animate-pulse text-amber-500" />
                    <span>⚡ CẢNH BÁO: KÈO THÁCH ĐẤU BẰNG ĐIỂM VSC</span>
                  </div>
                  <div className="text-[11px] leading-relaxed space-y-1">
                    <div>Kèo yêu cầu mức cược: <strong className="font-black text-amber-600 dark:text-amber-400">{activeAcceptChallenge.vscWager} Điểm VSC</strong></div>
                    <div>Số dư điểm VSC hiện tại của bạn: <strong className={isVscSufficient ? "text-emerald-600 dark:text-emerald-400 font-black" : "text-rose-600 dark:text-rose-400 font-black"}>{myVscPoints}/1000 VSC</strong></div>
                  </div>

                  {!isVscSufficient ? (
                    <div className="p-2.5 rounded-xl bg-rose-100/90 dark:bg-rose-900/50 text-rose-700 dark:text-rose-200 text-[11px] font-black flex items-start gap-2 border border-rose-300 dark:border-rose-700">
                      <AlertTriangle className="w-4 h-4 shrink-0 text-rose-600 dark:text-rose-400 mt-0.5" />
                      <div>
                        <div>❌ Bạn không đủ điểm VSC để gửi yêu cầu tham gia kèo này!</div>
                        <div className="text-[10px] font-semibold text-rose-600 dark:text-rose-300 mt-0.5">Vui lòng liên hệ Quản trị viên (Admin) để được kiểm tra và cấp điểm VSC.</div>
                      </div>
                    </div>
                  ) : (
                    <div className="text-[10px] text-amber-700 dark:text-amber-300/80 font-bold">
                      ⚠️ Lưu ý: Nếu THẮNG bạn sẽ nhận thêm +{activeAcceptChallenge.vscWager} VSC, nếu THUA bạn sẽ bị trừ -{activeAcceptChallenge.vscWager} VSC.
                    </div>
                  )}
                </div>
              )}

              {activeAcceptChallenge.pin ? (
                <div className="space-y-4">
                  <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed font-semibold">
                    Kèo đấu này được bảo vệ bằng mã PIN bảo mật. Vui lòng nhập mật khẩu phòng đấu để tham gia trực tiếp:
                  </p>
                  <div>
                    <label className="block text-[10px] font-black uppercase text-gray-400 mb-1">Mã PIN Phòng</label>
                    <input
                      type="password"
                      placeholder="••••••"
                      value={acceptPinInput}
                      onChange={(e) => {
                        setAcceptPinInput(e.target.value);
                        setAcceptError("");
                      }}
                      className="w-full bg-slate-50 dark:bg-slate-950/40 border border-slate-200 dark:border-slate-800 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-rose-400 font-extrabold text-center tracking-widest text-slate-900 dark:text-white"
                    />
                  </div>
                  {acceptError && (
                    <p className="text-[10px] text-rose-500 font-bold text-center">{acceptError}</p>
                  )}
                  <div className="flex gap-3 justify-end mt-4">
                    <button
                      type="button"
                      onClick={() => { setActiveAcceptChallenge(null); setAcceptPinInput(""); setAcceptError(""); }}
                      className="px-4 py-2 text-xs font-bold text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition-all cursor-pointer"
                    >
                      Hủy bỏ
                    </button>
                    <button
                      type="button"
                      onClick={() => handleImmediateJoinWithPin(activeAcceptChallenge)}
                      disabled={actionLoading || !isVscSufficient}
                      className={`px-4 py-2 text-xs font-bold text-white rounded-xl transition-all shadow-md ${
                        !isVscSufficient 
                          ? "bg-slate-400 dark:bg-slate-700 cursor-not-allowed opacity-60" 
                          : "bg-green-600 hover:bg-green-700 cursor-pointer disabled:opacity-50"
                      }`}
                    >
                      {!isVscSufficient 
                        ? "Không đủ điểm VSC (Đã khóa)" 
                        : (actionLoading ? "Đang xử lý..." : "Xác nhận & Vào kèo")}
                    </button>
                  </div>
                </div>
              ) : (
                <div className="space-y-4">
                  <p className="text-xs text-slate-650 leading-relaxed font-semibold">
                    Bạn có chắc chắn muốn nhận kèo đấu này của <strong className="text-slate-900 dark:text-white">"{activeAcceptChallenge.challengerName}"</strong> không?
                  </p>
                  <div className="bg-slate-50 dark:bg-slate-950/20 p-3 rounded-xl border border-slate-200/50 dark:border-slate-800/50 text-[11px] text-slate-500 space-y-1">
                    <div>Địa điểm: <strong className="text-slate-700 dark:text-slate-300">{activeAcceptChallenge.location}</strong></div>
                    <div>Cự ly: <strong className="text-slate-700 dark:text-slate-300">{activeAcceptChallenge.distance} (met)</strong></div>
                    <div>Mục tiêu: <strong className="text-slate-700 dark:text-slate-300">{getChallengeTargetLabel(activeAcceptChallenge.targetType, activeAcceptChallenge.targetDetail, activeAcceptChallenge.targetName, language)}</strong></div>
                    <div>Quy cách: <strong className="text-slate-700 dark:text-slate-300">{activeAcceptChallenge.setsCount} hiệp - {activeAcceptChallenge.shotsPerSet} viên</strong></div>
                  </div>
                  <p className="text-[10px] font-bold text-amber-600 bg-amber-50 dark:bg-amber-950/20 p-2.5 rounded-lg border border-amber-100 dark:border-amber-900">
                    ℹ️ Vì phòng không có mật khẩu bảo mật, yêu cầu của bạn sẽ được gửi tới Chủ kèo. Bạn vui lòng chờ duyệt kèo nếu được chấp nhận mới chính thức thi đấu.
                  </p>
                  <div className="flex gap-3 justify-end mt-4">
                    <button
                      type="button"
                      onClick={() => { setActiveAcceptChallenge(null); }}
                      className="px-4 py-2 text-xs font-bold text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition-all cursor-pointer"
                    >
                      Hủy bỏ
                    </button>
                    <button
                      type="button"
                      onClick={() => handleRequestJoinWithoutPin(activeAcceptChallenge)}
                      disabled={actionLoading || !isVscSufficient}
                      className={`px-4 py-2 text-xs font-bold text-white rounded-xl transition-all shadow-md ${
                        !isVscSufficient 
                          ? "bg-slate-400 dark:bg-slate-700 cursor-not-allowed opacity-60" 
                          : "bg-rose-600 hover:bg-rose-700 cursor-pointer disabled:opacity-50"
                      }`}
                    >
                      {!isVscSufficient 
                        ? "Không đủ điểm VSC (Đã khóa)" 
                        : (actionLoading ? "Đang xử lý..." : "Xác nhận gửi yêu cầu")}
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>,
          document.body
        );
      })()}
    </>
  );
}

/** Thông báo có người xin vào kèo */
export function PkNewApplicantNotice(props: Record<string, any>) {
  const { language, newApplicantNotification, setActiveSubTab, setNewApplicantNotification, systemAthletes, systemClubs } = props;
  return (
    <>
      {newApplicantNotification && createPortal(
        <div className="fixed inset-0 z-[10030] flex items-center justify-center p-4 bg-slate-950/75 backdrop-blur-xs">
          <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 max-w-md w-full border border-rose-100 dark:border-rose-950/50 shadow-2xl text-slate-800 dark:text-slate-101 text-center animate-bounceIn relative overflow-hidden">
            {/* Top flashing decoration */}
            <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-rose-500 via-amber-500 to-rose-500 animate-pulse" />

            <div className="w-16 h-16 rounded-2xl bg-rose-50 dark:bg-rose-950/40 text-rose-500 flex items-center justify-center mx-auto mb-4 border border-rose-100 dark:border-rose-900 shadow-sm animate-pulse">
              <Sword className="w-8 h-8 rotate-45" />
            </div>

            <h3 className="font-black text-base uppercase text-rose-600 tracking-wide mb-1">
              ⚡ ĐÃ CÓ YÊU CẦU ỨNG TUYỂN MỚI!
            </h3>
            <p className="text-[10px] uppercase font-bold text-slate-400 tracking-wider mb-4 truncate">
              {newApplicantNotification.challenge.title}
            </p>

            {newApplicantNotification.applicants.length > 1 ? (
              <div className="max-h-48 overflow-y-auto space-y-2 mb-5 pr-1 text-left">
                {newApplicantNotification.applicants.map((app: any, idx: number) => {
                  const resolvedAvatar = getLatestAvatar(app.name, app.avatar, systemAthletes, systemClubs);
                  return (
                    <div key={idx} className="flex items-center gap-3 bg-slate-50 dark:bg-slate-950/40 p-2.5 rounded-xl border border-slate-100 dark:border-slate-800/60">
                      <div className="w-9 h-9 rounded-full overflow-hidden shrink-0 bg-slate-100 border border-rose-100 flex items-center justify-center">
                        {resolvedAvatar ? (
                          <img src={resolvedAvatar} alt={app.name} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                        ) : (
                          <User className="w-4 h-4 text-gray-400" />
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="font-bold text-xs text-slate-900 dark:text-white truncate">{app.name}</div>
                        <div className="text-[10px] text-rose-500 font-bold">{language === "en" ? "Wants to Join" : "Yêu cầu ứng tuyển"}</div>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="flex flex-col items-center bg-slate-50 dark:bg-slate-950/40 p-4 rounded-2xl border border-slate-100 dark:border-slate-800/60 mb-5">
                <div className="w-14 h-14 rounded-full overflow-hidden border-2 border-rose-100 shrink-0 mb-2 shadow-sm bg-slate-100 flex items-center justify-center">
                  {(() => {
                    const firstApp = newApplicantNotification.applicants[0];
                    const resolvedAvatar = firstApp ? getLatestAvatar(firstApp.name, firstApp.avatar, systemAthletes, systemClubs) : "";
                    return resolvedAvatar ? (
                      <img src={resolvedAvatar} alt={firstApp?.name} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                    ) : (
                      <User className="w-6 h-6 text-gray-400" />
                    );
                  })()}
                </div>
                <span className="font-black text-sm text-slate-900 dark:text-white">
                  {newApplicantNotification.applicants[0]?.name}
                </span>
                <span className="text-[9px] font-bold text-slate-400 italic mt-0.5">
                  Vừa gửi yêu cầu nhận kèo thách đấu của bạn
                </span>
              </div>
            )}

            <div className="flex gap-2 justify-center">
              <button
                type="button"
                onClick={() => setNewApplicantNotification(null)}
                className="px-4 py-2.5 text-xs font-bold text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition-all cursor-pointer"
              >
                Bỏ qua
              </button>
              <button
                type="button"
                onClick={() => {
                  setNewApplicantNotification(null);
                  setActiveSubTab("dashboard"); // Bring them to dashboard control panel
                }}
                className="px-5 py-2.5 text-xs font-black bg-rose-600 hover:bg-rose-700 text-white rounded-xl transition-all shadow-md cursor-pointer flex items-center gap-1.5"
              >
                <span>Xem và Duyệt ngay</span>
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}
    </>
  );
}

/** Thông báo bị từ chối */
export function PkRejectionNotice(props: Record<string, any>) {
  const { language, rejectionNotification, setRejectionNotification } = props;
  return (
    <>
      {rejectionNotification && createPortal(
        <div className="fixed inset-0 z-[10030] flex items-center justify-center p-4 bg-slate-950/75 backdrop-blur-xs animate-fadeIn">
          <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 max-w-md w-full border border-amber-100 dark:border-amber-950/50 shadow-2xl text-slate-800 dark:text-slate-101 text-center animate-bounceIn relative overflow-hidden">
            {/* Top flashing decoration */}
            <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-amber-500 via-rose-500 to-amber-500 animate-pulse" />

            <div className="w-16 h-16 rounded-2xl bg-amber-50 dark:bg-amber-950/40 text-amber-600 flex items-center justify-center mx-auto mb-4 border border-amber-100 dark:border-amber-900 shadow-sm animate-pulse">
              <AlertCircle className="w-8 h-8" />
            </div>

            <h3 className="font-black text-base uppercase text-amber-600 tracking-wide mb-1">
              ⚡ KÈO ĐẤU BỊ TỪ CHỐI
            </h3>
            {rejectionNotification.items ? (
              <p className="text-[10px] uppercase font-bold text-slate-400 tracking-wider mb-4 truncate">
                {rejectionNotification.items[0]?.challengeTitle}
              </p>
            ) : null}

            {rejectionNotification.items && rejectionNotification.items.length > 1 ? (
              <div className="max-h-48 overflow-y-auto space-y-2 mb-5 pr-1 text-left">
                {rejectionNotification.items.map((item, idx) => (
                  <div key={idx} className="bg-slate-50 dark:bg-slate-950/40 p-3 rounded-xl border border-slate-100 dark:border-slate-800/60 flex flex-col">
                    <span className="text-[10px] uppercase font-black text-slate-400 tracking-wider truncate">
                      {item.challengeTitle}
                    </span>
                    <span className="text-xs font-bold text-slate-900 dark:text-white mt-1">
                      Chủ kèo: {item.challengerName}
                    </span>
                  </div>
                ))}
                <p className="text-[10px] font-bold text-amber-600 bg-amber-50 dark:bg-amber-950/20 p-2.5 rounded-lg border border-amber-100 dark:border-amber-900 mt-2 text-center leading-normal">
                  {language === "en"
                    ? "These challenges have been cancelled or the challengers matched with other opponents."
                    : "Các kèo đấu này đã bị hủy hoặc chủ kèo đã duyệt đối thủ khác."}
                </p>
              </div>
            ) : (
              <div className="flex flex-col items-center bg-slate-50 dark:bg-slate-950/40 p-4 rounded-2xl border border-slate-100 dark:border-slate-800/60 mb-5">
                <span className="font-black text-sm text-slate-900 dark:text-white">
                  {rejectionNotification.items ? rejectionNotification.items[0]?.challengerName : ""}
                </span>
                <span className="text-[10px] font-bold text-slate-500 text-center mt-2 leading-relaxed">
                  {language === "en" 
                    ? "The challenger has declined your application or matched with another player for this challenge." 
                    : "Chủ kèo đã từ chối yêu cầu ứng tuyển của bạn hoặc đã duyệt đối thủ khác."}
                </span>
              </div>
            )}

            <div className="flex justify-center">
              <button
                type="button"
                onClick={() => setRejectionNotification(null)}
                className="px-6 py-2.5 text-xs font-black bg-amber-500 hover:bg-amber-600 text-white rounded-xl transition-all shadow-md cursor-pointer flex items-center gap-1.5"
              >
                <span>{language === "en" ? "Close" : "Đã hiểu"}</span>
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}
    </>
  );
}

/** Thông báo được duyệt */
export function PkApprovedNotice(props: Record<string, any>) {
  const { approvedNotification, language, setApprovedNotification } = props;
  return (
    <>
      {approvedNotification && createPortal(
        <div className="fixed inset-0 z-[10030] flex items-center justify-center p-4 bg-slate-950/75 backdrop-blur-xs animate-fadeIn">
          <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 max-w-md w-full border border-emerald-100 dark:border-emerald-950/50 shadow-2xl text-slate-800 dark:text-slate-101 text-center animate-bounceIn relative overflow-hidden">
            {/* Top flashing decoration */}
            <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-emerald-500 via-teal-500 to-emerald-500 animate-pulse" />

            <div className="w-16 h-16 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 flex items-center justify-center mx-auto mb-4 border border-emerald-100 dark:border-emerald-900 shadow-sm animate-pulse">
              <CheckCircle className="w-8 h-8" />
            </div>

            <h3 className="font-black text-base uppercase text-emerald-600 tracking-wide mb-1">
              🎉 KÈO ĐẤU ĐÃ ĐƯỢC DUYỆT!
            </h3>

            {approvedNotification.items.length > 1 ? (
              <div className="max-h-48 overflow-y-auto space-y-2 mb-5 pr-1 text-left">
                {approvedNotification.items.map((item, idx) => (
                  <div key={idx} className="bg-slate-50 dark:bg-slate-950/40 p-3 rounded-xl border border-slate-100 dark:border-slate-800/60 flex flex-col">
                    <span className="text-[10px] uppercase font-black text-slate-400 tracking-wider truncate">
                      {item.challengeTitle}
                    </span>
                    <span className="text-xs font-bold text-slate-900 dark:text-white mt-1">
                      Chủ kèo: {item.challengerName}
                    </span>
                  </div>
                ))}
                <p className="text-[10px] font-bold text-emerald-700 bg-emerald-50 dark:bg-emerald-950/20 p-2.5 rounded-lg border border-emerald-100 dark:border-emerald-900 mt-2 text-center leading-normal">
                  {language === "en"
                    ? "You have been approved! Please coordinate the match details."
                    : "Bạn đã được phê duyệt làm đối thủ! Hãy liên hệ chủ kèo sắp xếp thời gian thi đấu nhé."}
                </p>
              </div>
            ) : (
              <>
                <p className="text-[10px] uppercase font-bold text-slate-400 tracking-wider mb-4 truncate">
                  {approvedNotification.items[0]?.challengeTitle}
                </p>
                <div className="flex flex-col items-center bg-slate-50 dark:bg-slate-950/40 p-4 rounded-2xl border border-slate-100 dark:border-slate-800/60 mb-5">
                  <span className="font-black text-sm text-slate-900 dark:text-white">
                    {approvedNotification.items[0]?.challengerName}
                  </span>
                  <span className="text-[10px] font-bold text-emerald-600 text-center mt-2 leading-relaxed">
                    {language === "en" 
                      ? "Congratulations! The challenger has approved your application. Please connect to arrange the match time." 
                      : "Chúc mừng! Chủ kèo đã phê duyệt yêu cầu của bạn. Hãy liên hệ và sắp xếp thời gian thi đấu."}
                  </span>
                </div>
              </>
            )}

            <div className="flex justify-center">
              <button
                type="button"
                onClick={() => setApprovedNotification(null)}
                className="px-6 py-2.5 text-xs font-black bg-emerald-500 hover:bg-emerald-600 text-white rounded-xl transition-all shadow-md cursor-pointer flex items-center gap-1.5"
              >
                <span>{language === "en" ? "Close" : "Tuyệt vời"}</span>
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}
    </>
  );
}
