import { Activity, AlertCircle, ArrowUpDown, Building, CheckCircle, Clock, Inbox, Info, LogOut, MapPin, Plus, PlusCircle, RefreshCw, Save, Search, Share2, Sliders, SlidersHorizontal, Sparkles, Trash2, Trophy, UserCheck, Users, X } from "lucide-react";
import { VIETNAM_PROVINCES } from "../utils/provinces";
import { showToast } from "../utils/toast";
import { createPortal } from "react-dom";
import { addClubMemberDirectly, getFriendlyErrorMessage } from "../lib/firebaseService";
import { compressImage, getPkPerformanceStats } from "../utils/clubDirectoryStats";

/** Ngăn chi tiết CLB */
export function ClubDetailDrawer(props: Record<string, any>) {
  const { challenges, clubStatsMap, clubs, currentUser, customEditProvince, directAthleteId, drawerTab, editBannerUrl, editDesc, editLogoUrl, editName, editProvince, handleAddDirectMemberSubmit, handleDeleteClub, handleJoinRequest, handleKickMember, handleLeaveClub, handleMemberClick, handleRequestAction, handleTransferLeadership, handleUpdateClubSubmit, handleWithdrawJoinRequest, isAddingDirect, isEditCompressingBanner, isEditCompressingLogo, isTransferring, isUpdating, language, matchedAthletes, myClub, myPendingRequestClub, rankedMembers, rosterSortBy, selectedClub, setCustomEditProvince, setDirectAthleteId, setDrawerTab, setEditBannerUrl, setEditDesc, setEditLogoUrl, setEditName, setEditProvince, setIsAddingDirect, setIsEditCompressingBanner, setIsEditCompressingLogo, setRosterSortBy, setSelectedClub, setShowTransferModal, setTransferTargetUserId, showTransferModal, systemAthletes, transferTargetUserId, userRole } = props;
  return (
    <>{selectedClub && typeof document !== "undefined" && createPortal(
        (() => {
          const club = selectedClub;
          const stats = clubStatsMap[club.id] || { totalShots: 0, totalHits: 0, hitRate: 0, podiums: 0 };
          const isLeader = club.leaderId === currentUser?.uid || userRole === "admin";
          const isMember = club.members?.some(m => m.userId === currentUser?.uid);
          const hasPending = club.pendingRequests?.some(r => r.userId === currentUser?.uid);

          return (
            <div className="fixed inset-0 z-[10005] flex justify-end bg-slate-950/65 backdrop-blur-xs transition-opacity animate-fadeIn text-slate-800 dark:text-slate-100">
              <div 
                className="w-full max-w-2xl bg-white dark:bg-slate-900 h-full shadow-2xl flex flex-col justify-between animate-slideInRight border-l border-slate-200 dark:border-slate-800"
                onClick={(e) => e.stopPropagation()}
              >
                
                {/* Header Title bar at the very top */}
                <div className="px-6 py-4 flex justify-between items-center bg-white dark:bg-slate-900 border-b border-slate-100 dark:border-slate-800 shrink-0">
                  <h3 className="text-xs font-black uppercase tracking-widest text-slate-500 dark:text-slate-400">
                    VSC OFFICIAL CLUB HUB
                  </h3>
                  <button
                    onClick={() => setSelectedClub(null)}
                    className="p-1.5 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-full transition-colors cursor-pointer text-slate-500 dark:text-slate-400"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                {/* Banner & Brand Area */}
                <div className="relative bg-white dark:bg-slate-900 shrink-0">
                  {/* Banner Image Container */}
                  <div className="px-6 pt-3">
                    <div className="relative h-32 sm:h-44 w-full rounded-2xl overflow-hidden bg-slate-100 dark:bg-slate-800 border border-slate-200/60 dark:border-slate-750/50 shadow-sm">
                      <img
                        src={club.bannerUrl || "https://images.unsplash.com/photo-1579546929518-9e396f3cc809?w=1200&q=80"}
                        alt={`${club.name} Banner Background`}
                        className="w-full h-full object-cover"
                        onError={(e) => {
                          (e.target as HTMLImageElement).src = "https://images.unsplash.com/photo-1579546929518-9e396f3cc809?w=1200&q=80";
                        }}
                      />
                      {/* Dark overlay just to make banner look cinematic */}
                      <div className="absolute inset-0 bg-slate-950/15"></div>
                    </div>
                  </div>

                  {/* Info details space on the right of the overlapping logo */}
                  <div className="relative px-6 pt-4 pb-3 flex gap-4 items-start">
                    {/* Placeholder spacer so that text doesn't overlap the logo which floats from below */}
                    <div className="w-20 sm:w-24 shrink-0"></div>
                    
                    <div className="flex-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                        <h2 className="text-base sm:text-lg font-black text-slate-900 dark:text-white uppercase tracking-wider">
                          {club.name}
                        </h2>
                        <span className="px-2 py-0.5 rounded bg-yellow-400 text-slate-950 text-[9px] font-black uppercase tracking-wider">
                          {club.province}
                        </span>
                      </div>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 font-semibold flex items-center gap-1">
                        Leader: <span className="text-slate-800 dark:text-slate-200 font-extrabold">{club.leaderId ? club.leaderName : (language === "en" ? "None" : "Chưa có")}</span>
                      </p>
                    </div>
                  </div>

                  {/* Dark navigation bar at the bottom with overlapping circular logo */}
                  <div className="relative bg-[#0b0c10] text-white h-16 flex items-center shadow-md">
                    {/* Overlapping circular logo */}
                    <div className="absolute left-6 -top-12 sm:-top-14 z-20">
                      <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-full border-1 border-[#E6E6E6] bg-[#FFFFFF] overflow-hidden shadow-lg">
                        <img
                          src={club.logoUrl || "https://images.unsplash.com/photo-1579546929518-9e396f3cc809?w=150"}
                          alt={club.name}
                          className="w-full h-full object-cover rounded-full"
                          onError={(e) => {
                            (e.target as HTMLImageElement).src = "https://images.unsplash.com/photo-1579546929518-9e396f3cc809?w=150";
                          }}
                        />
                      </div>
                    </div>

                    {/* Navigation Items (HIỆU SUẤT, THÀNH VIÊN & RANK, BẢNG QUẢN TRỊ) */}
                    <div className="flex w-full h-full pl-[112px] sm:pl-[128px] pr-2 items-stretch bg-[#001751]">
                      {/* Tab 1: Hiệu suất */}
                      <button
                        onClick={() => setDrawerTab("overview")}
                        className="relative flex-1 flex flex-col items-center justify-center gap-1 text-center transition-all cursor-pointer group"
                      >
                        <span className={`flex items-center justify-center gap-1 text-[10px] sm:text-xs font-black uppercase tracking-wider transition-colors ${
                          drawerTab === "overview" ? "text-yellow-400 font-black" : "text-slate-400 group-hover:text-white"
                        }`}>
                          <Activity className="w-3.5 h-3.5 shrink-0" />
                          <span>{language === "en" ? "Performance" : "HIỆU SUẤT"}</span>
                        </span>
                        {drawerTab === "overview" && (
                          <div className="absolute bottom-0 left-0 right-0 h-[3px] bg-yellow-400 rounded-t-full"></div>
                        )}
                      </button>

                      {/* Tab 2: Thành viên & Rank */}
                      <button
                        onClick={() => setDrawerTab("roster")}
                        className="relative flex-1 flex flex-col items-center justify-center gap-1 text-center transition-all cursor-pointer group"
                      >
                        <span className={`flex items-center justify-center gap-1 text-[10px] sm:text-xs font-black uppercase tracking-wider transition-colors ${
                          drawerTab === "roster" ? "text-yellow-400 font-black" : "text-slate-400 group-hover:text-white"
                        }`}>
                          <Users className="w-3.5 h-3.5 shrink-0" />
                          <span>{language === "en" ? "Roster" : "THÀNH VIÊN & RANK"}</span>
                        </span>
                        {drawerTab === "roster" && (
                          <div className="absolute bottom-0 left-0 right-0 h-[3px] bg-yellow-400 rounded-t-full"></div>
                        )}
                      </button>

                      {/* Tab 3: Bảng quản trị */}
                      {isLeader && (
                        <button
                          onClick={() => setDrawerTab("admin")}
                          className="relative flex-1 flex flex-col items-center justify-center gap-1 text-center transition-all cursor-pointer group"
                        >
                          <span className={`flex items-center justify-center gap-1 text-[10px] sm:text-xs font-black uppercase tracking-wider transition-colors ${
                            drawerTab === "admin" ? "text-yellow-400 font-black" : "text-slate-400 group-hover:text-white"
                          }`}>
                            <SlidersHorizontal className="w-3.5 h-3.5 shrink-0" />
                            <span>{language === "en" ? "Control" : "BẢNG QUẢN TRỊ"}</span>
                          </span>
                          {drawerTab === "admin" && (
                            <div className="absolute bottom-0 left-0 right-0 h-[3px] bg-yellow-400 rounded-t-full"></div>
                          )}
                        </button>
                      )}
                    </div>
                  </div>
                </div>

                {/* Drawer Body Panel */}
                <div className="flex-1 overflow-y-auto p-6 bg-slate-50 dark:bg-slate-950/40">

                  {/* OVERVIEW SUBTAB */}
                  {drawerTab === "overview" && (
                    <div className="flex flex-col gap-6">
                      
                      {/* Description Card */}
                      {club.description && (
                        <div className="bg-white dark:bg-slate-900 border border-slate-200/60 dark:border-slate-800/80 p-4 rounded-xl shadow-xs">
                          <h4 className="text-[10px] uppercase font-black text-slate-400 tracking-wider mb-2 flex items-center gap-1">
                            <Info className="w-3.5 h-3.5 text-slate-400" />
                            {language === "en" ? "Club Motto" : "Giới Thiệu Tôn Chỉ"}
                          </h4>
                          <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed italic">
                            "{club.description}"
                          </p>
                        </div>
                      )}

                      {/* Performance Indicators */}
                      <div>
                        <h4 className="text-[10px] uppercase font-black text-slate-400 tracking-wider mb-3">
                          {language === "en" ? "System-Wide Performance Metrics" : "Chỉ Số Hiệu Suất Hệ Thống (Mới Nhất)"}
                        </h4>
                        <div className="grid grid-cols-2 gap-4">
                          <div className="bg-white dark:bg-slate-900 border border-slate-200/60 dark:border-slate-800/80 p-4 rounded-xl shadow-xs flex flex-col gap-1">
                            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                              {language === "en" ? "Combined Shots" : "Tổng Loạt Bắn"}
                            </span>
                            <div className="flex items-center gap-2 mt-1">
                              <Activity className="w-4 h-4 text-indigo-500" />
                              <span className="text-lg font-black text-slate-800 dark:text-white">
                                {stats.totalShots}
                              </span>
                            </div>
                          </div>

                          <div className="bg-white dark:bg-slate-900 border border-slate-200/60 dark:border-slate-800/80 p-4 rounded-xl shadow-xs flex flex-col gap-1">
                            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                              {language === "en" ? "Combined Hits" : "Tổng Số Hit Đánh Trúng"}
                            </span>
                            <div className="flex items-center gap-2 mt-1">
                              <CheckCircle className="w-4 h-4 text-emerald-500" />
                              <span className="text-lg font-black text-slate-800 dark:text-white">
                                {stats.totalHits}
                              </span>
                            </div>
                          </div>

                          <div className="bg-white dark:bg-slate-900 border border-slate-200/60 dark:border-slate-800/80 p-4 rounded-xl shadow-xs flex flex-col gap-1">
                            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                              {language === "en" ? "Overall Precision Rate" : "Tỷ Lệ Bắn Trúng TB"}
                            </span>
                            <div className="flex items-center gap-2 mt-1">
                              <Sliders className="w-4 h-4 text-amber-500" />
                              <span className="text-lg font-black text-slate-800 dark:text-white">
                                {stats.hitRate.toFixed(1)}%
                              </span>
                            </div>
                          </div>

                          <div className="bg-white dark:bg-slate-900 border border-slate-200/60 dark:border-slate-800/80 p-4 rounded-xl shadow-xs flex flex-col gap-1">
                            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                              {language === "en" ? "Championship Podiums" : "Số Lần Đạt Bục (Top 3)"}
                            </span>
                            <div className="flex items-center gap-2 mt-1">
                              <Trophy className="w-4 h-4 text-yellow-500" />
                              <span className="text-lg font-black text-slate-800 dark:text-white">
                                {stats.podiums}
                              </span>
                            </div>
                          </div>
                        </div>
                      </div>

                      {/* PK Matchmaking Performance Indicators */}
                      {(() => {
                        const pkStats = getPkPerformanceStats(club, challenges, clubs);
                        return (
                          <div>
                            <h4 className="text-[10px] uppercase font-black text-rose-500 tracking-wider mb-3 flex items-center gap-1.5">
                              <Sparkles className="w-4 h-4 text-rose-500 animate-pulse" />
                              <span>{language === "en" ? "PK Slingshot Arena Performance" : "Chỉ Số Hiệu Suất Đấu Trường PK"}</span>
                            </h4>
                            <div className="grid grid-cols-2 gap-4">
                              {/* Club Team-vs-Team PK Stats */}
                              <div className="bg-gradient-to-br from-rose-50/50 to-rose-100/10 dark:from-slate-900 dark:to-slate-950 border border-rose-250/30 dark:border-slate-800 p-4 rounded-xl shadow-xs flex flex-col gap-1.5">
                                <span className="text-[9px] font-black text-rose-600 uppercase tracking-wider block">
                                  {language === "en" ? "Club Rating & Record" : "HIỆU SUẤT ĐỐI KHÁNG CLB"}
                                </span>
                                <div className="text-xl font-black text-slate-800 dark:text-white flex items-baseline gap-1">
                                  <span>{pkStats.clubElo}</span>
                                  <span className="text-[10px] text-rose-500 font-extrabold uppercase">ELO</span>
                                </div>
                                <div className="text-[10px] text-slate-500 space-y-0.5 font-medium mt-1">
                                  <p>Thắng: <b className="text-emerald-600 dark:text-emerald-400">{pkStats.clubWins}</b> | Hòa: <b>{pkStats.clubDraws}</b> | Thua: <b className="text-rose-500">{pkStats.clubLosses}</b></p>
                                  <p>Số trận đấu: <b>{pkStats.clubTotalMatches}</b> (Tỉ lệ thắng: <b>{pkStats.clubWinRate}%</b>)</p>
                                </div>
                              </div>

                              {/* Member Individual PK Stats */}
                              <div className="bg-gradient-to-br from-amber-50/50 to-amber-100/10 dark:from-slate-900 dark:to-slate-950 border border-amber-250/30 dark:border-slate-800 p-4 rounded-xl shadow-xs flex flex-col gap-1.5">
                                <span className="text-[9px] font-black text-amber-600 uppercase tracking-wider block">
                                  {language === "en" ? "Average Member Rating" : "HIỆU SUẤT TỔNG CÁC CÁ NHÂN"}
                                </span>
                                <div className="text-xl font-black text-slate-800 dark:text-white flex items-baseline gap-1">
                                  <span>{pkStats.avgMemberElo}</span>
                                  <span className="text-[10px] text-amber-600 font-extrabold uppercase">ELO TB</span>
                                </div>
                                <div className="text-[10px] text-slate-500 space-y-0.5 font-medium mt-1">
                                  <p>Tổng trận thắng: <b className="text-emerald-600 dark:text-emerald-400">{pkStats.totalMemberWins}</b> | Thua: <b className="text-rose-500">{pkStats.totalMemberLosses}</b></p>
                                  <p>Số VĐV có ELO: <b>{pkStats.memberCountWithElo}</b> / <b>{club.members?.length || 0}</b></p>
                                </div>
                              </div>
                            </div>
                          </div>
                        );
                      })()}

                      {/* Active Roster Preview */}
                      <div className="bg-white dark:bg-slate-900 border border-slate-200/60 dark:border-slate-800/80 rounded-xl p-4 shadow-xs">
                        <div className="flex justify-between items-center mb-3">
                          <h4 className="text-[10px] uppercase font-black text-slate-400 tracking-wider">
                            {language === "en" ? "Roster Overview" : "Sơ Lược Đội Hình"}
                          </h4>
                          <span className="text-[10px] bg-slate-50 dark:bg-slate-950 px-2.5 py-0.5 rounded-full text-indigo-600 font-bold">
                            {club.members?.length || 0} {language === "en" ? "Competitors" : "Vận động viên"}
                          </span>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                          {club.members?.map(m => {
                            const profile = systemAthletes.find(a => 
                              (m.athleteId && a.id?.toLowerCase().trim() === m.athleteId?.toLowerCase().trim()) ||
                              (m.email && a.email?.toLowerCase().trim() === m.email?.toLowerCase().trim())
                            );
                            const avatarUrl = profile?.avatarUrl || "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150";
                            const athleteId = profile?.id || m.athleteId || "TMP-ID";
                            
                            return (
                              <div
                                key={m.userId}
                                onClick={() => handleMemberClick(m)}
                                className="flex items-center gap-3 p-2 bg-slate-50 dark:bg-slate-950 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-150/40 dark:border-slate-850 rounded-xl cursor-pointer transition-all"
                              >
                                <img
                                  src={avatarUrl}
                                  alt={m.name}
                                  className="w-10 h-10 rounded-full object-cover border border-slate-200 dark:border-slate-800 shrink-0"
                                  onError={(e) => {
                                    (e.target as HTMLImageElement).src = "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150";
                                  }}
                                  referrerPolicy="no-referrer"
                                />
                                <div className="min-w-0 flex-1">
                                  <div className="flex items-center gap-1.5">
                                    <span className="text-xs font-bold text-slate-800 dark:text-slate-100 truncate block">
                                      {m.name}
                                    </span>
                                    {m.role === "leader" && (
                                      <span className="text-[8px] bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-400 px-1 py-0.5 rounded font-extrabold shrink-0">
                                        LDR
                                      </span>
                                    )}
                                  </div>
                                  <span className="text-[10px] text-indigo-500 font-extrabold block">
                                    {athleteId}
                                  </span>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    </div>
                  )}

                  {/* ROSTER SUBTAB WITH RANK SORTING */}
                  {drawerTab === "roster" && (
                    <div className="flex flex-col gap-4">
                      
                      {/* Sort Controls */}
                      <div className="flex justify-between items-center bg-white dark:bg-slate-900 border border-slate-200/60 dark:border-slate-800/80 p-3.5 rounded-xl shadow-xs">
                        <span className="text-[10px] uppercase font-black text-slate-400 tracking-wider flex items-center gap-1">
                          <ArrowUpDown className="w-3.5 h-3.5 text-indigo-500" />
                          {language === "en" ? "Rank Members By:" : "Sắp xếp Rank thành viên:"}
                        </span>
                        
                        <select
                          value={rosterSortBy}
                          onChange={(e) => setRosterSortBy(e.target.value as any)}
                          className="px-3 py-1.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg text-[11px] font-bold text-slate-700 dark:text-slate-300"
                        >
                          <option value="role">{language === "en" ? "Position / Alphabet" : "Chức Vụ & Bảng Chữ Cái"}</option>
                          <option value="shots">{language === "en" ? "Most Shots Played" : "VĐV Bắn Nhiều Nhất"}</option>
                          <option value="hits">{language === "en" ? "Most Hits Landed" : "Xạ Thủ Trúng Nhiều Nhất"}</option>
                          <option value="accuracy">{language === "en" ? "Highest Accuracy %" : "Độ Chính Xác Cao Nhất %"}</option>
                        </select>
                      </div>

                      {/* Roster Cards List */}
                      <div className="flex flex-col gap-2">
                        {rankedMembers.map((member, index) => {
                          const profile = systemAthletes.find(a => 
                            (member.athleteId && a.id?.toLowerCase().trim() === member.athleteId?.toLowerCase().trim()) ||
                            (member.email && a.email?.toLowerCase().trim() === member.email?.toLowerCase().trim())
                          );
                          const avatarUrl = profile?.avatarUrl || "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150";
                          const athleteId = profile?.id || member.athleteId || "TMP-ID";

                          return (
                            <div
                              key={member.userId}
                              onClick={() => handleMemberClick(member)}
                              className="bg-white dark:bg-slate-900 border border-slate-200/40 dark:border-slate-850 p-4 rounded-xl flex items-center justify-between gap-4 shadow-3xs hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-all cursor-pointer"
                            >
                              <div className="flex items-center gap-3">
                                {/* Rank position numbers if sorted by statistics */}
                                {rosterSortBy !== "role" && (
                                  <div className="w-6 h-6 rounded-lg bg-indigo-50 dark:bg-indigo-950 flex items-center justify-center font-black text-xs text-indigo-600 dark:text-indigo-400 shrink-0">
                                    #{index + 1}
                                  </div>
                                )}

                                <img
                                  src={avatarUrl}
                                  alt={member.name}
                                  className="w-10 h-10 rounded-full object-cover border border-slate-200 dark:border-slate-800 shrink-0"
                                  onError={(e) => {
                                    (e.target as HTMLImageElement).src = "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150";
                                  }}
                                  referrerPolicy="no-referrer"
                                />
                                <div>
                                  <div className="flex items-center gap-1.5">
                                    <span className="text-xs font-bold text-slate-800 dark:text-white">
                                      {member.name}
                                    </span>
                                    {member.role === "leader" && (
                                      <span className="inline-flex items-center gap-0.5 px-2 py-0.2 rounded-full text-[8px] font-bold bg-amber-50 dark:bg-amber-950/40 text-amber-600 dark:text-amber-400 border border-amber-100 dark:border-amber-950">
                                        {language === "en" ? "Leader" : "Trưởng CLB"}
                                      </span>
                                    )}
                                  </div>
                                  <div className="flex flex-wrap items-center gap-x-2 text-[10px] text-slate-400 mt-0.5">
                                    <span>{member.email}</span>
                                    {athleteId && (
                                      <>
                                        <span className="text-slate-200 dark:text-slate-800">•</span>
                                        <span className="font-extrabold text-indigo-500">{athleteId}</span>
                                      </>
                                    )}
                                  </div>
                                </div>
                              </div>

                              {/* Contribution Statistics Badge */}
                              <div className="text-right flex flex-col gap-0.5 shrink-0">
                                {member.shots > 0 ? (
                                  <>
                                    <span className="text-xs font-black text-slate-700 dark:text-slate-200">
                                      {member.hits}/{member.shots} Hits
                                    </span>
                                    <span className="text-[10px] text-emerald-500 font-extrabold">
                                      {member.accuracy.toFixed(1)}% Acc
                                    </span>
                                  </>
                                ) : (
                                  <span className="text-[10px] text-slate-400 italic">
                                    Chưa ra sân
                                  </span>
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* ADMINISTRATIVE SUBTAB (CONTROL PANEL FOR CLUB LEADER) */}
                  {drawerTab === "admin" && isLeader && (
                    <div className="flex flex-col gap-6">
                      
                      {/* Edit Profile Form */}
                      <form
                        onSubmit={handleUpdateClubSubmit}
                        className="bg-white dark:bg-slate-900 border border-slate-200/60 dark:border-slate-800/80 rounded-xl p-5 shadow-xs flex flex-col gap-4"
                      >
                        <h4 className="text-[10px] uppercase font-black text-slate-400 tracking-wider border-b border-slate-100 dark:border-slate-850 pb-2 flex items-center gap-1.5">
                          <Sliders className="w-3.5 h-3.5 text-indigo-500" />
                          {language === "en" ? "Edit Club Branding" : "Cấu Hình Thương Hiệu CLB"}
                        </h4>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                          <div>
                            <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">
                              {language === "en" ? "Club Name *" : "Tên Câu Lạc Bộ *"}
                            </label>
                            <input
                              type="text"
                              required
                              value={editName}
                              onChange={(e) => setEditName(e.target.value)}
                              className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-850 rounded-xl text-xs text-slate-800 dark:text-white font-bold"
                            />
                          </div>

                          <div>
                            <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">
                              {language === "en" ? "Province *" : "Tỉnh Thành *"}
                            </label>
                            <select
                              required
                              value={editProvince}
                              onChange={(e) => setEditProvince(e.target.value)}
                              className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-850 rounded-xl text-xs text-slate-800 dark:text-white font-bold"
                            >
                              <option value="">-- Chọn Tỉnh Thành --</option>
                              {VIETNAM_PROVINCES.map(p => (
                                <option key={p} value={p}>{p}</option>
                              ))}
                              <option value="Khác">{language === "en" ? "Other (Self-input)" : "Khác (Tự nhập)"}</option>
                            </select>

                            {editProvince === "Khác" && (
                              <div className="mt-2 animate-fadeIn">
                                <label className="block text-[9px] font-bold text-slate-400 uppercase mb-1">
                                  {language === "en" ? "Enter Custom Province *" : "Nhập Tỉnh Thành Khác *"}
                                </label>
                                <input
                                  type="text"
                                  required
                                  placeholder={language === "en" ? "e.g., California, USA,..." : "vd: USA, Hàn Quốc,..."}
                                  value={customEditProvince}
                                  onChange={(e) => setCustomEditProvince(e.target.value)}
                                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-850 rounded-xl text-xs text-slate-800 dark:text-white font-bold focus:outline-hidden"
                                />
                              </div>
                            )}
                          </div>
                        </div>

                        <div>
                          <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1 flex justify-between items-center">
                            <span>{language === "en" ? "Logo Image" : "Ảnh Đại Diện (Logo)"}</span>
                            {isEditCompressingLogo && (
                              <span className="text-[10px] text-indigo-500 flex items-center gap-1 animate-pulse font-normal lowercase">
                                <RefreshCw className="w-3 h-3 animate-spin" />
                                {language === "en" ? "compressing..." : "đang nén..."}
                              </span>
                            )}
                          </label>
                          <div className="flex items-center gap-3 bg-slate-50 dark:bg-slate-950 p-3 rounded-xl border border-slate-200 dark:border-slate-850">
                            <div className="w-12 h-12 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex items-center justify-center overflow-hidden shrink-0">
                              {editLogoUrl ? (
                                <img src={editLogoUrl} alt="Logo" className="w-full h-full object-cover" />
                              ) : (
                                <Building className="w-6 h-6 text-slate-400" />
                              )}
                            </div>
                            <div className="flex-1">
                              <input
                                type="file"
                                accept="image/*"
                                id="edit-logo-file-input"
                                className="hidden"
                                onChange={(e) => {
                                  const file = e.target.files?.[0];
                                  if (!file) return;
                                  setIsEditCompressingLogo(true);
                                  const reader = new FileReader();
                                  reader.onload = async (event) => {
                                    try {
                                      const compressed = await compressImage(event.target?.result as string, 180, 180);
                                      setEditLogoUrl(compressed);
                                    } catch (err) {
                                      console.error(err);
                                    } finally {
                                      setIsEditCompressingLogo(false);
                                    }
                                  };
                                  reader.readAsDataURL(file);
                                }}
                              />
                              <label
                                htmlFor="edit-logo-file-input"
                                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 bg-white hover:bg-slate-100 dark:bg-slate-900 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-bold rounded-lg cursor-pointer border border-slate-200 dark:border-slate-700 transition-colors"
                              >
                                <Plus className="w-3.5 h-3.5" />
                                {language === "en" ? "Upload Logo" : "Tải Logo Mới"}
                              </label>
                              <input
                                type="url"
                                placeholder="Logo URL (HTTPS)"
                                value={editLogoUrl}
                                onChange={(e) => setEditLogoUrl(e.target.value)}
                                className="w-full mt-2 px-3 py-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg text-xs text-slate-800 dark:text-white focus:outline-hidden"
                              />
                            </div>
                          </div>
                        </div>

                        <div>
                          <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1 flex justify-between items-center">
                            <span>{language === "en" ? "Banner Image" : "Ảnh Bìa / Banner CLB"}</span>
                            {isEditCompressingBanner && (
                              <span className="text-[10px] text-indigo-500 flex items-center gap-1 animate-pulse font-normal lowercase">
                                <RefreshCw className="w-3 h-3 animate-spin" />
                                {language === "en" ? "compressing..." : "đang nén..."}
                              </span>
                            )}
                          </label>
                          <div className="flex flex-col gap-2 bg-slate-50 dark:bg-slate-950 p-3 rounded-xl border border-slate-200 dark:border-slate-850">
                            {editBannerUrl && (
                              <div className="w-full h-20 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 overflow-hidden relative">
                                <img src={editBannerUrl} alt="Banner Preview" className="w-full h-full object-cover" />
                                <button
                                  type="button"
                                  onClick={() => setEditBannerUrl("")}
                                  className="absolute top-1.5 right-1.5 p-1 bg-slate-900/60 hover:bg-slate-900 text-white rounded-full transition-colors cursor-pointer"
                                >
                                  <X className="w-3 h-3" />
                                </button>
                              </div>
                            )}
                            <div className="flex items-center gap-3">
                              <input
                                type="file"
                                accept="image/*"
                                id="edit-banner-file-input"
                                className="hidden"
                                onChange={(e) => {
                                  const file = e.target.files?.[0];
                                  if (!file) return;
                                  setIsEditCompressingBanner(true);
                                  const reader = new FileReader();
                                  reader.onload = async (event) => {
                                    try {
                                      const compressed = await compressImage(event.target?.result as string, 800, 300);
                                      setEditBannerUrl(compressed);
                                    } catch (err) {
                                      console.error(err);
                                    } finally {
                                      setIsEditCompressingBanner(false);
                                    }
                                  };
                                  reader.readAsDataURL(file);
                                }}
                              />
                              <label
                                htmlFor="edit-banner-file-input"
                                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 bg-white hover:bg-slate-100 dark:bg-slate-900 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-bold rounded-lg cursor-pointer border border-slate-200 dark:border-slate-700 transition-colors"
                              >
                                <Plus className="w-3.5 h-3.5" />
                                {language === "en" ? "Upload Banner" : "Tải Ảnh Bìa Mới"}
                              </label>
                              <input
                                type="url"
                                placeholder="Banner URL (HTTPS)"
                                value={editBannerUrl}
                                onChange={(e) => setEditBannerUrl(e.target.value)}
                                className="flex-1 px-3 py-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg text-xs text-slate-800 dark:text-white focus:outline-hidden"
                              />
                            </div>
                          </div>
                        </div>

                        <div>
                          <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">
                            {language === "en" ? "Motto / Description" : "Khẩu Hiệu / Tôn Chỉ Hoạt Động"}
                          </label>
                          <textarea
                            rows={2}
                            value={editDesc}
                            onChange={(e) => setEditDesc(e.target.value)}
                            className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-850 rounded-xl text-xs text-slate-800 dark:text-white resize-none"
                          />
                        </div>

                        <div className="flex justify-between items-center border-t border-slate-100 dark:border-slate-850 pt-3">
                          <button
                            type="button"
                            onClick={handleDeleteClub}
                            className="px-4 py-2 bg-red-600 hover:bg-red-500 text-white rounded-lg text-xs font-bold cursor-pointer flex items-center gap-1.5 shadow-xs transition-colors"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            {language === "en" ? "Delete Club" : "Giải Tán CLB"}
                          </button>

                          <button
                            type="submit"
                            disabled={isUpdating || isEditCompressingLogo || isEditCompressingBanner}
                            className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg text-xs font-bold cursor-pointer disabled:opacity-50 flex items-center gap-1 shadow-xs transition-colors"
                          >
                            <Save className="w-3.5 h-3.5" />
                            {isUpdating ? (language === "en" ? "Saving..." : "Đang lưu...") : (language === "en" ? "Save Changes" : "Lưu Cập Nhật")}
                          </button>
                        </div>
                      </form>

                       {/* Recruting Direct Athlete Link Form */}
                      <div className="bg-white dark:bg-slate-900 border border-slate-200/60 dark:border-slate-800/80 rounded-xl p-5 shadow-xs flex flex-col gap-3">
                        <h4 className="text-[10px] uppercase font-black text-slate-400 tracking-wider flex items-center justify-between">
                          <span>{language === "en" ? "Recruit Direct Member" : "Thêm VĐV Trực Tiếp"}</span>
                        </h4>
                        <p className="text-[11px] text-slate-400 leading-relaxed">
                          {language === "en"
                            ? "Input or search for an existing official VSC Athlete's Name, Email, or Athlete ID (VSC-xxxx) to register and link them directly to your roster."
                            : "Nhập thông tin hoặc tìm kiếm theo Tên, Email, hay Mã số định danh VSC-xxxx của vận động viên hệ thống để đưa thẳng họ vào cơ cấu CLB."}
                        </p>

                        <form onSubmit={handleAddDirectMemberSubmit} className="flex gap-2">
                          <input
                            type="text"
                            value={directAthleteId}
                            onChange={(e) => setDirectAthleteId(e.target.value)}
                            placeholder={language === "en" ? "Search ID, Name or Email..." : "Tìm ID, Tên hoặc Email..."}
                            className="flex-1 px-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-850 rounded-xl text-xs text-slate-800 dark:text-white font-bold"
                          />
                          <button
                            type="submit"
                            disabled={isAddingDirect || !directAthleteId.trim()}
                            className="px-4 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-black cursor-pointer transition-all flex items-center justify-center gap-1 disabled:opacity-50"
                          >
                            {isAddingDirect ? (
                              <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                            ) : (
                              <PlusCircle className="w-3.5 h-3.5" />
                            )}
                            {language === "en" ? "Add" : "Thêm Thẳng"}
                          </button>
                        </form>

                        {/* Real-time search suggestions panel */}
                        {matchedAthletes.length > 0 && (
                          <div className="mt-1 border border-slate-100 dark:border-slate-850 rounded-xl overflow-hidden divide-y divide-slate-100 dark:divide-slate-850 max-h-60 overflow-y-auto">
                            <div className="bg-slate-50 dark:bg-slate-950 px-3 py-1.5 text-[9px] uppercase font-black text-slate-400 tracking-wider sticky top-0">
                              {language === "en" ? "Matching Suggestions" : "Gợi ý vận động viên phù hợp"}
                            </div>
                            {matchedAthletes.map(athlete => {
                              const isAlreadyInClub = selectedClub?.members?.some(
                                m => m.athleteId === athlete.id || (athlete.email && m.email === athlete.email)
                              );

                              return (
                                <div key={athlete.id} className="p-3 flex items-center justify-between gap-3 text-xs hover:bg-slate-50/50 dark:hover:bg-slate-900/50 transition-colors">
                                  <div className="flex flex-col gap-0.5 min-w-0">
                                    <span className="font-bold text-slate-800 dark:text-slate-200 truncate flex items-center gap-1.5">
                                      {athlete.name}
                                      <span className="px-1.5 py-0.5 bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 text-[9px] rounded-md font-mono uppercase font-black">
                                        {athlete.id.startsWith("VSC-") ? athlete.id : `VSC-${athlete.id}`}
                                      </span>
                                    </span>
                                    <span className="text-[10px] text-slate-400 truncate">
                                      Email: {athlete.email || (language === "en" ? "Not set" : "Chưa có")} | CLB: {athlete.team || "Tự do"}
                                    </span>
                                  </div>
                                  <div className="shrink-0">
                                    {isAlreadyInClub ? (
                                      <span className="px-2 py-1 bg-emerald-50 dark:bg-emerald-950/20 text-emerald-600 dark:text-emerald-400 text-[10px] font-bold rounded-lg">
                                        {language === "en" ? "In Club" : "Đã trong CLB"}
                                      </span>
                                    ) : (
                                      <button
                                        type="button"
                                        onClick={async () => {
                                          setIsAddingDirect(true);
                                          try {
                                            await addClubMemberDirectly(selectedClub.id, athlete.id, systemAthletes);
                                            setDirectAthleteId("");
                                            alert(language === "en" ? `Added ${athlete.name} successfully!` : `Đã thêm ${athlete.name} thành công!`);
                                          } catch (err: any) {
                                            alert(getFriendlyErrorMessage(err) || err.message);
                                          } finally {
                                            setIsAddingDirect(false);
                                          }
                                        }}
                                        disabled={isAddingDirect}
                                        className="px-2.5 py-1 bg-indigo-50 hover:bg-indigo-100 dark:bg-indigo-950/40 text-indigo-600 dark:text-indigo-400 text-[10px] font-black rounded-lg cursor-pointer transition-colors"
                                      >
                                        {language === "en" ? "Add" : "Thêm thẳng"}
                                      </button>
                                    )}
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </div>

                      {/* Applications Joining Queue */}
                      <div className="bg-white dark:bg-slate-900 border border-slate-200/60 dark:border-slate-800/80 rounded-xl p-5 shadow-xs flex flex-col gap-3">
                        <h4 className="text-[10px] uppercase font-black text-slate-400 tracking-wider flex items-center justify-between border-b border-slate-100 dark:border-slate-850 pb-2">
                          <span>{language === "en" ? "Pending Applications" : "Yêu Cầu Gia Nhập Đang Chờ"}</span>
                          {club.pendingRequests && club.pendingRequests.length > 0 && (
                            <span className="bg-indigo-600 text-white px-2 py-0.5 rounded-full text-[9px] font-bold animate-pulse">
                              {club.pendingRequests.length}
                            </span>
                          )}
                        </h4>

                        {(!club.pendingRequests || club.pendingRequests.length === 0) ? (
                          <div className="py-6 text-center text-slate-400 text-xs flex flex-col items-center justify-center gap-1 bg-slate-50/20 dark:bg-slate-950/10 rounded-xl border border-dashed border-slate-100 dark:border-slate-800">
                            <Clock className="w-4 h-4 text-slate-300" />
                            <span>{language === "en" ? "No applications pending" : "Không có đơn xin gia nhập nào đang chờ"}</span>
                          </div>
                        ) : (
                          <div className="flex flex-col gap-2">
                            {club.pendingRequests.map(req => (
                              <div key={req.userId} className="p-3 bg-slate-50 dark:bg-slate-950 border border-slate-100 dark:border-slate-850 rounded-xl flex items-center justify-between gap-3">
                                <div>
                                  <div className="text-xs font-bold text-slate-800 dark:text-slate-200">
                                    {req.name}
                                  </div>
                                  <div className="text-[10px] text-slate-400 mt-0.5">
                                    {req.email} {req.athleteId && <span className="text-indigo-500 font-extrabold ml-1">({req.athleteId})</span>}
                                  </div>
                                </div>
                                <div className="flex gap-1.5 shrink-0">
                                  <button
                                    onClick={() => handleRequestAction(club.id, req.userId, "reject")}
                                    className="px-2.5 py-1 text-[10px] font-bold text-red-500 hover:bg-red-50 rounded-md cursor-pointer transition-all"
                                  >
                                    Từ chối
                                  </button>
                                  <button
                                    onClick={() => handleRequestAction(club.id, req.userId, "approve")}
                                    className="px-3 py-1 text-[10px] font-bold text-white bg-indigo-600 hover:bg-indigo-500 rounded-md cursor-pointer transition-all shadow-3xs"
                                  >
                                    Duyệt Nhập
                                  </button>
                                </div>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>

                      {/* Members Removal / Kick Administration Panel */}
                      <div className="bg-white dark:bg-slate-900 border border-slate-200/60 dark:border-slate-800/80 rounded-xl p-5 shadow-xs flex flex-col gap-3">
                        <h4 className="text-[10px] uppercase font-black text-rose-500 tracking-wider border-b border-rose-100 dark:border-rose-950/40 pb-2">
                          {language === "en" ? "Roster Administration" : "Bảng Biên Chế Roster VĐV"}
                        </h4>

                        <div className="flex flex-col divide-y divide-slate-100 dark:divide-slate-850">
                          {club.members?.map(member => (
                            <div key={member.userId} className="py-2.5 flex items-center justify-between gap-3 text-xs">
                              <span className="font-bold text-slate-700 dark:text-slate-300">
                                {member.name} {member.userId === currentUser?.uid && "(Bạn)"}
                              </span>
                              
                              {member.userId !== currentUser?.uid && (
                                <button
                                  onClick={() => handleKickMember(member.userId, member.name)}
                                  className="p-1.5 text-slate-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-950/20 rounded-lg cursor-pointer transition-all"
                                  title="Loại khỏi câu lạc bộ"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              )}
                            </div>
                          ))}
                        </div>
                      </div>

                      {/* Leadership Transfer Panel */}
                      <div className="bg-white dark:bg-slate-900 border border-slate-200/60 dark:border-slate-800/80 rounded-xl p-5 shadow-xs flex flex-col gap-3">
                        <h4 className="text-[10px] uppercase font-black text-amber-500 tracking-wider">
                          {language === "en" ? "Transfer Leadership" : "Chuyển Nhượng Chức Vụ Trưởng CLB"}
                        </h4>
                        <p className="text-[11px] text-slate-400 leading-relaxed">
                          {language === "en"
                            ? "Hand over all club management permissions to an official roster member. You will automatically become a regular competitor."
                            : "Trao lại quyền Trưởng câu lạc bộ cho một thành viên chính thức. Sau khi chuyển giao, tài khoản của bạn sẽ tự động hạ cấp xuống thành viên thường."}
                        </p>

                        <button
                          onClick={() => setShowTransferModal(true)}
                          className="w-full py-2 bg-amber-50 hover:bg-amber-100 dark:bg-amber-950/10 text-amber-600 dark:text-amber-400 border border-amber-200/40 dark:border-amber-900/40 rounded-xl text-xs font-bold cursor-pointer transition-all"
                        >
                          Chuyển giao quyền quản trị
                        </button>
                      </div>

                    </div>
                  )}

                </div>

                {/* Drawer Footer Actions Toolbar */}
                <div className="p-4 bg-slate-50 dark:bg-slate-950 shrink-0 border-t border-slate-200 dark:border-slate-850 flex items-center justify-between gap-3">
                  
                  {isMember && (
                    <button
                      onClick={handleLeaveClub}
                      className="px-4 py-2 bg-rose-50 hover:bg-rose-100 dark:bg-rose-950/20 text-rose-600 dark:text-rose-400 border border-rose-200/40 dark:border-rose-900/40 text-xs font-bold rounded-xl cursor-pointer transition-all flex items-center gap-1"
                    >
                      <LogOut className="w-3.5 h-3.5" />
                      {language === "en" ? "Leave Club" : "Rời Câu Lạc Bộ"}
                    </button>
                  )}

                  {!isMember && !hasPending && (
                    <button
                      onClick={() => handleJoinRequest(club.id)}
                      disabled={!!myClub || !!myPendingRequestClub}
                      className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-black uppercase rounded-xl cursor-pointer shadow-md transition-all flex items-center gap-1.5 disabled:opacity-50"
                    >
                      <PlusCircle className="w-4 h-4 text-white" />
                      {language === "en" ? "Apply to Join" : "Nộp Đơn Gia Nhập"}
                    </button>
                  )}

                  {hasPending && (
                    <button
                      onClick={() => handleWithdrawJoinRequest(club.id)}
                      className="px-5 py-2.5 bg-red-50 hover:bg-red-100 dark:bg-red-950/20 text-red-600 dark:text-red-400 border border-red-200/40 dark:border-red-900/40 text-xs font-black uppercase rounded-xl cursor-pointer transition-all flex items-center gap-1.5"
                    >
                      <Clock className="w-4 h-4 animate-pulse" />
                      {language === "en" ? "Withdraw Application" : "Rút Đơn Đã Nộp"}
                    </button>
                  )}

                  <button
                    onClick={() => setSelectedClub(null)}
                    className="px-4 py-2 bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-xs font-bold rounded-xl cursor-pointer hover:bg-slate-300 dark:hover:bg-slate-700 transition-all text-center ml-auto"
                  >
                    {language === "en" ? "Close" : "Đóng Lại"}
                  </button>
                </div>

              </div>

              {/* Transfer Leadership Overlay Dialog inside Drawer */}
              {showTransferModal && (
                <div className="fixed inset-0 z-[10006] bg-slate-950/65 backdrop-blur-xs flex items-center justify-center p-4">
                  <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl max-w-md w-full p-6 shadow-2xl flex flex-col gap-4 animate-scaleIn">
                    <div>
                      <h3 className="text-sm font-bold text-slate-800 dark:text-white flex items-center gap-2">
                        <UserCheck className="w-5 h-5 text-amber-500" />
                        {language === "en" ? "Transfer Leadership" : "Xác Nhận Chuyển Giao Quyền"}
                      </h3>
                      <p className="text-xs text-slate-400 mt-1 leading-relaxed">
                        {language === "en"
                          ? "Select an official member of the club to take over your administrative authority. This action is irreversible."
                          : "Chọn một thành viên chính thức thuộc danh sách câu lạc bộ để bàn giao quyền Trưởng nhóm. Hành động này không thể hoàn tác."}
                      </p>
                    </div>

                    <form onSubmit={handleTransferLeadership} className="flex flex-col gap-4">
                      <div>
                        <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">
                          {language === "en" ? "Select Member" : "Chọn thành viên nhận quyền"}
                        </label>
                        <select
                          required
                          value={transferTargetUserId}
                          onChange={(e) => setTransferTargetUserId(e.target.value)}
                          className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-850 rounded-xl text-xs text-slate-850 dark:text-white font-bold"
                        >
                          <option value="">-- {language === "en" ? "Select Competitor" : "Chọn Vận Động Viên"} --</option>
                          {club.members
                            ?.filter(m => m.userId !== currentUser?.uid)
                            .map(m => (
                              <option key={m.userId} value={m.userId}>
                                {m.name} ({m.email})
                              </option>
                            ))}
                        </select>
                      </div>

                      <div className="flex justify-end gap-2 mt-2">
                        <button
                          type="button"
                          onClick={() => {
                            setShowTransferModal(false);
                            setTransferTargetUserId("");
                          }}
                          className="px-4 py-2 text-xs font-bold text-slate-500 hover:text-slate-800 dark:hover:text-slate-300 cursor-pointer"
                        >
                          Hủy bỏ
                        </button>
                        <button
                          type="submit"
                          disabled={isTransferring || !transferTargetUserId}
                          className="px-5 py-2 bg-amber-600 hover:bg-amber-500 text-white text-xs font-bold rounded-xl cursor-pointer disabled:opacity-50"
                        >
                          {isTransferring ? "Đang chuyển..." : "Xác Nhận"}
                        </button>
                      </div>
                    </form>
                  </div>
                </div>
              )}

            </div>
          );
        })(),
        document.body
      )}</>
  );
}

/** Hộp thoại tạo CLB */
export function ClubsCreateModal(props: Record<string, any>) {
  const { customNewClubProvince, formError, handleCreateClubSubmit, isCompressingBanner, isCompressingLogo, isCreateModalOpen, isCreating, language, newClubBannerUrl, newClubDesc, newClubLogoUrl, newClubName, newClubProvince, setCustomNewClubProvince, setIsCompressingBanner, setIsCompressingLogo, setIsCreateModalOpen, setNewClubBannerUrl, setNewClubDesc, setNewClubLogoUrl, setNewClubName, setNewClubProvince } = props;
  return (
    <>{isCreateModalOpen && typeof document !== "undefined" && createPortal(
        <div className="fixed inset-0 z-[10005] flex items-center justify-center p-4 bg-slate-950/65 backdrop-blur-sm transition-opacity animate-fadeIn text-slate-800 dark:text-slate-100">
          <div className="relative w-full max-w-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-xl overflow-hidden p-6 animate-scaleIn">
            
            <div className="flex justify-between items-center border-b border-slate-100 dark:border-slate-800 pb-3 mb-4">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <Building className="w-5 h-5 text-indigo-500" />
                {language === "en" ? "Register Slingshot Club" : "Thành Lập Câu Lạc Bộ Mới"}
              </h3>
              <button onClick={() => setIsCreateModalOpen(false)} className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200">
                <X className="w-4 h-4" />
              </button>
            </div>

            {formError && (
              <div className="bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900 p-3 rounded-xl mb-4 text-xs text-red-600 dark:text-red-400 flex items-center gap-2 font-bold">
                <AlertCircle className="w-4 h-4" />
                <span>{formError}</span>
              </div>
            )}

            <form onSubmit={handleCreateClubSubmit} className="flex flex-col gap-4">
              <div>
                <label className="block text-[11px] font-extrabold text-slate-400 uppercase tracking-wider mb-1.5">
                  {language === "en" ? "Club Name *" : "Tên Câu Lạc Bộ *"}
                </label>
                <input
                  type="text"
                  required
                  placeholder="vd: Sài Gòn Slingshot Team"
                  value={newClubName}
                  onChange={(e) => setNewClubName(e.target.value)}
                  className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-xs text-slate-800 dark:text-white focus:outline-hidden focus:ring-2 focus:ring-indigo-500/20 font-bold"
                />
              </div>

              <div>
                <label className="block text-[11px] font-extrabold text-slate-400 uppercase tracking-wider mb-1.5">
                  {language === "en" ? "Primary Province *" : "Tỉnh Thành Hoạt Động *"}
                </label>
                <select
                  required
                  value={newClubProvince}
                  onChange={(e) => setNewClubProvince(e.target.value)}
                  className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-xs text-slate-800 dark:text-white focus:outline-hidden focus:ring-2 focus:ring-indigo-500/20 font-bold"
                >
                  <option value="">-- {language === "en" ? "Select Province" : "Chọn Tỉnh Thành"} --</option>
                  {VIETNAM_PROVINCES.map(p => (
                    <option key={p} value={p}>{p}</option>
                  ))}
                  <option value="Khác">{language === "en" ? "Other (Self-input)" : "Khác (Tự nhập)"}</option>
                </select>

                {newClubProvince === "Khác" && (
                  <div className="mt-2.5 animate-fadeIn">
                    <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">
                      {language === "en" ? "Enter Custom Province/City *" : "Nhập Tỉnh Thành Khác *"}
                    </label>
                    <input
                      type="text"
                      required
                      placeholder={language === "en" ? "e.g., California, Tokyo,..." : "vd: Nước Ngoài, USA, Hòa Bình,..."}
                      value={customNewClubProvince}
                      onChange={(e) => setCustomNewClubProvince(e.target.value)}
                      className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-xs text-slate-800 dark:text-white focus:outline-hidden focus:ring-2 focus:ring-indigo-500/20 font-bold"
                    />
                  </div>
                )}
              </div>

              <div>
                <label className="block text-[11px] font-extrabold text-slate-400 uppercase tracking-wider mb-1.5 flex justify-between items-center">
                  <span>{language === "en" ? "Club Logo *" : "Logo Câu Lạc Bộ *"}</span>
                  {isCompressingLogo && (
                    <span className="text-[10px] text-indigo-500 flex items-center gap-1 animate-pulse font-normal lowercase">
                      <RefreshCw className="w-3 h-3 animate-spin" />
                      {language === "en" ? "compressing..." : "đang nén..."}
                    </span>
                  )}
                </label>
                <div className="flex items-center gap-3 bg-slate-50 dark:bg-slate-950 p-3 rounded-xl border border-slate-200 dark:border-slate-800">
                  <div className="w-12 h-12 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex items-center justify-center overflow-hidden shrink-0">
                    {newClubLogoUrl ? (
                      <img src={newClubLogoUrl} alt="Logo Preview" className="w-full h-full object-cover" />
                    ) : (
                      <Building className="w-6 h-6 text-slate-400" />
                    )}
                  </div>
                  <div className="flex-1">
                    <input
                      type="file"
                      accept="image/*"
                      id="create-logo-file-input"
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (!file) return;
                        setIsCompressingLogo(true);
                        const reader = new FileReader();
                        reader.onload = async (event) => {
                          try {
                            const compressed = await compressImage(event.target?.result as string, 180, 180);
                            setNewClubLogoUrl(compressed);
                          } catch (err) {
                            console.error(err);
                          } finally {
                            setIsCompressingLogo(false);
                          }
                        };
                        reader.readAsDataURL(file);
                      }}
                    />
                    <label
                      htmlFor="create-logo-file-input"
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white hover:bg-slate-100 dark:bg-slate-900 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-bold rounded-lg cursor-pointer border border-slate-200 dark:border-slate-700 transition-colors"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      {language === "en" ? "Upload Logo" : "Tải Logo Lên"}
                    </label>
                    <input
                      type="url"
                      placeholder={language === "en" ? "Or paste Logo URL (https://...)" : "Hoặc dán URL ảnh Logo (https://...)"}
                      value={newClubLogoUrl}
                      onChange={(e) => setNewClubLogoUrl(e.target.value)}
                      className="w-full mt-2 px-3 py-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg text-xs text-slate-800 dark:text-white focus:outline-hidden"
                    />
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-extrabold text-slate-400 uppercase tracking-wider mb-1.5 flex justify-between items-center">
                  <span>{language === "en" ? "Club Banner" : "Ảnh Bìa / Banner CLB"}</span>
                  {isCompressingBanner && (
                    <span className="text-[10px] text-indigo-500 flex items-center gap-1 animate-pulse font-normal lowercase">
                      <RefreshCw className="w-3 h-3 animate-spin" />
                      {language === "en" ? "compressing..." : "đang nén..."}
                    </span>
                  )}
                </label>
                <div className="flex flex-col gap-2 bg-slate-50 dark:bg-slate-950 p-3 rounded-xl border border-slate-200 dark:border-slate-800">
                  {newClubBannerUrl && (
                    <div className="w-full h-20 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 overflow-hidden relative">
                      <img src={newClubBannerUrl} alt="Banner Preview" className="w-full h-full object-cover" />
                      <button
                        type="button"
                        onClick={() => setNewClubBannerUrl("")}
                        className="absolute top-1.5 right-1.5 p-1 bg-slate-900/60 hover:bg-slate-900 text-white rounded-full transition-colors cursor-pointer"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </div>
                  )}
                  <div className="flex items-center gap-3">
                    <input
                      type="file"
                      accept="image/*"
                      id="create-banner-file-input"
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (!file) return;
                        setIsCompressingBanner(true);
                        const reader = new FileReader();
                        reader.onload = async (event) => {
                          try {
                            const compressed = await compressImage(event.target?.result as string, 800, 300);
                            setNewClubBannerUrl(compressed);
                          } catch (err) {
                            console.error(err);
                          } finally {
                            setIsCompressingBanner(false);
                          }
                        };
                        reader.readAsDataURL(file);
                      }}
                    />
                    <label
                      htmlFor="create-banner-file-input"
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white hover:bg-slate-100 dark:bg-slate-900 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-bold rounded-lg cursor-pointer border border-slate-200 dark:border-slate-700 transition-colors"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      {language === "en" ? "Upload Banner" : "Tải Ảnh Bìa Lên"}
                    </label>
                    <input
                      type="url"
                      placeholder={language === "en" ? "Or paste Banner URL (https://...)" : "Hoặc dán URL ảnh bìa (https://...)"}
                      value={newClubBannerUrl}
                      onChange={(e) => setNewClubBannerUrl(e.target.value)}
                      className="flex-1 px-3 py-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg text-xs text-slate-800 dark:text-white focus:outline-hidden"
                    />
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-extrabold text-slate-400 uppercase tracking-wider mb-1.5">
                  {language === "en" ? "Motto / Description" : "Mô Tả / Tôn Chỉ Hoạt Động"}
                </label>
                <textarea
                  rows={3}
                  placeholder={language === "en" ? "Brief info about club operations..." : "Giới thiệu ngắn gọn về câu lạc bộ, phương châm tập luyện..."}
                  value={newClubDesc}
                  onChange={(e) => setNewClubDesc(e.target.value)}
                  className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-xs text-slate-800 dark:text-white focus:outline-hidden focus:ring-2 focus:ring-indigo-500/20 resize-none"
                />
              </div>

              <div className="flex gap-3 mt-2 border-t border-slate-100 dark:border-slate-800 pt-4">
                <button
                  type="button"
                  onClick={() => setIsCreateModalOpen(false)}
                  className="flex-1 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 font-bold px-4 py-2.5 rounded-xl text-xs hover:bg-slate-200 dark:hover:bg-slate-750 transition-colors cursor-pointer text-center"
                >
                  {language === "en" ? "Cancel" : "Hủy Bỏ"}
                </button>
                <button
                  type="submit"
                  disabled={isCreating}
                  className="flex-1 bg-emerald-600 hover:bg-emerald-500 text-white font-extrabold px-4 py-2.5 rounded-xl text-xs transition-colors cursor-pointer text-center flex items-center justify-center gap-1 shadow-sm disabled:opacity-50"
                >
                  {isCreating ? (
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Plus className="w-4 h-4" />
                  )}
                  {language === "en" ? "Create Club" : "Đăng Ký Thành Lập"}
                </button>
              </div>
            </form>
          </div>
        </div>,
        document.body
      )}</>
  );
}

/** Danh sách CLB */
export function ClubsListSection(props: Record<string, any>) {
  const { challenges, clubStatsMap, clubs, currentUser, filteredClubs, language, loading, myPendingRequestClub, searchTerm, selectedProvince, setDrawerTab, setSearchTerm, setSelectedClub, setSelectedProvince, setSortBy, sortBy, userRole } = props;
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-8 flex flex-col gap-4">
        <div className="bg-white dark:bg-slate-900 border border-slate-200/60 dark:border-slate-800/80 p-4 rounded-2xl shadow-xs flex flex-col md:flex-row gap-4 items-center justify-between">
          
          {/* Search Box */}
          <div className="relative w-full md:w-80">
            <Search className="absolute left-3.5 top-3 w-4 h-4 text-slate-400" />
            <input
              type="text"
              placeholder={language === "en" ? "Search club name or leader..." : "Tìm tên CLB, tỉnh thành, hoặc trưởng nhóm..."}
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-xs text-slate-800 dark:text-white focus:outline-hidden focus:ring-2 focus:ring-indigo-500/20 font-bold"
            />
          </div>

          {/* Filtering Drops */}
          <div className="flex flex-wrap gap-2.5 w-full md:w-auto justify-end">
            {/* Province Filter */}
            <div className="flex items-center gap-1.5">
              <span className="text-[10px] uppercase font-bold text-slate-400 hidden lg:inline">Tỉnh thành:</span>
              <select
                value={selectedProvince}
                onChange={(e) => setSelectedProvince(e.target.value)}
                className="px-3.5 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-xs font-bold text-slate-700 dark:text-slate-300"
              >
                <option value="all">-- {language === "en" ? "All Provinces" : "Tất Cả Tỉnh Thành"} --</option>
                {VIETNAM_PROVINCES.map(p => (
                  <option key={p} value={p}>{p}</option>
                ))}
              </select>
            </div>

            {/* Sort Drop */}
            <div className="flex items-center gap-1.5">
              <span className="text-[10px] uppercase font-bold text-slate-400 hidden lg:inline">Sắp xếp:</span>
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as any)}
                className="px-3.5 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-xs font-bold text-slate-700 dark:text-slate-300"
              >
                <option value="name">{language === "en" ? "Name (A-Z)" : "Tên (A-Z)"}</option>
                <option value="members">{language === "en" ? "Member Count" : "Số Lượng Thành Viên"}</option>
                <option value="shots">{language === "en" ? "Total Shots Played" : "Tổng Số Loạt Bắn"}</option>
                <option value="hits">{language === "en" ? "Total Hits Landed" : "Tổng Số Điểm Chạm"}</option>
                <option value="hitRate">{language === "en" ? "Average Hit Rate %" : "Tỷ Lệ Bắn Trúng %"}</option>
              </select>
            </div>
          </div>
        </div>

        {/* LOADING & EMPTY STATES */}
        {loading ? (
          <div className="flex flex-col items-center justify-center py-20 gap-3">
            <RefreshCw className="w-8 h-8 text-indigo-500 animate-spin" />
            <p className="text-xs text-slate-400 font-bold">{language === "en" ? "Syncing club rosters with Firestore cloud database..." : "Đang tải dữ liệu và đồng bộ danh sách CLB..."}</p>
          </div>
        ) : filteredClubs.length === 0 ? (
          <div className="p-16 border border-dashed border-slate-200 dark:border-slate-800 rounded-3xl text-center bg-white dark:bg-slate-900 shadow-2xs flex flex-col items-center justify-center gap-3">
            <Inbox className="w-10 h-10 text-slate-400" />
            <div>
              <h4 className="text-sm font-bold text-slate-700 dark:text-slate-200">{language === "en" ? "No Clubs Found" : "Không tìm thấy câu lạc bộ nào"}</h4>
              <p className="text-xs text-slate-400 max-w-xs mt-1 leading-relaxed">
                {language === "en" ? "Try adjusting your search criteria or register a new accredited club!" : "Thay đổi từ khóa tìm kiếm hoặc bấm nút Thành Lập CLB mới để mở hồ sơ CLB của riêng bạn!"}
              </p>
            </div>
          </div>
        ) : (
          /* CLUBS GRID LIST */
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredClubs.map(club => {
              const stats = clubStatsMap[club.id] || { totalShots: 0, totalHits: 0, hitRate: 0, podiums: 0 };
              const isCurrentUserMember = club.members?.some(m => m.userId === currentUser?.uid);
              const isCurrentUserLeader = club.leaderId === currentUser?.uid || userRole === "admin";

              return (
                <div
                  key={club.id}
                  onClick={() => {
                    setSelectedClub(club);
                    setDrawerTab("overview");
                  }}
                  className="group relative bg-white dark:bg-slate-900 border border-slate-200/60 dark:border-slate-800/80 rounded-2xl p-5 shadow-2xs hover:shadow-md hover:border-indigo-500/30 dark:hover:border-indigo-500/30 transition-all cursor-pointer flex flex-col justify-between gap-5 text-left"
                >
                  <div className="flex items-start gap-4">
                    <img
                      src={club.logoUrl || "https://images.unsplash.com/photo-1579546929518-9e396f3cc809?w=150"}
                      alt={club.name}
                      className="w-14 h-14 rounded-xl object-cover border border-slate-100 dark:border-slate-850 bg-slate-50 dark:bg-slate-950 group-hover:scale-105 transition-transform duration-200"
                      onError={(e) => {
                        (e.target as HTMLImageElement).src = "https://images.unsplash.com/photo-1579546929518-9e396f3cc809?w=150";
                      }}
                    />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="text-sm font-extrabold text-slate-800 dark:text-white truncate group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors flex-1">
                          {club.name}
                        </h3>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            const url = `${window.location.origin}${window.location.pathname}?tab=vsc_clubs_directory&clubId=${club.id}`;
                            navigator.clipboard.writeText(url).then(() => {
                              showToast(language === "en" ? "Copied Club link!" : "Đã copy liên kết Câu lạc bộ!");
                            });
                          }}
                          className="p-1 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400 hover:text-indigo-500 rounded-md transition-all cursor-pointer border border-transparent hover:border-slate-200"
                          title={language === "en" ? "Copy share link" : "Sao chép liên kết chia sẻ"}
                        >
                          <Share2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      <p className="text-[10px] text-slate-400 mt-0.5 font-bold flex items-center gap-1 uppercase tracking-wider">
                        <MapPin className="w-3 h-3 text-slate-400" />
                        {club.province}
                      </p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-2 line-clamp-2 leading-relaxed italic">
                        {club.description ? `"${club.description}"` : `Hội nhóm quy tụ xạ thủ Ná cao su thể thao ${club.province}.`}
                      </p>
                    </div>
                  </div>

                  {/* MINI STATS TILES */}
                  <div className="grid grid-cols-3 gap-2 bg-slate-50 dark:bg-slate-950/65 p-2.5 rounded-xl border border-slate-100 dark:border-slate-850 text-center">
                    <div>
                      <span className="text-[9px] uppercase font-black text-slate-400 tracking-wider block">VĐV</span>
                      <span className="text-xs font-black text-slate-700 dark:text-slate-200">{club.members?.length || 0}</span>
                    </div>
                    <div>
                      <span className="text-[9px] uppercase font-black text-slate-400 tracking-wider block">Trúng %</span>
                      <span className="text-xs font-black text-slate-700 dark:text-slate-200">{stats.hitRate.toFixed(1)}%</span>
                    </div>
                    <div>
                      <span className="text-[9px] uppercase font-black text-slate-400 tracking-wider block">Bục</span>
                      <span className="text-xs font-black text-slate-700 dark:text-slate-200 flex items-center justify-center gap-0.5 text-yellow-600 dark:text-yellow-400">
                        <Trophy className="w-3 h-3 fill-current" />
                        {stats.podiums}
                      </span>
                    </div>
                  </div>

                  {/* PK PERFORMANCE INDICATORS */}
                  {(() => {
                    const pkStats = getPkPerformanceStats(club, challenges, clubs);
                    return (
                      <div className="grid grid-cols-2 gap-2 bg-rose-50/20 dark:bg-slate-900/40 p-2.5 rounded-xl border border-rose-100/30 dark:border-slate-800/60 text-center text-[10px]">
                        <div className="border-r border-slate-100 dark:border-slate-850 pr-1">
                          <span className="text-[8px] uppercase font-black text-rose-500 block mb-0.5 tracking-wider">HIỆU SUẤT CLB</span>
                          <span className="font-extrabold text-slate-800 dark:text-slate-200 text-xs block">{pkStats.clubElo} ELO</span>
                          <span className="text-[8px] text-gray-400 block mt-0.5">Thắng-Hòa-Thua: {pkStats.clubWins}-{pkStats.clubDraws}-{pkStats.clubLosses}</span>
                        </div>
                        <div className="pl-1">
                          <span className="text-[8px] uppercase font-black text-amber-600 block mb-0.5 tracking-wider font-extrabold">CÁ NHÂN TB</span>
                          <span className="font-extrabold text-slate-800 dark:text-slate-200 text-xs block">{pkStats.avgMemberElo} ELO</span>
                          <span className="text-[8px] text-gray-400 block mt-0.5">Tổng win cá nhân: {pkStats.totalMemberWins}</span>
                        </div>
                      </div>
                    );
                  })()}

                  <div className="border-t border-slate-100 dark:border-slate-850 pt-3.5 flex items-center justify-between text-[11px] text-slate-400">
                    <span className="truncate">
                      Leader: <strong className="text-slate-600 dark:text-slate-300 font-extrabold">{club.leaderId ? club.leaderName : (language === "en" ? "None" : "Chưa có")}</strong>
                    </span>

                    {/* Member Status Pill */}
                    {isCurrentUserLeader ? (
                      <span className="px-2 py-0.5 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-900 text-amber-600 dark:text-amber-400 font-extrabold rounded-md text-[9px] uppercase">
                        Trưởng CLB
                      </span>
                    ) : isCurrentUserMember ? (
                      <span className="px-2 py-0.5 bg-indigo-50 dark:bg-indigo-950/40 border border-indigo-200 dark:border-indigo-900 text-indigo-600 dark:text-indigo-400 font-extrabold rounded-md text-[9px] uppercase">
                        Thành Viên
                      </span>
                    ) : myPendingRequestClub?.id === club.id ? (
                      <span className="px-2 py-0.5 bg-slate-100 dark:bg-slate-850 text-slate-500 font-extrabold rounded-md text-[9px] uppercase animate-pulse">
                        Chờ duyệt
                      </span>
                    ) : null}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
  );
}
