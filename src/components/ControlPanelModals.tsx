import { AlertTriangle, Copy, ExternalLink, Key, LogOut, RefreshCw, Save, Target, Trash2, Trophy, Tv, User, Video, X } from "lucide-react";
import { createPortal } from "react-dom";
import { motion } from "motion/react";
import { getChallengeTargetLabel } from "../lib/vscPointsHelper";
import { cleanFacebookUrlForEmbed } from "../utils/facebook";
import { ChatWidget } from "./ChatWidget";
import { Athlete, Club } from "../types";
import { getTournamentModeLabel } from "../utils/tournamentMode";

/** Xác nhận xóa giải */
export function CpDeleteConfirm(props: Record<string, any>) {
  const { handleDelete, setShowConfirmDeleteId, showConfirmDeleteId, tournaments } = props;
  return (
    <>
      {showConfirmDeleteId && typeof document !== "undefined" && createPortal(
        <div className="fixed inset-0 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center z-[9999] p-4 animate-fadeIn text-slate-800 dark:text-slate-100">
          <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-6 max-w-sm w-full shadow-2xl flex flex-col items-center text-center gap-4">
            <div className="p-3 bg-rose-50 dark:bg-rose-950/20 text-rose-500 rounded-full">
              <Trash2 className="w-8 h-8 animate-pulse" />
            </div>
            <h3 className="text-base sm:text-lg font-black text-slate-900 dark:text-slate-100 uppercase tracking-tight">
              Xóa giải đấu khỏi Cloud?
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed font-sans">
              Bạn có chắc chắn muốn xóa vĩnh viễn giải đấu{" "}
              <strong className="text-rose-600 dark:text-rose-400">
                "{tournaments.find((t) => t.id === showConfirmDeleteId)?.matchName || "Trống"}"
              </strong>{" "}
              khỏi Cloud? Toàn bộ danh sách VĐV, trọng tài và bảng điểm trực tuyến sẽ biến mất vĩnh viễn.
            </p>
            <div className="flex gap-2 w-full mt-2">
              <button
                type="button"
                onClick={() => setShowConfirmDeleteId(null)}
                className="flex-1 py-2 border border-slate-200 dark:border-slate-800 text-xs font-bold rounded-xl text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
              >
                Hủy bỏ
              </button>
              <button
                type="button"
                onClick={() => handleDelete(showConfirmDeleteId)}
                className="flex-1 py-2 bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold rounded-xl shadow-sm transition-all active:scale-95 cursor-pointer"
              >
                Đồng ý Xóa
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}
    </>
  );
}

/** Sao chép giải */
export function CpCopyTournamentModal(props: Record<string, any>) {
  const { copyMatchName, copyModalTour, getTournamentAthleteStats, handleConfirmCopy, isCopying, language, setCopyMatchName, setCopyModalTour } = props;
  return (
    <>
      {copyModalTour && typeof document !== "undefined" && createPortal(
        <div className="fixed inset-0 bg-slate-950/75 backdrop-blur-xs flex items-center justify-center z-[10009] p-4 animate-fadeIn text-slate-800 dark:text-slate-100 overflow-y-auto">
          <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-6 max-w-md w-full shadow-2xl flex flex-col gap-4 my-auto">
            <div className="flex items-center gap-3 border-b border-slate-100 dark:border-slate-800 pb-3">
              <div className="p-3 bg-blue-50 dark:bg-blue-950/40 text-blue-600 dark:text-blue-400 rounded-2xl shrink-0">
                <Copy className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-base font-black text-slate-900 dark:text-slate-100 uppercase tracking-tight">
                  Xác nhận Sao Chép Giải Đấu
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Tạo bản sao mới giữ nguyên cấu hình & xóa sạch điểm số
                </p>
              </div>
            </div>

            <div className="flex flex-col gap-3 font-sans text-xs">
              <div className="p-3 bg-slate-50 dark:bg-slate-950/50 rounded-2xl border border-slate-100 dark:border-slate-800 flex flex-col gap-1">
                <span className="text-[10px] text-slate-400 uppercase font-black tracking-wider">Giải đấu gốc:</span>
                <strong className="text-sm text-slate-900 dark:text-slate-100 font-extrabold">{copyModalTour.matchName}</strong>
                <div className="flex items-center gap-3 text-[11px] text-slate-500 mt-1">
                  <span>Thể thức: <strong>{getTournamentModeLabel(copyModalTour, language)}</strong></span>
                  <span>VĐV: <strong>{getTournamentAthleteStats(copyModalTour).total} VĐV</strong></span>
                </div>
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-[11px] font-extrabold text-slate-700 dark:text-slate-300">
                  Tên giải đấu mới (Bản sao):
                </label>
                <input
                  type="text"
                  value={copyMatchName}
                  onChange={(e) => setCopyMatchName(e.target.value)}
                  placeholder="Nhập tên giải mới..."
                  className="w-full px-3.5 py-2.5 text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-blue-500 font-bold text-slate-900 dark:text-slate-100"
                />
              </div>

              <div className="p-3 bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900/50 rounded-2xl text-[11px] text-amber-800 dark:text-amber-300 leading-relaxed flex items-start gap-2">
                <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                <span>
                  Hệ thống sẽ giữ nguyên toàn bộ cấu hình, cự ly, sơ đồ & danh sách VĐV. <strong>Tất cả điểm số (Ghi Điểm cá nhân và đồng đội) sẽ được XÓA SẠCH</strong> để sẵn sàng ghi điểm cho giải mới.
                </span>
              </div>
            </div>

            <div className="flex gap-2 justify-end mt-2 pt-2 border-t border-slate-100 dark:border-slate-800">
              <button
                type="button"
                onClick={() => setCopyModalTour(null)}
                disabled={isCopying}
                className="px-4 py-2 border border-slate-200 dark:border-slate-800 text-xs font-bold rounded-xl text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer disabled:opacity-50"
              >
                Hủy bỏ
              </button>
              <button
                type="button"
                onClick={handleConfirmCopy}
                disabled={isCopying}
                className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-black uppercase tracking-wide rounded-xl shadow-md transition-all active:scale-95 cursor-pointer disabled:opacity-50 flex items-center gap-1.5"
              >
                {isCopying ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Copy className="w-3.5 h-3.5" />}
                Xác nhận Sao Chép
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}
    </>
  );
}

/** Rời CLB */
export function CpLeaveClubModal(props: Record<string, any>) {
  const { handleConfirmLeaveClubStep2, language, myClub, setShowLeaveClubModalStep, showLeaveClubModalStep } = props;
  return (
    <>
      {showLeaveClubModalStep > 0 && myClub && typeof document !== "undefined" && createPortal(
        <div className="fixed inset-0 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center z-[10010] p-4 animate-fadeIn text-slate-800 dark:text-slate-100">
          <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-6 max-w-sm w-full shadow-2xl flex flex-col items-center text-center gap-4">
            {showLeaveClubModalStep === 1 ? (
              <>
                <div className="p-3 bg-amber-50 dark:bg-amber-950/20 text-amber-500 rounded-full">
                  <AlertTriangle className="w-8 h-8 animate-bounce" />
                </div>
                <h3 className="text-base sm:text-lg font-black text-slate-900 dark:text-slate-100 uppercase tracking-tight">
                  {language === "en" ? "Leave Club Request" : "Yêu cầu rời Câu Lạc Bộ"}
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed font-sans">
                  {language === "en" 
                    ? `You are requesting to leave "${myClub.name}". Your historical scores and contributions will remain with the club, but you will no longer be an official member.`
                    : `Bạn đang gửi yêu cầu rời khỏi câu lạc bộ "${myClub.name}". Mọi kết quả thi đấu lịch sử của bạn vẫn nằm lại CLB, nhưng bạn sẽ không còn là thành viên chính thức.`}
                </p>
                <div className="flex gap-2 w-full mt-2">
                  <button
                    type="button"
                    onClick={() => setShowLeaveClubModalStep(0)}
                    className="flex-1 py-2.5 border border-slate-200 dark:border-slate-800 text-xs font-bold rounded-xl text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                  >
                    {language === "en" ? "Cancel" : "Hủy bỏ"}
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowLeaveClubModalStep(2)}
                    className="flex-1 py-2.5 bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold rounded-xl shadow-sm transition-all active:scale-95 cursor-pointer"
                  >
                    {language === "en" ? "Continue" : "Tiếp tục"}
                  </button>
                </div>
              </>
            ) : (
              <>
                <div className="p-3 bg-red-50 dark:bg-red-950/20 text-red-500 rounded-full">
                  <LogOut className="w-8 h-8 animate-pulse" />
                </div>
                <h3 className="text-base sm:text-lg font-black text-red-600 dark:text-red-400 uppercase tracking-tight">
                  {language === "en" ? "Final Confirmation" : "Xác nhận lần cuối"}
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed font-sans font-bold">
                  {language === "en"
                    ? "This action is irreversible! You will become a Free Agent immediately. To rejoin this club, you must apply and be approved again."
                    : "Hành động này KHÔNG THỂ HOÀN TÁC! Bạn sẽ ngay lập tức trở thành vận động viên tự do. Muốn tham gia lại câu lạc bộ này, bạn phải nộp đơn xét duyệt từ đầu."}
                </p>
                <div className="flex gap-2 w-full mt-2">
                  <button
                    type="button"
                    onClick={() => setShowLeaveClubModalStep(1)}
                    className="flex-1 py-2.5 border border-slate-200 dark:border-slate-800 text-xs font-bold rounded-xl text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                  >
                    {language === "en" ? "Back" : "Quay lại"}
                  </button>
                  <button
                    type="button"
                    onClick={handleConfirmLeaveClubStep2}
                    className="flex-1 py-2.5 bg-red-600 hover:bg-red-700 text-white text-xs font-bold rounded-xl shadow-sm transition-all active:scale-95 cursor-pointer"
                  >
                    {language === "en" ? "Confirm Leave" : "Xác nhận Rời"}
                  </button>
                </div>
              </>
            )}
          </div>
        </div>,
        document.body
      )}
    </>
  );
}

/** Mời thành viên ra khỏi CLB */
export function CpKickMemberModal(props: Record<string, any>) {
  const { handleConfirmKickMemberStep2, kickTargetName, language, myClub, setKickTargetName, setKickTargetUserId, setShowKickMemberModalStep, showKickMemberModalStep } = props;
  return (
    <>
      {showKickMemberModalStep > 0 && myClub && typeof document !== "undefined" && createPortal(
        <div className="fixed inset-0 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center z-[10010] p-4 animate-fadeIn text-slate-800 dark:text-slate-100">
          <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-6 max-w-sm w-full shadow-2xl flex flex-col items-center text-center gap-4">
            {showKickMemberModalStep === 1 ? (
              <>
                <div className="p-3 bg-amber-50 dark:bg-amber-950/20 text-amber-500 rounded-full">
                  <AlertTriangle className="w-8 h-8 animate-bounce" />
                </div>
                <h3 className="text-base sm:text-lg font-black text-slate-900 dark:text-slate-100 uppercase tracking-tight">
                  {language === "en" ? "Remove Member Warning" : "Cảnh báo loại bỏ thành viên"}
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed font-sans">
                  {language === "en"
                    ? `You are requesting to remove "${kickTargetName}" from "${myClub.name}". Are you sure you want to proceed?`
                    : `Bạn đang yêu cầu loại bỏ vận động viên "${kickTargetName}" khỏi câu lạc bộ "${myClub.name}". Bạn có chắc chắn muốn tiếp tục?`}
                </p>
                <div className="flex gap-2 w-full mt-2">
                  <button
                    type="button"
                    onClick={() => {
                      setShowKickMemberModalStep(0);
                      setKickTargetUserId("");
                      setKickTargetName("");
                    }}
                    className="flex-1 py-2.5 border border-slate-200 dark:border-slate-800 text-xs font-bold rounded-xl text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                  >
                    {language === "en" ? "Cancel" : "Hủy bỏ"}
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowKickMemberModalStep(2)}
                    className="flex-1 py-2.5 bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold rounded-xl shadow-sm transition-all active:scale-95 cursor-pointer"
                  >
                    {language === "en" ? "Continue" : "Tiếp tục"}
                  </button>
                </div>
              </>
            ) : (
              <>
                <div className="p-3 bg-red-50 dark:bg-red-950/20 text-red-500 rounded-full">
                  <Trash2 className="w-8 h-8 animate-pulse" />
                </div>
                <h3 className="text-base sm:text-lg font-black text-red-600 dark:text-red-400 uppercase tracking-tight">
                  {language === "en" ? "Final Confirmation" : "Xác nhận lần cuối"}
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed font-sans font-bold">
                  {language === "en"
                    ? `This action cannot be undone! "${kickTargetName}" will be completely removed from the club's roster.`
                    : `Hành động này không thể hoàn tác! Vận động viên "${kickTargetName}" sẽ bị xóa hoàn toàn khỏi danh sách biên chế của câu lạc bộ.`}
                </p>
                <div className="flex gap-2 w-full mt-2">
                  <button
                    type="button"
                    onClick={() => setShowKickMemberModalStep(1)}
                    className="flex-1 py-2.5 border border-slate-200 dark:border-slate-800 text-xs font-bold rounded-xl text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                  >
                    {language === "en" ? "Back" : "Quay lại"}
                  </button>
                  <button
                    type="button"
                    onClick={handleConfirmKickMemberStep2}
                    className="flex-1 py-2.5 bg-red-600 hover:bg-red-700 text-white text-xs font-bold rounded-xl shadow-sm transition-all active:scale-95 cursor-pointer"
                  >
                    {language === "en" ? "Remove Member" : "Xác Nhận Xóa"}
                  </button>
                </div>
              </>
            )}
          </div>
        </div>,
        document.body
      )}
    </>
  );
}

