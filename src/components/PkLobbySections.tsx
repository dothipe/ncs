import { AlertCircle, Award, Calendar, Check, CheckCircle, Clock, ExternalLink, Eye, Flame, Lock, MapPin, Play, Plus, Search, Share2, Shield, Sword, Target, Trash2, Trophy, Tv, User, UserCheck, Users, Video, VideoOff, X } from "lucide-react";
import { showToast } from "../utils/toast";
import { getChallengeTargetLabel, getVscTitleAndBadge } from "../lib/vscPointsHelper";
import { getLatestAvatar } from "../utils/avatarHelpers";
import { AnimatePresence, motion } from "motion/react";
import { cleanFacebookUrlForEmbed } from "../utils/facebook";
import { ChatWidget } from "./ChatWidget";
import { FacebookUrlWarning } from "./FacebookUrlWarning";

/** Màn hình đấu trường PK trực tiếp */
export function PkArenaView(props: Record<string, any>) {
  const { activeArenaChallenge, canEditChallenger, canEditOpponent, challengerRatio, challengerScoresInput, challengerShotsInput, challengerUrlInput, currentUser, formatDate, handleAddRound, handleOpenDeleteSetConfirm, handleUpdateLiveUrl, handleUpdateScores, handleViewAthleteProfile, hasRefereeAssigned, isChallengerOfMatch, isOpponentOfMatch, isRefereeOfMatch, language, onOpenAuthModal, opponentRatio, opponentScoresInput, opponentShotsInput, opponentUrlInput, saveScoresAndShotsToDb, setActiveArenaChallenge, setChallengerRatio, setChallengerScoresInput, setChallengerShotsInput, setChallengerUrlInput, setIsSignConfirmModalOpen, setOpponentRatio, setOpponentScoresInput, setOpponentShotsInput, setOpponentUrlInput, setShowArenaVideos, showArenaVideos, systemAthletes, systemClubs } = props;
  return (
    <>
      <motion.div 
        initial={{ opacity: 0, y: 15 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-white rounded-2xl border border-gray-100 shadow-xl overflow-hidden max-w-4xl mx-auto mb-10"
      >
        {/* Arena Header */}
        <div className="bg-rose-900 text-white px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <Sword className="w-5 h-5 text-rose-400 animate-pulse" />
            <span className="font-bold uppercase tracking-wider text-xs bg-rose-800 text-rose-200 px-2.5 py-1 rounded-md">
              {activeArenaChallenge.type === "solo_1v1" ? "1v1 Battle" : `${activeArenaChallenge.teamSize}v${activeArenaChallenge.teamSize} CLB`}
            </span>
            <span className="text-sm opacity-90 truncate max-w-xs md:max-w-md ml-2 font-medium">
              {activeArenaChallenge.title}
            </span>
          </div>
          <button 
            onClick={() => setActiveArenaChallenge(null)}
            className="text-white hover:text-rose-200 p-1.5 hover:bg-rose-800 rounded-lg transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Match Information Bar */}
        <div className="bg-rose-950/40 border-b border-gray-100 px-6 py-3.5 grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs text-gray-600">
          <div className="flex items-center gap-2">
            <MapPin className="w-4 h-4 text-rose-500 shrink-0" />
            <span className="font-medium text-gray-700">
              {language === "en" ? "Location: " : "Địa điểm: "} {activeArenaChallenge.location}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <Calendar className="w-4 h-4 text-rose-500 shrink-0" />
            <span className="font-medium text-gray-700">
              {language === "en" ? "Scheduled: " : "Thời gian: "} {formatDate(activeArenaChallenge.dateTime)}
            </span>
          </div>
          <div className="flex items-center gap-2 col-span-1 sm:col-span-2">
            <Shield className="w-4 h-4 text-rose-500 shrink-0" />
            <span className="font-medium text-gray-700">
              {language === "en" ? "Match Rule: " : "Luật đấu: "} {activeArenaChallenge.rules}
            </span>
          </div>
          {activeArenaChallenge.refereeEmail && (
            <div className="flex items-center gap-2 col-span-1 sm:col-span-2">
              <User className="w-4 h-4 text-rose-500 shrink-0" />
              <span className="font-medium text-gray-700">
                {language === "en" ? "Assigned Referee: " : "Trọng tài chỉ định: "} {activeArenaChallenge.refereeEmail}
              </span>
            </div>
          )}
        </div>

        {/* Real-time Match Mode Banner */}
        <div className="bg-amber-50 border-b border-amber-100 px-6 py-3 flex items-center justify-between gap-4 text-xs text-amber-800">
          <div className="flex items-center gap-2">
            <span className="flex h-2 w-2 relative">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-green-500"></span>
            </span>
            <span className="font-semibold uppercase tracking-wider text-[10px] bg-amber-200/60 text-amber-900 px-2 py-0.5 rounded-md">
              {isRefereeOfMatch ? (language === "en" ? "Referee Mode" : "Chế độ Trọng tài 👑") :
               (isChallengerOfMatch || isOpponentOfMatch) ? (language === "en" ? "Athlete Mode" : "Chế độ VĐV ⚔️") :
               (language === "en" ? "Spectator Mode" : "Chế độ Khán giả 👁️")}
            </span>
            <span className="font-medium">
              {isRefereeOfMatch ? (language === "en" ? "You have full authority to record score and shot ticks for both sides." : "Bạn có quyền tối cao ghi điểm và tích trúng/trượt cho cả hai đấu thủ.") :
               (isChallengerOfMatch || isOpponentOfMatch) ? (
                 hasRefereeAssigned ? (
                   language === "en" ? "Assigned match. You cannot edit; only watch the referee scoring in real-time." : "Kèo đấu có trọng tài chỉ định. VĐV không được tự chấm điểm, chỉ xem trọng tài chấm trực tiếp."
                 ) : (
                   language === "en" ? "No referee assigned. You have full rights to score for yourself and your opponent." : "Tự quản lý (Không trọng tài). Bạn và đối thủ có thể tự chấm điểm cho nhau và cho bản thân."
                 )
               ) : (
                 language === "en" ? "Live mode is read-only. Scores are synchronized in real-time." : "Đang đồng bộ trực tiếp thời gian thực từ đấu trường (Chỉ xem)."
               )}
            </span>
          </div>
          <div className="text-[10px] text-amber-600 font-bold hidden md:inline uppercase tracking-widest bg-white border border-amber-200 px-2.5 py-1 rounded-lg">
            {language === "en" ? "Syncing Live" : "Đồng bộ Online"}
          </div>
        </div>

        {/* Versus Arena Combatants Layout */}
        <div className="p-8 flex flex-col md:flex-row items-center justify-around gap-8 bg-gradient-to-b from-rose-50/20 to-white">

          {/* CHALLENGER (Bên Thách Đấu) */}
          <div className="flex flex-col items-center text-center w-full md:w-5/12">
            <div className="relative">
              <div className="w-24 h-24 rounded-full border-4 border-rose-500/30 overflow-hidden shadow-lg mb-4 bg-gray-50 flex items-center justify-center">
                {activeArenaChallenge.challengerAvatar ? (
                  <img 
                    src={activeArenaChallenge.challengerAvatar} 
                    alt={activeArenaChallenge.challengerName}
                    className="w-full h-full object-cover"
                    referrerPolicy="no-referrer"
                  />
                ) : (
                  <User className="w-12 h-12 text-gray-300" />
                )}
              </div>
              <span className="absolute bottom-3 right-0 bg-rose-600 text-white font-bold text-[10px] px-2 py-0.5 rounded-full uppercase tracking-wider shadow-sm">
                Host
              </span>
            </div>
            <h3 className="text-lg font-bold text-gray-900 truncate max-w-xs">{activeArenaChallenge.challengerName}</h3>
            <span className="text-xs text-gray-400 mt-0.5 uppercase tracking-widest">Challenger</span>

            {/* Confirmation Status Badge */}
            <div className="mt-4">
              {activeArenaChallenge.scores?.challengerConfirm ? (
                <span className="inline-flex items-center gap-1 bg-green-50 text-green-700 px-3 py-1 rounded-full text-xs font-semibold border border-green-200">
                  <CheckCircle className="w-3.5 h-3.5" />
                  {language === "en" ? "Confirmed Results" : "Đã xác nhận tỉ số"}
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 bg-amber-50 text-amber-700 px-3 py-1 rounded-full text-xs font-semibold border border-amber-200">
                  <Clock className="w-3.5 h-3.5" />
                  {language === "en" ? "Pending Confirmation" : "Chờ xác nhận tỉ số"}
                </span>
              )}
            </div>
          </div>

          {/* VS SEPARATOR */}
          <div className="flex flex-col items-center justify-center shrink-0 my-2 md:my-0">
            <div className="w-16 h-16 rounded-full bg-rose-600 text-white flex items-center justify-center font-black text-xl italic shadow-lg outline-8 outline-rose-50">
              VS
            </div>
            <span className="text-[10px] text-gray-400 uppercase tracking-widest font-bold mt-2">Arena</span>
          </div>

          {/* OPPONENT (Bên Nhận Kèo) */}
          <div className="flex flex-col items-center text-center w-full md:w-5/12">
            <div className="relative">
              <div className="w-24 h-24 rounded-full border-4 border-gray-200 overflow-hidden shadow-lg mb-4 bg-gray-50 flex items-center justify-center">
                {activeArenaChallenge.opponentAvatar ? (
                  <img 
                    src={activeArenaChallenge.opponentAvatar} 
                    alt={activeArenaChallenge.opponentName}
                    className="w-full h-full object-cover"
                    referrerPolicy="no-referrer"
                  />
                ) : (
                  <User className="w-12 h-12 text-gray-300" />
                )}
              </div>
              <span className="absolute bottom-3 right-0 bg-gray-600 text-white font-bold text-[10px] px-2 py-0.5 rounded-full uppercase tracking-wider shadow-sm">
                Guest
              </span>
            </div>
            <h3 className="text-lg font-bold text-gray-900 truncate max-w-xs">
              {activeArenaChallenge.opponentName || (language === "en" ? "Awaiting Guest..." : "Đang chờ đối...")}
            </h3>
            <span className="text-xs text-gray-400 mt-0.5 uppercase tracking-widest">Opponent</span>

            {/* Confirmation Status Badge */}
            <div className="mt-4">
              {activeArenaChallenge.scores?.opponentConfirm ? (
                <span className="inline-flex items-center gap-1 bg-green-50 text-green-700 px-3 py-1 rounded-full text-xs font-semibold border border-green-200">
                  <CheckCircle className="w-3.5 h-3.5" />
                  {language === "en" ? "Confirmed Results" : "Đã xác nhận tỉ số"}
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 bg-amber-50 text-amber-700 px-3 py-1 rounded-full text-xs font-semibold border border-amber-200">
                  <Clock className="w-3.5 h-3.5" />
                  {language === "en" ? "Pending Confirmation" : "Chờ xác nhận tỉ số"}
                </span>
              )}
            </div>
          </div>

        </div>



        {/* Scoreboard Editor Card */}
        <div className="p-6 border-t border-gray-100 bg-gray-50/50">
          <h4 className="text-sm font-bold text-gray-800 uppercase tracking-wider text-center mb-6">
            {language === "en" ? "Interactive Set Scoreboard" : "Cập Nhật Điểm Số Từng Hiệp"}
          </h4>

          {/* Multi-set inputs */}
          <div className="max-w-xl mx-auto space-y-4 mb-6">
            {Array.from({ length: activeArenaChallenge.setsCount || 3 }).map((_, setIndex) => (
              <div key={setIndex} className="relative bg-white p-4 pr-10 pt-6 sm:pt-4 rounded-xl border border-gray-150 shadow-xs flex flex-col sm:flex-row items-center justify-between gap-4">

                {/* Trash Button in top right of each set card */}
                {activeArenaChallenge.status !== "completed" && (isChallengerOfMatch || isRefereeOfMatch) && (
                  <button
                    type="button"
                    onClick={() => handleOpenDeleteSetConfirm(setIndex)}
                    className="absolute top-2.5 right-2.5 p-1.5 rounded-lg text-gray-400 hover:text-rose-600 hover:bg-rose-50 transition-all cursor-pointer"
                    title={language === "en" ? "Delete this set" : "Xóa hiệp đấu này"}
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}

                <span className="font-bold text-gray-500 text-xs uppercase tracking-wider shrink-0 self-start sm:self-center">
                  {language === "en" ? `Set ${setIndex + 1}` : `Hiệp ${setIndex + 1}`}
                </span>

                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 sm:gap-3 w-full">
                  {/* Challenger Set Score & Shot Checks */}
                  <div className="flex flex-col items-center sm:items-end gap-1.5 w-full sm:w-5/12">
                    <span className="text-[11px] font-extrabold text-rose-600 truncate max-w-full flex items-center gap-1 mb-0.5">
                      <span className="w-1.5 h-1.5 rounded-full bg-rose-500 shrink-0"></span>
                      {activeArenaChallenge.challengerName}
                    </span>
                    {activeArenaChallenge.targetType === "bia_giay_tinh_diem" ? (
                      <div className="w-full">
                        <label className="block text-[10px] text-gray-400 font-bold uppercase mb-1 text-right">
                          {language === "en" ? "Points" : "Nhập điểm"}
                        </label>
                        <input
                          type="number"
                          min="0"
                          placeholder="0"
                          disabled={!canEditChallenger}
                          value={challengerScoresInput[setIndex] !== undefined ? challengerScoresInput[setIndex] : ""}
                          onChange={(e) => {
                            const val = e.target.value === "" ? 0 : Number(e.target.value);
                            const nextScores = [...challengerScoresInput];
                            nextScores[setIndex] = val;
                            setChallengerScoresInput(nextScores);
                            saveScoresAndShotsToDb(nextScores, opponentScoresInput, challengerShotsInput, opponentShotsInput);
                          }}
                          className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-lg text-sm font-black text-center text-rose-600 focus:outline-none focus:ring-2 focus:ring-rose-500/20 disabled:opacity-60 disabled:cursor-not-allowed"
                        />
                      </div>
                    ) : (
                      <>
                        <div className="flex items-center gap-1.5">
                          <button 
                            type="button"
                            disabled={!canEditChallenger}
                            onClick={() => {
                              const arr = [...challengerScoresInput];
                              arr[setIndex] = Math.max(0, (arr[setIndex] || 0) - 1);
                              setChallengerScoresInput(arr);
                              saveScoresAndShotsToDb(arr, opponentScoresInput, challengerShotsInput, opponentShotsInput);
                            }}
                            className="w-7 h-7 rounded-lg border border-gray-200 flex items-center justify-center text-gray-600 hover:bg-gray-50 font-bold text-xs select-none cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                          >
                            -
                          </button>
                          <span className="w-8 text-center font-black text-base text-rose-600">
                            {challengerScoresInput[setIndex] || 0}
                          </span>
                          <button 
                            type="button"
                            disabled={!canEditChallenger}
                            onClick={() => {
                              const arr = [...challengerScoresInput];
                              arr[setIndex] = (arr[setIndex] || 0) + 1;
                              setChallengerScoresInput(arr);
                              saveScoresAndShotsToDb(arr, opponentScoresInput, challengerShotsInput, opponentShotsInput);
                            }}
                            className="w-7 h-7 rounded-lg border border-gray-200 flex items-center justify-center text-gray-600 hover:bg-gray-50 font-bold text-xs select-none cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                          >
                            +
                          </button>
                        </div>

                        {/* Interactive Shot Boxes - Wrapped at maximum of 5 columns */}
                        <div className="flex justify-center sm:justify-end w-full">
                          <div className="grid grid-cols-5 gap-1.5 w-fit">
                            {Array.from({ length: activeArenaChallenge.shotsPerSet || 5 }).map((_, shotIdx) => {
                              const shotVal = challengerShotsInput[setIndex]?.[shotIdx];
                              let btnClass = "bg-gray-50 border-gray-200 text-gray-400 hover:bg-gray-100";
                              let btnTitle = `Untapped (${shotIdx + 1})`;
                              if (shotVal === true) {
                                btnClass = "bg-green-600 border-green-700 text-white shadow-xs";
                                btnTitle = `Hit (${shotIdx + 1})`;
                              } else if (shotVal === false) {
                                btnClass = "bg-rose-600 border-rose-700 text-white shadow-xs";
                                btnTitle = `Miss (${shotIdx + 1})`;
                              }
                              return (
                                <button
                                  key={shotIdx}
                                  type="button"
                                  disabled={!canEditChallenger}
                                  onClick={() => {
                                    const nextShots = [...challengerShotsInput];
                                    if (!nextShots[setIndex]) {
                                      nextShots[setIndex] = Array(activeArenaChallenge.shotsPerSet || 5).fill(null);
                                    }
                                    const row = [...nextShots[setIndex]];
                                    const current = row[shotIdx];
                                    if (current === undefined || current === null) {
                                      row[shotIdx] = true;
                                    } else if (current === true) {
                                      row[shotIdx] = false;
                                    } else {
                                      row[shotIdx] = null;
                                    }
                                    nextShots[setIndex] = row;
                                    setChallengerShotsInput(nextShots);

                                    // Auto count score (only true / hits count as points)
                                    const hitCount = row.filter(v => v === true).length;
                                    const nextScores = [...challengerScoresInput];
                                    nextScores[setIndex] = hitCount;
                                    setChallengerScoresInput(nextScores);

                                    saveScoresAndShotsToDb(nextScores, opponentScoresInput, nextShots, opponentShotsInput);
                                  }}
                                  className={`w-6 h-6 text-[10px] font-black rounded-md border flex items-center justify-center transition-all cursor-pointer ${btnClass} disabled:opacity-60 disabled:cursor-not-allowed`}
                                  title={btnTitle}
                                >
                                  {shotIdx + 1}
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      </>
                    )}
                  </div>

                  <span className="font-bold text-gray-300 px-1 shrink-0 hidden sm:inline">:</span>
                  <div className="h-px bg-gray-100 w-full sm:hidden" />

                  {/* Opponent Set Score & Shot Checks */}
                  <div className="flex flex-col items-center sm:items-start gap-1.5 w-full sm:w-5/12">
                    <span className="text-[11px] font-extrabold text-indigo-600 truncate max-w-full flex items-center gap-1 mb-0.5">
                      <span className="w-1.5 h-1.5 rounded-full bg-indigo-500 shrink-0"></span>
                      {activeArenaChallenge.opponentName || (language === "en" ? "Opponent" : "Đối thủ")}
                    </span>
                    {activeArenaChallenge.targetType === "bia_giay_tinh_diem" ? (
                      <div className="w-full">
                        <label className="block text-[10px] text-gray-400 font-bold uppercase mb-1 text-left">
                          {language === "en" ? "Points" : "Nhập điểm"}
                        </label>
                        <input
                          type="number"
                          min="0"
                          placeholder="0"
                          disabled={!canEditOpponent}
                          value={opponentScoresInput[setIndex] !== undefined ? opponentScoresInput[setIndex] : ""}
                          onChange={(e) => {
                            const val = e.target.value === "" ? 0 : Number(e.target.value);
                            const nextScores = [...opponentScoresInput];
                            nextScores[setIndex] = val;
                            setOpponentScoresInput(nextScores);
                            saveScoresAndShotsToDb(challengerScoresInput, nextScores, challengerShotsInput, opponentShotsInput);
                          }}
                          className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-lg text-sm font-black text-center text-gray-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 disabled:opacity-60 disabled:cursor-not-allowed"
                        />
                      </div>
                    ) : (
                      <>
                        <div className="flex items-center gap-1.5">
                          <button 
                            type="button"
                            disabled={!canEditOpponent}
                            onClick={() => {
                              const arr = [...opponentScoresInput];
                              arr[setIndex] = Math.max(0, (arr[setIndex] || 0) - 1);
                              setOpponentScoresInput(arr);
                              saveScoresAndShotsToDb(challengerScoresInput, arr, challengerShotsInput, opponentShotsInput);
                            }}
                            className="w-7 h-7 rounded-lg border border-gray-200 flex items-center justify-center text-gray-600 hover:bg-gray-50 font-bold text-xs select-none cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                          >
                            -
                          </button>
                          <span className="w-8 text-center font-black text-base text-gray-800">
                            {opponentScoresInput[setIndex] || 0}
                          </span>
                          <button 
                            type="button"
                            disabled={!canEditOpponent}
                            onClick={() => {
                              const arr = [...opponentScoresInput];
                              arr[setIndex] = (arr[setIndex] || 0) + 1;
                              setOpponentScoresInput(arr);
                              saveScoresAndShotsToDb(challengerScoresInput, arr, challengerShotsInput, opponentShotsInput);
                            }}
                            className="w-7 h-7 rounded-lg border border-gray-200 flex items-center justify-center text-gray-600 hover:bg-gray-50 font-bold text-xs select-none cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                          >
                            +
                          </button>
                        </div>

                        {/* Interactive Shot Boxes - Wrapped at maximum of 5 columns */}
                        <div className="flex justify-center sm:justify-start w-full">
                          <div className="grid grid-cols-5 gap-1.5 w-fit">
                            {Array.from({ length: activeArenaChallenge.shotsPerSet || 5 }).map((_, shotIdx) => {
                              const shotVal = opponentShotsInput[setIndex]?.[shotIdx];
                              let btnClass = "bg-gray-50 border-gray-200 text-gray-400 hover:bg-gray-100";
                              let btnTitle = `Untapped (${shotIdx + 1})`;
                              if (shotVal === true) {
                                btnClass = "bg-green-600 border-green-700 text-white shadow-xs";
                                btnTitle = `Hit (${shotIdx + 1})`;
                              } else if (shotVal === false) {
                                btnClass = "bg-rose-600 border-rose-700 text-white shadow-xs";
                                btnTitle = `Miss (${shotIdx + 1})`;
                              }
                              return (
                                <button
                                  key={shotIdx}
                                  type="button"
                                  disabled={!canEditOpponent}
                                  onClick={() => {
                                    const nextShots = [...opponentShotsInput];
                                    if (!nextShots[setIndex]) {
                                      nextShots[setIndex] = Array(activeArenaChallenge.shotsPerSet || 5).fill(null);
                                    }
                                    const row = [...nextShots[setIndex]];
                                    const current = row[shotIdx];
                                    if (current === undefined || current === null) {
                                      row[shotIdx] = true;
                                    } else if (current === true) {
                                      row[shotIdx] = false;
                                    } else {
                                      row[shotIdx] = null;
                                    }
                                    nextShots[setIndex] = row;
                                    setOpponentShotsInput(nextShots);

                                    // Auto count score (only true / hits count as points)
                                    const hitCount = row.filter(v => v === true).length;
                                    const nextScores = [...opponentScoresInput];
                                    nextScores[setIndex] = hitCount;
                                    setOpponentScoresInput(nextScores);

                                    saveScoresAndShotsToDb(challengerScoresInput, nextScores, challengerShotsInput, nextShots);
                                  }}
                                  className={`w-6 h-6 text-[10px] font-black rounded-md border flex items-center justify-center transition-all cursor-pointer ${btnClass} disabled:opacity-60 disabled:cursor-not-allowed`}
                                  title={btnTitle}
                                >
                                  {shotIdx + 1}
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      </>
                    )}
                  </div>
                </div>

              </div>
            ))}
          </div>

          {/* Dynamic Add Round Trigger */}
          {activeArenaChallenge.status !== "completed" && (isChallengerOfMatch || isRefereeOfMatch) && (
            <div className="flex justify-center mb-6">
              <button
                type="button"
                onClick={handleAddRound}
                className="flex items-center gap-2 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 font-bold px-4 py-2 rounded-xl transition-all shadow-xs cursor-pointer text-xs"
              >
                <Plus className="w-4 h-4" />
                <span>{language === "en" ? "Add Match Round (+1 Set)" : "+ Thêm Hiệp Đấu 🎯"}</span>
              </button>
            </div>
          )}

          {/* Action Buttons for Arena */}
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4 border-t border-gray-100 pt-6">

            {/* Save Draft/Scoreboard button (Challenger, Opponent, or Ref) */}
            {(currentUser?.uid === activeArenaChallenge.challengerUid || 
              currentUser?.uid === activeArenaChallenge.opponentUid || 
              isRefereeOfMatch) && (
              <button
                type="button"
                onClick={() => handleUpdateScores(false)}
                className="w-full sm:w-auto bg-gray-800 hover:bg-gray-900 text-white font-semibold px-6 py-2.5 rounded-xl transition-colors cursor-pointer text-sm"
              >
                {language === "en" ? "Update Scoreboard" : "Lưu điểm tạm thời 💾"}
              </button>
            )}

            {/* Confirm Final Result Button */}
            {(currentUser?.uid === activeArenaChallenge.challengerUid || 
              currentUser?.uid === activeArenaChallenge.opponentUid || 
              isRefereeOfMatch) && (
              <>
                {/* If current user is Challenger and has already confirmed */}
                {(currentUser?.uid === activeArenaChallenge.challengerUid && activeArenaChallenge.scores?.challengerConfirm) ? (
                  <button
                    type="button"
                    disabled
                    className="w-full sm:w-auto bg-green-50 text-green-700 border border-green-200 font-semibold px-6 py-2.5 rounded-xl text-sm flex items-center justify-center gap-2 cursor-not-allowed opacity-80"
                  >
                    <CheckCircle className="w-4 h-4 text-green-600" />
                    <span>{language === "en" ? "Signed ✔️" : "Đã ký xác nhận ✔️"}</span>
                  </button>
                ) : (currentUser?.uid === activeArenaChallenge.opponentUid && activeArenaChallenge.scores?.opponentConfirm) ? (
                  /* If current user is Opponent and has already confirmed */
                  <button
                    type="button"
                    disabled
                    className="w-full sm:w-auto bg-green-50 text-green-700 border border-green-200 font-semibold px-6 py-2.5 rounded-xl text-sm flex items-center justify-center gap-2 cursor-not-allowed opacity-80"
                  >
                    <CheckCircle className="w-4 h-4 text-green-600" />
                    <span>{language === "en" ? "Signed ✔️" : "Đã ký xác nhận ✔️"}</span>
                  </button>
                ) : (
                  /* Clickable confirm button opening modal */
                  <button
                    type="button"
                    onClick={() => setIsSignConfirmModalOpen(true)}
                    className="w-full sm:w-auto bg-green-600 hover:bg-green-700 text-white font-semibold px-6 py-2.5 rounded-xl transition-colors cursor-pointer text-sm flex items-center justify-center gap-2 shadow-md"
                  >
                    <Check className="w-4 h-4" />
                    <span>
                      {isRefereeOfMatch 
                        ? (language === "en" ? "Referee Match Confirmation" : "Xác nhận kết quả (Trọng tài) 👑")
                        : (language === "en" ? "Submit & Lock Result" : "Ký xác nhận tỉ số ✍️")}
                    </span>
                  </button>
                )}
              </>
            )}

            {/* Return button */}
            <button
              type="button"
              onClick={() => setActiveArenaChallenge(null)}
              className="w-full sm:w-auto border border-gray-200 hover:bg-gray-100 text-gray-700 font-semibold px-6 py-2.5 rounded-xl transition-colors cursor-pointer text-sm"
            >
              {language === "en" ? "Exit Arena" : "Quay lại sảnh kèo"}
            </button>
          </div>

          {/* Safeguard Warnings */}
          <div className="mt-5 max-w-lg mx-auto bg-amber-50 rounded-xl p-3.5 border border-amber-200 text-[11px] text-amber-800 flex items-start gap-2.5">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <div>
              <span className="font-bold">
                {language === "en" ? "Anti-Cheat Rule: " : "Luật bảo mật chống gian lận: "}
              </span>
              {language === "en" 
                ? "Both the Challenger and Opponent must click 'Submit & Lock Result' with identical scoreboards before ELO ratings will update. Designated Referees can finalize and lock scoreboards unilaterally." 
                : "Cả 2 bên Challenger và Opponent cần cùng bấm 'Ký xác nhận tỉ số' để khớp kết quả trước khi hệ thống ghi nhận. Trọng tài được chỉ định hoặc Admin hệ thống có đặc quyền ký duyệt đơn phương."}
            </div>
          </div>

          {/* ========================================================= */}
          {/* 📺 BATTLE LIVESTREAM & REPLAY INTEGRATION                 */}
          {/* ========================================================= */}
          <div className="p-6 border-t border-gray-100 bg-slate-50/50 rounded-2xl mb-6">
            <div className="flex flex-col sm:flex-row items-center justify-between gap-4 mb-5 pb-4 border-b border-gray-100">
              <h4 className="text-sm font-bold text-gray-800 uppercase tracking-wider flex items-center gap-2">
                <Tv className="w-4 h-4 text-rose-500" />
                <span>{language === "en" ? "Arena Livestream & Battle VoD" : "Livestream Trực Tiếp & Video Minh Chứng"}</span>
              </h4>

              {/* Collapsible Action Button based on permissions and video availability */}
              {(() => {
                const canUpdateArenaVideo = isChallengerOfMatch || isOpponentOfMatch || isRefereeOfMatch;
                const hasAnyArenaVideo = !!activeArenaChallenge.challengerLiveUrl || !!activeArenaChallenge.opponentLiveUrl;

                if (canUpdateArenaVideo) {
                  return (
                    <button
                      type="button"
                      onClick={() => setShowArenaVideos(!showArenaVideos)}
                      className={`px-4 py-2 rounded-xl text-xs font-bold transition-all shadow-3xs cursor-pointer flex items-center gap-1.5 ${
                        showArenaVideos 
                          ? "bg-gray-200 text-gray-700 hover:bg-gray-300" 
                          : "bg-rose-600 text-white hover:bg-rose-700"
                      }`}
                    >
                      <Video className="w-3.5 h-3.5" />
                      <span>
                        {showArenaVideos 
                          ? (language === "en" ? "CLOSE CONTROL" : "ĐÓNG CẬP NHẬT")
                          : (language === "en" ? "UPDATE VIDEO" : "CẬP NHẬT VIDEO")}
                      </span>
                      <span>{showArenaVideos ? "▲" : "▼"}</span>
                    </button>
                  );
                } else {
                  if (hasAnyArenaVideo) {
                    return (
                      <button
                        type="button"
                        onClick={() => setShowArenaVideos(!showArenaVideos)}
                        className={`px-4 py-2 rounded-xl text-xs font-bold transition-all shadow-3xs cursor-pointer flex items-center gap-1.5 ${
                          showArenaVideos 
                            ? "bg-gray-200 text-gray-700 hover:bg-gray-300" 
                            : "bg-indigo-600 text-white hover:bg-indigo-700"
                        }`}
                      >
                        <Tv className="w-3.5 h-3.5" />
                        <span>
                          {showArenaVideos 
                            ? (language === "en" ? "CLOSE VIDEO" : "ĐÓNG VIDEO")
                            : (language === "en" ? "WATCH VIDEO" : "XEM VIDEO")}
                        </span>
                        <span>{showArenaVideos ? "▲" : "▼"}</span>
                      </button>
                    );
                  } else {
                    return (
                      <button
                        type="button"
                        disabled
                        className="px-4 py-2 rounded-xl text-xs font-bold bg-gray-100 text-gray-400 border border-gray-200 cursor-not-allowed flex items-center gap-1.5"
                      >
                        <VideoOff className="w-3.5 h-3.5 text-gray-300" />
                        <span>{language === "en" ? "NO VIDEO" : "CHƯA CÓ VIDEO"}</span>
                      </button>
                    );
                  }
                }
              })()}
            </div>

            {showArenaVideos && (
              <div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 max-w-4xl mx-auto mb-4">
                  {/* Challenger Feed Player Card */}
                  <div className="bg-white p-4 rounded-xl border border-gray-150 shadow-3xs flex flex-col justify-between">
                    <div>
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-[10px] font-black uppercase tracking-wider text-rose-800 bg-rose-50 border border-rose-100 px-2 py-0.5 rounded-md">
                          {language === "en" ? "Challenger Feed" : "Kênh VĐV Thách Đấu"}
                        </span>
                        <div className="flex items-center gap-2">
                          {/* Ratio Switcher */}
                          <div className="flex bg-gray-100 p-0.5 rounded-md text-[9px] font-bold">
                            <button
                              type="button"
                              onClick={() => setChallengerRatio("9:16")}
                              className={`px-1.5 py-0.5 rounded transition-all ${challengerRatio === "9:16" ? "bg-white text-rose-600 shadow-3xs" : "text-gray-500"}`}
                            >
                              9:16
                            </button>
                            <button
                              type="button"
                              onClick={() => setChallengerRatio("16:9")}
                              className={`px-1.5 py-0.5 rounded transition-all ${challengerRatio === "16:9" ? "bg-white text-rose-600 shadow-3xs" : "text-gray-500"}`}
                            >
                              16:9
                            </button>
                          </div>

                          {activeArenaChallenge.challengerLiveUrl && (
                            <a 
                              href={activeArenaChallenge.challengerLiveUrl} 
                              target="_blank" 
                              rel="noreferrer" 
                              className="text-[10px] text-blue-600 hover:text-blue-800 font-bold flex items-center gap-1"
                            >
                              <span>{language === "en" ? "External" : "Xem trên FB"}</span>
                              <ExternalLink className="w-3 h-3" />
                            </a>
                          )}
                        </div>
                      </div>
                      <span className="block text-xs font-bold text-gray-800 mb-2 truncate">
                        👤 {activeArenaChallenge.challengerName}
                      </span>

                      {activeArenaChallenge.challengerLiveUrl ? (
                        <div className={`${challengerRatio === "9:16" ? "aspect-[9/16]" : "aspect-video"} w-full bg-black rounded-lg overflow-hidden border border-gray-200 transition-all duration-300`}>
                          <iframe 
                            src={`https://www.facebook.com/plugins/video.php?href=${encodeURIComponent(cleanFacebookUrlForEmbed(activeArenaChallenge.challengerLiveUrl))}&show_text=0&width=560`}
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
                          <Tv className="w-8 h-8 text-gray-300 mb-2 animate-pulse" />
                          <span className="text-[10px] text-gray-400 font-bold block max-w-xs">
                            {language === "en" ? "No livestream feed URL mapped yet" : "Chưa cấu hình Link Livestream / Video"}
                          </span>
                        </div>
                      )}
                    </div>

                    {/* Challenger Live URL Modifier Section */}
                    {(isChallengerOfMatch || isRefereeOfMatch) && (
                      <div className="mt-3 pt-3 border-t border-gray-100">
                        <label className="block text-[9px] font-bold text-gray-400 uppercase tracking-wider mb-1">
                          {language === "en" ? "Update Challenger Link" : "Cập nhật Link Thách Đấu"}
                        </label>
                        <div className="flex flex-col gap-1.5">
                          <div className="flex gap-2">
                            <input 
                              type="text"
                              placeholder={language === "en" ? "Paste public Facebook Video/Live URL..." : "Dán link video/live Facebook công khai..."}
                              value={challengerUrlInput}
                              onChange={(e) => setChallengerUrlInput(e.target.value)}
                              className="flex-1 px-3 py-1.5 bg-gray-55 border border-gray-200 rounded-lg text-xs focus:outline-none focus:ring-1 focus:ring-rose-500 focus:bg-white transition-all"
                            />
                            <button 
                              type="button"
                              onClick={() => handleUpdateLiveUrl("challenger", challengerUrlInput)}
                              className="bg-rose-600 hover:bg-rose-700 text-white text-[10px] font-bold px-3 py-1.5 rounded-lg transition-colors cursor-pointer shrink-0 shadow-3xs"
                            >
                              {language === "en" ? "Save" : "Cập Nhật"}
                            </button>
                          </div>
                          <FacebookUrlWarning url={challengerUrlInput} language={language} />
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Opponent Feed Player Card */}
                  <div className="bg-white p-4 rounded-xl border border-gray-150 shadow-3xs flex flex-col justify-between">
                    <div>
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-[10px] font-black uppercase tracking-wider text-indigo-800 bg-indigo-50 border border-indigo-100 px-2 py-0.5 rounded-md">
                          {language === "en" ? "Opponent Feed" : "Kênh VĐV Nhận Kèo"}
                        </span>
                        <div className="flex items-center gap-2">
                          {/* Ratio Switcher */}
                          <div className="flex bg-gray-100 p-0.5 rounded-md text-[9px] font-bold">
                            <button
                              type="button"
                              onClick={() => setOpponentRatio("9:16")}
                              className={`px-1.5 py-0.5 rounded transition-all ${opponentRatio === "9:16" ? "bg-white text-indigo-600 shadow-3xs" : "text-gray-500"}`}
                            >
                              9:16
                            </button>
                            <button
                              type="button"
                              onClick={() => setOpponentRatio("16:9")}
                              className={`px-1.5 py-0.5 rounded transition-all ${opponentRatio === "16:9" ? "bg-white text-indigo-600 shadow-3xs" : "text-gray-500"}`}
                            >
                              16:9
                            </button>
                          </div>

                          {activeArenaChallenge.opponentLiveUrl && (
                            <a 
                              href={activeArenaChallenge.opponentLiveUrl} 
                              target="_blank" 
                              rel="noreferrer" 
                              className="text-[10px] text-blue-600 hover:text-blue-800 font-bold flex items-center gap-1"
                            >
                              <span>{language === "en" ? "External" : "Xem trên FB"}</span>
                              <ExternalLink className="w-3 h-3" />
                            </a>
                          )}
                        </div>
                      </div>
                      <span className="block text-xs font-bold text-gray-800 mb-2 truncate">
                        👤 {activeArenaChallenge.opponentName || (language === "en" ? "Awaiting Guest..." : "Đang chờ đối...")}
                      </span>

                      {activeArenaChallenge.opponentLiveUrl ? (
                        <div className={`${opponentRatio === "9:16" ? "aspect-[9/16]" : "aspect-video"} w-full bg-black rounded-lg overflow-hidden border border-gray-200 transition-all duration-300`}>
                          <iframe 
                            src={`https://www.facebook.com/plugins/video.php?href=${encodeURIComponent(cleanFacebookUrlForEmbed(activeArenaChallenge.opponentLiveUrl))}&show_text=0&width=560`}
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
                          <Tv className="w-8 h-8 text-gray-300 mb-2 animate-pulse" />
                          <span className="text-[10px] text-gray-400 font-bold block max-w-xs">
                            {language === "en" ? "No livestream feed URL mapped yet" : "Chưa cấu hình Link Livestream / Video"}
                          </span>
                        </div>
                      )}
                    </div>

                    {/* Opponent Live URL Modifier Section */}
                    {(isOpponentOfMatch || isRefereeOfMatch) && (
                      <div className="mt-3 pt-3 border-t border-gray-100">
                        <label className="block text-[9px] font-bold text-gray-400 uppercase tracking-wider mb-1">
                          {language === "en" ? "Update Opponent Link" : "Cập nhật Link Nhận Kèo"}
                        </label>
                        <div className="flex flex-col gap-1.5">
                          <div className="flex gap-2">
                            <input 
                              type="text"
                              placeholder={language === "en" ? "Paste public Facebook Video/Live URL..." : "Dán link video/live Facebook công khai..."}
                              value={opponentUrlInput}
                              onChange={(e) => setOpponentUrlInput(e.target.value)}
                              className="flex-1 px-3 py-1.5 bg-gray-55 border border-gray-200 rounded-lg text-xs focus:outline-none focus:ring-1 focus:ring-indigo-500 focus:bg-white transition-all"
                            />
                            <button 
                              type="button"
                              onClick={() => handleUpdateLiveUrl("opponent", opponentUrlInput)}
                              className="bg-indigo-600 hover:bg-indigo-700 text-white text-[10px] font-bold px-3 py-1.5 rounded-lg transition-colors cursor-pointer shrink-0 shadow-3xs"
                            >
                              {language === "en" ? "Save" : "Cập Nhật"}
                            </button>
                          </div>
                          <FacebookUrlWarning url={opponentUrlInput} language={language} />
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                <div className="bg-amber-50/60 rounded-xl p-3 border border-amber-100 max-w-2xl mx-auto flex gap-2">
                  <Clock className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
                  <span className="text-[10px] text-amber-900 leading-relaxed font-medium">
                    {language === "en" 
                      ? "VĐV can assign and update their Facebook Livestream or Post-match VoD video anytime. Spectators can follow matches and reviews directly on the PK arena. Matches persist on the arena 6 hours post-completion for review." 
                      : "Hội viên có thể gán & cập nhật link Livestream Facebook trực tiếp lúc đang bắn hoặc gán video lưu trữ sau thi đấu làm minh chứng. Khán giả xem trực tiếp & xem lại VoD ngay tại Khán Đài PK. Trận đấu hoàn thành sẽ lưu lại 6 giờ để cập nhật video minh chứng."}
                  </span>
                </div>
              </div>
            )}
          </div>

          {/* 💬 REAL-TIME MATCH ROOM CHAT IN ARENA */}
          <div className="mt-6">
            <ChatWidget
              roomId={`pk_match_${activeArenaChallenge.id}`}
              roomType="pk_match"
              title={language === "en" ? `Match Live Chat: ${activeArenaChallenge.title}` : `Phòng Giao Lưu Kèo Đấu: ${activeArenaChallenge.title}`}
              currentUser={currentUser}
              language={language}
              onOpenAuthModal={onOpenAuthModal}
              isReferee={isRefereeOfMatch}
              challengerUid={activeArenaChallenge.challengerUid}
              opponentUid={activeArenaChallenge.opponentUid}
              systemClubs={systemClubs}
              systemAthletes={systemAthletes}
              onViewAthleteProfile={handleViewAthleteProfile}
              defaultExpanded={true}
              className="shadow-sm"
            />
          </div>
        </div>

      </motion.div>
    </>
  );
}

/** Danh sách kèo đang mở (sảnh) */
export function PkLobbyList(props: Record<string, any>) {
  const { currentUser, filterStatus, filterType, filteredChallenges, formatDate, getPlayerClubName, handleAcceptChallenge, handleApproveJoinRequest, handleCancelJoinRequest, handleClubClick, handleDeclineJoinRequest, handleProfileOrClubClick, language, openDeleteConfirmation, openEditModal, searchQuery, setActiveArenaChallenge, setFilterStatus, setFilterType, setSearchQuery } = props;
  return (
    <>
      <div>
        {/* Search and Filters Controls */}
        <div className="bg-white p-4 rounded-2xl border border-gray-100 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder={language === "en" ? "Search challenges, players, venues..." : "Tìm kiếm kèo đấu, người thách đấu, địa điểm..."}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2 bg-gray-50/50 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-rose-500/20 focus:border-rose-500 transition-all"
            />
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {/* Match Type filter */}
            <select
              value={filterType}
              onChange={(e) => setFilterType(e.target.value as any)}
              className="bg-white border border-gray-200 rounded-xl text-xs px-3 py-2 focus:outline-none focus:ring-2 focus:ring-rose-500/20"
            >
              <option value="all">{language === "en" ? "All Formats" : "Tất cả thể thức"}</option>
              <option value="solo_1v1">{language === "en" ? "1v1 Individual" : "Đấu đơn 1v1"}</option>
              <option value="team_vs_team">{language === "en" ? "Club / Team Battles" : "Đấu đồng đội CLB"}</option>
            </select>

            {/* Status filter */}
            <select
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value as any)}
              className="bg-white border border-gray-200 rounded-xl text-xs px-3 py-2 focus:outline-none focus:ring-2 focus:ring-rose-500/20"
            >
              <option value="all">{language === "en" ? "All Statuses" : "Tất cả trạng thái"}</option>
              <option value="open">{language === "en" ? "Awaiting Opponents" : "Đang chờ đối"}</option>
              <option value="accepted">{language === "en" ? "Matched / Scheduled" : "Đã chốt kèo"}</option>
              <option value="ongoing">{language === "en" ? "Ongoing Battles" : "Đang thi đấu"}</option>
            </select>
          </div>
        </div>

        {/* List of Kèo */}
        {filteredChallenges.length === 0 ? (
          <div className="bg-white rounded-2xl border border-gray-100 p-12 text-center shadow-sm">
            <Sword className="w-12 h-12 text-gray-300 mx-auto mb-4" />
            <h3 className="text-base font-bold text-gray-800">
              {language === "en" ? "No Active Challenges" : "Không có kèo đấu nào đang hiển thị"}
            </h3>
            <p className="text-gray-500 text-xs mt-1 max-w-sm mx-auto">
              {language === "en" 
                ? "Be the first to host a custom match in the arena by clicking 'Host Challenge' above!" 
                : "Hiện tại sảnh đấu chưa có kèo phù hợp với điều kiện lọc. Hãy là người đầu tiên đăng kèo PK thách đấu bằng nút phía trên!"}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <AnimatePresence mode="popLayout">
              {filteredChallenges.map((challenge) => {
                const isOwner = Boolean(currentUser?.uid && currentUser.uid === challenge.challengerUid);
                const isMatched = challenge.status !== "open";
                const admins = ["vscvietnamslingshot@gmail.com", "nahnatofficial@gmail.com"];
                const isAdmin = Boolean(currentUser?.email && admins.includes(currentUser.email.toLowerCase()));
                const isChallenger = Boolean(currentUser?.uid && currentUser.uid === challenge.challengerUid);
                const isOpponent = Boolean(currentUser?.uid && currentUser.uid === challenge.opponentUid);
                const isReferee = Boolean(challenge.refereeEmail && currentUser?.email && challenge.refereeEmail.toLowerCase() === currentUser.email.toLowerCase());
                const isParticipantOrRef = isChallenger || isOpponent || isReferee || isAdmin;

                return (
                  <motion.div
                    key={challenge.id}
                    layout
                    initial={{ opacity: 0, scale: 0.98 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.98 }}
                    className="bg-white rounded-2xl border border-gray-100 shadow-sm hover:shadow-md transition-all flex flex-col justify-between overflow-hidden relative"
                  >
                    {/* Card Header Status Indicator */}
                    <div className="px-5 py-3.5 bg-gray-55/40 border-b border-gray-100 flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className={`text-[10px] uppercase tracking-wider font-bold px-2 py-0.5 rounded-full ${
                          challenge.status === "open"
                            ? "bg-rose-50 text-rose-600 border border-rose-100 animate-pulse"
                            : challenge.status === "accepted"
                            ? "bg-blue-50 text-blue-600 border border-blue-100"
                            : challenge.status === "completed"
                            ? "bg-green-50 text-green-700 border border-green-150"
                            : "bg-amber-50 text-amber-600 border border-amber-100"
                        }`}>
                          {challenge.status === "open" 
                            ? (language === "en" ? "Awaiting Guest" : "Tìm đối thủ 🔍") 
                            : challenge.status === "accepted"
                            ? (language === "en" ? "Matched / Pending Arena" : "Đã nhận kèo 🤝")
                            : challenge.status === "completed"
                            ? (language === "en" ? "Finished (VoD)" : "Đã hoàn thành 🏁")
                            : (language === "en" ? "Ongoing Battle" : "Đang thi đấu ⚔️")
                          }
                        </span>
                        {challenge.pin && (
                          <span className="flex items-center gap-1 bg-amber-50 text-amber-700 border border-amber-100 text-[9px] font-bold px-1.5 py-0.5 rounded-full" title="Kèo bảo mật bằng PIN">
                            <Lock className="w-2.5 h-2.5 text-amber-600" />
                            <span>PIN</span>
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-2">
                        <span className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">
                          {challenge.type === "solo_1v1" ? "Solo 1v1" : `${challenge.teamSize}v${challenge.teamSize} Team`}
                        </span>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            const url = `${window.location.origin}${window.location.pathname}?tab=pk_lobby&subtab=lobby&challengeId=${challenge.id}`;
                            navigator.clipboard.writeText(url).then(() => {
                              showToast(language === "en" ? "Challenge link copied!" : "Đã sao chép liên kết kèo đấu!");
                            });
                          }}
                          className="p-1 text-gray-400 hover:text-gray-600 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-md transition-all cursor-pointer border border-transparent hover:border-gray-200"
                          title={language === "en" ? "Copy share link" : "Sao chép liên kết chia sẻ"}
                        >
                          <Share2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    {/* Content Body */}
                    <div className="p-5 flex-1 flex flex-col justify-between gap-5">
                      <div>
                        <h3 className="text-base font-bold text-gray-900 line-clamp-1 mb-1">
                          {challenge.title}
                        </h3>
                        {challenge.description && (
                          <p className="text-xs text-gray-500 line-clamp-2 mt-0.5">
                            {challenge.description}
                          </p>
                        )}

                        {/* Challenge Details Grid */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mt-4 text-[11px] text-gray-600">
                          <div className="flex items-center gap-2">
                            <MapPin className="w-3.5 h-3.5 text-rose-500 shrink-0" />
                            <span className="truncate font-medium">{challenge.location}</span>
                          </div>
                          <div className="flex items-center gap-2">
                            <Clock className="w-3.5 h-3.5 text-rose-500 shrink-0" />
                            <span className="truncate font-medium">{formatDate(challenge.dateTime)}</span>
                          </div>
                          <div className="flex items-center gap-2">
                            <Target className="w-3.5 h-3.5 text-rose-500 shrink-0" />
                            <span className="truncate font-medium">
                              {language === "en" ? "Distance: " : "Cự ly: "} {challenge.distance || "10m"}
                            </span>
                          </div>
                          <div className="flex items-center gap-2">
                            <Award className="w-3.5 h-3.5 text-rose-500 shrink-0" />
                            <span className="truncate font-medium">
                              {language === "en" ? "Target: " : "Mục tiêu: "} {getChallengeTargetLabel(challenge.targetType, challenge.targetDetail, challenge.targetName, language)}
                            </span>
                          </div>
                          <div className="flex items-center gap-2 sm:col-span-2">
                            <Sword className="w-3.5 h-3.5 text-rose-500 shrink-0" />
                            <span className="truncate font-medium">
                              {language === "en" ? "Setup: " : "Thiết lập: "} {challenge.setsCount || 3} hiệp x {challenge.shotsPerSet || 5} viên {challenge.winMechanism === "by_target_shots" ? (language === "en" ? `(Chạm ${challenge.targetTouchShots} viên)` : `(Chạm ${challenge.targetTouchShots} viên)`) : ""}
                            </span>
                          </div>
                          <div className="flex items-center gap-2 sm:col-span-2 border-t border-gray-50 pt-2 mt-1">
                            <Shield className="w-3.5 h-3.5 text-rose-500 shrink-0" />
                            <span className="font-medium truncate">
                              {language === "en" ? "Rules: " : "Quy định: "} {challenge.rules}
                            </span>
                          </div>
                          {challenge.vscWager && challenge.vscWager > 0 ? (
                            <div className="flex items-center gap-2 sm:col-span-2 bg-amber-500/5 dark:bg-amber-950/10 border border-amber-250 dark:border-amber-900/30 rounded-xl p-2.5 mt-1 text-amber-800 dark:text-amber-450 font-black text-[11px] shadow-3xs animate-pulse">
                              <Flame className="w-4 h-4 text-amber-550 shrink-0" />
                              <span>
                                ⚡ THÁCH ĐẤU BẰNG ĐIỂM VSC: {challenge.vscWager} VSC
                              </span>
                            </div>
                          ) : null}
                        </div>
                      </div>

                      {/* Contestants Visualization bar */}
                      <div className="flex items-center justify-between border-t border-gray-50 pt-3.5">
                        <div className="flex flex-col items-start max-w-[45%] text-left">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleProfileOrClubClick(challenge.challengerName, challenge.challengerEmail, challenge.challengerUid);
                            }}
                            className="flex items-center gap-2 text-left hover:text-rose-600 transition-colors cursor-pointer focus:outline-none"
                          >
                            <div className="w-8 h-8 rounded-full overflow-hidden shrink-0 border border-rose-100 bg-gray-50 flex items-center justify-center">
                              {challenge.challengerAvatar ? (
                                <img 
                                  src={challenge.challengerAvatar} 
                                  alt={challenge.challengerName} 
                                  className="w-full h-full object-cover"
                                  referrerPolicy="no-referrer"
                                />
                              ) : (
                                <User className="w-4 h-4 text-gray-400" />
                              )}
                            </div>
                            <span className="text-xs font-bold truncate">
                              {challenge.challengerName}
                            </span>
                          </button>
                          {getPlayerClubName(challenge.challengerName) && (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleClubClick(getPlayerClubName(challenge.challengerName)!);
                              }}
                              className="text-[9px] text-indigo-600 hover:underline font-bold mt-0.5 ml-10 cursor-pointer"
                            >
                              {getPlayerClubName(challenge.challengerName)}
                            </button>
                          )}
                        </div>

                        <span className="text-[10px] italic font-black text-rose-500 shrink-0">VS</span>

                        <div className="flex flex-col items-end max-w-[45%] text-right">
                          {isMatched ? (
                            <>
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleProfileOrClubClick(challenge.opponentName || "Đối thủ", challenge.opponentEmail, challenge.opponentUid);
                                }}
                                className="flex items-center gap-2 text-right justify-end hover:text-rose-600 transition-colors cursor-pointer focus:outline-none"
                              >
                                <span className="text-xs font-bold truncate">
                                  {challenge.opponentName}
                                </span>
                                <div className="w-8 h-8 rounded-full overflow-hidden shrink-0 border border-gray-200 bg-gray-50 flex items-center justify-center order-first sm:order-last">
                                  {challenge.opponentAvatar ? (
                                    <img 
                                      src={challenge.opponentAvatar} 
                                      alt={challenge.opponentName} 
                                      className="w-full h-full object-cover"
                                      referrerPolicy="no-referrer"
                                    />
                                  ) : (
                                    <User className="w-4 h-4 text-gray-400" />
                                  )}
                                </div>
                              </button>
                              {challenge.opponentName && getPlayerClubName(challenge.opponentName) && (
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleClubClick(getPlayerClubName(challenge.opponentName)!);
                                  }}
                                  className="text-[9px] text-indigo-600 hover:underline font-bold mt-0.5 mr-10 cursor-pointer"
                                >
                                  {getPlayerClubName(challenge.opponentName)}
                                </button>
                              )}
                            </>
                          ) : (
                            <span className="text-xs italic text-gray-400">
                              {language === "en" ? "Awaiting..." : "Đang chờ đối..."}
                            </span>
                          )}
                        </div>
                      </div>

                      {/* Host join requests management view */}
                      {isOwner && challenge.status === "open" && challenge.joinRequests && challenge.joinRequests.length > 0 && (
                        <div className="mt-3 bg-rose-50/50 rounded-xl p-3 border border-rose-100/50">
                          <span className="text-[10px] font-bold text-rose-900 uppercase tracking-wide block mb-2 flex items-center gap-1.5">
                            <UserCheck className="w-3.5 h-3.5 text-rose-500" />
                            <span>{language === "en" ? `Join Requests (${challenge.joinRequests.length})` : `Yêu cầu ứng tuyển (${challenge.joinRequests.length})`}</span>
                          </span>
                          <div className="space-y-1.5 max-h-[140px] overflow-y-auto scrollbar-thin">
                            {challenge.joinRequests.map((req, idx) => (
                              <div key={idx} className="flex items-center justify-between gap-2 bg-white p-2 rounded-lg border border-gray-100 shadow-2xs">
                                <div className="flex items-center gap-1.5 truncate">
                                  <div className="w-5 h-5 rounded-full overflow-hidden shrink-0 border border-gray-150">
                                    {req.avatar ? (
                                      <img src={req.avatar} alt={req.name} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                                    ) : (
                                      <User className="w-3 h-3 text-gray-400 m-auto" />
                                    )}
                                  </div>
                                  <span className="text-[11px] font-bold text-gray-800 truncate" title={req.name}>
                                    {req.name}
                                  </span>
                                </div>
                                <div className="flex items-center gap-1 shrink-0">
                                  <button
                                    type="button"
                                    onClick={() => handleApproveJoinRequest(challenge, req)}
                                    className="bg-green-600 hover:bg-green-700 text-white text-[9px] font-bold px-2 py-1 rounded-md transition-all cursor-pointer"
                                  >
                                    {language === "en" ? "Approve" : "Duyệt"}
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleDeclineJoinRequest(challenge, req)}
                                    className="bg-gray-100 hover:bg-gray-200 text-gray-500 text-[9px] font-bold px-1.5 py-1 rounded-md transition-all cursor-pointer"
                                  >
                                    ✕
                                  </button>
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                    </div>

                    {/* Card Footer Button Bar */}
                    <div className="px-5 py-4 bg-gray-50 border-t border-gray-100 flex flex-wrap items-center justify-between gap-3">
                      <div className="flex items-center gap-2">
                        {/* Edit Button */}
                        {((isOwner || isAdmin) && challenge.status !== "completed") && (
                          <button
                            type="button"
                            onClick={() => openEditModal(challenge)}
                            className="text-xs font-bold text-blue-600 hover:text-blue-800 transition-colors cursor-pointer bg-blue-50 hover:bg-blue-100 px-3 py-1.5 rounded-lg border border-blue-200"
                          >
                            {language === "en" ? "Edit ⚙️" : "Sửa Kèo ⚙️"}
                          </button>
                        )}

                        {/* Delete Button */}
                        {(isAdmin || (isOwner && challenge.status !== "completed")) && (
                          <button
                            type="button"
                            onClick={() => openDeleteConfirmation(challenge.id)}
                            className="text-xs font-bold text-rose-600 hover:text-rose-800 transition-colors cursor-pointer bg-rose-50 hover:bg-rose-100 px-3 py-1.5 rounded-lg border border-rose-200"
                          >
                            {language === "en" ? "Delete 🗑️" : "Xóa Kèo 🗑️"}
                          </button>
                        )}
                      </div>

                      <div className="flex items-center gap-2 ml-auto">
                        {!isOwner && !isMatched && (
                          (() => {
                            const alreadyRequested = challenge.joinRequests?.some(r => r.uid === currentUser?.uid);
                            if (alreadyRequested) {
                              return (
                                <div className="flex items-center gap-2">
                                  <button
                                    type="button"
                                    disabled
                                    className="flex items-center gap-1.5 bg-yellow-500/10 text-yellow-600 dark:text-yellow-400 text-xs font-bold px-3 py-2 rounded-xl border border-yellow-500/20"
                                  >
                                    <Clock className="w-3.5 h-3.5 animate-pulse text-yellow-500" />
                                    <span>{language === "en" ? "Awaiting Approval" : "Đang Chờ Duyệt"}</span>
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleCancelJoinRequest(challenge)}
                                    className="flex items-center gap-1 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-750 text-slate-700 dark:text-slate-300 text-xs font-bold px-3 py-2 rounded-xl cursor-pointer transition-colors border border-slate-200 dark:border-slate-700"
                                  >
                                    <span>{language === "en" ? "Cancel Request" : "Hủy nhận kèo"}</span>
                                  </button>
                                </div>
                              );
                            }
                            return (
                              <button
                                type="button"
                                onClick={() => handleAcceptChallenge(challenge)}
                                className="flex items-center gap-1.5 bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold px-4 py-2 rounded-xl cursor-pointer shadow-sm transition-colors"
                              >
                                <Sword className="w-3.5 h-3.5" />
                                <span>{language === "en" ? "Accept Challenge" : "Nhận Kèo PK"}</span>
                              </button>
                            );
                          })()
                        )}

                        {isMatched && (
                          isParticipantOrRef ? (
                            <button
                              type="button"
                              onClick={() => setActiveArenaChallenge(challenge)}
                              className="flex items-center gap-1.5 bg-gray-800 hover:bg-gray-900 text-white text-xs font-bold px-4 py-2 rounded-xl cursor-pointer shadow-sm transition-all justify-center"
                            >
                              <Play className="w-3 h-3 text-rose-500 fill-rose-500" />
                              <span>{language === "en" ? "Enter PK Arena" : "Vào Khán Đài PK 🏟️"}</span>
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setActiveArenaChallenge(challenge)}
                              className="flex items-center gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold px-4 py-2 rounded-xl cursor-pointer shadow-sm transition-all justify-center"
                            >
                              <Eye className="w-3.5 h-3.5" />
                              <span>{language === "en" ? "Watch PK Live" : "Vào Xem PK 👁️"}</span>
                            </button>
                          )
                        )}
                      </div>
                    </div>

                  </motion.div>
                );
              })}
            </AnimatePresence>
          </div>
        )}
      </div>
    </>
  );
}

/** Bảng xếp hạng ELO PK */
export function PkEloLeaderboard(props: Record<string, any>) {
  const { filteredLeaderboard, handleProfileOrClubClick, language, leaderboardSubTab, setLeaderboardSubTab } = props;
  return (
    <>
      <div className="max-w-2xl mx-auto space-y-6">

        {/* Small inner sub-tabs for Leaderboard (Personal vs Club vs VSC) */}
        <div className="flex bg-gray-100/85 dark:bg-slate-850 p-1 rounded-2xl w-fit mx-auto border border-gray-200/50 shadow-3xs flex-wrap justify-center gap-1">
          <button
            type="button"
            onClick={() => setLeaderboardSubTab("personal")}
            className={`px-4 py-2 text-xs font-black rounded-xl transition-all flex items-center gap-1.5 cursor-pointer focus:outline-none ${
              leaderboardSubTab === "personal"
                ? "bg-white dark:bg-slate-900 text-rose-600 shadow-sm border border-gray-100/30"
                : "text-gray-500 hover:text-gray-850 dark:text-gray-400"
            }`}
          >
            <User className="w-4 h-4" />
            <span>{language === "en" ? "Personal Ratings" : "BXH PK CÁ NHÂN"}</span>
          </button>
          <button
            type="button"
            onClick={() => setLeaderboardSubTab("club")}
            className={`px-4 py-2 text-xs font-black rounded-xl transition-all flex items-center gap-1.5 cursor-pointer focus:outline-none ${
              leaderboardSubTab === "club"
                ? "bg-white dark:bg-slate-900 text-rose-600 shadow-sm border border-gray-100/30"
                : "text-gray-500 hover:text-gray-850 dark:text-gray-400"
            }`}
          >
            <Users className="w-4 h-4" />
            <span>{language === "en" ? "Club Ratings" : "BXH PK CÂU LẠC BỘ"}</span>
          </button>
          <button
            type="button"
            onClick={() => setLeaderboardSubTab("vsc")}
            className={`px-4 py-2 text-xs font-black rounded-xl transition-all flex items-center gap-1.5 cursor-pointer focus:outline-none ${
              leaderboardSubTab === "vsc"
                ? "bg-white dark:bg-slate-900 text-rose-600 shadow-sm border border-gray-100/30"
                : "text-gray-500 hover:text-gray-850 dark:text-gray-400"
            }`}
          >
            <Award className="w-4 h-4 text-amber-550" />
            <span>{language === "en" ? "VSC Ratings" : "BXH PK VSC"}</span>
          </button>
        </div>

        {/* 🥇 BẢNG TRÊN: BẢNG VÀNG TOP 3 */}
        {filteredLeaderboard.length > 0 && (
          <div className="bg-gradient-to-r from-amber-500/10 via-amber-600/5 to-amber-500/10 rounded-3xl border-2 border-amber-400/30 p-5 shadow-sm">
            <div className="text-center mb-4">
              <span className="text-[10px] font-black uppercase text-amber-850 bg-amber-100 border border-amber-200 px-4 py-1.5 rounded-full tracking-wider flex items-center justify-center gap-1.5 w-fit mx-auto">
                <Trophy className="w-4 h-4 text-amber-600 animate-bounce" />
                <span>
                  {leaderboardSubTab === "club" 
                    ? (language === "en" ? "TOP 3 GLORY CLUBS" : "BẢNG VÀNG TOP 3 CLB PK") 
                    : leaderboardSubTab === "vsc"
                    ? (language === "en" ? "TOP 3 GLORY VSC" : "BẢNG VÀNG TOP 3 VSC SYSTEM")
                    : (language === "en" ? "TOP 3 GLORY BOARD" : "BẢNG VÀNG TOP 3 CÁ NHÂN")
                  }
                </span>
              </span>
            </div>

            <div className="grid grid-cols-3 gap-3 items-end pt-4">
              {/* Silver (Rank 2) */}
              {filteredLeaderboard[1] ? (
                <button
                  type="button"
                  onClick={() => handleProfileOrClubClick(filteredLeaderboard[1].name, filteredLeaderboard[1].email, filteredLeaderboard[1].athleteId || filteredLeaderboard[1].uid)}
                  className="flex flex-col items-center bg-white/85 dark:bg-slate-900/85 p-3 rounded-2xl border border-gray-100 shadow-3xs cursor-pointer text-center relative hover:scale-102 transition-all w-full min-h-[140px] justify-between"
                >
                  <div className="absolute -top-3.5 left-1/2 -translate-x-1/2">
                    <span className="bg-gray-100 text-gray-800 text-[10px] font-black px-2 py-0.5 rounded-full border border-gray-200">🥈 #2</span>
                  </div>
                  <div className="flex flex-col items-center mt-2">
                    <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-full overflow-hidden border border-gray-200 bg-gray-50 flex items-center justify-center shadow-xs">
                      {filteredLeaderboard[1].avatarUrl ? (
                        <img src={filteredLeaderboard[1].avatarUrl} alt={filteredLeaderboard[1].name} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                      ) : (
                        <User className="w-5 h-5 text-gray-300" />
                      )}
                    </div>
                    <span className="font-bold text-xs text-gray-900 dark:text-white truncate w-full mt-2 block">{filteredLeaderboard[1].name}</span>
                  </div>
                  <div className="flex flex-col items-center mt-1">
                    {leaderboardSubTab === "vsc" ? (
                      <>
                        <span className="font-extrabold text-xs text-amber-600 dark:text-amber-400 block">
                          {filteredLeaderboard[1].totalScore || (filteredLeaderboard[1].elo + (filteredLeaderboard[1].vscPoints || 0))} <span className="text-[9px] font-black uppercase">QH</span>
                        </span>
                        <span className="text-[8px] text-slate-400 font-bold block">
                          ELO {filteredLeaderboard[1].elo} + {filteredLeaderboard[1].vscPoints || 0} VSC
                        </span>
                        {(() => {
                          const badge = getVscTitleAndBadge(filteredLeaderboard[1].vscPoints, filteredLeaderboard[1].elo);
                          return (
                            <span className={`text-[8px] px-1.5 py-0.5 rounded-full font-black mt-1 uppercase ${badge.bgClass} ${badge.colorClass}`}>
                              {badge.title}
                            </span>
                          );
                        })()}
                      </>
                    ) : (
                      <span className="font-extrabold text-xs text-rose-600 block">{filteredLeaderboard[1].elo} ELO</span>
                    )}
                  </div>
                </button>
              ) : (
                <div className="flex flex-col items-center justify-center p-3 text-center border border-dashed border-gray-200 rounded-2xl bg-slate-50/50">
                  <span className="text-[10px] text-gray-400">#2 Chờ...</span>
                </div>
              )}

              {/* Gold (Rank 1) */}
              {filteredLeaderboard[0] ? (
                <button
                  type="button"
                  onClick={() => handleProfileOrClubClick(filteredLeaderboard[0].name, filteredLeaderboard[0].email, filteredLeaderboard[0].athleteId || filteredLeaderboard[0].uid)}
                  className="flex flex-col items-center bg-white dark:bg-slate-900 p-4 rounded-2xl border-2 border-amber-350 shadow-sm cursor-pointer text-center relative hover:scale-102 transition-all -translate-y-2 w-full min-h-[160px] justify-between"
                >
                  <div className="absolute -top-4 left-1/2 -translate-x-1/2">
                    <span className="bg-amber-100 text-amber-800 text-[10px] font-black px-2.5 py-0.5 rounded-full border border-amber-300 flex items-center gap-0.5 shadow-xs">
                      👑 🥇 #1
                    </span>
                  </div>
                  <div className="flex flex-col items-center mt-2">
                    <div className="w-12 h-12 sm:w-16 sm:h-16 rounded-full overflow-hidden border-2 border-amber-300 bg-gray-50 flex items-center justify-center shadow-sm ring-2 ring-amber-100">
                      {filteredLeaderboard[0].avatarUrl ? (
                        <img src={filteredLeaderboard[0].avatarUrl} alt={filteredLeaderboard[0].name} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                      ) : (
                        <User className="w-6 h-6 text-gray-300" />
                      )}
                    </div>
                    <span className="font-black text-sm text-gray-950 dark:text-white truncate w-full mt-2 block">{filteredLeaderboard[0].name}</span>
                  </div>
                  <div className="flex flex-col items-center mt-1">
                    {leaderboardSubTab === "vsc" ? (
                      <>
                        <span className="font-black text-sm text-amber-600 dark:text-amber-400 block">
                          {filteredLeaderboard[0].totalScore || (filteredLeaderboard[0].elo + (filteredLeaderboard[0].vscPoints || 0))} <span className="text-[10px] font-black uppercase">QUÂN HÀM</span>
                        </span>
                        <span className="text-[9px] text-slate-400 font-bold block">
                          ELO {filteredLeaderboard[0].elo} + {filteredLeaderboard[0].vscPoints || 0} VSC
                        </span>
                        {(() => {
                          const badge = getVscTitleAndBadge(filteredLeaderboard[0].vscPoints, filteredLeaderboard[0].elo);
                          return (
                            <span className={`text-[9px] px-2 py-0.5 rounded-full font-black mt-1 uppercase ${badge.bgClass} ${badge.colorClass}`}>
                              {badge.title}
                            </span>
                          );
                        })()}
                      </>
                    ) : (
                      <span className="font-black text-sm text-rose-600 block">{filteredLeaderboard[0].elo} ELO</span>
                    )}
                  </div>
                </button>
              ) : (
                <div className="flex flex-col items-center justify-center p-3 text-center border border-dashed border-gray-200 rounded-2xl bg-slate-50/50 -translate-y-2">
                  <span className="text-[10px] text-gray-400">#1 Chờ...</span>
                </div>
              )}

              {/* Bronze (Rank 3) */}
              {filteredLeaderboard[2] ? (
                <button
                  type="button"
                  onClick={() => handleProfileOrClubClick(filteredLeaderboard[2].name, filteredLeaderboard[2].email, filteredLeaderboard[2].athleteId || filteredLeaderboard[2].uid)}
                  className="flex flex-col items-center bg-white/85 dark:bg-slate-900/85 p-3 rounded-2xl border border-gray-100 shadow-3xs cursor-pointer text-center relative hover:scale-102 transition-all w-full min-h-[140px] justify-between"
                >
                  <div className="absolute -top-3.5 left-1/2 -translate-x-1/2">
                    <span className="bg-orange-50 text-orange-700 text-[10px] font-black px-2 py-0.5 rounded-full border border-orange-200">🥉 #3</span>
                  </div>
                  <div className="flex flex-col items-center mt-2">
                    <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-full overflow-hidden border border-gray-200 bg-gray-50 flex items-center justify-center shadow-xs">
                      {filteredLeaderboard[2].avatarUrl ? (
                        <img src={filteredLeaderboard[2].avatarUrl} alt={filteredLeaderboard[2].name} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                      ) : (
                        <User className="w-5 h-5 text-gray-300" />
                      )}
                    </div>
                    <span className="font-bold text-xs text-gray-900 dark:text-white truncate w-full mt-2 block">{filteredLeaderboard[2].name}</span>
                  </div>
                  <div className="flex flex-col items-center mt-1">
                    {leaderboardSubTab === "vsc" ? (
                      <>
                        <span className="font-extrabold text-xs text-amber-600 dark:text-amber-400 block">
                          {filteredLeaderboard[2].totalScore || (filteredLeaderboard[2].elo + (filteredLeaderboard[2].vscPoints || 0))} <span className="text-[9px] font-black uppercase">QH</span>
                        </span>
                        <span className="text-[8px] text-slate-400 font-bold block">
                          ELO {filteredLeaderboard[2].elo} + {filteredLeaderboard[2].vscPoints || 0} VSC
                        </span>
                        {(() => {
                          const badge = getVscTitleAndBadge(filteredLeaderboard[2].vscPoints, filteredLeaderboard[2].elo);
                          return (
                            <span className={`text-[8px] px-1.5 py-0.5 rounded-full font-black mt-1 uppercase ${badge.bgClass} ${badge.colorClass}`}>
                              {badge.title}
                            </span>
                          );
                        })()}
                      </>
                    ) : (
                      <span className="font-extrabold text-xs text-rose-600 block">{filteredLeaderboard[2].elo} ELO</span>
                    )}
                  </div>
                </button>
              ) : (
                <div className="flex flex-col items-center justify-center p-3 text-center border border-dashed border-gray-200 rounded-2xl bg-slate-50/50">
                  <span className="text-[10px] text-gray-400">#3 Chờ...</span>
                </div>
              )}
            </div>
          </div>
        )}

        {/* 🏆 BẢNG DƯỚI: DANH SÁCH XẾP HẠNG NHƯ HIỆN TẠI */}
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
          <div className="p-5 border-b border-gray-100 bg-rose-50/20 flex items-center justify-between">
            <div>
              <h3 className="text-sm font-bold text-gray-900 uppercase tracking-wide flex items-center gap-2">
                <Trophy className="w-4 h-4 text-amber-500" />
                <span>
                  {leaderboardSubTab === "club"
                    ? (language === "en" ? "Top PK Slingshot Clubs" : "Bảng Xếp Hạng Câu Lạc Bộ PK")
                    : leaderboardSubTab === "vsc"
                    ? (language === "en" ? "Top VSC System Rankings" : "Bảng Xếp Hạng Vận Động Viên VSC")
                    : (language === "en" ? "Top PK Slingshot Gladiators" : "Bảng Xếp Hạng Anh Hùng PK")
                  }
                </span>
              </h3>
              <p className="text-[11px] text-gray-500 mt-0.5">
                {leaderboardSubTab === "vsc"
                  ? (language === "en" ? "Ranked by current VSC points with assigned honorary titles." : "Chức danh danh hiệu & hạng đấu dựa trên điểm tích lũy VSC.")
                  : (language === "en" ? "ELO rating scores recalculate after every officially synchronized match result." : "Điểm ELO tự động cập nhật sau mỗi trận đấu PK hoàn thành.")
                }
              </p>
            </div>
            <Flame className="w-5 h-5 text-rose-500 animate-pulse" />
          </div>

          {filteredLeaderboard.length === 0 ? (
            <div className="p-12 text-center text-gray-500 text-xs">
              {language === "en" ? "No completed PK match data yet for this category." : "Chưa có dữ liệu trận đấu PK nào được hoàn thành ở bảng này."}
            </div>
          ) : (
            <div className="divide-y divide-gray-50">
              {filteredLeaderboard.map((player, idx) => {
                // Medal or Rank badge
                let rankBadge = <span className="font-bold text-gray-500 text-sm">{idx + 1}</span>;
                if (idx === 0) {
                  rankBadge = <span className="bg-amber-100 text-amber-800 text-xs font-bold px-2.5 py-1 rounded-full border border-amber-200">🥇 Gold</span>;
                } else if (idx === 1) {
                  rankBadge = <span className="bg-gray-100 text-gray-800 text-xs font-bold px-2.5 py-1 rounded-full border border-gray-200">🥈 Silver</span>;
                } else if (idx === 2) {
                  rankBadge = <span className="bg-amber-50 text-amber-700 text-xs font-bold px-2.5 py-1 rounded-full border border-amber-150">🥉 Bronze</span>;
                }

                return (
                  <button
                    type="button"
                    key={player.id || player.uid}
                    onClick={() => handleProfileOrClubClick(player.name, player.email, player.athleteId || player.uid)}
                    className="w-full text-left p-4 flex items-center justify-between gap-4 hover:bg-slate-50 transition-colors focus:outline-none cursor-pointer"
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-14 text-center shrink-0">
                        {rankBadge}
                      </div>

                      <div className="w-9 h-9 rounded-full overflow-hidden border border-gray-100 bg-gray-50 flex items-center justify-center shrink-0">
                        {player.avatarUrl ? (
                          <img 
                            src={player.avatarUrl} 
                              alt={player.name} 
                              className="w-full h-full object-cover"
                              referrerPolicy="no-referrer"
                          />
                        ) : (
                          <User className="w-5 h-5 text-gray-300" />
                        )}
                      </div>

                      <div>
                        <div className="font-bold text-gray-900 text-sm flex items-center gap-1.5 flex-wrap">
                          <span>{player.name}</span>
                          {player.isClub && (
                            <span className="bg-rose-50 text-rose-700 text-[9px] font-black uppercase px-1.5 py-0.2 rounded">CLB</span>
                          )}
                          {leaderboardSubTab === "vsc" && (() => {
                            const badge = getVscTitleAndBadge(player.vscPoints, player.elo);
                            return (
                              <span className={`text-[9px] px-1.5 py-0.5 rounded font-black uppercase tracking-wider ${badge.bgClass} ${badge.colorClass}`}>
                                {badge.title}
                              </span>
                            );
                          })()}
                        </div>
                        <div className="text-[10px] text-gray-500 mt-0.5 flex items-center gap-2">
                          <span>Win: <b className="text-green-600">{player.wins}</b></span>
                          <span>Draw: <b>{player.draws}</b></span>
                          <span>Loss: <b className="text-rose-500">{player.losses}</b></span>
                          {player.streak > 0 && (
                            <span className="text-amber-600 font-bold flex items-center gap-0.5">
                              <Flame className="w-3 h-3 shrink-0" />
                              <span>{player.streak} Win Streak</span>
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="text-right">
                      {leaderboardSubTab === "vsc" ? (
                        <>
                          <div className="font-black text-amber-600 dark:text-amber-400 text-base tracking-tight flex items-center justify-end gap-1">
                            <span>{player.totalScore || (player.elo + (player.vscPoints || 0))}</span>
                            <span className="text-[10px] font-bold text-amber-700/70 uppercase">ĐIỂM QH</span>
                          </div>
                          <span className="text-[9px] text-slate-400 font-medium block">ELO {player.elo} + {player.vscPoints || 0} VSC</span>
                        </>
                      ) : (
                        <div className="font-black text-rose-600 text-base tracking-tight flex items-center justify-end gap-1">
                          <span>{player.elo}</span>
                          <span className="text-[10px] font-bold text-gray-400 uppercase">ELO</span>
                        </div>
                      )}
                      <span className="text-[9px] text-gray-400 font-medium">Ranked #{(idx + 1)}</span>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </>
  );
}

/** Lịch sử các trận PK đã xong */
export function PkHistoryList(props: Record<string, any>) {
  const { currentUser, filteredChallenges, formatDate, handleProfileOrClubClick, language, openDeleteConfirmation, openUpdateVideoModal, setSelectedDetailChallenge, systemAthletes, systemClubs } = props;
  return (
    <>
      <div>
        {filteredChallenges.length === 0 ? (
          <div className="bg-white rounded-2xl border border-gray-100 p-12 text-center shadow-sm">
            <Award className="w-12 h-12 text-gray-300 mx-auto mb-4" />
            <h3 className="text-base font-bold text-gray-800">
              {language === "en" ? "No Match Results Found" : "Không tìm thấy kết quả nào"}
            </h3>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {filteredChallenges.map((challenge) => {
              const chScores = challenge.scores?.challengerScores || [];
              const opScores = challenge.scores?.opponentScores || [];
              const winMechanism = challenge.winMechanism || "by_sets";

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

              const isBySets = winMechanism === "by_sets";
              const challengerWin = isBySets ? (chSetsWon > opSetsWon) : (chSum > opSum);
              const opponentWin = isBySets ? (opSetsWon > chSetsWon) : (opSum > chSum);
              const draw = isBySets ? (chSetsWon === opSetsWon) : (chSum === opSum);

              const admins = ["vscvietnamslingshot@gmail.com", "nahnatofficial@gmail.com"];
              const isAdmin = currentUser?.email && admins.includes(currentUser.email.toLowerCase());

              return (
                <div 
                  key={challenge.id}
                  className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden flex flex-col justify-between"
                >
                  {/* Match metadata bar */}
                  <div className="px-5 py-3.5 bg-gray-50/50 border-b border-gray-100 flex items-center justify-between text-[10px] text-gray-400 font-bold uppercase tracking-wider">
                    <div className="flex items-center gap-1.5">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          const url = `${window.location.origin}${window.location.pathname}?tab=pk_lobby&subtab=history&challengeId=${challenge.id}`;
                          navigator.clipboard.writeText(url).then(() => {
                            showToast(language === "en" ? "Match link copied!" : "Đã sao chép liên kết trận đấu!");
                          });
                        }}
                        className="p-0.5 hover:bg-gray-200 dark:hover:bg-gray-800 text-gray-500 rounded transition-all cursor-pointer border border-transparent hover:border-gray-200"
                        title={language === "en" ? "Copy share link" : "Sao chép liên kết chia sẻ"}
                      >
                        <Share2 className="w-2.5 h-2.5" />
                      </button>
                      <span>{formatDate(challenge.dateTime)}</span>
                    </div>
                    <span>
                      {challenge.type === "solo_1v1" ? "1v1 Solo" : "Club Team"}
                      {" • "}
                      {winMechanism === "by_sets" 
                        ? (language === "en" ? "Set-by-Set Format" : "Tính theo Hiệp") 
                        : winMechanism === "by_target_shots"
                        ? (language === "en" ? `Touch ${challenge.targetTouchShots || 15} Shots` : `Chạm ${challenge.targetTouchShots || 15} Viên`)
                        : (language === "en" ? "Total Points Format" : "Cộng tổng điểm")}
                    </span>
                  </div>

                  {/* Scoreboard block */}
                  <div className="p-6">
                    <h4 className="text-sm font-bold text-gray-900 text-center mb-2 line-clamp-1">{challenge.title}</h4>

                    {/* Match Specifications subheader */}
                    <div className="flex flex-wrap items-center justify-center gap-x-2 gap-y-1 text-[10px] text-gray-500 font-extrabold mb-4 bg-slate-100/60 py-1.5 px-3 rounded-xl border border-slate-200/50 max-w-sm mx-auto">
                      <span className="flex items-center gap-0.5">
                        <span className="text-rose-600">🎯</span>
                        <span>{language === "en" ? "Target:" : "Mục tiêu:"}</span>
                        <span className="text-gray-800">
                          {getChallengeTargetLabel(challenge.targetType, challenge.targetDetail, challenge.targetName, language)}
                        </span>
                      </span>
                      <span className="text-gray-300">•</span>
                      <span>
                        {language === "en" ? "Shots/Set:" : "Số viên/Hiệp:"} <span className="text-gray-800">{challenge.shotsPerSet || 5}</span>
                      </span>
                      <span className="text-gray-300">•</span>
                      <span>
                        {language === "en" ? "Sets:" : "Số Hiệp:"} <span className="text-gray-800">{challenge.setsCount || 3}</span>
                      </span>
                    </div>

                    <div className="flex items-center justify-around gap-4 bg-gray-50 p-4 rounded-xl border border-gray-50">

                      {/* Challenger */}
                      <button
                        type="button"
                        onClick={() => handleProfileOrClubClick(challenge.challengerName, challenge.challengerEmail, challenge.challengerUid)}
                        className="flex flex-col items-center text-center w-5/12 focus:outline-none hover:text-rose-600 transition-colors cursor-pointer"
                      >
                        <div className="w-10 h-10 rounded-full overflow-hidden border border-gray-100 bg-gray-50 flex items-center justify-center shadow-sm">
                          {(() => {
                            const resolvedChallengerAvatar = getLatestAvatar(challenge.challengerName, challenge.challengerAvatar || "", systemAthletes, systemClubs);
                            return resolvedChallengerAvatar ? (
                              <img src={resolvedChallengerAvatar} alt={challenge.challengerName} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                            ) : (
                              <User className="w-5 h-5 text-gray-300" />
                            );
                          })()}
                        </div>
                        <span className="text-xs font-bold mt-2 truncate max-w-full">{challenge.challengerName}</span>
                        {challengerWin && (
                          <span className="text-[9px] font-black uppercase text-green-600 bg-green-50 border border-green-100 px-1.5 py-0.2 rounded mt-1">Winner</span>
                        )}
                      </button>

                      {/* Scores Sum */}
                      <div className="text-center shrink-0 flex flex-col items-center">
                        <div className="font-black text-xl text-gray-900 leading-none">
                          {isBySets ? `${chSetsWon} - ${opSetsWon}` : `${chSum} - ${opSum}`}
                        </div>
                        <span className="text-[9px] text-gray-400 font-bold uppercase mt-1">
                          {isBySets 
                            ? (language === "en" ? `Total: ${chSum}-${opSum}` : `Tổng điểm: ${chSum}-${opSum}`) 
                            : (language === "en" ? `Sets: ${chSetsWon}-${opSetsWon}` : `Số hiệp: ${chSetsWon}-${opSetsWon}`)
                          }
                        </span>
                        <span className="text-[9px] text-gray-400 font-bold uppercase mt-1">Final</span>
                      </div>

                      {/* Opponent */}
                      <button
                        type="button"
                        onClick={() => handleProfileOrClubClick(challenge.opponentName || "Đối thủ", challenge.opponentEmail, challenge.opponentUid)}
                        className="flex flex-col items-center text-center w-5/12 focus:outline-none hover:text-rose-600 transition-colors cursor-pointer"
                      >
                        <div className="w-10 h-10 rounded-full overflow-hidden border border-gray-100 bg-gray-50 flex items-center justify-center shadow-sm">
                          {(() => {
                            const resolvedOpponentAvatar = getLatestAvatar(challenge.opponentName || "", challenge.opponentAvatar || "", systemAthletes, systemClubs);
                            return resolvedOpponentAvatar ? (
                              <img src={resolvedOpponentAvatar} alt={challenge.opponentName || "Opponent"} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                            ) : (
                              <User className="w-5 h-5 text-gray-300" />
                            );
                          })()}
                        </div>
                        <span className="text-xs font-bold mt-2 truncate max-w-full">{challenge.opponentName || "Guest"}</span>
                        {opponentWin && (
                          <span className="text-[9px] font-black uppercase text-green-600 bg-green-50 border border-green-100 px-1.5 py-0.2 rounded mt-1">Winner</span>
                        )}
                      </button>

                    </div>
                  </div>

                  {/* Footer Details */}
                  <div className="px-5 py-3.5 bg-gray-50/50 border-t border-gray-100 text-xs text-gray-500 flex items-center justify-between">
                    <div>
                      <span className="font-medium text-gray-600">{language === "en" ? "Location: " : "Địa điểm: "}</span>{challenge.location}
                    </div>
                    <div className="flex items-center gap-2">
                      {(() => {
                        const isChallenger = Boolean(currentUser?.uid && currentUser.uid === challenge.challengerUid);
                        const isOpponent = Boolean(currentUser?.uid && currentUser.uid === challenge.opponentUid);
                        const canUpdate = isChallenger || isOpponent;
                        return canUpdate && (
                          <button
                            type="button"
                            onClick={() => openUpdateVideoModal(challenge)}
                            className="text-xs font-bold text-emerald-700 hover:text-emerald-900 transition-colors cursor-pointer bg-emerald-50 hover:bg-emerald-100 px-2.5 py-1 rounded border border-emerald-200"
                          >
                            {language === "en" ? "Update Video 📹" : "Cập nhật Video 📹"}
                          </button>
                        );
                      })()}
                      <button
                        type="button"
                        onClick={() => setSelectedDetailChallenge(challenge)}
                        className="text-xs font-bold text-indigo-600 hover:text-indigo-800 transition-colors cursor-pointer bg-indigo-50 hover:bg-indigo-100 px-2.5 py-1 rounded border border-indigo-200"
                      >
                        {language === "en" ? "Details 👁️" : "Xem chi tiết 👁️"}
                      </button>
                      {isAdmin && (
                        <button
                          type="button"
                          onClick={() => openDeleteConfirmation(challenge.id)}
                          className="text-xs font-bold text-rose-600 hover:text-rose-800 transition-colors cursor-pointer bg-rose-50 hover:bg-rose-100 px-2.5 py-1 rounded border border-rose-200"
                        >
                          {language === "en" ? "Delete 🗑️" : "Xóa Kèo 🗑️"}
                        </button>
                      )}
                    </div>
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
