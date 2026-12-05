import { ChevronLeft, ChevronRight, Medal, Shield, Sparkles, Target, TrendingUp, Trophy, User, Users } from "lucide-react";
import { getHitCount } from "../utils/qualification";

/** Cột phải bảng trực tiếp */
export function LbRightColumn(props: Record<string, any>) {
  const { activeFlight, activeFlightSubTab, activeMobileTab, currentGroup1Lanes, currentGroup2Lanes, currentGroup3Lanes, distances, isDirectMode, lanesDataByFlight, selectedRoundIndex, setActiveFlight, setActiveFlightSubTab, setSelectedRoundIndex, shotsCount, totalFlightsPossible } = props;
  return (
    <div className={`flex-none md:flex-[5.5] flex-col gap-6 overflow-visible md:overflow-hidden ${
          activeMobileTab === "flight" ? "flex" : "hidden md:flex"
        }`}>
          
          {/* Section heading bar */}
          <div className="flex flex-col sm:flex-row sm:items-center gap-2 border-b border-[#1f2d50] pb-2 text-emerald-400 shrink-0">
            <div className="flex items-center gap-2 flex-1">
              <Target className="w-5 h-5 text-emerald-400" />
              <h2 className="text-sm font-black uppercase tracking-widest">
                KHU VỰC LANE THI ĐẤU
              </h2>
            </div>
            
            {/* Sequential Round & Flight controllers - Desktop/TV/Computer only */}
            <div className="hidden md:flex items-center gap-3 bg-[#141b30] p-1.5 rounded-xl border border-[#232f52] shrink-0 shadow-md">
              {/* Round selector */}
              <div className="flex items-center gap-1.5 pr-3 border-r border-[#232f52]/60">
                <span className="text-[10px] text-amber-400 font-extrabold uppercase tracking-widest pl-1">VÒNG BẮN:</span>
                <select
                  value={selectedRoundIndex}
                  onChange={(e) => {
                    setSelectedRoundIndex(Number(e.target.value));
                    setActiveFlight(1);
                  }}
                  className="bg-[#0e1424] text-amber-400 border border-[#232e49] rounded-lg px-2 py-0.5 text-xs font-black focus:outline-none focus:ring-1 focus:ring-amber-400/50 cursor-pointer"
                >
                  {distances.map((dist, idx) => (
                    <option key={dist.id} value={idx}>
                      Vòng {idx + 1} ({dist.distance})
                    </option>
                  ))}
                </select>
              </div>

              {/* Flight selector */}
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setActiveFlight(prev => Math.max(1, prev - 1))}
                  disabled={activeFlight === 1}
                  className="p-1 px-2 bg-[#1b2640] hover:bg-[#253457] disabled:opacity-30 disabled:pointer-events-none rounded-lg text-xs font-black transition-colors"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <div className="text-center text-xs font-black text-slate-200 min-w-[75px]">
                  LƯỢT <span className="text-emerald-400 text-sm font-black">{activeFlight}</span> / {totalFlightsPossible}
                </div>
                <button
                  onClick={() => setActiveFlight(prev => Math.min(totalFlightsPossible, prev + 1))}
                  disabled={activeFlight >= totalFlightsPossible}
                  className="p-1 px-2 bg-[#1b2640] hover:bg-[#253457] disabled:opacity-30 disabled:pointer-events-none rounded-lg text-xs font-black transition-colors"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>

          {/* New Mobile Round and Flight controllers (only on mobile screens, hidden on md+) */}
          <div className="flex md:hidden items-center justify-between gap-1 bg-[#141b30]/80 p-2 rounded-xl border border-[#232f52]/60 shrink-0 select-none shadow-md">
            {/* Round selector */}
            <div className="flex items-center gap-1 min-w-0">
              <span className="text-[10px] text-amber-400 font-extrabold uppercase tracking-widest pl-1">VÒNG BẮN:</span>
              <select
                value={selectedRoundIndex}
                onChange={(e) => {
                  setSelectedRoundIndex(Number(e.target.value));
                  setActiveFlight(1);
                }}
                className="bg-[#0e1424] text-amber-400 border border-[#232e49] rounded-lg px-2 py-1 text-xs font-black focus:outline-none focus:ring-1 focus:ring-amber-400/50 cursor-pointer"
              >
                {distances.map((dist, idx) => (
                  <option key={dist.id} value={idx}>
                    Vòng {idx + 1} ({dist.distance})
                  </option>
                ))}
              </select>
            </div>

            {/* Flight selector (without the "LƯỢT X / Y" text box) */}
            <div className="flex items-center gap-1.5">
              <button
                onClick={() => setActiveFlight(prev => Math.max(1, prev - 1))}
                disabled={activeFlight === 1}
                className="p-1 px-3 bg-[#1b2640] hover:bg-[#253457] disabled:opacity-30 disabled:pointer-events-none rounded-lg text-xs font-black transition-colors"
                title="Lượt trước"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                onClick={() => setActiveFlight(prev => Math.min(totalFlightsPossible, prev + 1))}
                disabled={activeFlight >= totalFlightsPossible}
                className="p-1 px-3 bg-[#1b2640] hover:bg-[#253457] disabled:opacity-30 disabled:pointer-events-none rounded-lg text-xs font-black transition-colors"
                title="Lượt sau"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Sub-tabs for Flight columns on mobile screens */}
          <div className="flex lg:hidden items-center justify-center gap-1 bg-[#141b30] p-1 rounded-xl border border-[#232f52]/60 shrink-0 select-none">
            <button
              onClick={() => setActiveFlightSubTab("current")}
              className={`flex-1 py-1.5 px-2 text-[10px] sm:text-xs font-black rounded-lg transition-all duration-200 uppercase tracking-wider ${
                activeFlightSubTab === "current"
                  ? "bg-emerald-600 text-white shadow-md font-black"
                  : "text-slate-400 hover:text-slate-200"
              }`}
            >
              • Đang Bắn ({activeFlight})
            </button>
            <button
              onClick={() => setActiveFlightSubTab("next")}
              className={`flex-1 py-1.5 px-2 text-[10px] sm:text-xs font-black rounded-lg transition-all duration-200 uppercase tracking-wider ${
                activeFlightSubTab === "next"
                  ? "bg-blue-600 text-white shadow-md font-black"
                  : "text-slate-400 hover:text-slate-200"
              }`}
            >
              • Chờ Bắn ({activeFlight + 1})
            </button>
            <button
              onClick={() => setActiveFlightSubTab("test")}
              className={`flex-1 py-1.5 px-2 text-[10px] sm:text-xs font-black rounded-lg transition-all duration-200 uppercase tracking-wider ${
                activeFlightSubTab === "test"
                  ? "bg-[#6d28d9] text-white shadow-md font-black"
                  : "text-slate-400 hover:text-slate-200"
              }`}
            >
              • Bắn Thử ({activeFlight + 2})
            </button>
          </div>

          {/* 3 Columns flight area layout */}
          <div className="flex-none md:flex-1 grid grid-cols-1 lg:grid-cols-3 gap-4 overflow-visible md:overflow-hidden min-h-0">

            {/* Sub-column 1: Đang thi đấu cá nhân */}
            <div className={`flex flex-col bg-[#0b101c] border border-emerald-500/15 rounded-2xl overflow-visible md:overflow-hidden shadow-md h-auto md:h-full min-h-0 ${
              activeFlightSubTab === "current" ? "flex" : "hidden lg:flex"
            }`}>
              <div className="px-4 py-3 bg-[#10192e] bg-gradient-to-r from-[#10b981]/10 to-[#059669]/5 border-b border-emerald-500/20 flex items-center gap-2 shrink-0">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse"></span>
                <h3 className="text-xs font-black text-emerald-400 uppercase tracking-wider flex-1">Đang Thi Đấu</h3>
                <span className="text-[10px] bg-emerald-950 text-emerald-400 px-2 py-0.5 rounded-md font-bold shrink-0 shadow-sm border border-emerald-950">
                  Lượt {activeFlight}
                </span>
              </div>

              <div className="flex-none md:flex-1 flex flex-col justify-stretch p-3 gap-1.5 min-h-0 overflow-visible md:overflow-y-auto pr-1 h-auto md:h-full scrollbar-thin">
                {currentGroup1Lanes.length === 0 ? (
                  <div className="flex-1 flex items-center justify-center border border-dashed border-[#232f52] rounded-xl text-xs text-slate-500 font-extrabold capitalize bg-[#0c1222]/25 py-8">
                    Hết danh sách thi đấu
                  </div>
                ) : (
                  currentGroup1Lanes.map((laneItem, slotIdx) => {
                    if (!laneItem || !laneItem.name) {
                      return (
                        <div key={`empty-slot-g1-${slotIdx}`} className="min-h-[30px] md:min-h-0 md:flex-1 p-2 border border-dashed border-[#232f52] rounded-xl flex items-center justify-center text-[10px] sm:text-xs text-slate-600 font-bold uppercase tracking-widest bg-[#0c1222]/40 transition-all shrink-0 md:shrink">
                          LANE {slotIdx + 1} - TRỐNG
                        </div>
                      );
                    }

                    if (laneItem.isClub) {
                      // Render Club Card
                      const distId = lanesDataByFlight.activeRound?.id;
                      const currentDistance = distances.find(d => d.id === distId) || distances[selectedRoundIndex];
                      const multiplier = currentDistance?.multiplier || 1;
                      const totalTeamHits = laneItem.clubShooters?.reduce((sum, s) => {
                        const shots = distId ? (s.scores?.[distId] || []) : [];
                        return sum + shots.filter(v => v === true).length;
                      }, 0) || 0;
                      const totalTeamPoints = totalTeamHits * multiplier;

                      return (
                        <div key={`live-g1-club-${laneItem.name}-${slotIdx}`} className="p-2 rounded-xl border bg-indigo-950/10 border-indigo-900/40 hover:border-indigo-550 shadow-md animate-fadeIn flex flex-col justify-center shrink-0 md:flex-1 md:shrink md:min-h-0">
                          <div className="flex items-start justify-between gap-2.5 w-full">
                            <div className="flex items-start gap-2.5 min-w-0 flex-1">
                              <div className="w-6 h-6 sm:w-8 sm:h-8 rounded-lg flex items-center justify-center text-[10px] sm:text-xs font-black shrink-0 border uppercase bg-[#1d2d38] border-indigo-850 text-indigo-400 shadow-sm">
                                L{slotIdx + 1}
                              </div>
                              <div className="flex-1 min-w-0">
                                <h4 className="text-[11px] sm:text-xs font-black text-slate-100 uppercase truncate tracking-wide flex items-center gap-1">
                                  {laneItem.name}
                                </h4>
                                <p className="text-[9px] sm:text-[10px] text-indigo-400 truncate font-bold uppercase tracking-wider font-mono">
                                  SBD CLB: {laneItem.sbd ? String(laneItem.sbd).padStart(3, "0") : "---"}
                                </p>
                              </div>
                            </div>
                            <div className="text-right shrink-0 flex flex-col items-end">
                              <span className="text-[11px] sm:text-xs font-black text-indigo-400 font-mono">
                                {totalTeamPoints} ĐIỂM
                              </span>
                              <span className="text-[8px] text-slate-400 font-bold uppercase font-mono mt-0.5">
                                {totalTeamHits} HITS
                              </span>
                            </div>
                          </div>
                          
                          {/* Club Members list compact inside the card */}
                          <div className="mt-1 border-t border-[#1b2640]/50 pt-1 space-y-0.5">
                            {laneItem.clubShooters?.map(s => {
                              const shots = distId ? (s.scores?.[distId] || []) : [];
                              const hits = shots.filter(v => v === true).length;
                              const pts = hits * multiplier;
                              return (
                                <div key={s.id} className="flex justify-between items-center text-[8px] font-extrabold uppercase tracking-wide">
                                  <span className="text-slate-350 truncate max-w-[120px]">{s.name} | {s.id.replace("ath-", "")}</span>
                                  <span className="text-emerald-400 font-mono">HITS: {hits}/{lanesDataByFlight.effectiveShotsCount} ({pts}đ)</span>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      );
                    }

                    // Render Athlete Card
                    const ath = laneItem.athleteObj;
                    const isBỏThi = ath ? ath.status === "Bỏ thi" : false;

                    return (
                      <div key={`live-g1-${ath?.id || "ath"}-${slotIdx}`} className={`p-2 rounded-xl border transition-all flex flex-col justify-center shrink-0 md:flex-1 md:shrink md:min-h-0 ${
                        isBỏThi 
                          ? "bg-rose-950/15 border-rose-950/40 opacity-45"
                          : "bg-emerald-950/10 border-[#1c3943] hover:border-emerald-550 shadow-md animate-fadeIn"
                      }`}>
                        <div className="flex items-center justify-between gap-2.5 w-full">
                          <div className="flex items-center gap-2.5 min-w-0 flex-1">
                            <div className={`w-6 h-6 sm:w-8 sm:h-8 rounded-lg flex items-center justify-center text-[10px] sm:text-xs font-black shrink-0 border uppercase ${
                              isBỏThi ? "bg-rose-950 border-rose-900 text-rose-400" : "bg-[#1d2d38] border-emerald-800 text-emerald-400 shadow-sm"
                            }`}>
                              L{slotIdx + 1}
                            </div>

                            <div className="flex-1 min-w-0">
                              <h4 className="text-[11px] sm:text-xs font-black text-slate-100 uppercase truncate tracking-wide flex items-center gap-1">
                                {laneItem.name}
                                {isBỏThi && <span className="text-[8px] bg-rose-950 border border-rose-900 text-rose-400 font-extrabold px-1 rounded scale-90">BỎ THI</span>}
                              </h4>
                              <p className="text-[9px] sm:text-[10px] text-slate-400 truncate font-bold uppercase tracking-wider flex items-center gap-1.5 flex-wrap">
                                <span>{ath?.id?.replace("ath-", "") || "---"} - {laneItem.team || "Tự Do"}</span>
                                {ath?.category && (
                                  <span className="text-[8px] bg-emerald-500/20 text-emerald-300 font-extrabold px-1 rounded uppercase tracking-wider">
                                    {ath.category}
                                  </span>
                                )}
                              </p>
                            </div>
                          </div>

                          {!isBỏThi && ath && (
                            <div className="text-right shrink-0 flex flex-col items-end">
                              <span className="text-[11px] sm:text-xs font-black text-emerald-400 flex items-center gap-1 mt-0.5">
                                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 inline-block animate-ping shrink-0"></span>
                                {(() => {
                                  const currentDistance = distances[selectedRoundIndex];
                                  const currentDistanceId = currentDistance?.id;
                                  const currentDistanceShots = currentDistanceId ? (ath.scores?.[currentDistanceId] || []) : [];
                                  const currentDistanceHits = getHitCount(currentDistanceShots);
                                  return currentDistanceHits * (currentDistance?.multiplier || 1);
                                })()}
                              </span>
                              <span className={`text-[8px] sm:text-[9px] font-black tracking-wider uppercase block mt-1 ${
                                (() => {
                                  const currentDistance = distances[selectedRoundIndex];
                                  const currentDistanceId = currentDistance?.id;
                                  const maxShots = shotsCount || 5;
                                  const currentDistanceShots = currentDistanceId ? (ath.scores?.[currentDistanceId] || []) : [];
                                  const filledCount = isDirectMode
                                    ? (currentDistanceShots[0] !== undefined && currentDistanceShots[0] !== null && currentDistanceShots[0] !== "" ? 1 : 0)
                                    : currentDistanceShots.slice(0, maxShots).filter((s) => s === true || s === false).length;
                                  return filledCount === maxShots ? "text-emerald-500" : "text-amber-400/90";
                                })()
                              }`}>
                                {(() => {
                                  const currentDistance = distances[selectedRoundIndex];
                                  const currentDistanceId = currentDistance?.id;
                                  const maxShots = shotsCount || 5;
                                  const currentDistanceShots = currentDistanceId ? (ath.scores?.[currentDistanceId] || []) : [];
                                  const filledCount = isDirectMode
                                    ? (currentDistanceShots[0] !== undefined && currentDistanceShots[0] !== null && currentDistanceShots[0] !== "" ? 1 : 0)
                                    : currentDistanceShots.slice(0, maxShots).filter((s) => s === true || s === false).length;
                                  return filledCount === maxShots ? "Hoàn thành" : `ĐANG BẮN VIÊN ${filledCount + 1}`;
                                })()}
                              </span>
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>

            {/* Sub-column 2: Danh sách VĐV chờ thi đấu */}
            <div className={`flex flex-col bg-[#0b101c] border border-blue-500/15 rounded-2xl overflow-visible md:overflow-hidden shadow-md h-auto md:h-full min-h-0 ${
              activeFlightSubTab === "next" ? "flex" : "hidden lg:flex"
            }`}>
              <div className="px-4 py-3 bg-gradient-to-r from-blue-600/10 to-blue-550/5 border-b border-blue-500/20 flex items-center gap-2 shrink-0">
                <span className="w-2.5 h-2.5 rounded-full bg-blue-500 animate-pulse"></span>
                <h3 className="text-xs font-black text-blue-400 uppercase tracking-wider flex-1">Chờ Thi Đấu</h3>
                <span className="text-[10px] bg-blue-950 text-blue-400 px-2 py-0.5 rounded-md font-bold shrink-0 shadow-sm border border-blue-950">
                  Lượt {activeFlight + 1}
                </span>
              </div>

              <div className="flex-none md:flex-1 flex flex-col justify-stretch p-3 gap-1.5 min-h-0 overflow-visible md:overflow-y-auto pr-1 h-auto md:h-full scrollbar-thin">
                {currentGroup2Lanes.length === 0 ? (
                  <div className="flex-1 flex items-center justify-center border border-dashed border-[#232f52] rounded-xl text-xs text-slate-500 font-extrabold capitalize bg-[#0c1222]/25 py-8">
                    Hết danh sách chờ
                  </div>
                ) : (
                  currentGroup2Lanes.map((laneItem, slotIdx) => {
                    if (!laneItem || !laneItem.name) {
                      return (
                        <div key={`empty-slot-g2-${slotIdx}`} className="min-h-[30px] md:min-h-0 md:flex-1 p-2 border border-dashed border-[#232f52] rounded-xl flex items-center justify-center text-[10px] sm:text-xs text-slate-600 font-bold uppercase tracking-widest bg-[#0c1222]/40 transition-all shrink-0 md:shrink">
                          LANE {slotIdx + 1} - TRỐNG
                        </div>
                      );
                    }

                    if (laneItem.isClub) {
                      // Render Club Card for Group 2
                      return (
                        <div key={`live-g2-club-${laneItem.name}-${slotIdx}`} className="p-2 rounded-xl border bg-[#111a30] border-blue-900/40 hover:border-blue-500 shadow-md animate-fadeIn flex flex-col justify-center shrink-0 md:flex-1 md:shrink md:min-h-0">
                          <div className="flex items-start justify-between gap-2.5 w-full">
                            <div className="flex items-start gap-2.5 min-w-0 flex-1">
                              <div className="w-6 h-6 sm:w-8 sm:h-8 rounded-lg flex items-center justify-center text-[10px] sm:text-xs font-black shrink-0 border uppercase bg-[#1d273d] border-blue-800 text-blue-400 shadow-sm">
                                L{slotIdx + 1}
                              </div>
                              <div className="flex-1 min-w-0">
                                <h4 className="text-[11px] sm:text-xs font-black text-slate-100 uppercase truncate tracking-wide flex items-center gap-1">
                                  {laneItem.name}
                                </h4>
                                <p className="text-[9px] sm:text-[10px] text-blue-400 truncate font-bold uppercase tracking-wider font-mono">
                                  SBD CLB: {laneItem.sbd ? String(laneItem.sbd).padStart(3, "0") : "---"}
                                </p>
                              </div>
                            </div>
                            <div className="text-right shrink-0 flex flex-col items-end">
                              <span className="text-[9px] bg-blue-950/50 text-blue-400 border border-blue-900 px-1.5 py-0.5 rounded font-bold uppercase tracking-wide">Chờ bắn</span>
                            </div>
                          </div>
                        </div>
                      );
                    }

                    // Render Athlete Card
                    const ath = laneItem.athleteObj;
                    const isBỏThi = ath ? ath.status === "Bỏ thi" : false;

                    return (
                      <div key={`live-g2-${ath?.id || "ath"}-${slotIdx}`} className={`p-2 rounded-xl border transition-all flex flex-col justify-center shrink-0 md:flex-1 md:shrink md:min-h-0 ${
                        isBỏThi
                          ? "bg-rose-950/15 border-rose-950/40 opacity-45"
                          : "bg-blue-950/10 border-[#1f2f55] hover:border-blue-555 shadow-md animate-fadeIn"
                      }`}>
                        <div className="flex items-center justify-between gap-2.5 w-full">
                          <div className="flex items-center gap-2.5 min-w-0 flex-1">
                            <div className={`w-6 h-6 sm:w-8 sm:h-8 rounded-lg flex items-center justify-center text-[10px] sm:text-xs font-black shrink-0 border uppercase ${
                              isBỏThi ? "bg-rose-950 border-rose-900 text-rose-400" : "bg-[#1d273d] border-blue-800 text-blue-400 shadow-sm"
                            }`}>
                              L{slotIdx + 1}
                            </div>

                            <div className="flex-1 min-w-0">
                              <h4 className="text-[11px] sm:text-xs font-black text-slate-100 uppercase truncate tracking-wide flex items-center gap-1">
                                {laneItem.name}
                                {isBỏThi && <span className="text-[8px] bg-rose-950 border border-rose-900 text-rose-400 font-extrabold px-1 rounded scale-90">BỎ THI</span>}
                              </h4>
                              <p className="text-[9px] sm:text-[10px] text-slate-400 truncate font-bold uppercase tracking-wider flex items-center gap-1.5 flex-wrap">
                                <span>{ath?.id?.replace("ath-", "") || "---"} - {laneItem.team || "Tự Do"}</span>
                                {ath?.category && (
                                  <span className="text-[8px] bg-blue-500/20 text-blue-300 font-extrabold px-1 rounded uppercase tracking-wider">
                                    {ath.category}
                                  </span>
                                )}
                              </p>
                            </div>
                          </div>

                          {!isBỏThi && (
                            <div className="text-right shrink-0 flex flex-col items-end">
                              <span className="text-[10px] sm:text-[11px] bg-blue-950/50 text-blue-400 border border-blue-900 px-1.5 py-0.5 rounded font-bold uppercase text-[9px] tracking-wide">Sẵn Sàng</span>
                              <span className="text-[8px] text-slate-500 font-bold uppercase mt-1">Kế Tiếp</span>
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>

            {/* Sub-column 3: Danh sách VĐV bắn thử */}
            <div className={`flex flex-col bg-[#0b101c] border border-violet-500/15 rounded-2xl overflow-visible md:overflow-hidden shadow-md h-auto md:h-full min-h-0 ${
              activeFlightSubTab === "test" ? "flex" : "hidden lg:flex"
            }`}>
              <div className="px-4 py-3 bg-gradient-to-r from-violet-600/10 to-violet-550/5 border-b border-violet-500/20 flex items-center gap-2 shrink-0">
                <span className="w-2.5 h-2.5 rounded-full bg-violet-500 animate-pulse"></span>
                <h3 className="text-xs font-black text-violet-400 uppercase tracking-wider flex-1">Bắn Thử (Warming)</h3>
                <span className="text-[10px] bg-violet-950 text-violet-400 px-2 py-0.5 rounded-md font-bold shrink-0 shadow-sm border border-violet-950">
                  Lượt {activeFlight + 2}
                </span>
              </div>

              <div className="flex-none md:flex-1 flex flex-col justify-stretch p-3 gap-1.5 min-h-0 overflow-visible md:overflow-y-auto pr-1 h-auto md:h-full scrollbar-thin">
                {currentGroup3Lanes.length === 0 ? (
                  <div className="flex-1 flex items-center justify-center border border-dashed border-[#232f52] rounded-xl text-xs text-slate-500 font-extrabold capitalize bg-[#0c1222]/25 py-8">
                    Hết danh sách bắn thử
                  </div>
                ) : (
                  currentGroup3Lanes.map((laneItem, slotIdx) => {
                    if (!laneItem || !laneItem.name) {
                      return (
                        <div key={`empty-slot-g3-${slotIdx}`} className="min-h-[30px] md:min-h-0 md:flex-1 p-2 border border-dashed border-[#232f52] rounded-xl flex items-center justify-center text-[10px] sm:text-xs text-slate-600 font-bold uppercase tracking-widest bg-[#0c1222]/40 transition-all shrink-0 md:shrink">
                          LANE {slotIdx + 1} - TRỐNG
                        </div>
                      );
                    }

                    if (laneItem.isClub) {
                      // Render Club Card for Group 3
                      return (
                        <div key={`live-g3-club-${laneItem.name}-${slotIdx}`} className="p-2 rounded-xl border bg-[#1b1535] border-violet-900/40 hover:border-violet-550 shadow-md animate-fadeIn flex flex-col justify-center shrink-0 md:flex-1 md:shrink md:min-h-0">
                          <div className="flex items-start justify-between gap-2.5 w-full">
                            <div className="flex items-start gap-2.5 min-w-0 flex-1">
                              <div className="w-6 h-6 sm:w-8 sm:h-8 rounded-lg flex items-center justify-center text-[10px] sm:text-xs font-black shrink-0 border uppercase bg-[#251d3d] border-violet-800 text-violet-400 shadow-sm">
                                L{slotIdx + 1}
                              </div>
                              <div className="flex-1 min-w-0">
                                <h4 className="text-[11px] sm:text-xs font-black text-slate-100 uppercase truncate tracking-wide flex items-center gap-1">
                                  {laneItem.name}
                                </h4>
                                <p className="text-[9px] sm:text-[10px] text-violet-400 truncate font-bold uppercase tracking-wider font-mono">
                                  SBD CLB: {laneItem.sbd ? String(laneItem.sbd).padStart(3, "0") : "---"}
                                </p>
                              </div>
                            </div>
                            <div className="text-right shrink-0 flex flex-col items-end">
                              <span className="text-[9px] bg-violet-950/50 text-violet-400 border border-violet-900 px-1.5 py-0.5 rounded font-bold uppercase tracking-wide">Chờ bắn thử</span>
                            </div>
                          </div>
                        </div>
                      );
                    }

                    // Render Athlete Card
                    const ath = laneItem.athleteObj;
                    const isBỏThi = ath ? ath.status === "Bỏ thi" : false;

                    return (
                      <div key={`live-g3-${ath?.id || "ath"}-${slotIdx}`} className={`p-2 rounded-xl border transition-all flex flex-col justify-center shrink-0 md:flex-1 md:shrink md:min-h-0 ${
                        isBỏThi
                          ? "bg-rose-950/15 border-rose-950/40 opacity-45"
                          : "bg-violet-950/10 border-[#2f1c50] hover:border-violet-550 shadow-md animate-fadeIn"
                      }`}>
                        <div className="flex items-center justify-between gap-2.5 w-full">
                          <div className="flex items-center gap-2.5 min-w-0 flex-1">
                            <div className={`w-6 h-6 sm:w-8 sm:h-8 rounded-lg flex items-center justify-center text-[10px] sm:text-xs font-black shrink-0 border uppercase ${
                              isBỏThi ? "bg-rose-950 border-rose-900 text-rose-400" : "bg-[#251d3d] border-violet-800 text-violet-400 shadow-sm"
                            }`}>
                              L{slotIdx + 1}
                            </div>

                            <div className="flex-1 min-w-0">
                              <h4 className="text-[11px] sm:text-xs font-black text-slate-100 uppercase truncate tracking-wide flex items-center gap-1">
                                {laneItem.name}
                                {isBỏThi && <span className="text-[8px] bg-rose-950 border border-rose-900 text-rose-400 font-extrabold px-1 rounded scale-90">BỎ THI</span>}
                              </h4>
                              <p className="text-[9px] sm:text-[10px] text-slate-400 truncate font-bold uppercase tracking-wider flex items-center gap-1.5 flex-wrap">
                                <span>{ath?.id?.replace("ath-", "") || "---"} - {laneItem.team || "Tự Do"}</span>
                                {ath?.category && (
                                  <span className="text-[8px] bg-violet-500/20 text-violet-300 font-extrabold px-1 rounded uppercase tracking-wider">
                                    {ath.category}
                                  </span>
                                )}
                              </p>
                            </div>
                          </div>

                          {!isBỏThi && (
                            <div className="text-right shrink-0 flex flex-col items-end">
                              <span className="text-[10px] sm:text-[11px] bg-violet-950/50 text-violet-400 border border-violet-900 px-1.5 py-0.5 rounded font-bold uppercase text-[9px] tracking-wide">Bắn Thử</span>
                              <span className="text-[8px] text-slate-500 font-bold uppercase mt-1">Lùi 2 Lượt</span>
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>

          </div>
        </div>
  );
}

/** Cột trái bảng trực tiếp */
export function LbLeftColumn(props: Record<string, any>) {
  const { activeMobileTab, getLastActiveRound, getTeamAvatar, isCustomTopX, setIsCustomTopX, setTopXLimit, top10ContainerRef, top10Fading, top10SurvivalAthletes, top3SurvivalAthletes, top3SurvivalTeams, topXLimit, tournamentType } = props;
  return (
    <div className={`flex-none md:flex-[4.5] flex-col gap-6 overflow-visible md:overflow-y-auto pr-0 md:pr-1 min-w-0 ${
          (activeMobileTab === "board" || activeMobileTab === "topx") ? "flex" : "hidden md:flex"
        }`}>
          
          {/* Section Heading Label */}
          <div className={`flex items-center gap-2 border-b border-[#1f2d50] pb-2 ${
            activeMobileTab === "topx" ? "hidden md:flex" : "flex"
          }`}>
            <Trophy className="w-5 h-5 text-amber-400" />
            <h2 className="text-sm font-black text-amber-400 uppercase tracking-widest flex-1">
              Bảng Vàng Danh Dự (BXH)
            </h2>
            <span className="text-[10px] bg-[#1d312c] border border-emerald-900 text-emerald-400 px-2 py-0.5 rounded-full font-bold">
              SURVIVAL MODE
            </span>
          </div>

          {/* Podiums side-by-side grid */}
          <div className={`grid grid-cols-1 xl:grid-cols-2 gap-5 shrink-0 ${
            activeMobileTab === "topx" ? "hidden md:grid" : "grid"
          }`}>

            {/* Individual Gold Winners Podium */}
            <div className="bg-[#0c1222] border border-[#1b2640] rounded-2xl p-4 flex flex-col items-center shadow-lg relative overflow-hidden">
              <div className="absolute top-0 inset-x-0 h-1.5 bg-gradient-to-r from-amber-400 via-amber-250 to-amber-500"></div>
              <h3 className="text-xs font-black text-amber-400 uppercase tracking-wider mb-5 flex items-center gap-1.5 text-center mt-1">
                <Medal className="w-4 h-4" /> {tournamentType === "individual" ? "Bảng Vàng Cá Nhân (môi trường Cá Nhân)" : (tournamentType === "team" ? "Bảng Vàng Cá Nhân Team (môi trường Đồng Đội)" : "Bảng Vàng Cá Nhân")}
              </h3>

              {/* Podium Steps layout */}
              <div className="w-full flex items-end justify-center pt-8 pb-3 min-h-[160px]">

                {/* 2nd Place (Silver) */}
                <div className="flex-1 flex flex-col items-center">
                  {top3SurvivalAthletes[1] ? (
                    <div className="flex flex-col items-center">
                      <div className="relative w-11 h-11 rounded-full border-2 border-slate-355 bg-slate-900 flex items-center justify-center overflow-hidden mb-2">
                        {top3SurvivalAthletes[1].avatarUrl ? (
                          <img src={top3SurvivalAthletes[1].avatarUrl} alt="" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                        ) : (
                          <User className="w-5 h-5 text-slate-300" />
                        )}
                        <span className="absolute bottom-0 right-0 w-4 h-4 bg-slate-300 text-slate-950 font-black rounded-full flex items-center justify-center text-[10px] border border-slate-900 shadow-sm">2</span>
                      </div>
                      <span className="text-[11px] font-black text-slate-100 uppercase truncate max-w-[85px] text-center">{top3SurvivalAthletes[1].name}</span>
                      <span className="text-[9px] text-slate-400 truncate max-w-[80px] text-center mt-0.5">{top3SurvivalAthletes[1].team || "Tự Do"}</span>
                      <span className="text-[10px] font-black text-slate-300 mt-1">{top3SurvivalAthletes[1].survivalScore} điểm</span>
                      <span className="text-[9px] text-slate-500 font-bold uppercase tracking-wider mt-0.5">Round {getLastActiveRound(top3SurvivalAthletes[1])}</span>
                    </div>
                  ) : (
                    <div className="text-[9px] text-slate-600 font-bold uppercase tracking-wider h-14 flex items-center">Đang thi đấu</div>
                  )}
                  <div className="w-full h-8 bg-gradient-to-t from-[#1d263b] to-[#131b2c] rounded-t-lg border-x border-t border-[#232e49] flex items-center justify-center mt-3 shadow-md">
                    <span className="text-xs font-black text-slate-300 uppercase tracking-widest">II</span>
                  </div>
                </div>

                {/* 1st Place (Gold Platinum - center tall) */}
                <div className="flex-1 flex flex-col items-center px-1">
                  {top3SurvivalAthletes[0] ? (
                    <div className="flex flex-col items-center relative -top-3">
                      <div className="absolute -top-7 text-amber-400 animate-bounce">
                        <Sparkles className="w-5 h-5 fill-amber-300/30" />
                      </div>
                      <div className="relative w-14 h-14 rounded-full border-4 border-amber-400 bg-slate-900 flex items-center justify-center overflow-hidden mb-2 shadow-lg shadow-amber-500/10">
                        {top3SurvivalAthletes[0].avatarUrl ? (
                          <img src={top3SurvivalAthletes[0].avatarUrl} alt="" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                        ) : (
                          <User className="w-6 h-6 text-amber-400" />
                        )}
                        <span className="absolute bottom-0 right-0 w-5 h-5 bg-amber-400 text-slate-950 font-black rounded-full flex items-center justify-center text-xs border-2 border-slate-900 shadow-md">1</span>
                      </div>
                      <span className="text-xs font-extrabold text-amber-300 uppercase truncate max-w-[95px] text-center tracking-wide">{top3SurvivalAthletes[0].name}</span>
                      <span className="text-[10px] text-amber-400/80 truncate max-w-[90px] text-center mt-0.5">{top3SurvivalAthletes[0].team || "Tự Do"}</span>
                      <span className="text-xs font-black text-amber-400 mt-1 pl-1 bg-amber-950/40 border border-amber-900/40 rounded px-1.5 py-0.2">{top3SurvivalAthletes[0].survivalScore} điểm</span>
                      <span className="text-[9px] text-amber-500/80 font-bold uppercase tracking-wider mt-0.5 animate-pulse">Round {getLastActiveRound(top3SurvivalAthletes[0])}</span>
                    </div>
                  ) : (
                    <div className="text-[9px] text-slate-600 font-bold uppercase tracking-wider h-14 flex items-center">Đang thi đấu</div>
                  )}
                  <div className="w-full h-12 bg-gradient-to-t from-emerald-900/50 to-[#222f4b] rounded-t-xl border-x border-t border-emerald-500/20 flex flex-col items-center justify-center mt-3 shadow-md">
                    <span className="text-xs font-black text-amber-400 uppercase tracking-widest">🏆 I 🏆</span>
                  </div>
                </div>

                {/* 3rd Place (Bronze) */}
                <div className="flex-1 flex flex-col items-center">
                  {top3SurvivalAthletes[2] ? (
                    <div className="flex flex-col items-center">
                      <div className="relative w-11 h-11 rounded-full border-2 border-amber-700 bg-slate-900 flex items-center justify-center overflow-hidden mb-2">
                        {top3SurvivalAthletes[2].avatarUrl ? (
                          <img src={top3SurvivalAthletes[2].avatarUrl} alt="" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                        ) : (
                          <User className="w-5 h-5 text-amber-700" />
                        )}
                        <span className="absolute bottom-0 right-0 w-4 h-4 bg-amber-700 text-white font-black rounded-full flex items-center justify-center text-[10px] border border-slate-900 shadow-sm">3</span>
                      </div>
                      <span className="text-[11px] font-black text-slate-100 uppercase truncate max-w-[85px] text-center">{top3SurvivalAthletes[2].name}</span>
                      <span className="text-[9px] text-slate-400 truncate max-w-[80px] text-center mt-0.5">{top3SurvivalAthletes[2].team || "Tự Do"}</span>
                      <span className="text-[10px] font-black text-[#d97706] mt-1">{top3SurvivalAthletes[2].survivalScore} điểm</span>
                      <span className="text-[9px] text-slate-500 font-bold uppercase tracking-wider mt-0.5">Round {getLastActiveRound(top3SurvivalAthletes[2])}</span>
                    </div>
                  ) : (
                    <div className="text-[9px] text-slate-600 font-bold uppercase tracking-wider h-14 flex items-center">Đang thi đấu</div>
                  )}
                  <div className="w-full h-6 bg-gradient-to-t from-[#1d263b] to-[#131b2c] rounded-t-lg border-x border-t border-[#232e49] flex items-center justify-center mt-3 shadow-md">
                    <span className="text-xs font-black text-amber-700 uppercase tracking-widest">III</span>
                  </div>
                </div>

              </div>
            </div>

            {/* Team Gold Winners Podium */}
            <div className="bg-[#0c1222] border border-[#1b2640] rounded-2xl p-4 flex flex-col items-center shadow-lg relative overflow-hidden">
              <div className="absolute top-0 inset-x-0 h-1.5 bg-gradient-to-r from-teal-450 via-teal-350 to-teal-500"></div>
              <h3 className="text-xs font-black text-teal-400 uppercase tracking-wider mb-5 flex items-center gap-1.5 text-center mt-1">
                <Users className="w-4 h-4" /> {tournamentType === "individual" ? "Bảng Vàng Đồng Đội (môi trường Cá Nhân)" : (tournamentType === "team" ? "Bảng Vàng Đồng Đội (môi trường Đồng Đội)" : "Bảng Vàng Đồng Đội")}
              </h3>

              {/* Podium active teams layout */}
              <div className="w-full flex items-end justify-center pt-8 pb-3 min-h-[160px]">
                
                {/* 2nd Place Team */}
                <div className="flex-1 flex flex-col items-center">
                  {top3SurvivalTeams[1] ? (
                    <div className="flex flex-col items-center">
                      {getTeamAvatar(top3SurvivalTeams[1].teamName, 2)}
                      <span className="text-[11px] font-black text-slate-100 uppercase truncate max-w-[95px] text-center">{top3SurvivalTeams[1].teamName}</span>
                      <span className="text-[10px] font-black text-slate-300 mt-1">{top3SurvivalTeams[1].totalScore} điểm</span>
                    </div>
                  ) : (
                    <div className="text-[9px] text-slate-600 font-bold uppercase tracking-wider h-14 flex items-center">Chưa xác định</div>
                  )}
                  <div className="w-full h-8 bg-gradient-to-t from-[#1d263b] to-[#131b2c] rounded-t-lg border-x border-t border-[#232e49] flex items-center justify-center mt-3 shadow-md">
                    <span className="text-xs font-black text-slate-300 uppercase tracking-widest">II</span>
                  </div>
                </div>

                {/* 1st Place Team */}
                <div className="flex-1 flex flex-col items-center px-1">
                  {top3SurvivalTeams[0] ? (
                    <div className="flex flex-col items-center relative -top-3">
                      <div className="absolute -top-7 text-teal-400 animate-bounce">
                        <Sparkles className="w-5 h-5 fill-teal-300/30" />
                      </div>
                      {getTeamAvatar(top3SurvivalTeams[0].teamName, 1)}
                      <span className="text-xs font-extrabold text-teal-300 uppercase truncate max-w-[105px] text-center tracking-wide">{top3SurvivalTeams[0].teamName}</span>
                      <span className="text-xs font-black text-teal-400 mt-1 px-1.5 py-0.2 bg-teal-950/40 border border-teal-900/40 rounded">{top3SurvivalTeams[0].totalScore} điểm</span>
                    </div>
                  ) : (
                    <div className="text-[9px] text-slate-600 font-bold uppercase tracking-wider h-14 flex items-center">Chưa xác định</div>
                  )}
                  <div className="w-full h-12 bg-gradient-to-t from-teal-900/50 to-[#222f4b] rounded-t-xl border-x border-t border-teal-500/20 flex flex-col items-center justify-center mt-3 shadow-md">
                    <span className="text-xs font-black text-teal-400 uppercase tracking-widest">🏆 I 🏆</span>
                  </div>
                </div>

                {/* 3rd Place Team */}
                <div className="flex-1 flex flex-col items-center">
                  {top3SurvivalTeams[2] ? (
                    <div className="flex flex-col items-center">
                      {getTeamAvatar(top3SurvivalTeams[2].teamName, 3)}
                      <span className="text-[11px] font-black text-slate-100 uppercase truncate max-w-[95px] text-center">{top3SurvivalTeams[2].teamName}</span>
                      <span className="text-[10px] font-black text-[#d97706] mt-1">{top3SurvivalTeams[2].totalScore} điểm</span>
                    </div>
                  ) : (
                    <div className="text-[9px] text-slate-600 font-bold uppercase tracking-wider h-14 flex items-center">Chưa xác định</div>
                  )}
                  <div className="w-full h-6 bg-gradient-to-t from-[#1d263b] to-[#131b2c] rounded-t-lg border-x border-t border-[#232e49] flex items-center justify-center mt-3 shadow-md">
                    <span className="text-xs font-black text-amber-700 uppercase tracking-widest">III</span>
                  </div>
                </div>

              </div>
            </div>

          </div>

          {/* Top 10 individual survival athletes list table */}
          <div className={`flex-none md:flex-1 bg-[#0c1222] border border-[#1b2640] rounded-2xl p-4 flex flex-col shadow-lg overflow-visible md:overflow-hidden shrink-0 xl:shrink ${
            activeMobileTab === "board" ? "hidden md:flex" : "flex"
          }`}>
            <div className="flex items-center justify-between border-b border-[#232e49] pb-2 mb-3 shrink-0">
              <div className="flex items-center gap-1.5 min-w-0">
                <TrendingUp className="w-4 h-4 text-emerald-400 shrink-0" />
                <h3 className="text-xs font-black text-slate-300 uppercase tracking-wider truncate">
                  Danh Sách TOP {topXLimit} Cá Nhân Trụ Lại Nhiều Nhất
                </h3>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <span className="text-[9px] text-[#4f6485] font-black uppercase tracking-widest">Hiển thị:</span>
                <div className="flex items-center gap-1.5">
                  <select
                    value={[5, 10, 15, 20, 30, 50].includes(topXLimit) && !isCustomTopX ? topXLimit : "custom"}
                    onChange={(e) => {
                      const val = e.target.value;
                      if (val === "custom") {
                        setIsCustomTopX(true);
                      } else {
                        setIsCustomTopX(false);
                        setTopXLimit(Number(val));
                      }
                    }}
                    className="bg-[#101726] text-emerald-400 border border-[#232e49] rounded-lg px-2 py-1 text-[10px] font-black focus:outline-none focus:ring-1 focus:ring-emerald-500/50 cursor-pointer transition-colors"
                  >
                    <option value={5}>TOP 5</option>
                    <option value={10}>TOP 10</option>
                    <option value={15}>TOP 15</option>
                    <option value={20}>TOP 20</option>
                    <option value={30}>TOP 30</option>
                    <option value={50}>TOP 50</option>
                    <option value="custom">Tự nhập...</option>
                  </select>

                  {(isCustomTopX || ![5, 10, 15, 20, 30, 50].includes(topXLimit)) && (
                    <input
                      type="number"
                      min={1}
                      max={200}
                      value={topXLimit}
                      onChange={(e) => {
                        const val = parseInt(e.target.value);
                        if (val > 0) {
                          setTopXLimit(val);
                        }
                      }}
                      className="w-12 bg-[#101726] text-emerald-400 border border-[#232e49] rounded-lg px-1.5 py-1 text-[10px] font-black focus:outline-none focus:ring-1 focus:ring-emerald-500/50 text-center"
                      placeholder="X"
                    />
                  )}
                </div>
              </div>
            </div>
            <div 
              ref={top10ContainerRef}
              className={`flex-none md:flex-1 overflow-visible md:overflow-hidden pr-1 transition-opacity duration-500 ${top10Fading ? "opacity-0" : "opacity-100"}`}
            >
              {top10SurvivalAthletes.length === 0 ? (
                <div className="text-center py-8 text-xs text-slate-500 font-bold">Chưa ghi nhận điểm thi đấu</div>
              ) : (
                <div className="flex flex-col gap-1.5 pb-4">
                  {top10SurvivalAthletes.map((ath, idx) => {
                    let medalAccent = "bg-slate-900/60 border-[#1f2d50] hover:border-slate-500 text-slate-300";
                    let rankBadge = "bg-slate-800 text-slate-400 border border-slate-700";
                    
                    if (idx === 0) {
                      medalAccent = "bg-gradient-to-r from-amber-500/10 via-amber-600/5 to-transparent border-amber-500/35 text-amber-400 shadow-md shadow-amber-500/5 hover:border-amber-400/50";
                      rankBadge = "bg-gradient-to-r from-amber-400 to-amber-550 text-slate-950 font-black border border-amber-300";
                    } else if (idx === 1) {
                      medalAccent = "bg-gradient-to-r from-slate-400/10 via-slate-550/5 to-transparent border-slate-400/25 text-slate-200 hover:border-slate-300/40";
                      rankBadge = "bg-gradient-to-r from-slate-300 to-slate-400 text-slate-950 font-black border border-slate-200";
                    } else if (idx === 2) {
                      medalAccent = "bg-gradient-to-r from-amber-800/15 via-amber-900/5 to-transparent border-amber-800/30 text-amber-600 hover:border-amber-700/40";
                      rankBadge = "bg-gradient-to-r from-amber-600 to-amber-700 text-slate-100 font-extrabold border border-amber-500";
                    }

                    return (
                      <div 
                        key={`live-rank-${ath.id || "ath"}-${idx}`} 
                        className="group flex items-center gap-3 p-2.5 rounded-xl border transition-all duration-300 hover:translate-x-1.5 hover:shadow-lg hover:shadow-emerald-500/5 cursor-pointer animate-fadeIn"
                        style={{ 
                          animationDelay: `${idx * 45}ms`,
                          backgroundColor: idx === 0 ? "rgba(245, 158, 11, 0.04)" : idx === 1 ? "rgba(148, 163, 184, 0.03)" : idx === 2 ? "rgba(180, 83, 9, 0.03)" : undefined 
                        }}
                      >
                        <div className={`w-6 h-6 rounded-full flex items-center justify-center font-mono text-[11px] font-black shrink-0 shadow-inner ${rankBadge}`}>
                          {ath.dashboardRank || (idx + 1)}
                        </div>
                        
                        <div className="relative w-8 h-8 rounded-full border border-slate-700 overflow-hidden bg-slate-900 shrink-0 group-hover:scale-105 transition-transform duration-300">
                          {ath.avatarUrl ? (
                            <img src={ath.avatarUrl} alt="" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                          ) : (
                            <User className="w-4 h-4 text-slate-400 absolute inset-0 m-auto" />
                          )}
                        </div>

                        <div className="flex-1 min-w-0">
                          <p className="text-xs font-black text-slate-250 truncate uppercase tracking-wide group-hover:text-emerald-400 transition-colors duration-200 flex items-center gap-1.5">
                            {ath.name}
                            {idx === 0 && <span className="text-[10px] text-amber-400 animate-pulse">🏆</span>}
                            {idx === 1 && <span className="text-[10px]">⭐</span>}
                            {idx === 2 && <span className="text-[10px]">🎖️</span>}
                          </p>
                          <p className="text-[10px] text-slate-400 truncate mt-0.5">{ath.id} - {ath.team || "Tự Do"}</p>
                        </div>

                        <div className="text-right shrink-0">
                          <p className="text-xs font-black text-emerald-400">{ath.survivalScore} điểm</p>
                          <p className="text-[9px] text-slate-500 mt-0.5 font-bold uppercase tracking-wider flex items-center gap-1 justify-end">
                            Vòng: 
                            <span className="bg-[#101b2a] border border-[#1b2640] px-1.5 py-0.2 rounded text-emerald-400 font-extrabold text-[9px]">
                              R{getLastActiveRound(ath)}
                            </span>
                          </p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

        </div>
  );
}

/** TV: lượt chờ thi đấu */
export function LbTvSlideWaiting(props: Record<string, any>) {
  const { activeFlight, currentGroup3Lanes, scrollRef4, tvSlideIdx } = props;
  return (
    <>{tvSlideIdx === 4 && (() => {
            return (
              <div className="flex flex-col h-full bg-slate-950/60 border border-slate-900 p-8 rounded-3xl relative shadow-2xl animate-fadeIn">
                <div className="flex items-center justify-between pb-4 border-b border-slate-900 mb-6">
                  <h2 className="text-3xl font-black text-violet-400 uppercase tracking-widest flex items-center gap-3">
                    <span className="w-3.5 h-3.5 rounded-full bg-violet-500"></span>
                    BẮN THỬ - WARMING (LƯỢT {activeFlight + 2})
                  </h2>
                  <div className="flex gap-4">
                    <span className="text-sm bg-[#1e1228] text-violet-400 border border-[#3d1b43] px-4 py-1.5 rounded-full font-black uppercase tracking-wider font-mono">
                      LÙI 2 LƯỢT
                    </span>
                  </div>
                </div>

                {/* Auto Scroll container */}
                <div ref={scrollRef4} className="flex-1 min-h-0 overflow-y-auto scrollbar-none">
                  <div className="grid grid-cols-1 gap-6 items-start pb-4">
                    {currentGroup3Lanes.map((laneItem, slotIdx) => {
                      const actualLaneNum = laneItem?.laneNum || (slotIdx + 1);
                      const ath = laneItem?.athleteObj;
                      const isBỏThi = ath ? ath.status === "Bỏ thi" : false;

                      if (!laneItem || !laneItem.name) {
                        return (
                          <div key={`tv-lane-empty-g3-L-${slotIdx}`} className="border-2 border-dashed border-slate-900 rounded-3xl bg-slate-950/10 flex flex-col items-center justify-center p-6 text-slate-800 h-[135px]">
                            <span className="text-3xl font-black font-mono">L{actualLaneNum}</span>
                            <span className="text-sm font-bold uppercase tracking-widest text-slate-700">ĐƯỜNG TRỐNG</span>
                          </div>
                        );
                      }

                      if (laneItem.isClub) {
                        return (
                          <div key={`tv-lane-g3-club-${laneItem.name}-L-${slotIdx}`} className="rounded-3xl border-2 px-8 py-6 flex items-center justify-between shadow-xl transition-all relative h-[135px] bg-violet-950/15 border-violet-900/60">
                            <div className="flex items-center gap-6 min-w-0">
                              <div className="w-20 h-20 rounded-2xl flex flex-col items-center justify-center text-4xl font-black shrink-0 border-2 uppercase shadow-inner bg-violet-950 border-violet-800 text-violet-400">
                                <span className="text-[10px] font-black text-violet-500/80 uppercase -mb-0.5 tracking-wider">LANE</span>
                                {actualLaneNum}
                              </div>
                              <div className="min-w-0">
                                <h3 className="text-2xl font-black text-slate-100 uppercase tracking-wide truncate">
                                  {laneItem.name}
                                </h3>
                                <div className="flex items-center gap-3 mt-2 flex-wrap">
                                  <span className="text-sm text-violet-400 font-mono font-black bg-slate-900/80 border border-slate-800/80 px-2.5 py-0.5 rounded">
                                    SBD CLB: {laneItem.sbd ? String(laneItem.sbd).padStart(3, "0") : "---"}
                                  </span>
                                  <span className="text-sm bg-violet-500/20 text-violet-300 font-black px-2.5 py-0.5 rounded uppercase">
                                    ĐỒNG ĐỘI
                                  </span>
                                  <span className="text-sm text-slate-450 font-bold">
                                    Xạ thủ: {laneItem.clubShooters?.map(s => s.name).join(" - ")}
                                  </span>
                                </div>
                              </div>
                            </div>

                            <div className="text-right shrink-0">
                              <span className="text-sm px-5 py-2.5 rounded-full font-black uppercase tracking-wider border bg-violet-950/80 text-violet-450 border-violet-900/50">
                                KHỞI ĐỘNG
                              </span>
                              <p className="text-xs text-slate-500 font-bold uppercase tracking-wider mt-3">
                                SẴN SÀNG THIẾT BỊ
                              </p>
                            </div>
                          </div>
                        );
                      }

                      return (
                        <div key={`tv-lane-g3-${ath?.id || "ath"}-L-${slotIdx}`} className={`rounded-3xl border-2 px-8 py-6 flex items-center justify-between shadow-xl transition-all relative h-[135px] ${
                          isBỏThi 
                            ? "bg-rose-950/10 border-rose-950/40 opacity-45" 
                            : "bg-violet-950/15 border-violet-900/60"
                        }`}>
                          <div className="flex items-center gap-6 min-w-0">
                            <div className={`w-20 h-20 rounded-2xl flex flex-col items-center justify-center text-4xl font-black shrink-0 border-2 uppercase shadow-inner ${
                              isBỏThi ? "bg-rose-950 border-rose-900 text-rose-450" : "bg-violet-950 border-violet-800 text-violet-400"
                            }`}>
                              <span className="text-[10px] font-black text-violet-500/80 uppercase -mb-0.5 tracking-wider">LANE</span>
                              {actualLaneNum}
                            </div>
                            <div className="min-w-0">
                              <h3 className="text-2xl font-black text-slate-100 uppercase tracking-wide truncate flex items-center gap-3">
                                {laneItem.name}
                                {isBỏThi && <span className="text-xs bg-rose-950 border border-rose-900 text-rose-450 font-black px-2 py-0.5 rounded">BỎ THI</span>}
                              </h3>
                              <div className="flex items-center gap-3 mt-2 flex-wrap">
                                <span className="text-sm text-slate-400 font-mono font-black bg-slate-900/80 border border-slate-800/80 px-2.5 py-0.5 rounded">
                                  SBD: {ath?.id?.replace("ath-", "") || "---"}
                                </span>
                                <span className="text-sm bg-slate-900 border border-slate-800 text-slate-400 font-black px-2.5 py-0.5 rounded uppercase">
                                  {laneItem.team || "Tự Do"}
                                </span>
                                {ath?.category && (
                                  <span className="text-sm bg-violet-500/20 text-violet-300 font-black px-2.5 py-0.5 rounded uppercase">
                                    {ath.category}
                                  </span>
                                )}
                              </div>
                            </div>
                          </div>

                          <div className="text-right shrink-0">
                            <span className={`text-sm px-5 py-2.5 rounded-full font-black uppercase tracking-wider border ${
                              isBỏThi ? "bg-rose-950/85 text-rose-400 border-rose-900/50" : "bg-violet-950/80 text-violet-400 border-violet-900/50"
                            }`}>
                              {isBỏThi ? "BỎ THI" : "KHỞI ĐỘNG"}
                            </span>
                            <p className="text-xs text-slate-500 font-bold uppercase tracking-wider mt-3">
                              {isBỏThi ? "KHÔNG THI ĐẤU" : "SẴN SÀNG THIẾT BỊ"}
                            </p>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            );
          })()}</>
  );
}

/** TV: lượt bắn thử */
export function LbTvSlideWarmup(props: Record<string, any>) {
  const { activeFlight, currentGroup2Lanes, scrollRef3, tvSlideIdx } = props;
  return (
    <>{tvSlideIdx === 3 && (() => {
            return (
              <div className="flex flex-col h-full bg-slate-950/60 border border-slate-900 p-8 rounded-3xl relative shadow-2xl animate-fadeIn">
                <div className="flex items-center justify-between pb-4 border-b border-slate-900 mb-6">
                  <h2 className="text-3xl font-black text-blue-400 uppercase tracking-widest flex items-center gap-3">
                    <span className="w-3.5 h-3.5 rounded-full bg-blue-500"></span>
                    CHỜ THI ĐẤU (LƯỢT {activeFlight + 1})
                  </h2>
                  <div className="flex gap-4">
                    <span className="text-sm bg-[#122228] text-blue-400 border border-[#1b3d43] px-4 py-1.5 rounded-full font-black uppercase tracking-wider font-mono">
                      LƯỢT TIẾP THEO
                    </span>
                  </div>
                </div>

                {/* Auto Scroll container */}
                <div ref={scrollRef3} className="flex-1 min-h-0 overflow-y-auto scrollbar-none">
                  <div className="grid grid-cols-1 gap-6 items-start pb-4">
                    {currentGroup2Lanes.map((laneItem, slotIdx) => {
                      const actualLaneNum = laneItem?.laneNum || (slotIdx + 1);
                      const ath = laneItem?.athleteObj;
                      const isBỏThi = ath ? ath.status === "Bỏ thi" : false;

                      if (!laneItem || !laneItem.name) {
                        return (
                          <div key={`tv-lane-empty-g2-L-${slotIdx}`} className="border-2 border-dashed border-slate-900 rounded-3xl bg-slate-950/10 flex flex-col items-center justify-center p-6 text-slate-800 h-[135px]">
                            <span className="text-3xl font-black font-mono">L{actualLaneNum}</span>
                            <span className="text-sm font-bold uppercase tracking-widest text-slate-700">ĐƯỜNG TRỐNG</span>
                          </div>
                        );
                      }

                      if (laneItem.isClub) {
                        return (
                          <div key={`tv-lane-g2-club-${laneItem.name}-L-${slotIdx}`} className="rounded-3xl border-2 px-8 py-6 flex items-center justify-between shadow-xl transition-all relative h-[135px] bg-blue-950/15 border-blue-900/60">
                            <div className="flex items-center gap-6 min-w-0">
                              <div className="w-20 h-20 rounded-2xl flex flex-col items-center justify-center text-4xl font-black shrink-0 border-2 uppercase shadow-inner bg-blue-950 border-blue-800 text-blue-400">
                                <span className="text-[10px] font-black text-blue-500/80 uppercase -mb-0.5 tracking-wider">LANE</span>
                                {actualLaneNum}
                              </div>
                              <div className="min-w-0">
                                <h3 className="text-2xl font-black text-slate-100 uppercase tracking-wide truncate">
                                  {laneItem.name}
                                </h3>
                                <div className="flex items-center gap-3 mt-2 flex-wrap">
                                  <span className="text-sm text-blue-400 font-mono font-black bg-slate-900/80 border border-slate-800/80 px-2.5 py-0.5 rounded">
                                    SBD CLB: {laneItem.sbd ? String(laneItem.sbd).padStart(3, "0") : "---"}
                                  </span>
                                  <span className="text-sm bg-blue-500/20 text-blue-300 font-black px-2.5 py-0.5 rounded uppercase">
                                    ĐỒNG ĐỘI
                                  </span>
                                  <span className="text-sm text-slate-450 font-bold">
                                    Xạ thủ: {laneItem.clubShooters?.map(s => s.name).join(" - ")}
                                  </span>
                                </div>
                              </div>
                            </div>

                            <div className="text-right shrink-0">
                              <span className="text-sm px-5 py-2.5 rounded-full font-black uppercase tracking-wider border bg-blue-950/80 text-blue-450 border-blue-900/50">
                                CHUẨN BỊ
                              </span>
                              <p className="text-xs text-slate-500 font-bold uppercase tracking-wider mt-3">
                                LÊN THỚT TIẾP THEO
                              </p>
                            </div>
                          </div>
                        );
                      }

                      return (
                        <div key={`tv-lane-g2-${ath?.id || "ath"}-L-${slotIdx}`} className={`rounded-3xl border-2 px-8 py-6 flex items-center justify-between shadow-xl transition-all relative h-[135px] ${
                          isBỏThi 
                            ? "bg-rose-950/10 border-rose-950/40 opacity-45" 
                            : "bg-blue-950/15 border-blue-900/60"
                        }`}>
                          <div className="flex items-center gap-6 min-w-0">
                            <div className={`w-20 h-20 rounded-2xl flex flex-col items-center justify-center text-4xl font-black shrink-0 border-2 uppercase shadow-inner ${
                              isBỏThi ? "bg-rose-950 border-rose-900 text-rose-450" : "bg-blue-950 border-blue-800 text-blue-400"
                            }`}>
                              <span className="text-[10px] font-black text-blue-500/80 uppercase -mb-0.5 tracking-wider">LANE</span>
                              {actualLaneNum}
                            </div>
                            <div className="min-w-0">
                              <h3 className="text-2xl font-black text-slate-100 uppercase tracking-wide truncate flex items-center gap-3">
                                {laneItem.name}
                                {isBỏThi && <span className="text-xs bg-rose-950 border border-rose-900 text-rose-450 font-black px-2 py-0.5 rounded">BỎ THI</span>}
                              </h3>
                              <div className="flex items-center gap-3 mt-2 flex-wrap">
                                <span className="text-sm text-slate-400 font-mono font-black bg-slate-900/80 border border-slate-800/80 px-2.5 py-0.5 rounded">
                                  SBD: {ath?.id?.replace("ath-", "") || "---"}
                                </span>
                                <span className="text-sm bg-slate-900 border border-slate-800 text-slate-400 font-black px-2.5 py-0.5 rounded uppercase">
                                  {laneItem.team || "Tự Do"}
                                </span>
                                {ath?.category && (
                                  <span className="text-sm bg-blue-500/20 text-blue-300 font-black px-2.5 py-0.5 rounded uppercase">
                                    {ath.category}
                                  </span>
                                )}
                              </div>
                            </div>
                          </div>

                          <div className="text-right shrink-0">
                            <span className={`text-sm px-5 py-2.5 rounded-full font-black uppercase tracking-wider border ${
                              isBỏThi ? "bg-rose-950/85 text-rose-400 border-rose-900/50" : "bg-blue-950/80 text-blue-400 border-blue-900/50"
                            }`}>
                              {isBỏThi ? "BỎ THI" : "CHUẨN BỊ"}
                            </span>
                            <p className="text-xs text-slate-500 font-bold uppercase tracking-wider mt-3">
                              {isBỏThi ? "KHÔNG THI ĐẤU" : "LÊN THỚT TIẾP THEO"}
                            </p>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            );
          })()}</>
  );
}

/** TV: các làn đang thi */
export function LbTvSlideLanes(props: Record<string, any>) {
  const { activeFlight, activeMonitorRoundIdx, currentGroup1Lanes, distances, isDirectMode, lanesDataByFlight, scrollRef2, selectedRoundIndex, shotsCount, totalFlightsPossible, tvSlideIdx } = props;
  return (
    <>{tvSlideIdx === 2 && (() => {
            return (
              <div className="flex flex-col h-full bg-slate-950/60 border border-slate-900 p-8 rounded-3xl relative shadow-2xl animate-fadeIn">
                <div className="flex items-center justify-between pb-4 border-b border-slate-900 mb-6">
                  <h2 className="text-3xl font-black text-emerald-400 uppercase tracking-widest flex items-center gap-3">
                    <span className="w-3.5 h-3.5 rounded-full bg-emerald-500 animate-ping animate-duration-1000"></span>
                    ĐANG THI ĐẤU (LƯỢT {activeFlight})
                  </h2>
                  <div className="flex gap-4">
                    <span className="text-sm bg-[#12281e] text-emerald-400 border border-[#1b4332] px-4 py-1.5 rounded-full font-black uppercase tracking-wider font-mono">
                      LƯỢT {activeFlight} / {totalFlightsPossible}
                    </span>
                    <span className="text-sm bg-indigo-950 text-indigo-300 border border-indigo-900 px-4 py-1.5 rounded-full font-black uppercase tracking-wider">
                      VÒNG {activeMonitorRoundIdx + 1}
                    </span>
                  </div>
                </div>

                {/* Auto Scroll container */}
                <div ref={scrollRef2} className="flex-1 min-h-0 overflow-y-auto scrollbar-none">
                  <div className="grid grid-cols-1 gap-6 items-start pb-4">
                    {currentGroup1Lanes.map((laneItem, slotIdx) => {
                      const actualLaneNum = laneItem?.laneNum || (slotIdx + 1);
                      const ath = laneItem?.athleteObj;
                      const isBỏThi = ath ? ath.status === "Bỏ thi" : false;

                      if (!laneItem || !laneItem.name) {
                        return (
                          <div key={`tv-lane-empty-g1-L-${slotIdx}`} className="border-2 border-dashed border-slate-900 rounded-3xl bg-slate-950/10 flex flex-col items-center justify-center p-6 text-slate-800 h-[135px]">
                            <span className="text-3xl font-black font-mono">L{actualLaneNum}</span>
                            <span className="text-sm font-bold uppercase tracking-widest text-slate-700">ĐƯỜNG TRỐNG</span>
                          </div>
                        );
                      }

                      if (laneItem.isClub) {
                        const distId = lanesDataByFlight.activeRound?.id;
                        const currentDistance = distances.find(d => d.id === distId) || distances[selectedRoundIndex];
                        const multiplier = currentDistance?.multiplier || 1;
                        const totalTeamHits = laneItem.clubShooters?.reduce((sum, s) => {
                          const shots = distId ? (s.scores?.[distId] || []) : [];
                          return sum + shots.filter(v => v === true).length;
                        }, 0) || 0;
                        const totalTeamPoints = totalTeamHits * multiplier;
                        
                        const maxShots = shotsCount || 5;
                        const isTeamCompleted = laneItem.clubShooters?.every(s => {
                          const shots = distId ? (s.scores?.[distId] || []) : [];
                          return shots.filter((v) => v === true || v === false).length === maxShots;
                        });

                        return (
                          <div key={`tv-lane-g1-club-${laneItem.name}-L-${slotIdx}`} className="rounded-3xl border-2 px-8 py-6 flex items-center justify-between shadow-xl transition-all relative h-[135px] bg-indigo-950/15 border-indigo-900/60">
                            <div className="flex items-center gap-6 min-w-0 flex-1">
                              <div className="w-20 h-20 rounded-2xl flex flex-col items-center justify-center text-4xl font-black shrink-0 border-2 uppercase shadow-inner bg-indigo-950 border-indigo-800 text-indigo-400">
                                <span className="text-[10px] font-black text-indigo-500/80 uppercase -mb-0.5 tracking-wider">LANE</span>
                                {actualLaneNum}
                              </div>
                              <div className="min-w-0 max-w-[35%]">
                                <h3 className="text-2xl font-black text-slate-100 uppercase tracking-wide truncate">
                                  {laneItem.name}
                                </h3>
                                <div className="flex items-center gap-3 mt-2 flex-wrap">
                                  <span className="text-sm text-indigo-400 font-mono font-black bg-slate-900/80 border border-slate-800/80 px-2.5 py-0.5 rounded">
                                    SBD CLB: {laneItem.sbd ? String(laneItem.sbd).padStart(3, "0") : "---"}
                                  </span>
                                  <span className="text-sm bg-indigo-500/20 text-indigo-300 font-black px-2.5 py-0.5 rounded uppercase">
                                    ĐỒNG ĐỘI
                                  </span>
                                </div>
                              </div>

                              <div className="flex items-center gap-4 ml-auto mr-8 overflow-hidden">
                                {laneItem.clubShooters?.map(s => {
                                  const shots = distId ? (s.scores?.[distId] || []) : [];
                                  const hits = shots.filter(v => v === true).length;
                                  const pts = hits * multiplier;
                                  const completed = shots.filter((v) => v === true || v === false).length === maxShots;
                                  return (
                                    <div key={s.id} className="bg-slate-900/70 border border-slate-850 px-3.5 py-2 rounded-2xl flex flex-col items-center justify-center min-w-[130px] shrink-0">
                                      <span className="text-xs font-black text-slate-200 truncate max-w-[110px]">{s.name}</span>
                                      <span className="text-emerald-400 font-mono font-black text-sm mt-1">{hits}/{lanesDataByFlight.effectiveShotsCount} HITS</span>
                                      <span className="text-[10px] text-slate-450 font-black font-mono mt-0.5">{pts}đ ({completed ? "Xong" : "Bắn"})</span>
                                    </div>
                                  );
                                })}
                              </div>
                            </div>

                            <div className="text-right shrink-0">
                              <span className="text-3xl font-black text-indigo-400 font-mono block">
                                {totalTeamPoints} ĐIỂM
                              </span>
                              <span className={`text-xs font-black uppercase tracking-wider block mt-1.5 ${
                                isTeamCompleted ? "text-indigo-500" : "text-amber-400"
                              }`}>
                                {isTeamCompleted ? "HOÀN THÀNH" : "ĐANG BẮN"}
                              </span>
                            </div>
                          </div>
                        );
                      }

                      // Score calculation
                      const currentDistance = distances[selectedRoundIndex];
                      const currentDistanceId = currentDistance?.id;
                      const currentDistanceShots = currentDistanceId ? (ath?.scores?.[currentDistanceId] || []) : [];
                      const currentDistanceHits = getHitCount(currentDistanceShots);
                      const scoreVal = currentDistanceHits * (currentDistance?.multiplier || 1);
                      const maxShots = shotsCount || 5;
                      const filledCount = isDirectMode
                        ? (currentDistanceShots[0] !== undefined && currentDistanceShots[0] !== null && currentDistanceShots[0] !== "" ? 1 : 0)
                        : currentDistanceShots.slice(0, maxShots).filter((s) => s === true || s === false).length;
                      const statusText = filledCount === maxShots ? "HOÀN THÀNH" : `ĐANG BẮN VIÊN ${filledCount + 1}`;

                      const renderShotsGrid = () => {
                        return (
                          <div className="flex items-center gap-3">
                            {Array.from({ length: maxShots }).map((_, sIdx) => {
                              const val = currentDistanceShots[sIdx];
                              let bgClass = "bg-slate-900/90 border border-slate-800 text-slate-500";
                              let content = (sIdx + 1).toString();
                              if (val === true) {
                                bgClass = "bg-emerald-500 border-2 border-emerald-300 text-slate-950 font-black scale-110 shadow-lg shadow-emerald-500/25";
                                content = "●";
                              } else if (val === false) {
                                bgClass = "bg-rose-600 border-2 border-rose-400 text-white font-black scale-110 shadow-lg shadow-rose-500/25";
                                content = "×";
                              }
                              return (
                                <div key={`shot-dot-${sIdx}`} className={`w-14 h-14 rounded-2xl flex items-center justify-center text-2xl font-black shadow-inner transition-all duration-300 ${bgClass}`}>
                                  {content}
                                </div>
                              );
                            })}
                          </div>
                        );
                      };

                      return (
                        <div key={`tv-lane-g1-${ath?.id || "ath"}-L-${slotIdx}`} className={`rounded-3xl border-2 px-8 py-6 flex items-center justify-between shadow-xl transition-all relative h-[135px] ${
                          isBỏThi 
                            ? "bg-rose-950/10 border-rose-950/40 opacity-45" 
                            : "bg-emerald-950/15 border-emerald-900/60"
                        }`}>
                          <div className="flex items-center gap-6 min-w-0 flex-1">
                            <div className={`w-20 h-20 rounded-2xl flex flex-col items-center justify-center text-4xl font-black shrink-0 border-2 uppercase shadow-inner ${
                              isBỏThi ? "bg-rose-950 border-rose-900 text-rose-400" : "bg-emerald-950 border-emerald-800 text-emerald-400"
                            }`}>
                              <span className="text-[10px] font-black text-emerald-500/80 uppercase -mb-0.5 tracking-wider">LANE</span>
                              {actualLaneNum}
                            </div>
                            <div className="min-w-0 max-w-[40%]">
                              <h3 className="text-2xl font-black text-slate-100 uppercase tracking-wide truncate flex items-center gap-3">
                                {laneItem.name}
                                {isBỏThi && <span className="text-xs bg-rose-950 border border-rose-900 text-rose-450 font-black px-2 py-0.5 rounded">BỎ THI</span>}
                              </h3>
                              <div className="flex items-center gap-3 mt-2 flex-wrap">
                                <span className="text-sm text-slate-400 font-mono font-black bg-slate-900/80 border border-slate-800/80 px-2.5 py-0.5 rounded">
                                  SBD: {ath?.id?.replace("ath-", "") || "---"}
                                </span>
                                <span className="text-sm bg-slate-900 border border-slate-800 text-slate-400 font-black px-2.5 py-0.5 rounded uppercase">
                                  {laneItem.team || "Tự Do"}
                                </span>
                                {ath?.category && (
                                  <span className="text-sm bg-emerald-500/20 text-emerald-300 font-black px-2.5 py-0.5 rounded uppercase">
                                    {ath.category}
                                  </span>
                                )}
                              </div>
                            </div>

                            {/* Live Target Ticks */}
                            {!isBỏThi && ath && (
                              <div className="ml-auto mr-8 shrink-0">
                                {renderShotsGrid()}
                              </div>
                            )}
                          </div>

                          {!isBỏThi && ath ? (
                            <div className="text-right shrink-0">
                              <span className="text-3xl font-black text-emerald-400 font-mono block">
                                {scoreVal} ĐIỂM
                              </span>
                              <span className={`text-xs font-black uppercase tracking-wider block mt-1.5 ${
                                filledCount === maxShots ? "text-emerald-500" : "text-amber-400"
                              }`}>
                                {statusText}
                              </span>
                            </div>
                          ) : (
                            <div className="text-right shrink-0">
                              <span className="text-sm bg-rose-950/80 text-rose-400 border border-rose-900/50 px-5 py-2 rounded-full font-black uppercase tracking-wider">
                                KHÔNG THI
                              </span>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            );
          })()}</>
  );
}

/** TV: bảng xếp hạng đội */
export function LbTvSlideTeams(props: Record<string, any>) {
  const { clubs, top3SurvivalAthletes, top3SurvivalTeams, tvSlideIdx } = props;
  return (
    <>{tvSlideIdx === 0 && (() => {
            const getTeamLogoUrl = (teamName: string) => {
              if (!teamName) return null;
              const club = clubs?.find(c => c.name.trim().toLowerCase() === teamName.trim().toLowerCase());
              return club ? ((club as any).logoUrl || club.avatarUrl) : null;
            };

            return (
              <div className="grid grid-cols-2 gap-8 h-full items-stretch animate-fadeIn">
                
                {/* INDIVIDUAL HALL OF FAME */}
                <div className="flex flex-col justify-between bg-slate-950/60 border border-slate-900 p-8 rounded-3xl relative overflow-hidden shadow-2xl">
                  <div className="absolute top-0 right-0 w-48 h-48 bg-indigo-500/5 rounded-full filter blur-3xl"></div>
                  <div className="flex items-center justify-between pb-4 border-b border-slate-900 mb-4">
                    <h2 className="text-2xl font-black text-indigo-400 uppercase tracking-widest flex items-center gap-3">
                      <Trophy className="w-8 h-8 text-amber-400" />
                      BẢNG VÀNG CÁ NHÂN
                    </h2>
                    <span className="text-[10px] bg-indigo-950/50 text-indigo-300 border border-indigo-900/50 px-3.5 py-1 rounded-full font-black uppercase tracking-wider">TOP 3 CHUNG CUỘC</span>
                  </div>

                  <div className="flex items-end justify-center gap-5 py-2 h-[280px]">
                    {/* Silver - Left */}
                    {top3SurvivalAthletes[1] ? (
                      <div className="flex-1 flex flex-col items-center">
                        <div className="relative w-20 h-20 rounded-full border-4 border-slate-400 bg-slate-900 flex items-center justify-center overflow-hidden mb-3 shadow-lg shrink-0">
                          {top3SurvivalAthletes[1].avatarUrl ? (
                            <img src={top3SurvivalAthletes[1].avatarUrl} alt="" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                          ) : (
                            <User className="w-10 h-10 text-slate-300" />
                          )}
                        </div>
                        <span className="font-black text-base text-slate-200 truncate w-full text-center block">{top3SurvivalAthletes[1].name}</span>
                        <span className="text-xs text-slate-400 font-bold truncate tracking-wider uppercase mt-0.5 block">{top3SurvivalAthletes[1].team || "Tự do"}</span>
                        
                        {/* Pedestal base - Silver */}
                        <div className="w-full h-24 bg-gradient-to-b from-slate-800 to-slate-950 border-t-4 border-slate-400 mt-3 rounded-t-2xl flex flex-col items-center justify-between py-3.5 shadow-lg">
                          <div className="text-center">
                            <span className="text-sm font-black text-slate-200 font-mono block">{top3SurvivalAthletes[1].survivalScore || 0} Điểm</span>
                            <span className="text-[10px] text-slate-450 font-black font-mono uppercase mt-0.5 block">
                              {top3SurvivalAthletes[1].survivalSoloHits || 0} Hit / {top3SurvivalAthletes[1].survivalVal || 0} Vòng
                            </span>
                          </div>
                          <span className="text-[10px] font-black text-slate-400 tracking-widest bg-slate-950/80 px-3 py-1 rounded-full border border-slate-800">RANK 2</span>
                        </div>
                      </div>
                    ) : (
                      <div className="flex-1 flex flex-col items-center">
                        <div className="w-20 h-20 rounded-full border-4 border-slate-800 bg-slate-950 flex items-center justify-center text-slate-600 mb-3">🥈</div>
                        <span className="text-slate-600 text-sm font-bold">Trống</span>
                        <div className="w-full h-12 bg-slate-900/20 mt-3 rounded-t-xl"></div>
                      </div>
                    )}

                    {/* Gold - Center */}
                    {top3SurvivalAthletes[0] ? (
                      <div className="flex-1 flex flex-col items-center z-10 scale-105">
                        <div className="relative w-24 h-24 rounded-full border-4 border-amber-400 bg-slate-900 flex items-center justify-center overflow-hidden mb-3 shadow-2xl shrink-0 ring-4 ring-amber-400/10">
                          {top3SurvivalAthletes[0].avatarUrl ? (
                            <img src={top3SurvivalAthletes[0].avatarUrl} alt="" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                          ) : (
                            <User className="w-12 h-12 text-amber-400" />
                          )}
                        </div>
                        <span className="font-black text-lg text-amber-300 truncate w-full text-center block">{top3SurvivalAthletes[0].name}</span>
                        <span className="text-[10px] text-amber-450 font-black truncate tracking-widest uppercase mt-0.5 block">{top3SurvivalAthletes[0].team || "Tự do"}</span>
                        
                        {/* Pedestal base - Gold */}
                        <div className="w-full h-32 bg-gradient-to-b from-amber-950/30 to-slate-950 border-t-4 border-amber-400 mt-3 rounded-t-2xl flex flex-col items-center justify-between py-4 shadow-2xl">
                          <div className="text-center">
                            <span className="text-base font-black text-amber-300 font-mono block">{top3SurvivalAthletes[0].survivalScore || 0} Điểm</span>
                            <span className="text-[10px] text-amber-400/95 font-black font-mono uppercase mt-0.5 block">
                              {top3SurvivalAthletes[0].survivalSoloHits || 0} Hit / {top3SurvivalAthletes[0].survivalVal || 0} Vòng
                            </span>
                          </div>
                          <span className="text-xs font-black text-amber-400 tracking-widest bg-slate-950/85 px-4.5 py-1 rounded-full border border-amber-500/20 shadow-inner">RANK 1</span>
                        </div>
                      </div>
                    ) : (
                      <div className="flex-1 flex flex-col items-center">
                        <div className="w-24 h-24 rounded-full border-4 border-slate-800 bg-slate-950 flex items-center justify-center text-slate-600 mb-3">👑</div>
                        <span className="text-slate-600 text-sm font-bold">Trống</span>
                        <div className="w-full h-16 bg-slate-900/20 mt-3 rounded-t-xl"></div>
                      </div>
                    )}

                    {/* Bronze - Right */}
                    {top3SurvivalAthletes[2] ? (
                      <div className="flex-1 flex flex-col items-center">
                        <div className="relative w-20 h-20 rounded-full border-4 border-amber-700 bg-slate-900 flex items-center justify-center overflow-hidden mb-3 shadow-lg shrink-0">
                          {top3SurvivalAthletes[2].avatarUrl ? (
                            <img src={top3SurvivalAthletes[2].avatarUrl} alt="" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                          ) : (
                            <User className="w-10 h-10 text-amber-700" />
                          )}
                        </div>
                        <span className="font-black text-base text-amber-500 truncate w-full text-center block">{top3SurvivalAthletes[2].name}</span>
                        <span className="text-xs text-slate-400 font-bold truncate tracking-wider uppercase mt-0.5 block">{top3SurvivalAthletes[2].team || "Tự do"}</span>
                        
                        {/* Pedestal base - Bronze */}
                        <div className="w-full h-20 bg-gradient-to-b from-amber-950/20 to-slate-950 border-t-4 border-amber-700 mt-3 rounded-t-2xl flex flex-col items-center justify-between py-3 shadow-lg">
                          <div className="text-center">
                            <span className="text-sm font-black text-slate-200 font-mono block">{top3SurvivalAthletes[2].survivalScore || 0} Điểm</span>
                            <span className="text-[10px] text-slate-450 font-black font-mono uppercase mt-0.5 block">
                              {top3SurvivalAthletes[2].survivalSoloHits || 0} Hit / {top3SurvivalAthletes[2].survivalVal || 0} Vòng
                            </span>
                          </div>
                          <span className="text-[10px] font-black text-amber-600 tracking-widest bg-slate-950/80 px-3 py-1 rounded-full border border-slate-850">RANK 3</span>
                        </div>
                      </div>
                    ) : (
                      <div className="flex-1 flex flex-col items-center">
                        <div className="w-20 h-20 rounded-full border-4 border-slate-800 bg-slate-950 flex items-center justify-center text-slate-600 mb-3">🥉</div>
                        <span className="text-slate-600 text-sm font-bold">Trống</span>
                        <div className="w-full h-12 bg-slate-900/20 mt-3 rounded-t-xl"></div>
                      </div>
                    )}
                  </div>
                </div>

                {/* TEAM HALL OF FAME */}
                <div className="flex flex-col justify-between bg-slate-950/60 border border-slate-900 p-8 rounded-3xl relative overflow-hidden shadow-2xl">
                  <div className="absolute top-0 right-0 w-48 h-48 bg-emerald-500/5 rounded-full filter blur-3xl"></div>
                  <div className="flex items-center justify-between pb-4 border-b border-slate-900 mb-4">
                    <h2 className="text-2xl font-black text-emerald-400 uppercase tracking-widest flex items-center gap-3">
                      <Shield className="w-8 h-8 text-emerald-400" />
                      BẢNG VÀNG ĐỒNG ĐỘI
                    </h2>
                    <span className="text-[10px] bg-emerald-950/50 text-emerald-300 border border-emerald-900/50 px-3.5 py-1 rounded-full font-black uppercase tracking-wider">TOP 3 ĐỒNG ĐỘI CLB</span>
                  </div>

                  <div className="flex items-end justify-center gap-5 py-2 h-[280px]">
                    {/* Silver - Left */}
                    {top3SurvivalTeams[1] ? (
                      <div className="flex-1 flex flex-col items-center">
                        <div className="relative w-20 h-20 rounded-full border-4 border-slate-400 bg-slate-900 flex items-center justify-center overflow-hidden mb-3 shadow-lg shrink-0">
                          {getTeamLogoUrl(top3SurvivalTeams[1].teamName) ? (
                            <img src={getTeamLogoUrl(top3SurvivalTeams[1].teamName)} alt="" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                          ) : (
                            <Shield className="w-10 h-10 text-slate-300" />
                          )}
                        </div>
                        <span className="font-black text-base text-slate-200 truncate w-full text-center block">{top3SurvivalTeams[1].teamName}</span>
                        <span className="text-xs text-slate-400 font-bold truncate tracking-wider uppercase mt-0.5 block">CÂU LẠC BỘ</span>
                        
                        {/* Pedestal base - Silver */}
                        <div className="w-full h-24 bg-gradient-to-b from-slate-800 to-slate-950 border-t-4 border-slate-400 mt-3 rounded-t-2xl flex flex-col items-center justify-between py-3.5 shadow-lg">
                          <div className="text-center">
                            <span className="text-sm font-black text-slate-200 font-mono block">{top3SurvivalTeams[1].totalScore || 0} Điểm</span>
                            <span className="text-[10px] text-slate-450 font-black font-mono uppercase mt-0.5 block">
                              {top3SurvivalTeams[1].totalSoloHits || 0} Hit / {top3SurvivalTeams[1].totalSurvivalVal || 0} Vòng
                            </span>
                          </div>
                          <span className="text-[10px] font-black text-slate-400 tracking-widest bg-slate-950/80 px-3 py-1 rounded-full border border-slate-800">RANK 2</span>
                        </div>
                      </div>
                    ) : (
                      <div className="flex-1 flex flex-col items-center">
                        <div className="w-20 h-20 rounded-full border-4 border-slate-800 bg-slate-950 flex items-center justify-center text-slate-600 mb-3">🥈</div>
                        <span className="text-slate-600 text-sm font-bold">Trống</span>
                        <div className="w-full h-12 bg-slate-900/20 mt-3 rounded-t-xl"></div>
                      </div>
                    )}

                    {/* Gold - Center */}
                    {top3SurvivalTeams[0] ? (
                      <div className="flex-1 flex flex-col items-center z-10 scale-105">
                        <div className="relative w-24 h-24 rounded-full border-4 border-emerald-400 bg-slate-900 flex items-center justify-center overflow-hidden mb-3 shadow-2xl shrink-0 ring-4 ring-emerald-400/10">
                          {getTeamLogoUrl(top3SurvivalTeams[0].teamName) ? (
                            <img src={getTeamLogoUrl(top3SurvivalTeams[0].teamName)} alt="" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                          ) : (
                            <Shield className="w-12 h-12 text-emerald-400" />
                          )}
                        </div>
                        <span className="font-black text-lg text-emerald-300 truncate w-full text-center block">{top3SurvivalTeams[0].teamName}</span>
                        <span className="text-[10px] text-emerald-450 font-black truncate tracking-widest uppercase mt-0.5 block">CÂU LẠC BỘ</span>
                        
                        {/* Pedestal base - Gold */}
                        <div className="w-full h-32 bg-gradient-to-b from-emerald-950/30 to-slate-950 border-t-4 border-emerald-400 mt-3 rounded-t-2xl flex flex-col items-center justify-between py-4 shadow-2xl">
                          <div className="text-center">
                            <span className="text-base font-black text-emerald-300 font-mono block">{top3SurvivalTeams[0].totalScore || 0} Điểm</span>
                            <span className="text-[10px] text-emerald-400 font-black font-mono uppercase mt-0.5 block">
                              {top3SurvivalTeams[0].totalSoloHits || 0} Hit / {top3SurvivalTeams[0].totalSurvivalVal || 0} Vòng
                            </span>
                          </div>
                          <span className="text-xs font-black text-emerald-400 tracking-widest bg-slate-950/85 px-4.5 py-1 rounded-full border border-emerald-500/20 shadow-inner">RANK 1</span>
                        </div>
                      </div>
                    ) : (
                      <div className="flex-1 flex flex-col items-center">
                        <div className="w-24 h-24 rounded-full border-4 border-slate-800 bg-slate-950 flex items-center justify-center text-slate-600 mb-3">👑</div>
                        <span className="text-slate-600 text-sm font-bold">Trống</span>
                        <div className="w-full h-16 bg-slate-900/20 mt-3 rounded-t-xl"></div>
                      </div>
                    )}

                    {/* Bronze - Right */}
                    {top3SurvivalTeams[2] ? (
                      <div className="flex-1 flex flex-col items-center">
                        <div className="relative w-20 h-20 rounded-full border-4 border-amber-700 bg-slate-900 flex items-center justify-center overflow-hidden mb-3 shadow-lg shrink-0">
                          {getTeamLogoUrl(top3SurvivalTeams[2].teamName) ? (
                            <img src={getTeamLogoUrl(top3SurvivalTeams[2].teamName)} alt="" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                          ) : (
                            <Shield className="w-10 h-10 text-amber-700" />
                          )}
                        </div>
                        <span className="font-black text-base text-amber-500 truncate w-full text-center block">{top3SurvivalTeams[2].teamName}</span>
                        <span className="text-xs text-slate-400 font-bold truncate tracking-wider uppercase mt-0.5 block">CÂU LẠC BỘ</span>
                        
                        {/* Pedestal base - Bronze */}
                        <div className="w-full h-20 bg-gradient-to-b from-amber-950/20 to-slate-950 border-t-4 border-amber-700 mt-3 rounded-t-2xl flex flex-col items-center justify-between py-3 shadow-lg">
                          <div className="text-center">
                            <span className="text-sm font-black text-slate-200 font-mono block">{top3SurvivalTeams[2].totalScore || 0} Điểm</span>
                            <span className="text-[10px] text-slate-450 font-black font-mono uppercase mt-0.5 block">
                              {top3SurvivalTeams[2].totalSoloHits || 0} Hit / {top3SurvivalTeams[2].totalSurvivalVal || 0} Vòng
                            </span>
                          </div>
                          <span className="text-[10px] font-black text-amber-600 tracking-widest bg-slate-950/80 px-3 py-1 rounded-full border border-slate-850">RANK 3</span>
                        </div>
                      </div>
                    ) : (
                      <div className="flex-1 flex flex-col items-center">
                        <div className="w-20 h-20 rounded-full border-4 border-slate-800 bg-slate-950 flex items-center justify-center text-slate-600 mb-3">🥉</div>
                        <span className="text-slate-600 text-sm font-bold">Trống</span>
                        <div className="w-full h-12 bg-slate-900/20 mt-3 rounded-t-xl"></div>
                      </div>
                    )}
                  </div>
                </div>

              </div>
            );
          })()}</>
  );
}