/** Sửa kèo PK */
export function CpEditChallengeModal(props: Record<string, any>) {
  const { actionLoading, editDateTime, editDescription, editDesignateOpponent, editDesignatedOpponentAthleteId, editDesignatedOpponentClubId, editDistance, editLocation, editPin, editRefereeEmail, editRules, editSelectedAthleteId, editSelectedAthleteVscPoints, editSelectedClubId, editSetsCountCustom, editSetsCountOption, editShotsPerSet, editTargetDetail, editTargetTouchShots, editTargetType, editTeamSize, editTitle, editType, editVscWager, editWinMechanism, editingChallenge, handleEditTargetTouchShotsChange, handleEditWinMechanismChange, handleUpdateChallengeSettings, isEditModalOpen, language, loggedInAthlete, loggedInClubs, setEditDateTime, setEditDescription, setEditDesignateOpponent, setEditDesignatedOpponentAthleteId, setEditDesignatedOpponentClubId, setEditDistance, setEditLocation, setEditPin, setEditRefereeEmail, setEditRules, setEditSelectedAthleteId, setEditSelectedClubId, setEditSetsCountCustom, setEditSetsCountOption, setEditShotsPerSet, setEditTargetDetail, setEditTargetType, setEditTeamSize, setEditTitle, setEditType, setEditVscWager, setEditingChallenge, setIsEditModalOpen, systemClubs, vscSystemAthletes } = props;
  return (
    <>
      {isEditModalOpen && editingChallenge && typeof document !== "undefined" && createPortal(
        <div className="fixed inset-0 z-[99999] bg-black/60 backdrop-blur-xs flex flex-col items-center justify-center p-4 overflow-y-auto text-slate-800 dark:text-slate-100">
          <motion.div 
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-white dark:bg-slate-900 rounded-2xl w-full max-w-xl shadow-2xl overflow-hidden my-auto flex flex-col max-h-[90vh]"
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
                <label className="block text-xs font-bold text-gray-700 dark:text-gray-300 uppercase tracking-wider mb-1.5">
                  {language === "en" ? "Challenge Title *" : "Tiêu đề kèo thách đấu *"}
                </label>
                <input
                  type="text"
                  required
                  value={editTitle}
                  onChange={(e) => setEditTitle(e.target.value)}
                  className="w-full px-4 py-2.5 bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 dark:text-white transition-all font-bold"
                />
              </div>

              {/* Form Type, Target Type & Size */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-gray-700 dark:text-gray-300 uppercase tracking-wider mb-1.5">
                    {language === "en" ? "Challenge Format *" : "Thể thức thi đấu *"}
                  </label>
                  <select
                    value={editType}
                    onChange={(e) => setEditType(e.target.value as any)}
                    className="w-full px-4 py-2.5 bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 dark:text-white transition-all font-bold"
                  >
                    <option value="solo_1v1">{language === "en" ? "Solo 1v1" : "Đấu đơn cá nhân 1v1"}</option>
                    <option value="team_vs_team">{language === "en" ? "Club / Team vs Team" : "Đấu đồng đội CLB"}</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-700 dark:text-gray-300 uppercase tracking-wider mb-1.5">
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
                    className="w-full px-4 py-2.5 bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 dark:text-white transition-all font-bold"
                  >
                    <option value="bia_muc_tieu">{language === "en" ? "Target Plate (Default)" : "Bia mục tiêu (mặc định)"}</option>
                    <option value="bia_giay_tinh_diem">{language === "en" ? "Paper Scoreboard" : "Bia giấy tính điểm"}</option>
                  </select>
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-bold text-gray-700 dark:text-gray-300 uppercase tracking-wider mb-1.5">
                    {language === "en" ? "Target Name / Specification *" : "Tên / Quy cách Mục tiêu thi đấu *"}
                  </label>
                  <input
                    type="text"
                    placeholder="Ví dụ: Bia đường kính 4cm, Bia nắp chai 3cm, Bia mini 2.5cm..."
                    value={editTargetDetail}
                    onChange={(e) => setEditTargetDetail(e.target.value)}
                    className="w-full px-4 py-2.5 bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 dark:text-white transition-all font-semibold"
                  />
                  <p className="text-[10px] text-gray-400 mt-1">
                    {language === "en" ? "Default: 'Bia đường kính 4cm'. You can change the target name/size as agreed." : "Mặc định: 'Bia đường kính 4cm'. Bạn có thể thay đổi tên hoặc kích thước mục tiêu thỏa thuận."}
                  </p>
                </div>

                {editType === "team_vs_team" && (
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-bold text-gray-700 dark:text-gray-300 uppercase tracking-wider mb-1.5">
                      {language === "en" ? "Team size *" : "Số lượng VĐV mỗi bên *"}
                    </label>
                    <select
                      value={editTeamSize}
                      onChange={(e) => setEditTeamSize(Number(e.target.value))}
                      className="w-full px-4 py-2.5 bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 dark:text-white transition-all font-bold"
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
                    <label className="block text-xs font-bold text-gray-700 dark:text-gray-300 uppercase tracking-wider mb-1.5">
                      {language === "en" ? "Select Athlete Profile *" : "Đại diện hồ sơ VĐV thi đấu *"}
                    </label>
                    <select
                      value={editSelectedAthleteId}
                      onChange={(e) => setEditSelectedAthleteId(e.target.value)}
                      className="w-full px-4 py-2.5 bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 dark:text-white transition-all font-bold"
                    >
                      {loggedInAthlete ? (
                        <option value={loggedInAthlete.id}>
                          {loggedInAthlete.name} ({loggedInAthlete.id.startsWith("VSC-") ? loggedInAthlete.id : `VSC-${loggedInAthlete.id}`}) - Linked Account
                        </option>
                      ) : (
                        vscSystemAthletes.map((ath) => (
                          <option key={ath.id} value={ath.id}>
                            {ath.name} ({ath.id.startsWith("VSC-") ? ath.id : `VSC-${ath.id}`})
                          </option>
                        ))
                      )}
                    </select>
                  </div>

                  {/* Thách Đấu Bằng Điểm VSC (Sửa) */}
                  <div className="bg-amber-550/5 dark:bg-amber-950/10 border border-amber-300 dark:border-amber-900/30 rounded-2xl p-4 space-y-3">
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
                          className="w-full px-4 py-2.5 bg-gray-100 dark:bg-slate-900/50 border border-gray-200 dark:border-slate-800 rounded-xl text-sm opacity-50 cursor-not-allowed text-gray-450"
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
                  <label className="block text-xs font-bold text-gray-700 dark:text-gray-300 uppercase tracking-wider mb-1.5">
                    {language === "en" ? "Select Club *" : "Đại diện Câu lạc bộ thi đấu *"}
                  </label>
                  <select
                    value={editSelectedClubId}
                    onChange={(e) => setEditSelectedClubId(e.target.value)}
                    className="w-full px-4 py-2.5 bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 dark:text-white transition-all font-bold"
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
              <div className="bg-gray-50/50 dark:bg-slate-800/50 p-4 rounded-xl border border-gray-150 dark:border-slate-700 space-y-3">
                <div className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    id="editDesignateOpponent"
                    checked={editDesignateOpponent}
                    onChange={(e) => {
                      setEditDesignateOpponent(e.target.checked);
                      if (e.target.checked) {
                        if (editType === "solo_1v1") {
                          const firstOpp = vscSystemAthletes.find(a => a.id !== editSelectedAthleteId);
                          setEditDesignatedOpponentAthleteId(firstOpp?.id || "");
                        } else {
                          const firstClub = systemClubs.find(c => c.id !== editSelectedClubId);
                          setEditDesignatedOpponentClubId(firstClub?.id || "");
                        }
                      }
                    }}
                    className="w-4 h-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                  />
                  <label htmlFor="editDesignateOpponent" className="text-xs font-bold text-gray-700 dark:text-gray-300 uppercase tracking-wider cursor-pointer">
                    {language === "en" ? "Designate Direct Opponent" : "Chỉ định đối thủ trực tiếp ⚔️"}
                  </label>
                </div>

                {editDesignateOpponent && (
                  <div>
                    {editType === "solo_1v1" ? (
                      <div>
                        <label className="block text-[11px] font-semibold text-gray-600 dark:text-gray-400 mb-1">
                          {language === "en" ? "Select Target Opponent Athlete" : "Tìm/Chọn VĐV Đối Thủ chỉ định:"}
                        </label>
                        <select
                          value={editDesignatedOpponentAthleteId}
                          onChange={(e) => setEditDesignatedOpponentAthleteId(e.target.value)}
                          className="w-full px-3 py-2 bg-white dark:bg-slate-800 border border-gray-200 dark:border-slate-700 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 dark:text-white font-bold"
                        >
                          <option value="">-- {language === "en" ? "Select Opponent" : "Chọn đối thủ"} --</option>
                          {vscSystemAthletes
                            .filter(a => a.id !== editSelectedAthleteId)
                            .map((ath) => (
                              <option key={ath.id} value={ath.id}>
                                {ath.name} ({ath.id.startsWith("VSC-") ? ath.id : `VSC-${ath.id}`})
                              </option>
                            ))}
                        </select>
                      </div>
                    ) : (
                      <div>
                        <label className="block text-[11px] font-semibold text-gray-600 dark:text-gray-400 mb-1">
                          {language === "en" ? "Select Target Opponent Club" : "Tìm/Chọn CLB Đối Thủ chỉ định:"}
                        </label>
                        <select
                          value={editDesignatedOpponentClubId}
                          onChange={(e) => setEditDesignatedOpponentClubId(e.target.value)}
                          className="w-full px-3 py-2 bg-white dark:bg-slate-800 border border-gray-200 dark:border-slate-700 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 dark:text-white font-bold"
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
                <label className="block text-xs font-bold text-gray-700 dark:text-gray-300 uppercase tracking-wider mb-1.5 flex items-center justify-between">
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
                    className="w-full pl-9 pr-4 py-2 bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 dark:text-white transition-all font-bold"
                  />
                </div>
              </div>

              {/* Dynamic Game Parameters: Distance, Shots per round, Rounds count */}
              <div className="bg-blue-50/30 dark:bg-slate-800/30 p-4 rounded-xl border border-blue-100/50 dark:border-slate-700 space-y-3.5">
                <span className="text-xs font-bold text-blue-900 dark:text-blue-300 uppercase tracking-widest block mb-1 border-b border-blue-100 dark:border-slate-700 pb-1">
                  {language === "en" ? "Match Settings" : "Cấu hình KÈO ĐẤU"}
                </span>

                {/* Win Mechanism */}
                <div>
                  <label className="block text-[11px] font-bold text-gray-700 dark:text-gray-300 uppercase mb-1">
                    {language === "en" ? "Win Mechanism *" : "Cách phân định thắng bại *"}
                  </label>
                  <select
                    value={editWinMechanism}
                    onChange={(e) => handleEditWinMechanismChange(e.target.value as any)}
                    className="w-full px-3 py-2 bg-white dark:bg-slate-800 border border-gray-200 dark:border-slate-700 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 dark:text-white font-bold"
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
                    <label className="block text-[11px] font-bold text-gray-700 dark:text-gray-300 uppercase mb-1">
                      {language === "en" ? "Target Touch Shots (Point to win) *" : "Số viên chạm thắng *"}
                    </label>
                    <input
                      type="number"
                      required
                      min={1}
                      max={100}
                      value={editTargetTouchShots}
                      onChange={(e) => handleEditTargetTouchShotsChange(Math.max(1, Number(e.target.value)))}
                      className="w-full px-3 py-2 bg-white dark:bg-slate-800 border border-gray-200 dark:border-slate-700 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 dark:text-white font-bold"
                    />
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {/* Shots per Set */}
                  <div>
                    <label className="block text-[11px] font-bold text-gray-700 dark:text-gray-300 uppercase mb-1">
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
                      className="w-full px-3 py-2 bg-white dark:bg-slate-800 border border-gray-200 dark:border-slate-700 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 dark:text-white font-bold"
                    />
                  </div>

                  {/* Distance */}
                  <div>
                    <label className="block text-[11px] font-bold text-gray-700 dark:text-gray-300 uppercase mb-1">
                      {language === "en" ? "Distance (e.g. 10m, 15m) *" : "Cự ly (m) *"}
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="vd: 10m"
                      value={editDistance}
                      onChange={(e) => setEditDistance(e.target.value)}
                      className="w-full px-3 py-2 bg-white dark:bg-slate-800 border border-gray-200 dark:border-slate-700 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 dark:text-white font-bold"
                    />
                  </div>
                </div>

                {/* Rounds Count */}
                <div>
                  <label className="block text-[11px] font-bold text-gray-700 dark:text-gray-300 uppercase mb-1">
                    {language === "en" ? "Number of Rounds (Sets) *" : "Hiệp đấu (Số hiệp) *"}
                  </label>
                  <div className="flex gap-2">
                    <select
                      disabled={editWinMechanism === "by_target_shots"}
                      value={editWinMechanism === "by_target_shots" ? "1" : editSetsCountOption}
                      onChange={(e) => setEditSetsCountOption(e.target.value)}
                      className="flex-1 px-3 py-2 bg-white dark:bg-slate-800 border border-gray-200 dark:border-slate-700 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 dark:text-white font-bold disabled:bg-gray-100 dark:disabled:bg-slate-950 disabled:text-gray-400"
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
                        className="w-24 px-3 py-2 bg-white dark:bg-slate-800 border border-gray-200 dark:border-slate-700 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 dark:text-white font-bold"
                      />
                    )}
                  </div>
                  {editWinMechanism === "by_target_shots" && (
                    <p className="text-[10px] text-rose-600 dark:text-rose-400 mt-1 font-semibold">
                      {language === "en" ? "Locked to 1 round for Target Shots format" : "Mặc định 1 hiệp cho thể thức Bắn chạm X viên"}
                    </p>
                  )}
                </div>
              </div>

              {/* Match Rules Selection */}
              <div>
                <label className="block text-xs font-bold text-gray-700 dark:text-gray-300 uppercase tracking-wider mb-1.5 flex items-center justify-between">
                  <span>{language === "en" ? "Match Rule & Point Format (Optional Note)" : "Ghi chú quy định luật chơi & Cách phân thắng bại"}</span>
                  <span className="text-[10px] text-gray-400 normal-case font-medium">{language === "en" ? "Optional Note" : "Không bắt buộc (Ghi chú)"}</span>
                </label>
                <input
                  type="text"
                  placeholder={language === "en" ? "e.g., Best of 3, Chạm 11 trước, hoặc Bắn 10 viên" : "vd: Trọng tài chấm điểm, chạm 11 trước, hay Best of 3..."}
                  value={editRules}
                  onChange={(e) => setEditRules(e.target.value)}
                  className="w-full px-4 py-2.5 bg-gray-55 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 dark:text-white transition-all font-bold"
                />
              </div>

              {/* Date & Location */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-gray-700 dark:text-gray-300 uppercase tracking-wider mb-1.5">
                    {language === "en" ? "Scheduled DateTime *" : "Thời gian hẹn thi đấu *"}
                  </label>
                  <input
                    type="datetime-local"
                    required
                    value={editDateTime}
                    onChange={(e) => setEditDateTime(e.target.value)}
                    className="w-full px-4 py-2.5 bg-gray-55 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 dark:text-white transition-all font-bold"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-700 dark:text-gray-300 uppercase tracking-wider mb-1.5">
                    {language === "en" ? "Venue / Location *" : "Địa điểm / Sân thi đấu *"}
                  </label>
                  <input
                    type="text"
                    required
                    value={editLocation}
                    onChange={(e) => setEditLocation(e.target.value)}
                    className="w-full px-4 py-2.5 bg-gray-55 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 dark:text-white transition-all font-bold"
                  />
                </div>
              </div>

              {/* Optional Referee */}
              <div>
                <label className="block text-xs font-bold text-gray-700 dark:text-gray-300 uppercase tracking-wider mb-1.5">
                  {language === "en" ? "Referee Email (Optional)" : "Email Trọng tài chỉ định (Không bắt buộc)"}
                </label>
                <input
                  type="email"
                  placeholder="referee@example.com"
                  value={editRefereeEmail}
                  onChange={(e) => setEditRefereeEmail(e.target.value)}
                  className="w-full px-4 py-2.5 bg-gray-55 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 dark:text-white transition-all font-bold"
                />
              </div>

              {/* Challenge Description / Notes */}
              <div>
                <label className="block text-xs font-bold text-gray-700 dark:text-gray-300 uppercase tracking-wider mb-1.5">
                  {language === "en" ? "Notes / Extra description" : "Mô tả thêm / Ghi chú kèo nước"}
                </label>
                <textarea
                  rows={2}
                  value={editDescription}
                  onChange={(e) => setEditDescription(e.target.value)}
                  className="w-full px-4 py-2.5 bg-gray-55 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 dark:text-white transition-all font-bold"
                />
              </div>

              {/* Buttons */}
              <div className="flex items-center justify-end gap-3 pt-4 border-t border-gray-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => {
                    setIsEditModalOpen(false);
                    setEditingChallenge(null);
                  }}
                  className="px-4 py-2.5 text-xs font-semibold text-gray-700 dark:text-gray-300 hover:bg-gray-150 dark:hover:bg-slate-800 rounded-xl transition-colors cursor-pointer"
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

/** Chi tiết kèo PK */
export function CpChallengeDetailModal(props: Record<string, any>) {
  const { currentUser, detailChallengerRatio, detailOpponentRatio, formatDate, isGlobalAdmin, language, onOpenAuthModal, selectedDetailChallenge, setDetailChallengerRatio, setDetailOpponentRatio, setSelectedDetailChallenge, setShowDetailedVideos, showDetailedVideos, systemClubs, vscSystemAthletes } = props;
  return (
    <>
      {selectedDetailChallenge !== null && typeof document !== "undefined" && createPortal(
        <div className="fixed inset-0 z-[99999] bg-black/60 backdrop-blur-xs flex flex-col items-center justify-center p-4 overflow-y-auto text-slate-800 dark:text-slate-100">
          <motion.div 
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-white dark:bg-slate-900 rounded-2xl w-full max-w-2xl shadow-2xl overflow-hidden my-auto flex flex-col max-h-[90vh]"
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
                <h4 className="font-extrabold text-base text-gray-900 dark:text-white">{selectedDetailChallenge.title}</h4>
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-1 flex justify-center gap-4">
                  <span>{formatDate(selectedDetailChallenge.dateTime)}</span>
                  <span>•</span>
                  <span>{selectedDetailChallenge.location}</span>
                  <span>•</span>
                  <span>{language === "en" ? `Distance: ${selectedDetailChallenge.distance || "10m"}` : `Cự ly: ${selectedDetailChallenge.distance || "10m"}`}</span>
                </p>
                <div className="inline-block mt-2 px-3 py-1 bg-indigo-50 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 text-xs font-semibold rounded-full border border-indigo-100 dark:border-indigo-900">
                  {selectedDetailChallenge.winMechanism === "by_total_points" 
                    ? (language === "en" ? "Rule: Cumulative Points" : "Luật: Cộng dồn tổng điểm")
                    : selectedDetailChallenge.winMechanism === "by_target_shots"
                    ? (language === "en" ? `Rule: Target Touch (${selectedDetailChallenge.targetTouchShots || 0} Shots)` : `Luật: Bắn chạm (${selectedDetailChallenge.targetTouchShots || 0} viên)`)
                    : (language === "en" ? "Rule: Set-by-Set Wins" : "Luật: Tính theo số hiệp thắng")}
                </div>
              </div>

              {/* Match Information Grid */}
              <div className="bg-indigo-50/40 dark:bg-slate-800/40 p-4 rounded-xl border border-indigo-100/50 dark:border-slate-700 grid grid-cols-2 sm:grid-cols-3 gap-4 text-xs">
                <div>
                  <span className="block text-[10px] text-indigo-800 dark:text-indigo-300 font-bold uppercase tracking-wider mb-0.5">
                    {language === "en" ? "Target Type" : "Mục tiêu"}
                  </span>
                  <span className="font-semibold text-gray-800 dark:text-gray-250">
                    {getChallengeTargetLabel(selectedDetailChallenge.targetType, selectedDetailChallenge.targetDetail, selectedDetailChallenge.targetName, language)}
                  </span>
                </div>
                <div>
                  <span className="block text-[10px] text-indigo-800 dark:text-indigo-300 font-bold uppercase tracking-wider mb-0.5">
                    {language === "en" ? "Shots Per Round" : "Số viên mỗi hiệp"}
                  </span>
                  <span className="font-semibold text-gray-800 dark:text-gray-250">
                    {selectedDetailChallenge.shotsPerSet || 5} {language === "en" ? "shots" : "viên"}
                  </span>
                </div>
                <div className="col-span-2 sm:col-span-1">
                  <span className="block text-[10px] text-indigo-800 dark:text-indigo-300 font-bold uppercase tracking-wider mb-0.5">
                    {language === "en" ? "Rounds Count" : "Hiệp đấu"}
                  </span>
                  <span className="font-semibold text-gray-800 dark:text-gray-250">
                    {selectedDetailChallenge.setsCount || 3} {language === "en" ? "rounds" : "hiệp"}
                  </span>
                </div>
                {selectedDetailChallenge.description && (
                  <div className="col-span-2 sm:col-span-3 border-t border-indigo-100/40 dark:border-slate-700 pt-3 mt-1">
                    <span className="block text-[10px] text-indigo-800 dark:text-indigo-300 font-bold uppercase tracking-wider mb-1">
                      {language === "en" ? "Match Description" : "Mô tả kèo đấu"}
                    </span>
                    <p className="text-gray-700 dark:text-gray-300 leading-relaxed font-normal bg-white/75 dark:bg-slate-800 p-2.5 rounded-lg border border-indigo-100/20 dark:border-slate-700 whitespace-pre-wrap">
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
                    <div className="flex items-center justify-around gap-4 bg-gray-50 dark:bg-slate-800 p-5 rounded-2xl border border-gray-100 dark:border-slate-700">
                      {/* Challenger */}
                      <div className="flex flex-col items-center text-center w-5/12">
                        <div className="w-12 h-12 rounded-full overflow-hidden border-2 border-indigo-200 dark:border-slate-600 bg-white dark:bg-slate-700 flex items-center justify-center shadow-md">
                          {selectedDetailChallenge.challengerAvatar ? (
                            <img src={selectedDetailChallenge.challengerAvatar} alt={selectedDetailChallenge.challengerName} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                          ) : (
                            <User className="w-6 h-6 text-gray-300 dark:text-gray-500" />
                          )}
                        </div>
                        <span className="text-sm font-bold text-gray-950 dark:text-white mt-2">{selectedDetailChallenge.challengerName}</span>
                        {chWin && (
                          <span className="text-[10px] font-black uppercase text-green-700 bg-green-100 border border-green-200 px-2 py-0.5 rounded-md mt-1">Winner</span>
                        )}
                      </div>

                      {/* Main Score Display */}
                      <div className="text-center shrink-0">
                        <div className="font-extrabold text-2xl text-gray-950 dark:text-white">
                          {isBySets ? `${chSetsWon} - ${opSetsWon}` : `${chSum} - ${opSum}`}
                        </div>
                        <span className="text-[10px] text-gray-500 dark:text-gray-400 font-bold uppercase block mt-1 tracking-wider">
                          {isBySets ? (language === "en" ? "Sets Score" : "Tỷ số Hiệp") : (language === "en" ? "Points Score" : "Tỷ số Điểm")}
                        </span>
                        <div className="text-[10px] text-gray-400 dark:text-gray-500 mt-1 font-semibold">
                          {isBySets 
                            ? (language === "en" ? `Total points: ${chSum} - ${opSum}` : `Tổng điểm: ${chSum} - ${opSum}`) 
                            : (language === "en" ? `Sets won: ${chSetsWon} - ${opSetsWon}` : `Số hiệp thắng: ${chSetsWon} - ${opSetsWon}`)
                          }
                        </div>
                      </div>

                      {/* Opponent */}
                      <div className="flex flex-col items-center text-center w-5/12">
                        <div className="w-12 h-12 rounded-full overflow-hidden border-2 border-indigo-200 dark:border-slate-600 bg-white dark:bg-slate-700 flex items-center justify-center shadow-md">
                          {selectedDetailChallenge.opponentAvatar ? (
                            <img src={selectedDetailChallenge.opponentAvatar} alt={selectedDetailChallenge.opponentName} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                          ) : (
                            <User className="w-6 h-6 text-gray-300 dark:text-gray-500" />
                          )}
                        </div>
                        <span className="text-sm font-bold text-gray-950 dark:text-white mt-2">{selectedDetailChallenge.opponentName || "Guest"}</span>
                        {opWin && (
                          <span className="text-[10px] font-black uppercase text-green-700 bg-green-100 border border-green-200 px-2 py-0.5 rounded-md mt-1">Winner</span>
                        )}
                      </div>
                    </div>

                    {/* Sets Breakdown */}
                    <div className="space-y-4">
                      <h5 className="font-bold text-xs text-gray-700 dark:text-gray-300 uppercase tracking-widest border-b border-gray-100 dark:border-slate-800 pb-1">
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
                            <div key={setIdx} className="bg-gray-50/50 dark:bg-slate-850 p-3.5 rounded-xl border border-gray-100 dark:border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-3">
                              {/* Round Number */}
                              <span className="font-extrabold text-xs text-indigo-900 dark:text-indigo-300 uppercase shrink-0">
                                {language === "en" ? `Set ${setIdx + 1}` : `Hiệp ${setIdx + 1}`}
                              </span>

                              {/* Challenger shots & score */}
                              <div className="flex items-center gap-3 w-full sm:w-auto justify-end flex-1 sm:justify-end">
                                {selectedDetailChallenge.targetType !== "bia_giay_tinh_diem" && (
                                  <div className="grid grid-cols-5 gap-1 w-fit">
                                    {Array.from({ length: shotsLimit }).map((_, shotIdx) => {
                                      const shotVal = chRowShots[shotIdx];
                                      let cellClass = "bg-gray-50 border-gray-200 text-gray-400 dark:bg-slate-900 dark:border-slate-800";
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
                                <span className="font-black text-sm text-gray-800 dark:text-white bg-white dark:bg-slate-800 px-2 py-0.5 rounded border border-gray-150 dark:border-slate-700 min-w-[28px] text-center">
                                  {chSetScore}
                                </span>
                              </div>

                              <span className="font-bold text-gray-300 hidden sm:inline">:</span>

                              {/* Opponent shots & score */}
                              <div className="flex items-center gap-3 w-full sm:w-auto justify-start flex-1 sm:justify-start">
                                <span className="font-black text-sm text-gray-800 dark:text-white bg-white dark:bg-slate-800 px-2 py-0.5 rounded border border-gray-150 dark:border-slate-700 min-w-[28px] text-center">
                                  {opSetScore}
                                </span>
                                {selectedDetailChallenge.targetType !== "bia_giay_tinh_diem" && (
                                  <div className="grid grid-cols-5 gap-1 w-fit">
                                    {Array.from({ length: shotsLimit }).map((_, shotIdx) => {
                                      const shotVal = opRowShots[shotIdx];
                                      let cellClass = "bg-gray-50 border-gray-200 text-gray-400 dark:bg-slate-900 dark:border-slate-800";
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
                          );
                        })}
                      </div>
                    </div>
                  </>
                );
              })()}

              {/* Referee email and system stats */}
              {selectedDetailChallenge.refereeEmail && (
                <div className="bg-amber-50 dark:bg-amber-950/20 rounded-xl p-3 border border-amber-100 dark:border-amber-900 text-xs text-amber-900 dark:text-amber-200 flex items-center justify-between">
                  <span className="font-bold">{language === "en" ? "Referee:" : "Trọng tài giám sát:"}</span>
                  <span className="font-medium bg-amber-100/50 dark:bg-amber-900/50 px-2.5 py-0.5 rounded-lg border border-amber-200 dark:border-amber-800">{selectedDetailChallenge.refereeEmail}</span>
                </div>
              )}

              {/* Embedded Videos section with 15-day / empty-video collapse logic matching PkLobbyView */}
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
                    <div className="bg-white dark:bg-slate-900 p-3.5 rounded-xl border border-gray-150 dark:border-slate-800 flex flex-col justify-between">
                      <div>
                        <div className="flex items-center justify-between mb-2">
                          <span className="text-[10px] font-black uppercase tracking-wider text-rose-800 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/40 border border-rose-100 dark:border-rose-900/50 px-2 py-0.5 rounded-md">
                            {language === "en" ? "Challenger Feed" : "Kênh VĐV Thách Đấu"}
                          </span>
                          <div className="flex items-center gap-1.5">
                            {/* Ratio Selector */}
                            <div className="flex bg-gray-100 dark:bg-slate-800 p-0.5 rounded-md text-[9px] font-bold">
                              <button
                                type="button"
                                onClick={() => setDetailChallengerRatio("9:16")}
                                className={`px-1.5 py-0.5 rounded transition-all ${detailChallengerRatio === "9:16" ? "bg-white dark:bg-slate-700 text-rose-600 dark:text-rose-400 shadow-3xs" : "text-gray-500 dark:text-slate-400"}`}
                              >
                                9:16
                              </button>
                              <button
                                type="button"
                                onClick={() => setDetailChallengerRatio("16:9")}
                                className={`px-1.5 py-0.5 rounded transition-all ${detailChallengerRatio === "16:9" ? "bg-white dark:bg-slate-700 text-rose-600 dark:text-rose-400 shadow-3xs" : "text-gray-500 dark:text-slate-400"}`}
                              >
                                16:9
                              </button>
                            </div>

                            {selectedDetailChallenge.challengerLiveUrl && (
                              <a 
                                href={selectedDetailChallenge.challengerLiveUrl} 
                                target="_blank" 
                                rel="noreferrer" 
                                className="text-[10px] text-blue-600 hover:text-blue-800 dark:text-blue-400 font-bold flex items-center"
                              >
                                <ExternalLink className="w-2.5 h-2.5" />
                              </a>
                            )}
                          </div>
                        </div>
                        <span className="block text-[11px] font-bold text-gray-700 dark:text-slate-200 mb-2 truncate">
                          👤 {selectedDetailChallenge.challengerName}
                        </span>

                        {selectedDetailChallenge.challengerLiveUrl ? (
                          <div className={`${detailChallengerRatio === "9:16" ? "aspect-[9/16]" : "aspect-video"} w-full bg-black rounded-lg overflow-hidden border border-gray-200 dark:border-slate-700 transition-all duration-300`}>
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
                          <div className="aspect-[9/16] w-full bg-gray-50 dark:bg-slate-800/40 rounded-lg border border-dashed border-gray-200 dark:border-slate-700 flex flex-col items-center justify-center text-center p-4">
                            <Tv className="w-6 h-6 text-gray-300 dark:text-slate-600 mb-1" />
                            <span className="text-[9px] text-gray-400 dark:text-slate-500 font-bold leading-tight block">
                              {language === "en" ? "No video mapped" : "Chưa cấu hình video"}
                            </span>
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Opponent Feed */}
                    <div className="bg-white dark:bg-slate-900 p-3.5 rounded-xl border border-gray-150 dark:border-slate-800 flex flex-col justify-between">
                      <div>
                        <div className="flex items-center justify-between mb-2">
                          <span className="text-[10px] font-black uppercase tracking-wider text-indigo-800 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-950/40 border border-indigo-100 dark:border-indigo-900/50 px-2 py-0.5 rounded-md">
                            {language === "en" ? "Opponent Feed" : "Kênh VĐV Nhận Kèo"}
                          </span>
                          <div className="flex items-center gap-1.5">
                            {/* Ratio Selector */}
                            <div className="flex bg-gray-100 dark:bg-slate-800 p-0.5 rounded-md text-[9px] font-bold">
                              <button
                                type="button"
                                onClick={() => setDetailOpponentRatio("9:16")}
                                className={`px-1.5 py-0.5 rounded transition-all ${detailOpponentRatio === "9:16" ? "bg-white dark:bg-slate-700 text-indigo-600 dark:text-indigo-400 shadow-3xs" : "text-gray-500 dark:text-slate-400"}`}
                              >
                                9:16
                              </button>
                              <button
                                type="button"
                                onClick={() => setDetailOpponentRatio("16:9")}
                                className={`px-1.5 py-0.5 rounded transition-all ${detailOpponentRatio === "16:9" ? "bg-white dark:bg-slate-700 text-indigo-600 dark:text-indigo-400 shadow-3xs" : "text-gray-500 dark:text-slate-400"}`}
                              >
                                16:9
                              </button>
                            </div>

                            {selectedDetailChallenge.opponentLiveUrl && (
                              <a 
                                href={selectedDetailChallenge.opponentLiveUrl} 
                                target="_blank" 
                                rel="noreferrer" 
                                className="text-[10px] text-blue-600 hover:text-blue-800 dark:text-blue-400 font-bold flex items-center"
                              >
                                <ExternalLink className="w-2.5 h-2.5" />
                              </a>
                            )}
                          </div>
                        </div>
                        <span className="block text-[11px] font-bold text-gray-700 dark:text-slate-200 mb-2 truncate">
                          👤 {selectedDetailChallenge.opponentName || "Guest"}
                        </span>

                        {selectedDetailChallenge.opponentLiveUrl ? (
                          <div className={`${detailOpponentRatio === "9:16" ? "aspect-[9/16]" : "aspect-video"} w-full bg-black rounded-lg overflow-hidden border border-gray-200 dark:border-slate-700 transition-all duration-300`}>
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
                          <div className="aspect-[9/16] w-full bg-gray-50 dark:bg-slate-800/40 rounded-lg border border-dashed border-gray-200 dark:border-slate-700 flex flex-col items-center justify-center text-center p-4">
                            <Tv className="w-6 h-6 text-gray-300 dark:text-slate-600 mb-1" />
                            <span className="text-[9px] text-gray-400 dark:text-slate-500 font-bold leading-tight block">
                              {language === "en" ? "No video mapped" : "Chưa cấu hình video"}
                            </span>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                );

                return (
                  <div className="mt-6 border-t border-gray-100 dark:border-slate-800 pt-5">
                    {shouldCollapseVideos ? (
                      <div className="border border-gray-200 dark:border-slate-700 rounded-xl overflow-hidden bg-gray-50/30 dark:bg-slate-900/40">
                        <button
                          type="button"
                          onClick={() => setShowDetailedVideos(!showDetailedVideos)}
                          className="w-full flex items-center justify-between px-4 py-3 bg-gray-50 dark:bg-slate-800 hover:bg-gray-100/80 dark:hover:bg-slate-750 text-xs font-bold text-gray-700 dark:text-slate-200 transition-colors cursor-pointer"
                        >
                          <div className="flex items-center gap-2">
                            <Tv className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
                            <span>{getCollapseButtonText()}</span>
                          </div>
                          <span className="text-gray-400 dark:text-slate-500">{showDetailedVideos ? "▲ Thu gọn" : "▼ Mở rộng"}</span>
                        </button>
                        {showDetailedVideos && (
                          <div className="p-4 bg-white dark:bg-slate-900 border-t border-gray-150 dark:border-slate-800 space-y-4">
                            {renderVideosContent()}
                          </div>
                        )}
                      </div>
                    ) : (
                      <div className="border border-indigo-100 dark:border-indigo-900/40 bg-indigo-50/10 dark:bg-indigo-950/20 rounded-xl p-4 space-y-4">
                        <h5 className="font-bold text-xs text-indigo-950 dark:text-indigo-300 uppercase tracking-wider flex items-center gap-2">
                          <Tv className="w-4 h-4 text-indigo-600 dark:text-indigo-400 animate-pulse" />
                          <span>{language === "en" ? "Match Replay Videos" : "Video Livestream & Minh Chứng Trận Đấu"}</span>
                        </h5>
                        {renderVideosContent()}
                      </div>
                    )}
                  </div>
                );
              })()}

              {/* 💬 PK MATCH ROOM CHAT */}
              <div className="mt-4 pt-4 border-t border-gray-150 dark:border-slate-800">
                <ChatWidget
                  roomId={`pk_match_${selectedDetailChallenge.id}`}
                  roomType="pk_match"
                  title={language === "en" ? `Match Room Chat: ${selectedDetailChallenge.title}` : `Phòng Giao Lưu Kèo Đấu: ${selectedDetailChallenge.title}`}
                  currentUser={currentUser}
                  language={language}
                  onOpenAuthModal={onOpenAuthModal}
                  isReferee={Boolean(
                    (selectedDetailChallenge.refereeEmail && currentUser?.email && selectedDetailChallenge.refereeEmail.toLowerCase() === currentUser.email.toLowerCase()) ||
                    isGlobalAdmin
                  )}
                  challengerUid={selectedDetailChallenge.challengerUid}
                  opponentUid={selectedDetailChallenge.opponentUid}
                  systemClubs={systemClubs}
                  systemAthletes={vscSystemAthletes}
                  defaultExpanded={true}
                  className="shadow-sm"
                />
              </div>
            </div>

            {/* Modal Footer */}
            <div className="bg-gray-50 dark:bg-slate-950/20 px-6 py-4 border-t border-gray-100 dark:border-slate-800 flex items-center justify-end">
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

/** Video kèo PK */
export function CpVideoModal(props: Record<string, any>) {
  const { handleUpdateVideo, isVideoModalOpen, language, setIsVideoModalOpen, setVideoChallengerUrl, setVideoOpponentUrl, setVideoTargetChallenge, videoChallengerUrl, videoOpponentUrl, videoSaving, videoTargetChallenge } = props;
  return (
    <>
      {isVideoModalOpen && videoTargetChallenge && createPortal(
        <div className="fixed inset-0 z-[10030] flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-xs">
          <motion.div 
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-white dark:bg-slate-900 rounded-3xl p-6 max-w-lg w-full border border-slate-200 dark:border-slate-800 shadow-2xl space-y-4"
          >
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
              <h4 className="text-sm font-black uppercase text-indigo-900 dark:text-indigo-400 tracking-wider flex items-center gap-2">
                <Video className="w-5 h-5 text-indigo-600" />
                <span>{language === "en" ? "Update Match Video Proofs" : "Cập Nhật Video Minh Chứng Kèo PK"}</span>
              </h4>
              <button
                type="button"
                onClick={() => { setIsVideoModalOpen(false); setVideoTargetChallenge(null); }}
                className="p-1.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <p className="text-xs text-slate-600 dark:text-slate-300 font-medium">
              {language === "en" 
                ? "Provide Facebook livestream, reel, post, YouTube, or Google Drive video links for verification."
                : "Dán link video Livestream Facebook / Reel / Bài viết / YouTube làm tư liệu đối chứng."}
            </p>

            <form onSubmit={handleUpdateVideo} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  🔴 {language === "en" ? `Challenger: ${videoTargetChallenge.challengerName}` : `Kênh VĐV Thách Đấu: ${videoTargetChallenge.challengerName}`}
                </label>
                <input
                  type="url"
                  value={videoChallengerUrl}
                  onChange={(e) => setVideoChallengerUrl(e.target.value)}
                  placeholder="https://www.facebook.com/..."
                  className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-900 dark:text-white focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  🔵 {language === "en" ? `Opponent: ${videoTargetChallenge.opponentName || "Guest"}` : `Kênh VĐV Nhận Kèo: ${videoTargetChallenge.opponentName || "Đối thủ"}`}
                </label>
                <input
                  type="url"
                  value={videoOpponentUrl}
                  onChange={(e) => setVideoOpponentUrl(e.target.value)}
                  placeholder="https://www.facebook.com/..."
                  className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-900 dark:text-white focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => { setIsVideoModalOpen(false); setVideoTargetChallenge(null); }}
                  className="px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition-all cursor-pointer"
                >
                  {language === "en" ? "Cancel" : "Hủy"}
                </button>
                <button
                  type="submit"
                  disabled={videoSaving}
                  className="px-5 py-2 text-xs font-bold bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white rounded-xl transition-all shadow-md cursor-pointer flex items-center gap-1.5"
                >
                  {videoSaving ? (
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Save className="w-3.5 h-3.5" />
                  )}
                  <span>{language === "en" ? "Save Videos" : "Lưu Video"}</span>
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
