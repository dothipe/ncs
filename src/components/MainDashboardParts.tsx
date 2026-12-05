import { Shield, Star, Trophy } from "lucide-react";

/** Danh sách TOP X (BXH hiện tại / toàn giải) */
export function MdTopListCard(props: Record<string, any>) {
  const { activeDistances, currentPage, dashboardTab, getEffectiveAvatar, language, pagedAthletes, setCurrentPage, setTopXCount, topXCount, totalPages } = props;
  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-5 shadow-sm flex flex-col mt-6">
          
        {/* Header controls select TOP X */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center pb-3 border-b border-gray-100 dark:border-slate-800 gap-4 mb-4">
          <div>
            <h2 className="text-base sm:text-lg font-extrabold text-slate-900 dark:text-white flex items-center gap-1.5">
              <Star className="w-5 h-5 text-amber-500 fill-amber-100" />
              {language === "en" 
                ? `TOP ${topXCount} List - ${dashboardTab === "survival" ? "Survival" : "All-Round"}` 
                : `Danh Sách TOP ${topXCount} - ${dashboardTab === "survival" ? "BXH Hiện Tại" : "Toàn Giải"}`}
            </h2>
            <p className="text-xs text-gray-400 mt-0.5">
              {dashboardTab === "survival" 
                ? (language === "en" ? "Rankings based on the highest resilience and survival performance through elimination rounds." : "Xếp hạng dựa trên thành tích kiên cường trụ lại và tồn tại cao nhất qua các vòng loại.") 
                : (language === "en" ? "Rankings based on accumulated total score from the beginning of the tournament to present." : "Xếp hạng dựa trên tổng điểm luỹ kế tích luỹ từ đầu giải đấu đến hiện tại.")}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1 bg-slate-100 dark:bg-slate-800 rounded-lg p-0.5 border border-slate-200 dark:border-slate-700">
              {[3, 5, 10].map((num) => (
                <button
                  key={num}
                  type="button"
                  onClick={() => setTopXCount(num)}
                  className={`px-3 py-1 text-xs font-black rounded-md transition-all cursor-pointer ${
                    topXCount === num
                      ? "bg-white dark:bg-slate-700 text-blue-700 dark:text-blue-300 shadow-sm"
                      : "text-gray-400 hover:text-gray-700 dark:hover:text-gray-200"
                  }`}
                >
                  TOP {num}
                </button>
              ))}
            </div>
            
            <div className="flex items-center gap-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 px-2 py-1 rounded-lg">
              <span className="text-[10px] font-bold text-gray-400 uppercase">{language === "en" ? "Custom:" : "Tự nhập:"}</span>
              <input
                type="number"
                min="1"
                max="500"
                value={topXCount === 0 ? "" : topXCount}
                onChange={(e) => {
                  const val = parseInt(e.target.value);
                  if (!isNaN(val) && val >= 0) {
                    setTopXCount(val);
                  } else if (e.target.value === "") {
                    setTopXCount(0);
                  }
                }}
                onBlur={() => {
                  if (topXCount <= 0) {
                    setTopXCount(10);
                  }
                }}
                className="w-12 text-center text-xs font-black bg-white dark:bg-slate-900 border border-gray-300 dark:border-slate-700 rounded p-0.5 text-blue-600 dark:text-blue-300 focus:outline-none focus:ring-1 focus:ring-blue-500"
              />
            </div>
          </div>
        </div>

        {/* Roster list */}
        <div className="flex-1 mt-4 flex flex-col gap-2.5">
            {pagedAthletes.length === 0 ? (
              <div className="text-center py-12 text-gray-400 border border-dashed border-gray-150 rounded-2xl">
                {language === "en" ? "No shooters found competing for the prize." : "Không tìm thấy xạ thủ nào đang tranh giải."}
              </div>
            ) : (
              pagedAthletes.map((athlete, index) => {
                const rank = athlete.status === "Bỏ thi" ? "-" : (athlete as any).dashboardRank || ((currentPage - 1) * 25 + index + 1);
                const hasScore = athlete.displayScore > 0;
                const isSysAth = (window as any).isVscSystemAthlete?.(athlete.id) || (window as any).isVscSystemAthlete?.(athlete.name);
                const handleViewProfile = () => {
                  if (isSysAth) {
                    (window as any).triggerViewAthleteProfile?.(athlete.id || athlete.name);
                  }
                };
                
                return (
                  <div 
                    key={`dash-ath-${athlete.id || "ath"}-${index}`}
                    className="flex items-center justify-between p-2.5 rounded-xl border border-gray-100 dark:border-slate-800 bg-white hover:bg-slate-50/50 transition-colors shadow-sm gap-4"
                  >
                    <div 
                      className={`flex items-center gap-3 min-w-0 ${isSysAth ? "cursor-pointer group select-none" : ""}`}
                      onClick={handleViewProfile}
                    >
                      {/* Rank indicators */}
                      <span className={`w-6 h-6 text-xs font-black font-sans rounded-full flex items-center justify-center shrink-0 ${
                        rank === 1 && hasScore
                          ? "bg-amber-500 text-white"
                          : rank === 2 && hasScore
                            ? "bg-slate-300 text-slate-800"
                            : rank === 3 && hasScore
                              ? "bg-amber-700 text-white"
                              : "bg-slate-100 text-slate-500"
                      }`}>
                        {rank}
                      </span>

                      {/* Avatar */}
                      <div className="relative shrink-0">
                        <img
                          src={getEffectiveAvatar(athlete)}
                          alt={athlete.name}
                          className={`w-9 h-9 rounded-full object-cover border border-slate-200 aspect-square shrink-0 ${isSysAth ? "group-hover:scale-105 transition-transform" : ""}`}
                          referrerPolicy="no-referrer"
                        />
                        {isSysAth && (
                          <span className="absolute bottom-0 right-0 bg-blue-600 text-white w-3 h-3 rounded-full border border-white text-[7px] font-bold flex items-center justify-center shadow-xs">
                            ✓
                          </span>
                        )}
                      </div>

                      {/* Info */}
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className={`text-xs sm:text-sm font-extrabold text-slate-800 dark:text-slate-100 block truncate leading-tight ${isSysAth ? "group-hover:text-blue-600 dark:group-hover:text-blue-400 group-hover:underline transition-colors" : ""}`}>
                            {athlete.name}
                          </span>
                        </div>
                        
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[10px] text-gray-400 mt-0.5">
                          <span className="font-mono bg-slate-100 dark:bg-slate-800 px-1 py-0.2 rounded font-bold text-slate-650">{language === "en" ? "ID:" : "Mã số:"} {athlete.id}</span>
                          {athlete.team && (
                            <span className="text-indigo-600 dark:text-indigo-400 font-bold max-w-[100px] truncate" title={athlete.team}>{athlete.team}</span>
                          )}
                          {athlete.isPrimaryTeam && (
                            <span className="px-1 text-[8.5px] font-extrabold uppercase bg-emerald-50 text-emerald-700 rounded border border-emerald-200 shadow-xs shrink-0 select-none">
                              {language === "en" ? "Main" : "Bắn chính"}
                            </span>
                          )}
                          {dashboardTab === "survival" && (
                            <span className="px-1 text-[8.5px] font-extrabold uppercase bg-indigo-50 text-indigo-700 rounded border border-indigo-200 shrink-0">
                              {language === "en" ? "Survival Round:" : "Vòng sống sót:"} {athlete.survivalVal === activeDistances.length ? (language === "en" ? "All" : "Toàn bộ") : `${athlete.survivalVal}`} {athlete.survivalVal < activeDistances.length && activeDistances[athlete.survivalVal] ? (language === "en" ? `(Eliminated at ${activeDistances[athlete.survivalVal].distance}m)` : `(Loại ở ${activeDistances[athlete.survivalVal].distance}m)`) : ""}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Score detail block */}
                    <div className="flex items-center gap-3 shrink-0">
                      <div className="text-right">
                        <span className="text-[9px] text-gray-400 font-bold block leading-none font-sans uppercase">{language === "en" ? "Accuracy" : "Độ Trúng"}</span>
                        <span className="text-xs sm:text-sm font-bold font-mono text-emerald-600 block leading-tight">
                          {athlete.displayAccuracy.toFixed(1)}%
                        </span>
                      </div>
                      <div className="bg-blue-50 dark:bg-blue-950/40 p-2.5 rounded-xl border border-blue-100/50 text-right min-w-[70px]">
                        <span className="text-[8px] text-blue-500 font-black block leading-none font-sans uppercase tracking-wider">{language === "en" ? "Total Points" : "Tổng Điểm"}</span>
                        <span className="text-sm sm:text-base font-black font-mono text-blue-700 dark:text-blue-400 block leading-none mt-1">
                          {athlete.displayScore}
                        </span>
                      </div>
                    </div>

                  </div>
                );
              })
            )}
        </div>

        {/* Pagination Controls */}
        {totalPages > 1 && (
          <div className="flex flex-wrap items-center justify-center gap-1.5 mt-6 pt-4 border-t border-gray-100 dark:border-slate-800">
            <button
              type="button"
              disabled={currentPage === 1}
              onClick={() => setCurrentPage((prev) => Math.max(1, prev - 1))}
              className="px-3 py-1.5 rounded-lg text-xs font-black bg-slate-100 dark:bg-slate-805 hover:bg-slate-200 dark:hover:bg-slate-700 disabled:opacity-40 disabled:cursor-not-allowed text-slate-700 dark:text-slate-300 transition-all border border-slate-250 dark:border-slate-700 cursor-pointer"
            >
              {language === "en" ? "Prev" : "Trước"}
            </button>
            
            {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => {
              const isFirst = page === 1;
              const isLast = page === totalPages;
              const isNear = Math.abs(page - currentPage) <= 1;
              
              if (!isFirst && !isLast && !isNear) {
                if (page === 2 || page === totalPages - 1) {
                  return <span key={`dots-${page}`} className="px-1 text-xs text-gray-400 font-bold select-none">...</span>;
                }
                return null;
              }
              
              return (
                <button
                  key={page}
                  type="button"
                  onClick={() => setCurrentPage(page)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-black transition-all cursor-pointer ${
                    currentPage === page
                      ? "bg-blue-600 dark:bg-blue-700 text-white shadow-sm"
                      : "bg-slate-50 dark:bg-slate-900 border border-slate-250 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-100"
                  }`}
                >
                  {page}
                </button>
              );
            })}
            
            <button
              type="button"
              disabled={currentPage === totalPages}
              onClick={() => setCurrentPage((prev) => Math.min(totalPages, prev + 1))}
              className="px-3 py-1.5 rounded-lg text-xs font-black bg-slate-100 dark:bg-slate-805 hover:bg-slate-200 dark:hover:bg-slate-700 disabled:opacity-40 disabled:cursor-not-allowed text-slate-700 dark:text-slate-300 transition-all border border-slate-250 dark:border-slate-700 cursor-pointer"
            >
              {language === "en" ? "Next" : "Tiếp"}
            </button>
          </div>
        )}

        <div className="mt-4 pt-3 border-t border-gray-100 text-[11px] text-gray-400 font-bold block text-center uppercase tracking-wide">
          {language === "en" ? "VIETNAM SLINGSHOT CLUB (VSC / Vietnam.Slingshot)" : "CÂU LẠC BỘ BẮN NÁ CAO SU VIỆT NAM (VSC / Vietnam.Slingshot)"}
        </div>

      </div>
  );
}

/** Bục vinh danh cá nhân và đồng đội */
export function MdPodiumsGrid(props: Record<string, any>) {
  const { currentTop3Athletes, currentTop3Teams, dashboardTab, getEffectiveAvatar, getTeamAvatar, language, tournamentType } = props;
  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mt-2">
        
        {/* Left Card: Bảng Vàng Cá Nhân (Top 3 Individuals Podium) */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-5 shadow-sm flex flex-col justify-between">
          <div>
            <h2 className="text-base sm:text-lg font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
              <Trophy className="w-5 h-5 text-amber-500 fill-amber-100 animate-pulse" />
              {tournamentType === "individual" ? (
                dashboardTab === "survival" 
                  ? (language === "en" ? "Individual Leaderboard - Survival (Individual Mode)" : "Bảng Vàng Cá Nhân - BXH (Cá Nhân)") 
                  : (language === "en" ? "Individual Leaderboard - All-Round (Individual Mode)" : "Bảng Vàng Cá Nhân - Toàn Giải (Cá Nhân)")
              ) : tournamentType === "team" ? (
                dashboardTab === "survival" 
                  ? (language === "en" ? "Team Athletes Leaderboard - Survival (Team Mode)" : "Bảng Vàng Cá Nhân Team - BXH (Đồng Đội)") 
                  : (language === "en" ? "Team Athletes Leaderboard - All-Round (Team Mode)" : "Bảng Vàng Cá Nhân Team - Toàn Giải (Đồng Đội)")
              ) : (
                dashboardTab === "survival" 
                  ? (language === "en" ? "Individual Leaderboard - Survival" : "Bảng Vàng Cá Nhân - BXH") 
                  : (language === "en" ? "Individual Leaderboard - All-Round" : "Bảng Vàng Cá Nhân - Toàn Giải")
              )}
            </h2>
            <p className="text-xs text-gray-400 mt-1">
              {tournamentType === "individual" ? (
                dashboardTab === "survival"
                  ? (language === "en" ? "Top 3 athletes remaining longest through the individual elimination rounds." : "Top 3 VĐV còn trụ lại lâu nhất qua các vòng thi đấu loại cá nhân.")
                  : (language === "en" ? "Top 3 slingshot masters with the highest total combined score in individual tournament." : "Top 3 danh thủ sở hữu tổng điểm gộp cao nhất của giải cá nhân.")
              ) : tournamentType === "team" ? (
                dashboardTab === "survival"
                  ? (language === "en" ? "Top 3 athletes remaining longest through the team elimination rounds." : "Top 3 VĐV còn trụ lại lâu nhất qua các vòng thi đấu loại đồng đội.")
                  : (language === "en" ? "Top 3 slingshot masters with the highest total combined score in team tournament." : "Top 3 danh thủ sở hữu tổng điểm gộp cao nhất của giải đồng đội.")
              ) : (
                dashboardTab === "survival"
                  ? (language === "en" ? "Top 3 athletes remaining longest through the tournament elimination rounds." : "Top 3 VĐV còn trụ lại lâu nhất qua các vòng thi đấu loại của giải.")
                  : (language === "en" ? "Top 3 slingshot masters with the highest total combined score in the entire tournament." : "Top 3 danh thủ sở hữu tổng điểm gộp cao nhất của cả giải đấu.")
              )}
            </p>
          </div>

          {/* 3D Athlete Podium UI representation */}
          <div className="mt-8 flex items-end justify-center select-none pt-6 bg-gradient-to-b from-transparent to-slate-50/50 dark:to-slate-950/10 rounded-2xl pb-2 px-2 border border-dashed border-gray-100/50 min-h-[280px]">
            {/* 2nd PLACE INDIVIDUAL - SILVER PODIUM (LEFT) */}
            {(() => {
              const athlete = currentTop3Athletes[1];
              const isSysAth = athlete && ((window as any).isVscSystemAthlete?.(athlete.id) || (window as any).isVscSystemAthlete?.(athlete.name));
              const handleViewProfile = () => {
                if (isSysAth && athlete) {
                  (window as any).triggerViewAthleteProfile?.(athlete.id || athlete.name);
                }
              };
              return (
                <div className="flex flex-col items-center flex-1 max-w-[130px] z-10">
                  {/* Profile & Avatar */}
                  <div 
                    className={`text-center mb-1.5 px-1 flex flex-col items-center w-full ${isSysAth ? "cursor-pointer group select-none" : ""}`}
                    onClick={handleViewProfile}
                  >
                    <div className="relative">
                      <img
                        src={getEffectiveAvatar(athlete)}
                        alt={athlete.name}
                        className={`w-12 h-12 rounded-full object-cover border-2 border-slate-300 shadow-sm bg-slate-100 aspect-square shrink-0 ${isSysAth ? "group-hover:scale-105 transition-transform" : ""}`}
                        referrerPolicy="no-referrer"
                      />
                      <div className="absolute -top-1.5 -right-1.5 bg-slate-200 text-slate-800 rounded-full w-5 h-5 flex items-center justify-center border border-white text-[10px] font-black font-sans shadow-sm">
                        2
                      </div>
                      {isSysAth && (
                        <span className="absolute bottom-0 left-0 bg-blue-600 text-white w-3 h-3 rounded-full border border-white text-[7px] font-bold flex items-center justify-center shadow-xs">
                          ✓
                        </span>
                      )}
                    </div>
                    <span className={`text-xs font-extrabold text-slate-800 dark:text-slate-200 block truncate leading-tight mt-1.5 w-full text-center ${isSysAth ? "group-hover:text-blue-600 dark:group-hover:text-blue-400 group-hover:underline" : ""}`} title={athlete.name}>
                      {athlete.name}
                    </span>
                    <span className="text-[10px] text-gray-400 block truncate leading-none mt-0.5 max-w-[100px] text-center" title={athlete.team}>
                      {athlete.team || (language === "en" ? "Independent" : "Tự Do")}
                    </span>
                    <span className="font-mono text-xs font-black text-blue-600 dark:text-blue-400 block mt-1">
                      {athlete.displayScore} {language === "en" ? "pts" : "đ"}
                    </span>
                  </div>
                  {/* Podium Column Box */}
                  <div className="w-full bg-gradient-to-t from-slate-250 via-slate-150 to-slate-100/90 dark:from-slate-800 dark:to-slate-700/80 border-t-2 border-slate-300 h-24 rounded-t-xl shadow-lg flex items-center justify-center relative">
                    <span className="font-black text-5xl font-mono text-slate-400/30">2</span>
                    <span className="absolute bottom-2 text-[10px] font-black uppercase text-slate-500">{language === "en" ? "2nd Place" : "Hạng Nhì"}</span>
                  </div>
                </div>
              );
            })()}

            {/* 1st PLACE INDIVIDUAL - GOLD PODIUM (CENTER, TALLEST) */}
            {(() => {
              const athlete = currentTop3Athletes[0];
              const isSysAth = athlete && ((window as any).isVscSystemAthlete?.(athlete.id) || (window as any).isVscSystemAthlete?.(athlete.name));
              const handleViewProfile = () => {
                if (isSysAth && athlete) {
                  (window as any).triggerViewAthleteProfile?.(athlete.id || athlete.name);
                }
              };
              return (
                <div className="flex flex-col items-center flex-1 max-w-[155px] z-20 -mx-1">
                  {/* Profile & Avatar */}
                  <div 
                    className={`text-center mb-3 px-1 flex flex-col items-center w-full ${isSysAth ? "cursor-pointer group select-none" : ""}`}
                    onClick={handleViewProfile}
                  >
                    <div className="relative">
                      <div className="absolute -top-3 left-1/2 -translate-x-1/2 text-amber-500 drop-shadow-sm scale-110">👑</div>
                      <img
                        src={getEffectiveAvatar(athlete)}
                        alt={athlete.name}
                        className={`w-16 h-16 rounded-full object-cover border-4 border-amber-400 shadow-md bg-slate-100 aspect-square shrink-0 ${isSysAth ? "group-hover:scale-105 transition-transform" : ""}`}
                        referrerPolicy="no-referrer"
                      />
                      <div className="absolute -top-1.5 -right-1.5 bg-amber-400 text-amber-950 rounded-full w-6 h-6 flex items-center justify-center border border-white text-xs font-black font-sans shadow-md">
                        1
                      </div>
                      {isSysAth && (
                        <span className="absolute bottom-0 left-0 bg-blue-600 text-white w-4 h-4 rounded-full border border-white text-[8px] font-bold flex items-center justify-center shadow-xs">
                          ✓
                        </span>
                      )}
                    </div>
                    <span className={`text-sm font-black text-slate-900 dark:text-slate-101 block truncate leading-tight tracking-tight mt-2 w-full text-center ${isSysAth ? "group-hover:text-blue-600 dark:group-hover:text-blue-400 group-hover:underline" : ""}`} title={athlete.name}>
                      {athlete.name}
                    </span>
                    <span className="text-[10px] text-gray-400 block truncate leading-none mt-0.5 max-w-[120px] text-center" title={athlete.team}>
                      {athlete.team || (language === "en" ? "Independent" : "Tự Do")}
                    </span>
                    <span className="font-mono text-sm font-extrabold text-amber-600 block leading-tight mt-1">
                      {athlete.displayScore} {language === "en" ? "pts" : "đ"}
                    </span>
                  </div>
                  {/* Podium Column Box */}
                  <div className="w-full bg-gradient-to-t from-amber-400/90 via-amber-300/85 to-amber-200/90 border-t-4 border-amber-400 h-36 rounded-t-2xl shadow-xl flex items-center justify-center relative ring-4 ring-amber-500/10">
                    <span className="font-black text-6xl font-mono text-amber-600/40">1</span>
                    <span className="absolute bottom-2 text-[10px] sm:text-xs font-black uppercase text-amber-700 flex items-center gap-1">
                      <Star className="w-3 h-3 fill-amber-500 stroke-amber-500" /> {language === "en" ? "Champion" : "Quán Quân"} <Star className="w-3 h-3 fill-amber-500 stroke-amber-500" />
                    </span>
                  </div>
                </div>
              );
            })()}

            {/* 3rd PLACE INDIVIDUAL - BRONZE PODIUM (RIGHT, SHORTEST) */}
            {(() => {
              const athlete = currentTop3Athletes[2];
              const isSysAth = athlete && ((window as any).isVscSystemAthlete?.(athlete.id) || (window as any).isVscSystemAthlete?.(athlete.name));
              const handleViewProfile = () => {
                if (isSysAth && athlete) {
                  (window as any).triggerViewAthleteProfile?.(athlete.id || athlete.name);
                }
              };
              return (
                <div className="flex flex-col items-center flex-1 max-w-[130px] z-10">
                  {/* Profile & Avatar */}
                  <div 
                    className={`text-center mb-1 px-1 flex flex-col items-center w-full ${isSysAth ? "cursor-pointer group select-none" : ""}`}
                    onClick={handleViewProfile}
                  >
                    <div className="relative">
                      <img
                        src={getEffectiveAvatar(athlete)}
                        alt={athlete.name}
                        className={`w-11 h-11 rounded-full object-cover border-2 border-amber-700/50 shadow-sm bg-slate-100 aspect-square shrink-0 ${isSysAth ? "group-hover:scale-105 transition-transform" : ""}`}
                        referrerPolicy="no-referrer"
                      />
                      <div className="absolute -top-1.5 -right-1.5 bg-amber-700 text-white rounded-full w-5 h-5 flex items-center justify-center border border-white text-[10px] font-black font-sans shadow-sm">
                        3
                      </div>
                      {isSysAth && (
                        <span className="absolute bottom-0 left-0 bg-blue-600 text-white w-3 h-3 rounded-full border border-white text-[7px] font-bold flex items-center justify-center shadow-xs">
                          ✓
                        </span>
                      )}
                    </div>
                    <span className={`text-xs font-extrabold text-slate-800 dark:text-slate-200 block truncate leading-tight mt-1.5 w-full text-center ${isSysAth ? "group-hover:text-blue-600 dark:group-hover:text-blue-400 group-hover:underline" : ""}`} title={athlete.name}>
                      {athlete.name}
                    </span>
                    <span className="text-[10px] text-gray-400 block truncate leading-none mt-0.5 max-w-[100px] text-center" title={athlete.team}>
                      {athlete.team || (language === "en" ? "Independent" : "Tự Do")}
                    </span>
                    <span className="font-mono text-xs font-black text-blue-600 dark:text-blue-400 block mt-1">
                      {athlete.displayScore} {language === "en" ? "pts" : "đ"}
                    </span>
                  </div>
                  {/* Podium Column Box */}
                  <div className="w-full bg-gradient-to-t from-amber-800/15 via-amber-700/10 to-amber-600/10 dark:from-slate-850 dark:to-slate-800/80 border-t-2 border-amber-700/30 h-16 rounded-t-xl shadow-lg flex items-center justify-center relative">
                    <span className="font-black text-4xl font-mono text-amber-700/20">3</span>
                    <span className="absolute bottom-2 text-[10px] font-black uppercase text-amber-800/60 font-sans">{language === "en" ? "3rd Place" : "Hạng Ba"}</span>
                  </div>
                </div>
              );
            })()}
          </div>

          <div className="mt-4 text-center">
            <span className="text-[10px] text-gray-400 italic block">
              {dashboardTab === "survival"
                ? (language === "en" ? "Individual title honoring athletes who persistently accompany through the next rounds." : "Danh hiệu cá nhân vinh danh các tuyển thủ kiên trì đồng hành qua các vòng đấu tiếp theo.")
                : (language === "en" ? "Individual title honoring the athlete with the highest performance score throughout the rounds." : "Danh hiệu cá nhân tôn vinh tuyển thủ có tổng điểm thành tích cao nhất xuyên suốt các vòng đấu.")}
            </span>
          </div>
        </div>

        {/* Right Card: Bảng Vàng Đồng Đội (Top 3 Teams Podium) */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-5 shadow-sm flex flex-col justify-between">
          <div>
            <h2 className="text-base sm:text-lg font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
              <Shield className="w-5 h-5 text-indigo-600" />
              {tournamentType === "individual" ? (
                dashboardTab === "survival" 
                  ? (language === "en" ? "Team Leaderboard - Survival (Individual Mode)" : "Bảng Vàng Đồng Đội - BXH (Cá Nhân)") 
                  : (language === "en" ? "Team Leaderboard - All-Round (Individual Mode)" : "Bảng Vàng Đồng Đội - Toàn Giải (Cá Nhân)")
              ) : tournamentType === "team" ? (
                dashboardTab === "survival" 
                  ? (language === "en" ? "Team Leaderboard - Survival (Team Mode)" : "Bảng Vàng Đồng Đội - BXH (Đồng Đội)") 
                  : (language === "en" ? "Team Leaderboard - All-Round (Team Mode)" : "Bảng Vàng Đồng Đội - Toàn Giải (Đồng Đội)")
              ) : (
                dashboardTab === "survival" 
                  ? (language === "en" ? "Team Leaderboard - Survival" : "Bảng Vàng Đồng Đội - BXH") 
                  : (language === "en" ? "Team Leaderboard - All-Round" : "Bảng Vàng Đồng Đội - Toàn Giải")
              )}
            </h2>
            <p className="text-xs text-gray-400 mt-1 font-sans">
              {tournamentType === "individual" ? (
                dashboardTab === "survival"
                  ? (language === "en" ? "Top 3 Collective representatives based on individual Survival performance." : "Top 3 đại diện Tập Thể dựa trên thành tích Trụ Lại Cuối Cùng cá nhân.")
                  : (language === "en" ? "Top 3 Collectives with the highest combined score from members in individual tournament." : "Top 3 Tập Thể có tổng điểm gộp cao nhất từ các thành viên trong giải cá nhân.")
              ) : tournamentType === "team" ? (
                dashboardTab === "survival"
                  ? (language === "en" ? "Top 3 Collective representatives based on team Survival performance." : "Top 3 đại diện Tập Thể dựa trên thành tích Trụ Lại Cuối Cùng đồng đội.")
                  : (language === "en" ? "Top 3 Collectives with the highest combined score from members in team tournament." : "Top 3 Tập Thể có tổng điểm gộp cao nhất từ các thành viên trong giải đồng đội.")
              ) : (
                dashboardTab === "survival"
                  ? (language === "en" ? "Top 3 Collective representatives based on the Survival performance of the Main Roster." : "Top 3 đại diện Tập Thể dựa trên thành tích Trụ Lại Cuối Cùng của đội hình Bắn chính.")
                  : (language === "en" ? "Top 3 Collectives with the highest accumulated member score overall." : "Top 3 Tập Thể sở hữu tổng điểm tích lũy thành viên cao nhất toàn giải.")
              )}
            </p>
          </div>

          {/* 3D Physical Podium UI representation */}
          <div className="mt-8 flex items-end justify-center select-none pt-4 bg-gradient-to-b from-transparent to-slate-50/50 dark:to-slate-950/10 rounded-2xl pb-2 px-2 border border-dashed border-gray-100/50 min-h-[280px]">
            {/* 2nd PLACE TEAM - SILVER PODIUM (LEFT) */}
            <div className="flex flex-col items-center flex-1 max-w-[130px] z-10">
              {/* Cup & Team details */}
              <div className="text-center mb-1.5 px-1 w-full flex flex-col items-center">
                {getTeamAvatar(currentTop3Teams[1].teamName, 2)}
                <span className="text-xs font-extrabold text-slate-800 dark:text-slate-200 block truncate leading-tight mt-1.5 w-full text-center" title={currentTop3Teams[1].teamName}>
                  {currentTop3Teams[1].teamName}
                </span>
                <span className="font-mono text-xs font-bold text-blue-600 dark:text-blue-400 block leading-tight mt-1">
                  {currentTop3Teams[1].totalScore} {language === "en" ? "pts" : "đ"}
                </span>
              </div>
              {/* Podium Column Box */}
              <div className="w-full bg-gradient-to-t from-slate-200 via-slate-150 to-slate-100/90 dark:from-slate-800 dark:to-slate-700/80 border-t-2 border-slate-300 h-24 rounded-t-xl shadow-lg flex items-center justify-center relative">
                <span className="font-black text-5xl font-mono text-slate-400/30">2</span>
                <span className="absolute bottom-2 text-[10px] font-black uppercase text-slate-500">{language === "en" ? "2nd Place" : "Hạng Nhì"}</span>
              </div>
            </div>

            {/* 1st PLACE TEAM - GOLD PODIUM (CENTER, TALLEST) */}
            <div className="flex flex-col items-center flex-1 max-w-[150px] z-20 -mx-1">
              {/* Cup & Team details */}
              <div className="text-center mb-3 px-1 w-full flex flex-col items-center">
                {getTeamAvatar(currentTop3Teams[0].teamName, 1)}
                <span className="text-sm font-black text-slate-900 dark:text-slate-101 block truncate leading-tight tracking-tight mt-1.5 w-full text-center" title={currentTop3Teams[0].teamName}>
                  {currentTop3Teams[0].teamName}
                </span>
                <span className="font-mono text-sm font-extrabold text-amber-600 block leading-tight mt-1">
                  {currentTop3Teams[0].totalScore} {language === "en" ? "pts" : "đ"}
                </span>
              </div>
              {/* Podium Column Box */}
              <div className="w-full bg-gradient-to-t from-amber-400/90 via-amber-300/85 to-amber-200/90 border-t-4 border-amber-400 h-36 rounded-t-2.5xl shadow-xl flex items-center justify-center relative ring-4 ring-amber-500/10">
                <span className="font-black text-6xl font-mono text-amber-600/40">1</span>
                <span className="absolute bottom-2 text-xs font-black uppercase text-amber-700 flex items-center gap-1">
                  <Star className="w-3.5 h-3.5 fill-amber-500 stroke-amber-500" /> {language === "en" ? "Champion" : "Quán Quân"} <Star className="w-3.5 h-3.5 fill-amber-500 stroke-amber-500" />
                </span>
              </div>
            </div>

            {/* 3rd PLACE TEAM - BRONZE PODIUM (RIGHT, SHORTEST) */}
            <div className="flex flex-col items-center flex-1 max-w-[130px] z-10">
              {/* Cup & Team details */}
              <div className="text-center mb-1 px-1 w-full flex flex-col items-center">
                {getTeamAvatar(currentTop3Teams[2].teamName, 3)}
                <span className="text-xs font-extrabold text-slate-800 dark:text-slate-200 block truncate leading-tight mt-1.5 w-full text-center" title={currentTop3Teams[2].teamName}>
                  {currentTop3Teams[2].teamName}
                </span>
                <span className="font-mono text-xs font-bold text-blue-600 dark:text-blue-400 block leading-tight mt-1">
                  {currentTop3Teams[2].totalScore} {language === "en" ? "pts" : "đ"}
                </span>
              </div>
              {/* Podium Column Box */}
              <div className="w-full bg-gradient-to-t from-amber-800/15 via-amber-700/10 to-amber-600/10 dark:from-slate-850 dark:to-slate-800/80 border-t-2 border-amber-700/30 h-16 rounded-t-xl shadow-lg flex items-center justify-center relative">
                <span className="font-black text-4xl font-mono text-amber-700/20">3</span>
                <span className="absolute bottom-2 text-[10px] font-black uppercase text-amber-800/60 font-sans">{language === "en" ? "3rd Place" : "Hạng Ba"}</span>
              </div>
            </div>
          </div>

          <div className="mt-4 text-center">
            <span className="text-[10px] text-gray-400 italic block">
              {tournamentType === "individual"
                ? (language === "en" ? "Accumulated score from all individual athletes belonging to each roster/club." : "Thành tích cộng tích luỹ điểm từ tất cả vận động viên cá nhân thuộc mỗi đội hình/câu lạc bộ.")
                : (language === "en" ? "Scores only accumulated from players checked as official roster belonging to each Survival team." : "Thành tích chỉ cộng tích luỹ điểm từ các đấu thủ được tick bắn chính thức thuộc mỗi đội hình Trụ Lại Cuối Cùng.")}
            </span>
          </div>
        </div>

      </div>
  );
}
