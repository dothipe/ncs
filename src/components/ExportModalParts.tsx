import { Download, Info, Loader2, Share2, Shield, Smartphone, Sparkles, Star, Target, Trophy, Users, X } from "lucide-react";
import { VSCLogo } from "./VSCLogo";
import { getHitCount } from "../utils/qualification";

/** Trang bảng điểm đồng đội khi xuất */
export function ExScoringTeamPages(props: Record<string, any>) {
  const { activeAthletesTeam, actualTeamDistances, actualTeamShotsCount, aspectRatio, effectiveDirectMaxPointsTeam, effectiveShotsCountTeam, getAvatar, getLeaderboardHitCountTeam, matchName, paginatedScoringTeamVisible, selectedTabs, teamIsDirectMode } = props;
  return (
    <>{selectedTabs.scoringTeam && activeAthletesTeam.length > 0 && paginatedScoringTeamVisible.map((chunk, chunkIdx) => {
          const totalPages = paginatedScoringTeamVisible.length;
          const effectiveShotsCount = effectiveShotsCountTeam;
          const effectiveDirectMaxPoints = effectiveDirectMaxPointsTeam;
          return (
            <div 
              key={`scoring-team-${chunkIdx}`}
              id={`export-scoring-team-${chunkIdx + 1}`}
              data-export-page="scoring-team"
              className={`${aspectRatio === "16:9" ? "w-[1422px] h-[800px]" : "w-[800px] h-[1422px]"} bg-slate-50 text-slate-900 flex flex-col justify-between overflow-hidden relative shadow-2xl shrink-0`}
              style={{ width: aspectRatio === "16:9" ? "1422px" : "800px", height: aspectRatio === "16:9" ? "800px" : "1422px" }}
            >
              {/* Overlay graphics */}
              <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(99,102,241,0.06),transparent_60%)] z-0" />
              <div className="absolute inset-0 bg-[radial-gradient(circle_at_bottom_left,rgba(59,130,246,0.04),transparent_50%15)] z-0" />

              {/* Poster Header */}
              <div className="h-[140px] bg-gradient-to-r from-indigo-900 via-indigo-950 to-indigo-900 border-b border-indigo-200 px-8 flex items-center justify-between shrink-0 relative z-10 shadow-sm text-white">
                <div className="flex items-center gap-4">
                  <div className="bg-white/10 p-1.5 rounded-2xl border border-white/20 shrink-0 shadow-sm">
                    <VSCLogo size={50} />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-[9px] uppercase font-serif font-black tracking-widest bg-amber-450 text-slate-950 px-2 rounded-full leading-none py-0.5">
                        VSC OFFICIAL
                      </span>
                      <span className="text-[9.5px] uppercase font-mono tracking-widest text-indigo-305 font-black leading-none">
                        DETAILS REPORT
                      </span>
                    </div>
                    <h1 className="text-sm font-black text-white uppercase tracking-tight leading-tight mt-1 truncate max-w-[420px]">
                      {matchName}
                    </h1>
                  </div>
                </div>
                <div className="text-right">
                  <span className="text-[10px] font-black text-amber-300 uppercase font-mono tracking-widest block">
                    GHI ĐIỂM TEAM CHI TIẾT (ĐỒNG ĐỘI)
                  </span>
                  <span className="text-[10px] text-indigo-150 font-bold block mt-0.5 font-sans">
                    {new Date().toLocaleDateString("vi-VN")} {new Date().toLocaleTimeString("vi-VN", { hour: '2-digit', minute: '2-digit' })}
                  </span>
                </div>
              </div>

              {/* Poster Main Body content inside */}
              <div className="flex-1 p-8 flex flex-col gap-3.5 relative z-10 justify-start overflow-hidden">
                
                {/* Title */}
                <div className="text-center bg-indigo-50 border border-indigo-100 p-3 rounded-2xl shrink-0">
                  <h3 className="text-xs font-black uppercase text-indigo-900 tracking-wider font-sans">
                    {`Sổ Điểm Chi Tiết Thử Thách Team - Trang ${chunkIdx + 1}`}
                  </h3>
                </div>

                {/* Athlete Detail Cards list */}
                <div className={`flex-1 overflow-hidden py-1 ${aspectRatio === "16:9" ? "grid grid-cols-2 gap-4 auto-rows-max justify-start items-start" : "flex flex-col gap-3.5 justify-start"}`}>
                  {chunk.map((ath, idx) => {
                    // Pre-calc total score & hits using team settings
                    let totalScore = 0;
                    let totalHits = 0;
                    actualTeamDistances.forEach((dist) => {
                      const hits = ath.scores?.[dist.id] || [];
                      const hCount = getLeaderboardHitCountTeam(hits);
                      totalScore += hCount * dist.multiplier;
                      totalHits += hCount;
                    });

                    // Filter only active distances with recorded score
                    const activeDistances = actualTeamDistances.filter((dist) => {
                      const hits = ath.scores?.[dist.id];
                      return hits && hits.length > 0 && hits.some(v => v !== null && v !== undefined);
                    });
                    
                    const renderDists = activeDistances.length > 0 ? activeDistances : (actualTeamDistances.length > 0 ? [actualTeamDistances[0]] : []);

                    let accuracy = 0;
                    if (teamIsDirectMode && effectiveDirectMaxPoints !== undefined && effectiveDirectMaxPoints > 0) {
                      const totalPossiblePoints = effectiveDirectMaxPoints * renderDists.reduce((sum, d) => sum + d.multiplier, 0);
                      accuracy = totalPossiblePoints > 0 ? (totalScore / totalPossiblePoints) * 100 : 0;
                    } else {
                      const totalPossibleShots = renderDists.length * effectiveShotsCount;
                      accuracy = totalPossibleShots > 0 ? (totalHits / totalPossibleShots) * 100 : 0;
                    }

                    return (
                      <div 
                        key={`exp-sc-team-${ath.id || "ath"}-${idx}`}
                        className="bg-white border border-slate-200 p-4 rounded-3xl flex flex-col gap-3 shrink-0 w-full justify-between relative overflow-hidden shadow-sm transition-all"
                      >
                        {/* Athlete header card */}
                        <div className="flex justify-between items-center shrink-0 border-b border-dashed border-slate-150 pb-2.5">
                          <div className="flex items-center gap-3.5 min-w-0">
                            {getAvatar(ath.name, ath.gender, ath.avatarUrl, "w-10 h-10 border-2 border-indigo-200 shadow-sm bg-white")}
                            <div className="min-w-0">
                              <h4 className="text-xs font-black text-slate-800 block truncate leading-none">{ath.name}</h4>
                              <span className="text-[10px] text-slate-450 font-bold block mt-1.5 uppercase leading-none truncate max-w-[200px]">
                                {ath.team || "Tuyển Thủ Tự Do"} &bull; ID: {ath.id}
                              </span>
                            </div>
                          </div>

                          <div className="text-right shrink-0">
                            <span className="text-xs font-black font-semibold text-indigo-600 block leading-none font-sans">
                              {totalScore} ĐIỂM
                            </span>
                            <span className="text-[9.5px] font-black font-mono text-emerald-600 block leading-none mt-1">
                              {accuracy.toFixed(1)}% ({totalHits}/{renderDists.length * effectiveShotsCount})
                            </span>
                          </div>
                        </div>

                        {/* Scores breakdown rows stacked vertically */}
                        <div className="flex flex-col gap-2">
                          {renderDists.map((dist) => {
                            const hits = ath.scores?.[dist.id] || [];
                            const hitCount = getHitCount(hits);
                            const score = hitCount * dist.multiplier;

                            return (
                              <div 
                                key={dist.id} 
                                className="bg-slate-50 border border-slate-150 p-2 rounded-2xl flex items-center justify-between gap-4 shadow-sm"
                              >
                                <div className="flex flex-col shrink-0 text-left">
                                  <span className="text-[10px] font-black text-slate-800 uppercase tracking-wide">
                                    Cự ly {dist.distance} (x{dist.multiplier})
                                  </span>
                                  <span className="text-[9px] text-indigo-600 font-extrabold mt-0.5">
                                    {teamIsDirectMode ? `Điểm số ${hitCount}/${effectiveShotsCount}` : `Trúng ${hitCount}/${actualTeamShotsCount}`}
                                  </span>
                                </div>
                                
                                <div className="flex-1 flex justify-center overflow-x-auto py-0.5 scrollbar-thin">
                                  <div className="flex gap-1 justify-center items-center">
                                    {Array(effectiveShotsCount).fill(null).map((_, shotIdx) => {
                                      const hit = hits[shotIdx];
                                      let circleBgClass = "bg-white border-slate-205 text-slate-400";
                                      if (hit === true) circleBgClass = "bg-emerald-500 border-emerald-600 text-white font-extrabold shadow shadow-emerald-700/30";
                                      else if (hit === false) circleBgClass = "bg-red-50 border-red-150 text-red-500/70";
                                      else if (typeof hit === "number") {
                                        circleBgClass = hit > 0 
                                          ? "bg-indigo-500 border-indigo-600 text-white font-black shadow-sm" 
                                          : "bg-slate-100 border-slate-205 text-slate-400";
                                      }
                                      
                                      return (
                                        <div 
                                          key={shotIdx}
                                          className={`w-[20px] h-[20px] rounded text-[9px] font-mono font-black flex items-center justify-center border leading-none shrink-0 ${circleBgClass}`}
                                        >
                                          {typeof hit === "number" ? hit : (hit === true ? "✓" : (hit === false ? "✕" : shotIdx + 1))}
                                        </div>
                                      );
                                    })}
                                  </div>
                                </div>

                                <div className="shrink-0 text-right">
                                  <span className="text-[10px] font-black font-mono px-2 py-1 rounded-xl bg-indigo-50 border border-indigo-150 text-indigo-600 shadow-sm block">
                                    +{score}đ
                                  </span>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })}
                </div>

              </div>

              {/* Poster Footer */}
              <div className="h-[100px] bg-indigo-950 border-t border-indigo-900 px-8 flex items-center justify-between shrink-0 relative z-10 text-indigo-200">
                <span className="text-[11px] text-indigo-200 font-bold max-w-[480px]">
                  Ứng dụng tính điểm Ná Slingshot chính thức • Kênh truyền thông: vsc.vietnamslingshot
                </span>
                <div className="flex items-center gap-2 shrink-0">
                  <span className="text-[10px] uppercase font-mono tracking-widest text-indigo-300 font-black">
                     Trang {chunkIdx + 1} / {totalPages}
                  </span>
                </div>
              </div>
            </div>
          );
        })}</>
  );
}

/** Trang bảng điểm cá nhân khi xuất */
export function ExScoringIndividualPages(props: Record<string, any>) {
  const { actualIndDistances, aspectRatio, athletes, competitionMode, effectiveDirectMaxPointsIndividual, effectiveShotsCountIndividual, getAvatar, getLeaderboardHitCountIndividual, indIsDirectMode, isDirectMode, matchName, paginatedScoringIndividualVisible, selectedTabs, shotsCount } = props;
  return (
    <>{selectedTabs.scoringIndividual && athletes.length > 0 && paginatedScoringIndividualVisible.map((chunk, chunkIdx) => {
          const totalPages = paginatedScoringIndividualVisible.length;
          const effectiveShotsCount = effectiveShotsCountIndividual;
          const effectiveDirectMaxPoints = effectiveDirectMaxPointsIndividual;
          return (
            <div 
              key={`scoring-ind-${chunkIdx}`}
              id={`export-scoring-individual-${chunkIdx + 1}`}
              data-export-page="scoring-individual"
              className={`${aspectRatio === "16:9" ? "w-[1422px] h-[800px]" : "w-[800px] h-[1422px]"} bg-slate-50 text-slate-900 flex flex-col justify-between overflow-hidden relative shadow-2xl shrink-0`}
              style={{ width: aspectRatio === "16:9" ? "1422px" : "800px", height: aspectRatio === "16:9" ? "800px" : "1422px" }}
            >
              {/* Overlay graphics */}
              <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(99,102,241,0.06),transparent_60%)] z-0" />
              <div className="absolute inset-0 bg-[radial-gradient(circle_at_bottom_left,rgba(59,130,246,0.04),transparent_50%15)] z-0" />

              {/* Poster Header */}
              <div className="h-[140px] bg-gradient-to-r from-indigo-900 via-indigo-950 to-indigo-900 border-b border-indigo-200 px-8 flex items-center justify-between shrink-0 relative z-10 shadow-sm text-white">
                <div className="flex items-center gap-4">
                  <div className="bg-white/10 p-1.5 rounded-2xl border border-white/20 shrink-0 shadow-sm">
                    <VSCLogo size={50} />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-[9px] uppercase font-serif font-black tracking-widest bg-amber-450 text-slate-950 px-2 rounded-full leading-none py-0.5">
                        VSC OFFICIAL
                      </span>
                      <span className="text-[9.5px] uppercase font-mono tracking-widest text-indigo-305 font-black leading-none">
                        DETAILS REPORT
                      </span>
                    </div>
                    <h1 className="text-sm font-black text-white uppercase tracking-tight leading-tight mt-1 truncate max-w-[420px]">
                      {matchName}
                    </h1>
                  </div>
                </div>
                <div className="text-right">
                  <span className="text-[10px] font-black text-amber-300 uppercase font-mono tracking-widest block">
                    {competitionMode === "team" ? "GHI ĐIỂM TEAM CHI TIẾT" : "GHI ĐIỂM CHI TIẾT"}
                  </span>
                  <span className="text-[10px] text-indigo-150 font-bold block mt-0.5 font-sans">
                    {new Date().toLocaleDateString("vi-VN")} {new Date().toLocaleTimeString("vi-VN", { hour: '2-digit', minute: '2-digit' })}
                  </span>
                </div>
              </div>

              {/* Poster Main Body content inside */}
              <div className="flex-1 p-8 flex flex-col gap-3.5 relative z-10 justify-start overflow-hidden">
                
                {/* Title */}
                <div className="text-center bg-indigo-50 border border-indigo-100 p-3 rounded-2xl shrink-0">
                  <h3 className="text-xs font-black uppercase text-indigo-900 tracking-wider font-sans">
                    {`Sổ Điểm Chi Tiết Cá Nhân - Trang ${chunkIdx + 1}`}
                  </h3>
                </div>

                {/* Athlete Detail Cards list (Dynamic card sizes. Vòng nào vđv không ghi nhận điểm thì không đưa vào) */}
                <div className={`flex-1 overflow-hidden py-1 ${aspectRatio === "16:9" ? "grid grid-cols-2 gap-4 auto-rows-max justify-start items-start" : "flex flex-col gap-3.5 justify-start"}`}>
                  {chunk.map((ath, idx) => {
                    // Pre-calc total score & hits
                    let totalScore = 0;
                    let totalHits = 0;
                    actualIndDistances.forEach((dist) => {
                      const hits = ath.scores?.[dist.id] || [];
                      const hCount = getLeaderboardHitCountIndividual(hits);
                      totalScore += hCount * dist.multiplier;
                      totalHits += hCount;
                    });

                    // Filter only active distances with recorded score
                    const activeDistances = actualIndDistances.filter((dist) => {
                      const hits = ath.scores?.[dist.id];
                      return hits && hits.length > 0 && hits.some(v => v !== null && v !== undefined);
                    });
                    
                    const renderDists = activeDistances.length > 0 ? activeDistances : (actualIndDistances.length > 0 ? [actualIndDistances[0]] : []);

                    let accuracy = 0;
                    if (indIsDirectMode && effectiveDirectMaxPoints !== undefined && effectiveDirectMaxPoints > 0) {
                      const totalPossiblePoints = effectiveDirectMaxPoints * renderDists.reduce((sum, d) => sum + d.multiplier, 0);
                      accuracy = totalPossiblePoints > 0 ? (totalScore / totalPossiblePoints) * 100 : 0;
                    } else {
                      const totalPossibleShots = renderDists.length * effectiveShotsCount;
                      accuracy = totalPossibleShots > 0 ? (totalHits / totalPossibleShots) * 100 : 0;
                    }

                    return (
                      <div 
                        key={`exp-sc-ind-${ath.id || "ath"}-${idx}`}
                        className="bg-white border border-slate-200 p-4 rounded-3xl flex flex-col gap-3 shrink-0 w-full justify-between relative overflow-hidden shadow-sm transition-all"
                      >
                        {/* Athlete header card */}
                        <div className="flex justify-between items-center shrink-0 border-b border-dashed border-slate-150 pb-2.5">
                          <div className="flex items-center gap-3.5 min-w-0">
                            {getAvatar(ath.name, ath.gender, ath.avatarUrl, "w-10 h-10 border-2 border-indigo-200 shadow-sm bg-white")}
                            <div className="min-w-0">
                              <h4 className="text-xs font-black text-slate-800 block truncate leading-none">{ath.name}</h4>
                              <span className="text-[10px] text-slate-450 font-bold block mt-1.5 uppercase leading-none truncate max-w-[200px]">
                                {ath.team || "Tuyển Thủ Tự Do"} &bull; ID: {ath.id}
                              </span>
                            </div>
                          </div>

                          <div className="text-right shrink-0">
                            <span className="text-xs font-black font-semibold text-indigo-600 block leading-none font-sans">
                              {totalScore} ĐIỂM
                            </span>
                            <span className="text-[9.5px] font-black font-mono text-emerald-600 block leading-none mt-1">
                              {accuracy.toFixed(1)}% ({totalHits}/{renderDists.length * effectiveShotsCount})
                            </span>
                          </div>
                        </div>

                        {/* Scores breakdown rows stacked vertically */}
                        <div className="flex flex-col gap-2">
                          {renderDists.map((dist) => {
                            const hits = ath.scores?.[dist.id] || [];
                            const hitCount = getHitCount(hits);
                            const score = hitCount * dist.multiplier;

                            return (
                              <div 
                                key={dist.id} 
                                className="bg-slate-50 border border-slate-150 p-2 rounded-2xl flex items-center justify-between gap-4 shadow-sm"
                              >
                                {/* Left: Distance info & score */}
                                <div className="flex flex-col shrink-0 text-left">
                                  <span className="text-[10px] font-black text-slate-800 uppercase tracking-wide">
                                    Cự ly {dist.distance} (x{dist.multiplier})
                                  </span>
                                  <span className="text-[9px] text-indigo-600 font-extrabold mt-0.5">
                                    {isDirectMode ? `Điểm số ${hitCount}/${effectiveShotsCount}` : `Trúng ${hitCount}/${shotsCount}`}
                                  </span>
                                </div>
                                
                                {/* Center: Checked targets circles representation */}
                                <div className="flex-1 flex justify-center overflow-x-auto py-0.5 scrollbar-thin">
                                  <div className="flex gap-1 justify-center items-center">
                                    {Array(effectiveShotsCount).fill(null).map((_, shotIdx) => {
                                      const hit = hits[shotIdx];
                                      let circleBgClass = "bg-white border-slate-200 text-slate-400";
                                      if (hit === true) circleBgClass = "bg-emerald-500 border-emerald-600 text-white font-extrabold shadow shadow-emerald-700/30";
                                      else if (hit === false) circleBgClass = "bg-red-50 border-red-150 text-red-500/70";
                                      else if (typeof hit === "number") {
                                        circleBgClass = hit > 0 
                                          ? "bg-indigo-500 border-indigo-600 text-white font-black shadow-sm" 
                                          : "bg-slate-100 border-slate-200 text-slate-400";
                                      }
                                      
                                      return (
                                        <div 
                                          key={shotIdx}
                                          className={`w-[20px] h-[20px] rounded text-[9px] font-mono font-black flex items-center justify-center border leading-none shrink-0 ${circleBgClass}`}
                                        >
                                          {typeof hit === "number" ? hit : (hit === true ? "✓" : (hit === false ? "✕" : shotIdx + 1))}
                                        </div>
                                      );
                                    })}
                                  </div>
                                </div>

                                {/* Right: Total score check badge */}
                                <div className="shrink-0 text-right">
                                  <span className="text-[10px] font-black font-mono px-2 py-1 rounded-xl bg-indigo-50 border border-indigo-150 text-indigo-600 shadow-sm block">
                                    +{score}đ
                                  </span>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })}
                </div>

              </div>

              {/* Poster Footer */}
              <div className="h-[100px] bg-indigo-950 border-t border-indigo-900 px-8 flex items-center justify-between shrink-0 relative z-10 text-indigo-200">
                <span className="text-[11px] text-indigo-200 font-bold max-w-[480px]">
                  Ứng dụng tính điểm Ná Slingshot chính thức • Kênh truyền thông: vsc.vietnamslingshot
                </span>
                <div className="flex items-center gap-2 shrink-0">
                  <span className="text-[10px] uppercase font-mono tracking-widest text-indigo-300 font-black">
                    Trang {chunkIdx + 1} / {totalPages}
                  </span>
                </div>
              </div>
            </div>
          );
        })}</>
  );
}

/** Trang tổng quan khi xuất */
export function ExDashboardPages(props: Record<string, any>) {
  const { actualTeamDistances, aspectRatio, athletes, dashboardHighlights, getAvatar, leaderboardDataIndividual, matchName, selectedTabs, teamsDataTeam } = props;
  return (
    <>{selectedTabs.dashboard && athletes.length > 0 && (() => {
          // Extract top 3 individual athletes safely - ALWAYS from Individual Leaderboard
          const bestIndividual_1 = leaderboardDataIndividual[0] || null;
          const bestIndividual_2 = leaderboardDataIndividual[1] || null;
          const bestIndividual_3 = leaderboardDataIndividual[2] || null;

          // Extract top 3 teams safely - ALWAYS from Team Environment (Trụ Lại Cuối Cùng)
          const bestTeam_1 = teamsDataTeam[0] || null;
          const bestTeam_2 = teamsDataTeam[1] || null;
          const bestTeam_3 = teamsDataTeam[2] || null;

          // Fetch top scorers details for team podium
          const shooter1 = bestTeam_1?.members[0] ? athletes.find(a => a.id === bestTeam_1.members[0].id) : null;
          const shooter2 = bestTeam_2?.members[0] ? athletes.find(a => a.id === bestTeam_2.members[0].id) : null;
          const shooter3 = bestTeam_3?.members[0] ? athletes.find(a => a.id === bestTeam_3.members[0].id) : null;

          // Calculate registered clubs
          const registeredClubs = Array.from(new Set(athletes.map(a => a.team?.trim()).filter(Boolean)));
          const registeredClubsCount = registeredClubs.length || 0;

          // Declare individual podium block as a reusable JSX element
          const individualPodiumNode = (
            <div className="bg-white border border-slate-200 p-4 rounded-3xl flex flex-col justify-between h-full relative shadow-sm">
              <div className="flex items-center gap-1.5 border-b border-slate-100 pb-2 shrink-0">
                <Trophy className="w-4 h-4 text-amber-500 animate-pulse" />
                <div>
                  <h3 className="text-xs font-black uppercase text-slate-800 tracking-wider">Bảng Vàng Cá Nhân</h3>
                  <span className="text-[8px] text-slate-500 block font-semibold leading-none mt-0.5">Top 3 Xạ Thủ sở hữu phong độ ấn tượng</span>
                </div>
              </div>

              <div className="flex items-end justify-center pt-8 pb-1 px-1 bg-gradient-to-b from-transparent to-slate-50 rounded-2xl flex-1 mt-1">
                {/* 2nd Place */}
                {bestIndividual_2 && (
                  <div className="flex flex-col items-center flex-1 max-w-[105px] z-10 animate-fade-in">
                    <div className="text-center mb-1 flex flex-col items-center w-full min-h-[90px] justify-end">
                      <div className="relative">
                        {getAvatar(bestIndividual_2.name, bestIndividual_2.gender, bestIndividual_2.avatarUrl, "w-10 h-10 border-2 border-slate-305 bg-white shadow-sm")}
                        <div className="absolute -top-1 -right-1 bg-slate-200 text-slate-800 rounded-full w-4.5 h-4.5 flex items-center justify-center border border-white text-[9px] font-black font-sans shadow-sm">
                          2
                        </div>
                      </div>
                      <span className="text-[10px] font-black text-slate-700 block truncate leading-tight mt-1 w-full text-center">{bestIndividual_2.name}</span>
                      <span className="text-[8px] text-slate-450 block truncate leading-none w-full text-center mt-0.5">{bestIndividual_2.team || "Tự Do"}</span>
                      <span className="font-mono text-[10px] font-black text-indigo-600 block mt-0.5">{bestIndividual_2.totalScore} đ</span>
                    </div>
                    <div className="w-full bg-gradient-to-t from-slate-200 via-slate-100 to-slate-50 border-t-2 border-slate-300 h-14 rounded-t-xl shadow flex items-center justify-center relative">
                      <span className="font-black text-2xl font-mono text-slate-300/40">2</span>
                    </div>
                  </div>
                )}

                {/* 1st Place */}
                {bestIndividual_1 && (
                  <div className="flex flex-col items-center flex-1 max-w-[125px] z-20 -mx-1">
                    <div className="text-center mb-1 flex flex-col items-center w-full min-h-[105px] justify-end">
                      <div className="relative">
                        <div className="absolute -top-2.5 left-1/2 -translate-x-1/2 text-amber-500 drop-shadow-sm scale-90">👑</div>
                        {getAvatar(bestIndividual_1.name, bestIndividual_1.gender, bestIndividual_1.avatarUrl, "w-12 h-12 border-2 border-amber-400 bg-white shadow-md")}
                        <div className="absolute -top-1 -right-1 bg-amber-400 text-amber-950 rounded-full w-5 h-5 flex items-center justify-center border border-white text-[10px] font-black font-sans shadow-md">
                          1
                        </div>
                      </div>
                      <span className="text-[11px] font-black text-slate-900 block truncate leading-tight mt-1.5 w-full text-center">{bestIndividual_1.name}</span>
                      <span className="text-[8px] text-slate-500 block truncate leading-none w-full text-center mt-0.5">{bestIndividual_1.team || "Tự Do"}</span>
                      <span className="font-mono text-[11px] font-black text-amber-600 block mt-0.5">{bestIndividual_1.totalScore} đ</span>
                    </div>
                    <div className="w-full bg-gradient-to-t from-amber-400 via-amber-300 to-amber-100 border-t-2 border-amber-400 h-[76px] rounded-t-xl shadow-md flex items-center justify-center relative">
                      <span className="font-black text-3xl font-mono text-amber-500/25">1</span>
                    </div>
                  </div>
                )}

                {/* 3rd Place */}
                {bestIndividual_3 && (
                  <div className="flex flex-col items-center flex-1 max-w-[105px] z-10">
                    <div className="text-center mb-1 flex flex-col items-center w-full min-h-[90px] justify-end">
                      <div className="relative">
                        {getAvatar(bestIndividual_3.name, bestIndividual_3.gender, bestIndividual_3.avatarUrl, "w-9 h-9 border-2 border-orange-300 bg-white shadow-sm")}
                        <div className="absolute -top-1 -right-1 bg-orange-200 text-orange-950 rounded-full w-4.5 h-4.5 flex items-center justify-center border border-white text-[9px] font-black font-sans shadow-sm">
                          3
                        </div>
                      </div>
                      <span className="text-[9.5px] font-black text-slate-750 block truncate leading-tight mt-1 w-full text-center">{bestIndividual_3.name}</span>
                      <span className="text-[8px] text-slate-450 block truncate leading-none w-full text-center mt-0.5">{bestIndividual_3.team || "Tự Do"}</span>
                      <span className="font-mono text-[10px] font-black text-indigo-550 block mt-0.5">{bestIndividual_3.totalScore} đ</span>
                    </div>
                    <div className="w-full bg-gradient-to-t from-orange-200 via-orange-100 to-orange-50/50 border-t-2 border-orange-300 h-10 rounded-t-xl shadow flex items-center justify-center relative">
                      <span className="font-black text-xl font-mono text-orange-400/25">3</span>
                    </div>
                  </div>
                )}
              </div>
            </div>
          );

          // Declare team podium block as a reusable JSX element
          const teamPodiumNode = (
            <div className="bg-white border border-slate-200 p-4 rounded-3xl flex flex-col justify-between h-full relative shadow-sm">
              <div className="flex items-center gap-1.5 border-b border-slate-100 pb-2 shrink-0">
                <Shield className="w-4 h-4 text-indigo-505" />
                <div>
                  <h3 className="text-xs font-black uppercase text-slate-800 tracking-wider">Bảng Vàng Đồng Đội</h3>
                  <span className="text-[8px] text-slate-500 block font-semibold leading-none mt-0.5">Xếp hạng bệ vinh quang các CLB</span>
                </div>
              </div>

              <div className="flex items-end justify-center pt-8 pb-1 px-1 bg-gradient-to-b from-transparent to-slate-50 rounded-2xl flex-1 mt-1">
                {/* 2nd Place Team */}
                {bestTeam_2 && (
                  <div className="flex flex-col items-center flex-1 max-w-[105px] z-10">
                    <div className="text-center mb-1 flex flex-col items-center w-full min-h-[90px] justify-end">
                      <div className="relative">
                        {getAvatar(shooter2 ? shooter2.name : "", shooter2 ? shooter2.gender : undefined, shooter2 ? shooter2.avatarUrl : undefined, "w-10 h-10 border-2 border-slate-300 bg-white shadow-sm")}
                        <div className="absolute -top-1 -right-1 bg-slate-200 text-slate-800 rounded-full w-4.5 h-4.5 flex items-center justify-center border border-white text-[9px] font-black font-sans shadow-sm">
                          2
                        </div>
                      </div>
                      <span className="text-[10px] font-black text-slate-700 block truncate leading-tight mt-1 w-full text-center">{bestTeam_2.teamName}</span>
                      <span className="text-[8px] text-slate-450 block truncate leading-none w-full text-center mt-0.5">Chủ lực: {shooter2 ? shooter2.name.split(" ").slice(-1)[0] : "Chưa rõ"}</span>
                      <span className="font-mono text-[10px] font-black text-indigo-600 block mt-0.5">{bestTeam_2.totalScore} đ</span>
                      <span className="text-[8.5px] font-bold text-slate-500 block leading-none mt-1">Trụ: {bestTeam_2.survivalVal === actualTeamDistances.length ? "Chung cuộc" : `Vòng ${bestTeam_2.survivalVal + 1}`}</span>
                    </div>
                    <div className="w-full bg-gradient-to-t from-slate-200 via-slate-100 to-slate-50 border-t-2 border-slate-300 h-14 rounded-t-xl shadow flex items-center justify-center relative">
                      <span className="font-black text-2xl font-mono text-slate-300/40">2</span>
                    </div>
                  </div>
                )}

                {/* 1st Place Team */}
                {bestTeam_1 && (
                  <div className="flex flex-col items-center flex-1 max-w-[125px] z-20 -mx-1">
                    <div className="text-center mb-1 flex flex-col items-center w-full min-h-[105px] justify-end">
                      <div className="relative">
                        <div className="absolute -top-2.5 left-1/2 -translate-x-1/2 text-indigo-500 drop-shadow-sm scale-90">🏆</div>
                        {getAvatar(shooter1 ? shooter1.name : "", shooter1 ? shooter1.gender : undefined, shooter1 ? shooter1.avatarUrl : undefined, "w-12 h-12 border-2 border-amber-400 bg-white shadow-md")}
                        <div className="absolute -top-1 -right-1 bg-amber-400 text-amber-950 rounded-full w-5 h-5 flex items-center justify-center border border-white text-[10px] font-black font-sans shadow-md">
                          1
                        </div>
                      </div>
                      <span className="text-[11px] font-black text-slate-900 block truncate leading-tight mt-1.5 w-full text-center">{bestTeam_1.teamName}</span>
                      <span className="text-[8px] text-indigo-600 block truncate leading-none w-full text-center mt-0.5">Chủ lực: {shooter1 ? shooter1.name.split(" ").slice(-1)[0] : "Chưa rõ"}</span>
                      <span className="font-mono text-[11px] font-black text-amber-600 block mt-0.5">{bestTeam_1.totalScore} đ</span>
                      <span className="text-[9px] font-black text-indigo-650 block leading-none mt-1">Trụ: {bestTeam_1.survivalVal === actualTeamDistances.length ? "Chung cuộc" : `Vòng ${bestTeam_1.survivalVal + 1}`}</span>
                    </div>
                    <div className="w-full bg-gradient-to-t from-indigo-600 via-indigo-500 to-indigo-100 border-t-2 border-indigo-400 h-[76px] rounded-t-xl shadow-md flex items-center justify-center relative">
                      <span className="font-black text-3xl font-mono text-indigo-500/20">1</span>
                    </div>
                  </div>
                )}

                {/* 3rd Place Team */}
                {bestTeam_3 && (
                  <div className="flex flex-col items-center flex-1 max-w-[105px] z-10">
                    <div className="text-center mb-1 flex flex-col items-center w-full min-h-[90px] justify-end">
                      <div className="relative">
                        {getAvatar(shooter3 ? shooter3.name : "", shooter3 ? shooter3.gender : undefined, shooter3 ? shooter3.avatarUrl : undefined, "w-9 h-9 border-2 border-orange-300 bg-white shadow-sm")}
                        <div className="absolute -top-1 -right-1 bg-orange-200 text-orange-955 rounded-full w-4.5 h-4.5 flex items-center justify-center border border-white text-[9px] font-black font-sans shadow-sm">
                          3
                        </div>
                      </div>
                      <span className="text-[9.5px] font-black text-slate-700 block truncate leading-tight mt-1 w-full text-center">{bestTeam_3.teamName}</span>
                      <span className="text-[8px] text-slate-500 block truncate leading-none w-full text-center mt-0.5">Chủ lực: {shooter3 ? shooter3.name.split(" ").slice(-1)[0] : "Chưa rõ"}</span>
                      <span className="font-mono text-[10px] font-black text-indigo-550 block mt-0.5">{bestTeam_3.totalScore} đ</span>
                      <span className="text-[8.5px] font-bold text-slate-500 block leading-none mt-1">Trụ: {bestTeam_3.survivalVal === actualTeamDistances.length ? "Chung cuộc" : `Vòng ${bestTeam_3.survivalVal + 1}`}</span>
                    </div>
                    <div className="w-full bg-gradient-to-t from-orange-200 via-orange-100 to-orange-50/50 border-t-2 border-orange-300 h-10 rounded-t-xl shadow flex items-center justify-center relative">
                      <span className="font-black text-xl font-mono text-orange-400/25">3</span>
                    </div>
                  </div>
                )}
              </div>
            </div>
          );

          // Declare Top 10 Athletes standings block as a reusable JSX element (strictly without avatars)
          const top10StandingsNode = (
            <div className="bg-white border border-slate-200 rounded-3xl px-5 py-4 h-full flex flex-col justify-start overflow-hidden shadow-sm">
              <h3 className="text-[11px] font-black uppercase text-indigo-650 tracking-wider flex items-center gap-1.5 mb-2.5 shrink-0">
                <Star className="w-4 h-4 fill-amber-400 text-amber-500 stroke-none" />
                Top 10 Tổng Hợp Đấu Thủ Lực Vương
              </h3>
              
              <div className="flex-1 overflow-hidden border border-slate-200 rounded-xl bg-white shadow-inner">
                <table className="w-full text-left text-[11px] border-collapse leading-none">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-slate-550 font-extrabold uppercase text-[9px] tracking-wider">
                      <th className="py-2.5 px-4 text-center w-12 text-[9px]">Hạng</th>
                      <th className="py-2.5 px-3 text-[9px]">Họ và Tên Tuyển Thủ</th>
                      <th className="py-2.5 px-3 text-[9px]">Câu Lạc Bộ</th>
                      <th className="py-2.5 px-3 text-center w-16 text-[9px]">Acc %</th>
                      <th className="py-2.5 px-4 text-right w-20 text-[9px]">Điểm</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {leaderboardDataIndividual.slice(0, 10).map((ath, idx) => {
                      const darkRow = idx % 2 === 1 ? "bg-slate-50/40" : "";
                      return (
                        <tr key={`exp-top10-${ath.id || "ath"}-${idx}`} className={`hover:bg-slate-50/80 ${darkRow}`}>
                          <td className="py-2 px-4 text-center font-bold">
                            <span className={`inline-flex items-center justify-center w-4 h-4 rounded text-[9.5px] font-mono leading-none ${
                              idx === 0 ? "bg-amber-400 text-slate-900 font-black px-1" :
                              idx === 1 ? "bg-slate-200 text-slate-700 font-black px-1" :
                              idx === 2 ? "bg-orange-200 text-orange-900 font-extrabold px-1" :
                              "text-slate-500 bg-slate-100"
                            }`}>
                              {idx + 1}
                            </span>
                          </td>
                          <td className="py-2 px-3 font-extrabold text-slate-905 truncate max-w-[150px]">{ath.name}</td>
                          <td className="py-2 px-3 text-slate-550 font-bold truncate max-w-[120px]">{ath.team || "Tự Do"}</td>
                          <td className="py-2 px-3 text-center text-emerald-600 font-mono font-bold">{ath.accuracy.toFixed(1)}%</td>
                          <td className="py-2 px-4 text-right text-indigo-650 font-mono font-black">{ath.totalScore}đ</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          );

          return (
            <div 
              id="export-dashboard-0"
              data-export-page="dashboard"
              className={`${aspectRatio === "16:9" ? "w-[1422px] h-[800px]" : "w-[800px] h-[1422px]"} bg-slate-50 text-slate-900 flex flex-col justify-between overflow-hidden relative shadow-2xl shrink-0`}
              style={{ width: aspectRatio === "16:9" ? "1422px" : "800px", height: aspectRatio === "16:9" ? "800px" : "1422px" }}
            >
              {/* Clean bright mesh design */}
              <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(99,102,241,0.06),transparent_60%)] z-0" />
              <div className="absolute inset-0 bg-[radial-gradient(circle_at_bottom_left,rgba(59,130,246,0.04),transparent_50%5)] z-0" />

              {/* Poster Header */}
              <div className="h-[140px] bg-gradient-to-r from-indigo-900 via-indigo-950 to-indigo-900 border-b border-indigo-200 px-8 flex items-center justify-between shrink-0 relative z-10 shadow-sm text-white">
                <div className="flex items-center gap-4">
                  <div className="bg-white/10 p-1.5 rounded-2xl border border-white/20 shrink-0 shadow-sm">
                    <VSCLogo size={50} />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-[9px] uppercase font-serif font-black tracking-widest bg-amber-450 text-slate-950 px-2 rounded-full leading-none py-0.5">
                        VSC OFFICIAL
                      </span>
                      <span className="text-[9.5px] uppercase font-mono tracking-widest text-indigo-300 font-black leading-none">
                        BENTO REPORT
                      </span>
                    </div>
                    <h1 className="text-sm font-black text-white uppercase tracking-tight leading-tight mt-1 truncate max-w-[420px]">
                      {matchName}
                    </h1>
                  </div>
                </div>
                <div className="text-right">
                  <span className="text-[10px] font-black text-amber-300 uppercase font-mono tracking-widest block">
                    BÁO CÁO CHUNG
                  </span>
                  <span className="text-[10px] text-indigo-150 font-bold block mt-0.5 font-sans">
                    {new Date().toLocaleDateString("vi-VN")} {new Date().toLocaleTimeString("vi-VN", { hour: '2-digit', minute: '2-digit' })}
                  </span>
                </div>
              </div>

              {/* Poster Main Body content inside */}
              <div className="flex-1 p-8 flex flex-col gap-4 relative z-10 justify-start overflow-hidden">
                
                {/* 1. Bento Grid (4 metrics) */}
                <div className="grid grid-cols-4 gap-3.5 shrink-0">
                  {/* Metric 1: Sĩ số đấu thủ */}
                  <div className="bg-white border border-slate-200 shadow-sm p-3 rounded-2xl flex flex-col justify-between h-[80px]">
                    <div className="flex items-center justify-between text-slate-500">
                      <span className="text-[8.5px] font-black uppercase tracking-wider">Sĩ Số Đấu Thủ</span>
                      <Users className="w-3.5 h-3.5 text-rose-500" />
                    </div>
                    <div className="flex items-baseline gap-1 mt-1">
                      <span className="text-xl font-black font-mono text-slate-900">{athletes.length}</span>
                      <span className="text-[10px] text-slate-500 font-bold">VĐV</span>
                    </div>
                  </div>

                  {/* Metric 2: Cơ sở CLB */}
                  <div className="bg-white border border-slate-200 shadow-sm p-3 rounded-2xl flex flex-col justify-between h-[80px]">
                    <div className="flex items-center justify-between text-slate-500">
                      <span className="text-[8.5px] font-black uppercase tracking-wider">Cơ Số CLB</span>
                      <Shield className="w-3.5 h-3.5 text-indigo-500" />
                    </div>
                    <div className="flex items-baseline gap-1 mt-1">
                      <span className="text-xl font-black font-mono text-slate-900">{registeredClubsCount}</span>
                      <span className="text-[10px] text-slate-500 font-bold">CLB</span>
                    </div>
                  </div>

                  {/* Metric 3: Độ chính xác */}
                  <div className="bg-white border border-slate-200 shadow-sm p-3 rounded-2xl flex flex-col justify-between h-[80px]">
                    <div className="flex items-center justify-between text-slate-500">
                      <span className="text-[8.5px] font-black uppercase tracking-wider">Độ Chính Xác</span>
                      <Target className="w-3.5 h-3.5 text-emerald-500" />
                    </div>
                    <div className="flex items-baseline gap-0.5 mt-1">
                      <span className="text-lg font-black font-mono text-emerald-600">{dashboardHighlights.avgAccuracy.toFixed(1)}%</span>
                      <span className="text-[9px] text-slate-505 font-bold">Acc</span>
                    </div>
                  </div>

                  {/* Metric 4: Kỷ lục điểm */}
                  <div className="bg-white border border-slate-200 shadow-sm p-3 rounded-2xl flex flex-col justify-between h-[80px] min-w-0">
                    <div className="flex items-center justify-between text-slate-505">
                      <span className="text-[8.5px] font-black uppercase tracking-wider">Kỷ Lục Điểm</span>
                      <Trophy className="w-3.5 h-3.5 text-amber-500" />
                    </div>
                    <div className="flex flex-col mt-0.5 min-w-0">
                      <div className="flex items-baseline gap-0.5 leading-none">
                        <span className="text-lg font-black font-mono text-amber-600">{dashboardHighlights.bestScoreValue}</span>
                        <span className="text-[8px] text-amber-600 font-black uppercase font-sans">đ</span>
                      </div>
                      <span className="text-[8.5px] text-slate-600 font-extrabold block truncate leading-none mt-1">{dashboardHighlights.bestScoreName}</span>
                    </div>
                  </div>
                </div>

                {/* 2. Main content row: Responsive grid layout based on aspect ratio */}
                {aspectRatio === "16:9" ? (
                  /* 16:9 HORIZONTAL LAYOUT: 3 Columns side-by-side */
                  <div className="grid grid-cols-12 gap-4 h-[440px] shrink-0 mt-1">
                    <div className="col-span-4 h-full">
                      {individualPodiumNode}
                    </div>
                    <div className="col-span-4 h-full">
                      {teamPodiumNode}
                    </div>
                    <div className="col-span-4 h-full">
                      {top10StandingsNode}
                    </div>
                  </div>
                ) : (
                  /* 9:16 VERTICAL LAYOUT: Sequentially stacked */
                  <>
                    {/* Podiums Side-By-Side */}
                    <div className="grid grid-cols-2 gap-4 h-[350px] shrink-0 mt-1">
                      {individualPodiumNode}
                      {teamPodiumNode}
                    </div>

                    {/* Top 10 Athletes Standings */}
                    {top10StandingsNode}
                  </>
                )}

              </div>

              {/* Poster Footer */}
              <div className="h-[100px] bg-indigo-950 border-t border-indigo-900 px-8 flex items-center justify-between shrink-0 relative z-10 text-indigo-200">
                <span className="text-[11px] text-indigo-200 font-bold max-w-[480px]">
                  Ứng dụng tính điểm Ná Slingshot chính thức • Kênh truyền thông: vsc.vietnamslingshot
                </span>
                <div className="flex items-center gap-2 shrink-0">
                  <span className="text-[10px] uppercase font-mono tracking-widest text-indigo-305 font-black">
                    Trang 1 / 1
                  </span>
                </div>
              </div>
            </div>
          );
        })()}</>
  );
}

/** Bảng chọn nội dung xuất */
export function ExOptionsPanel(props: Record<string, any>) {
  const { aspectRatio, athletes, exportProgress, handleExport, imageFormat, isExporting, onClose, paginatedLeaderboardIndividualVisible, paginatedLeaderboardTeamVisible, paginatedScoringIndividualVisible, paginatedScoringTeamVisible, paginatedTeamsTeamVisible, progressText, selectedTabs, setAspectRatio, setImageFormat, setSelectedTabs, totalRenderedPages } = props;
  return (
    <div className="bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 rounded-3xl w-full max-w-2xl overflow-hidden shadow-2xl relative animate-fadeIn flex flex-col max-h-[90vh]">
        
        {/* Header Title Bar */}
        <div className="px-6 py-5 bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 text-white flex justify-between items-center border-b border-indigo-900">
          <div className="flex items-center gap-2.5">
            <Share2 className="w-5 h-5 text-amber-500 animate-pulse" />
            <div>
              <h2 className="text-sm sm:text-base font-black uppercase tracking-wider font-sans leading-none">
                Xuất ảnh thông số cuộc thi ({aspectRatio})
              </h2>
              <p className="text-[10px] text-slate-350 font-medium mt-1">
                {aspectRatio === "9:16" 
                  ? "Tạo ảnh dọc 9:16 chuyên nghiệp để chia sẻ Facebook, TikTok, Zalo Stories"
                  : "Tạo ảnh ngang 16:9 rộng rãi để báo cáo, trình chiếu màn hình lớn, Facebook Feed"}
              </p>
            </div>
          </div>
          <button 
            onClick={onClose}
            className="text-white/75 hover:text-white hover:bg-white/10 p-1.5 rounded-full transition-all"
            disabled={isExporting}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Main Scrollable Controls Body */}
        <div className="p-6 overflow-y-auto flex-1 gap-6 flex flex-col text-left">
          
          {/* Warning box if no athletes are registered yet */}
          {athletes.length === 0 ? (
            <div className="p-4 bg-amber-50 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-900 rounded-2xl text-xs text-amber-800 dark:text-amber-400 flex gap-3">
              <Info className="w-5 h-5 text-amber-500 shrink-0" />
              <div>
                <strong className="block mb-0.5">Không tìm thấy dữ liệu vận động viên:</strong>
                Chưa có vận động viên nào tham gia giải nâng cao hiện tại. Hãy thêm VĐV vào giải đấu ở tab &quot;Ghi Điểm&quot; để chế độ xuất hình ảnh có đầy đủ thông tin báo cáo!
              </div>
            </div>
          ) : (
            <>
              {/* Selector matrix */}
              <div>
                <h3 className="text-xs font-black uppercase text-gray-500 dark:text-gray-400 tracking-wider mb-2.5">
                  1. Chọn các bảng dữ liệu muốn xuất
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  
                  {/* Option Dashboard */}
                  <label className={`flex items-center justify-between p-3 border-2 rounded-2xl cursor-pointer transition-all hover:bg-slate-50 dark:hover:bg-slate-850 ${
                    selectedTabs.dashboard 
                    ? "border-blue-600 bg-blue-50/20 dark:border-blue-500 dark:bg-blue-950/20" 
                    : "border-gray-205 bg-white dark:border-slate-800 dark:bg-slate-900"
                  }`}>
                    <div className="flex items-center gap-2.5">
                      <input 
                        type="checkbox"
                        checked={selectedTabs.dashboard}
                        onChange={() => setSelectedTabs(p => ({ ...p, dashboard: !p.dashboard }))}
                        className="rounded border-gray-300 text-blue-600 focus:ring-blue-500 cursor-pointer"
                      />
                      <div>
                        <span className="text-xs font-bold text-gray-800 dark:text-gray-200 block">tab Dashboard / Tổng hợp</span>
                        <span className="text-[10px] text-gray-400 block font-normal font-sans">Podium vinh danh, tỉ lệ trúng & biểu đồ (1 ảnh)</span>
                      </div>
                    </div>
                  </label>

                  {/* Option Scoring Individual */}
                  <label className={`flex items-center justify-between p-3 border-2 rounded-2xl cursor-pointer transition-all hover:bg-slate-50 dark:hover:bg-slate-850 ${
                    selectedTabs.scoringIndividual 
                    ? "border-blue-600 bg-blue-50/20 dark:border-blue-500 dark:bg-blue-950/20" 
                    : "border-gray-205 bg-white dark:border-slate-800 dark:bg-slate-900"
                  }`}>
                    <div className="flex items-center gap-2.5">
                      <input 
                        type="checkbox"
                        checked={selectedTabs.scoringIndividual}
                        onChange={() => setSelectedTabs(p => ({ ...p, scoringIndividual: !p.scoringIndividual }))}
                        className="rounded border-gray-300 text-blue-600 focus:ring-blue-500 cursor-pointer"
                      />
                      <div>
                        <span className="text-xs font-bold text-gray-800 dark:text-gray-200 block">tab Ghi Điểm (Cá Nhân)</span>
                        <span className="text-[10px] text-gray-400 block font-normal font-sans">Sổ ghi điểm chi tiết hồng tâm cá nhân ({paginatedScoringIndividualVisible.length} ảnh)</span>
                      </div>
                    </div>
                  </label>

                  {/* Option Leaderboard Individual */}
                  <label className={`flex items-center justify-between p-3 border-2 rounded-2xl cursor-pointer transition-all hover:bg-slate-50 dark:hover:bg-slate-850 ${
                    selectedTabs.leaderboardIndividual 
                    ? "border-blue-600 bg-blue-50/20 dark:border-blue-500 dark:bg-blue-950/20" 
                    : "border-gray-205 bg-white dark:border-slate-800 dark:bg-slate-900"
                  }`}>
                    <div className="flex items-center gap-2.5">
                      <input 
                        type="checkbox"
                        checked={selectedTabs.leaderboardIndividual}
                        onChange={() => setSelectedTabs(p => ({ ...p, leaderboardIndividual: !p.leaderboardIndividual }))}
                        className="rounded border-gray-300 text-blue-600 focus:ring-blue-500 cursor-pointer"
                      />
                      <div>
                        <span className="text-xs font-bold text-gray-800 dark:text-gray-200 block">tab Bảng Cá Nhân (Cá Nhân)</span>
                        <span className="text-[10px] text-gray-400 block font-normal font-sans">Bảng xếp hạng cá nhân ({paginatedLeaderboardIndividualVisible.length} ảnh)</span>
                      </div>
                    </div>
                  </label>

                  {/* Option Scoring Team */}
                  <label className={`flex items-center justify-between p-3 border-2 rounded-2xl cursor-pointer transition-all hover:bg-slate-50 dark:hover:bg-slate-850 ${
                    selectedTabs.scoringTeam 
                    ? "border-blue-600 bg-blue-50/20 dark:border-blue-500 dark:bg-blue-950/20" 
                    : "border-gray-205 bg-white dark:border-slate-800 dark:bg-slate-900"
                  }`}>
                    <div className="flex items-center gap-2.5">
                      <input 
                        type="checkbox"
                        checked={selectedTabs.scoringTeam}
                        onChange={() => setSelectedTabs(p => ({ ...p, scoringTeam: !p.scoringTeam }))}
                        className="rounded border-gray-300 text-blue-600 focus:ring-blue-500 cursor-pointer"
                      />
                      <div>
                        <span className="text-xs font-bold text-gray-800 dark:text-gray-200 block">tab Ghi Điểm Team (Đồng Đội)</span>
                        <span className="text-[10px] text-gray-400 block font-normal font-sans">Sổ ghi điểm chi tiết hồng tâm đồng đội ({paginatedScoringTeamVisible.length} ảnh)</span>
                      </div>
                    </div>
                  </label>

                  {/* Option Leaderboard Team */}
                  <label className={`flex items-center justify-between p-3 border-2 rounded-2xl cursor-pointer transition-all hover:bg-slate-50 dark:hover:bg-slate-850 ${
                    selectedTabs.leaderboardTeam 
                    ? "border-blue-600 bg-blue-50/20 dark:border-blue-500 dark:bg-blue-950/20" 
                    : "border-gray-205 bg-white dark:border-slate-800 dark:bg-slate-900"
                  }`}>
                    <div className="flex items-center gap-2.5">
                      <input 
                        type="checkbox"
                        checked={selectedTabs.leaderboardTeam}
                        onChange={() => setSelectedTabs(p => ({ ...p, leaderboardTeam: !p.leaderboardTeam }))}
                        className="rounded border-gray-300 text-blue-600 focus:ring-blue-500 cursor-pointer"
                      />
                      <div>
                        <span className="text-xs font-bold text-gray-800 dark:text-gray-200 block">tab Bảng Cá Nhân Team (Đồng Đội)</span>
                        <span className="text-[10px] text-gray-400 block font-normal font-sans">Bảng xếp hạng cá nhân của giải đồng đội ({paginatedLeaderboardTeamVisible.length} ảnh)</span>
                      </div>
                    </div>
                  </label>

                  {/* Option Team Leaderboard */}
                  <label className={`flex items-center justify-between p-3 border-2 rounded-2xl cursor-pointer transition-all hover:bg-slate-50 dark:hover:bg-slate-850 ${
                    selectedTabs.teams 
                    ? "border-blue-600 bg-blue-50/20 dark:border-blue-500 dark:bg-blue-950/20" 
                    : "border-gray-205 bg-white dark:border-slate-800 dark:bg-slate-900"
                  }`}>
                    <div className="flex items-center gap-2.5">
                      <input 
                        type="checkbox"
                        checked={selectedTabs.teams}
                        onChange={() => setSelectedTabs(p => ({ ...p, teams: !p.teams }))}
                        className="rounded border-gray-300 text-blue-600 focus:ring-blue-500 cursor-pointer"
                      />
                      <div>
                        <span className="text-xs font-bold text-gray-800 dark:text-gray-200 block">tab Bảng Đồng Đội Team (Đồng Đội)</span>
                        <span className="text-[10px] text-gray-400 block font-normal font-sans">Bảng xếp hạng đồng đội - Trụ Lại Cuối Cùng ({paginatedTeamsTeamVisible.length} ảnh)</span>
                      </div>
                    </div>
                  </label>
                </div>
              </div>

              {/* Format selection */}
              <div>
                <h3 className="text-xs font-black uppercase text-gray-500 dark:text-gray-400 tracking-wider mb-2.5 flex items-center justify-between">
                  <span>2. Định dạng ảnh & Khổ khung hình</span>
                  {totalRenderedPages > 0 && (
                    <span className="text-xs font-extrabold text-blue-600 bg-blue-50 dark:bg-blue-950/40 px-2 py-0.5 rounded-full font-mono">
                      Tổng số: {totalRenderedPages} ảnh {aspectRatio === "9:16" ? "dọc" : "ngang"}
                    </span>
                  )}
                </h3>
                
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {/* PNG vs JPG format button */}
                  <div className="bg-slate-50 dark:bg-slate-950/40 p-2.5 rounded-2xl flex border border-gray-200 dark:border-slate-800 items-center justify-between gap-1 w-full">
                    <span className="text-xs text-slate-500 font-bold ml-1.5 shrink-0">Loại đuôi:</span>
                    <div className="flex bg-slate-200 dark:bg-slate-800 p-0.5 rounded-lg w-full max-w-[150px] shrink-0">
                      <button 
                        type="button"
                        onClick={() => setImageFormat("png")}
                        className={`flex-1 text-[11px] font-bold py-1 px-2 rounded-md transition-all ${
                          imageFormat === "png" 
                            ? "bg-white text-slate-900 shadow" 
                            : "text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200"
                        }`}
                      >
                        PNG
                      </button>
                      <button 
                        type="button"
                        onClick={() => setImageFormat("jpg")}
                        className={`flex-1 text-[11px] font-bold py-1 px-2 rounded-md transition-all ${
                          imageFormat === "jpg" 
                            ? "bg-white text-slate-900 shadow" 
                            : "text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200"
                        }`}
                      >
                        JPG
                      </button>
                    </div>
                  </div>

                  {/* Aspect Ratio choice (9:16 vs 16:9) */}
                  <div className="bg-slate-50 dark:bg-slate-950/40 p-2.5 rounded-2xl flex border border-gray-200 dark:border-slate-800 items-center justify-between gap-1 w-full">
                    <span className="text-xs text-slate-500 font-bold ml-1.5 shrink-0">Khổ ảnh:</span>
                    <div className="flex bg-slate-200 dark:bg-slate-800 p-0.5 rounded-lg w-full max-w-[180px] shrink-0">
                      <button 
                        type="button"
                        onClick={() => setAspectRatio("9:16")}
                        className={`flex-1 text-[11px] font-bold py-1 px-2 rounded-md transition-all ${
                          aspectRatio === "9:16" 
                            ? "bg-white text-slate-900 shadow" 
                            : "text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200"
                        }`}
                      >
                        Dọc (9:16)
                      </button>
                      <button 
                        type="button"
                        onClick={() => setAspectRatio("16:9")}
                        className={`flex-1 text-[11px] font-bold py-1 px-2 rounded-md transition-all ${
                          aspectRatio === "16:9" 
                            ? "bg-white text-slate-900 shadow" 
                            : "text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200"
                        }`}
                      >
                        Ngang (16:9)
                      </button>
                    </div>
                  </div>

                  {/* Indicator block for Platform */}
                  <div className="bg-blue-50/40 dark:bg-slate-950/20 p-3 rounded-2xl border border-blue-100/50 dark:border-slate-800 flex items-center gap-2.5">
                    <Smartphone className="w-5 h-5 text-indigo-500 shrink-0" />
                    <div className="text-[10.5px] leading-tight text-indigo-800 dark:text-indigo-400 font-semibold">
                      Các hình ảnh xuất sẽ được tải trực tiếp về thiết bị của bạn.
                    </div>
                  </div>
                </div>
              </div>

              {/* Progress Panel when downloading */}
              {isExporting && (
                <div className="bg-indigo-50/50 dark:bg-indigo-950/20 border-2 border-indigo-200/50 dark:border-indigo-900/40 rounded-3xl p-5 mb-2 relative overflow-hidden flex flex-col gap-3 animate-pulse">
                  <div className="flex justify-between items-center text-xs text-indigo-950 dark:text-indigo-250 font-bold">
                    <span className="flex items-center gap-1.5 font-sans uppercase">
                      <Loader2 className="w-4 h-4 animate-spin text-indigo-600 shrink-0" />
                      {progressText}
                    </span>
                    <span className="font-mono">{exportProgress}%</span>
                  </div>
                  {/* Progress bar line */}
                  <div className="w-full bg-slate-200 dark:bg-slate-800 h-2.5 rounded-full overflow-hidden">
                    <div 
                      className="bg-gradient-to-r from-blue-600 to-indigo-600 h-full transition-all duration-300"
                      style={{ width: `${exportProgress}%` }}
                    />
                  </div>
                </div>
              )}

              {/* Beautiful Instructions Box for User regarding layout */}
              <div className="bg-slate-50 dark:bg-slate-950/20 p-4 border border-gray-200 dark:border-slate-800 rounded-2xl flex gap-3.5 text-xs text-slate-500 font-medium">
                <Sparkles className="w-5 h-5 text-amber-500 shrink-0 mt-0.5 animate-bounce" />
                <div>
                  <span className="text-slate-800 dark:text-slate-200 font-bold block mb-1">
                    Công nghệ phân mảnh 9:16 độc đáo
                  </span>
                  Thiết kế được chia dòng tự động theo quy chuẩn của Liên đoàn để các trang thông tin khi xuất ra không bị cắt đôi chữ, giữ nguyên logo, tiêu đề và số thứ tự trang &quot;Trang X trên Y&quot; ở mọi tấm hình!
                </div>
              </div>
            </>
          )}

        </div>

        {/* Footer controls section of the Modal */}
        <div className="p-6 bg-slate-50 dark:bg-slate-950/40 border-t border-gray-200 dark:border-slate-800 flex flex-col sm:flex-row gap-3 items-center justify-between shrink-0">
          <div className="text-[11px] text-slate-400 font-semibold">
            Tạo bởi công cụ tự động vô địch bắn ná • #HiepNAT
          </div>
          <div className="flex gap-2.5 w-full sm:w-auto">
            <button
              onClick={onClose}
              className="flex-1 sm:flex-none uppercase font-black text-xs px-5 py-3 rounded-2xl bg-white dark:bg-slate-900 border border-gray-300 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-850 text-slate-700 dark:text-slate-300 transition-all cursor-pointer text-center"
              disabled={isExporting}
            >
              Hủy
            </button>
            <button
              onClick={handleExport}
              disabled={athletes.length === 0 || totalRenderedPages === 0 || isExporting}
              className="flex-1 sm:flex-none uppercase font-black text-xs px-6 py-3 rounded-2xl bg-indigo-600 hover:bg-indigo-700 text-white transition-all disabled:opacity-55 cursor-pointer flex items-center justify-center gap-1.5 shadow-md shadow-indigo-200 dark:shadow-none hover:scale-[1.01] active:scale-95"
            >
              {isExporting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin shrink-0" />
                  Đang xuất...
                </>
              ) : (
                <>
                  <Download className="w-4 h-4 shrink-0" />
                  XUẤT ẢNH
                </>
              )}
            </button>
          </div>
        </div>

      </div>
  );
}
