import React, { useState, useEffect, useMemo } from "react";
import { 
  Trophy, 
  Settings, 
  Users, 
  Target, 
  ClipboardCheck, 
  TrendingUp, 
  Play, 
  Lock, 
  Unlock, 
  RefreshCw, 
  UserCheck, 
  LayoutGrid, 
  Activity, 
  Shuffle,
  Shield,
  Clock,
  CheckCircle,
  HelpCircle,
  ListOrdered,
  ChevronLeft,
  ChevronRight,
  Search,
  Megaphone,
  Zap
} from "lucide-react";
import { TournamentData, updateOnlineTournament } from "../lib/firebaseService";
import { Athlete, DistanceConfig } from "../types";
import { calculateRounds, getHitCount, calculateTeamRounds } from "../utils/qualification";
import { showToast } from "../utils/toast";
import { TeEnforcerTab, TeLuckyDrawTab, TeLaneMonitorTab, TeSorterTab } from "./TournamentExecutionParts";

interface TournamentExecutionHubProps {
  currentTournamentDoc: TournamentData | null;
  activeHistoryId: string | null;
  language: "vi" | "en";
  userRole: "admin" | "referee" | "spectator";
  leaderboardAthletes?: Athlete[];
  leaderboardTeamAthletes?: Athlete[];
}

export const TournamentExecutionHub: React.FC<TournamentExecutionHubProps> = ({
  currentTournamentDoc,
  activeHistoryId,
  language,
  userRole,
  leaderboardAthletes = [],
  leaderboardTeamAthletes = []
}) => {
  const isEng = language === "en";

  // Sub-tabs inside Execution Hub
  const [subTab, setSubTab] = useState<"enforcer" | "lucky_draw" | "lane_monitor" | "sorter">("enforcer");

  // Environmental switchers for combined tournaments
  const [sorterEnv, setSorterEnv] = useState<"individual" | "team">(
    currentTournamentDoc?.tournamentType === "team" ? "team" : "individual"
  );
  const [monitorEnv, setMonitorEnv] = useState<"individual" | "team">(
    currentTournamentDoc?.tournamentType === "team" ? "team" : "individual"
  );
  const [drawEnv, setDrawEnv] = useState<"individual" | "team">(
    currentTournamentDoc?.tournamentType === "team" ? "team" : "individual"
  );

  // Local state for sorting criteria
  const [sortCriteria, setSortCriteria] = useState<"sbd" | "points_asc" | "points_desc">("sbd");

  // Selected round indices and monitor squad
  const [selectedSorterRoundIdx, setSelectedSorterRoundIdx] = useState<number>(0);
  const [selectedMonitorRoundIdx, setSelectedMonitorRoundIdx] = useState<number>(0);
  const [selectedMonitorSquad, setSelectedMonitorSquad] = useState<number>(1);

  // Helper to synchronize local monitor state changes to Firestore
  const updateMonitorConfig = async (roundIdx: number, squad: number, env: "individual" | "team") => {
    setSelectedMonitorRoundIdx(roundIdx);
    setSelectedMonitorSquad(squad);
    setMonitorEnv(env);

    if (activeHistoryId && activeHistoryId.startsWith("tour-")) {
      try {
        await updateOnlineTournament(activeHistoryId, {
          activeMonitorRoundIdx: roundIdx,
          activeMonitorSquad: squad,
          activeMonitorEnv: env
        });
      } catch (err) {
        console.error("Failed to sync monitor state to Firestore:", err);
      }
    }
  };

  // Synchronize monitor state from Firestore when changed by other devices
  useEffect(() => {
    if (currentTournamentDoc) {
      if (currentTournamentDoc.activeMonitorRoundIdx !== undefined && currentTournamentDoc.activeMonitorRoundIdx !== selectedMonitorRoundIdx) {
        setSelectedMonitorRoundIdx(currentTournamentDoc.activeMonitorRoundIdx);
      }
      if (currentTournamentDoc.activeMonitorSquad !== undefined && currentTournamentDoc.activeMonitorSquad !== selectedMonitorSquad) {
        setSelectedMonitorSquad(currentTournamentDoc.activeMonitorSquad);
      }
      if (currentTournamentDoc.activeMonitorEnv !== undefined && currentTournamentDoc.activeMonitorEnv !== monitorEnv) {
        setMonitorEnv(currentTournamentDoc.activeMonitorEnv);
      }
    }
  }, [
    currentTournamentDoc?.activeMonitorRoundIdx,
    currentTournamentDoc?.activeMonitorSquad,
    currentTournamentDoc?.activeMonitorEnv
  ]);

  // Auto-synchronize sortCriteria when round or environment changes
  useEffect(() => {
    const currentDistances = sorterEnv === "team"
      ? currentTournamentDoc?.teamDistances || []
      : currentTournamentDoc?.distances || [];
    const activeRound = currentDistances[selectedSorterRoundIdx];
    if (activeRound) {
      const criteria = currentTournamentDoc?.roundShootingOrderCriteria?.[activeRound.id] || "sbd";
      setSortCriteria(criteria as any);
    }
  }, [selectedSorterRoundIdx, sorterEnv, currentTournamentDoc?.roundShootingOrderCriteria]);

  // Local state for manual SBD input
  const [editingSbdAthleteId, setEditingSbdAthleteId] = useState<string | null>(null);
  const [manualSbdValue, setManualSbdValue] = useState<number | "">("");

  // Local state for manual SBD input for Clubs
  const [editingSbdClubName, setEditingSbdClubName] = useState<string | null>(null);
  const [manualClubSbdValue, setManualClubSbdValue] = useState<number | "">("");

  // Search & Filter state for the bottom Shooting Schedule list in Lane Telemetry
  const [scheduleSearchQuery, setScheduleSearchQuery] = useState<string>("");
  const [scheduleSquadFilter, setScheduleSquadFilter] = useState<string>("all");

  // Auto-subscribe to changes if tournament doc updates (via parent triggers)
  const isNational = currentTournamentDoc?.isNational || false;
  const forcedRefMode = currentTournamentDoc?.forcedRefMode || "free";
  const laneCapacity = currentTournamentDoc?.laneCapacity || 10;
  const masterAthletes = currentTournamentDoc?.masterAthletes || [];
  const drawnNumbers = currentTournamentDoc?.drawnNumbers || {};
  const teamDrawnNumbers = currentTournamentDoc?.teamDrawnNumbers || {};
  const teamLaneLayoutType = currentTournamentDoc?.teamLaneLayoutType || "sequential";

  // Aligned 3-day gate transition calculation
  const rawStartDate = currentTournamentDoc?.startDate || currentTournamentDoc?.matchDate || "";
  let isWithin3DaysOfStart = false;
  if (rawStartDate) {
    const startD = new Date(rawStartDate);
    startD.setHours(0, 0, 0, 0);
    const now = new Date();
    const threeDaysMs = 3 * 24 * 60 * 60 * 1000;
    const diff = startD.getTime() - now.getTime();
    if (diff <= threeDaysMs) {
      isWithin3DaysOfStart = true;
    }
  }

  const isRegOpen = currentTournamentDoc?.isRegistrationOpen !== undefined
    ? currentTournamentDoc.isRegistrationOpen
    : !isWithin3DaysOfStart;

  const isDrawingOpen = currentTournamentDoc?.isDrawingOpen !== undefined
    ? currentTournamentDoc.isDrawingOpen
    : isWithin3DaysOfStart;

  const hasAnyPrimaryInHub = useMemo(() => masterAthletes.some((a) => a.isPrimaryTeam), [masterAthletes]);

  // Memoize qualifying clubs (excluding Tự do/empty, and must contain at least one main shooter isPrimaryTeam)
  const qualifyingClubs = useMemo(() => {
    const clubMap = new Map<string, Athlete[]>();
    masterAthletes.forEach((athlete) => {
      const rawTeam = (athlete.team || "").trim();
      if (!rawTeam) return;
      const lower = rawTeam.toLowerCase();
      if (
        lower === "tự do" || 
        lower === "vdv tự do (không đội)" || 
        lower === "không đội" || 
        lower === "tự do (không đội)"
      ) return;
      
      if (!clubMap.has(rawTeam)) {
        clubMap.set(rawTeam, []);
      }
      clubMap.get(rawTeam)!.push(athlete);
    });

    const clubsList: string[] = [];
    clubMap.forEach((athletes, clubName) => {
      const hasPrimary = athletes.some((a) => hasAnyPrimaryInHub ? a.isPrimaryTeam : true);
      if (hasPrimary) {
        clubsList.push(clubName);
      }
    });

    return clubsList.sort();
  }, [masterAthletes, hasAnyPrimaryInHub]);

  // Utility to calculate athlete's total score
  const calculateTotalScore = (athlete: Athlete, distances: DistanceConfig[]) => {
    let total = 0;
    distances.forEach((dist) => {
      // Dùng chung cách đếm với bảng điểm (hỗ trợ cả chế độ nhập số trúng)
      total += getHitCount(athlete.scores?.[dist.id] || []);
    });
    return total;
  };

  // Helper to calculate total team score in previous rounds
  const getClubScore = (clubName: string, roundIdx: number, roundResults: any, currentDistances: DistanceConfig[]) => {
    let total = 0;
    masterAthletes.forEach((athlete) => {
      if (athlete.team?.trim() === clubName && (hasAnyPrimaryInHub ? athlete.isPrimaryTeam : true)) {
        if (roundIdx === 0) {
          total += calculateTotalScore(athlete, currentDistances);
        } else {
          const roundRes = roundResults[roundIdx - 1];
          if (roundRes && roundRes.scores) {
            const scoreObj = roundRes.scores[athlete.id];
            total += scoreObj ? (scoreObj.displayScoreWithSolo !== undefined ? scoreObj.displayScoreWithSolo : scoreObj.displayScore) : 0;
          }
        }
      }
    });
    return total;
  };

  // Trigger Automatic Batch Draw for Clubs (Team environment)
  const handleTeamBatchDrawRemaining = async () => {
    if (!activeHistoryId) return;
    try {
      const clubsCount = qualifyingClubs.length;
      if (clubsCount === 0) {
        showToast(isEng ? "No qualified clubs for Team competition." : "Không có CLB nào đủ điều kiện thi đấu đồng đội.");
        return;
      }

      const nextTeamDrawnNumbers = { ...teamDrawnNumbers };
      const existingNumbers = new Set(Object.values(nextTeamDrawnNumbers));
      const availableNumbers: number[] = [];
      for (let i = 1; i <= clubsCount; i++) {
        if (!existingNumbers.has(i)) {
          availableNumbers.push(i);
        }
      }

      const shuffled = [...availableNumbers].sort(() => Math.random() - 0.5);
      let drawnCount = 0;
      const nextTeamDrawMethods = { ...(currentTournamentDoc?.teamDrawMethods || {}) };

      qualifyingClubs.forEach((clubName) => {
        if (!nextTeamDrawnNumbers[clubName]) {
          const pickedNum = shuffled.pop();
          if (pickedNum !== undefined) {
            nextTeamDrawnNumbers[clubName] = pickedNum;
            nextTeamDrawMethods[clubName] = "btc";
            drawnCount++;
          }
        }
      });

      await updateOnlineTournament(activeHistoryId, {
        teamDrawnNumbers: nextTeamDrawnNumbers,
        teamDrawMethods: nextTeamDrawMethods
      });

      showToast(
        isEng 
          ? `Successfully drawn SBDs for ${drawnCount} clubs!` 
          : `Đã tự động bốc thăm SBD cho ${drawnCount} CLB thành công!`
      );
    } catch (err) {
      console.error("Failed to perform team batch draw:", err);
      showToast(isEng ? "Draw failed." : "Lỗi bốc thăm đồng đội.");
    }
  };

  // Save manual SBD for Clubs
  const handleSaveManualClubSbd = async (clubName: string) => {
    if (!activeHistoryId) return;
    const num = Number(manualClubSbdValue);
    if (isNaN(num) || num < 1) {
      showToast(isEng ? "Invalid number." : "Số thứ tự không hợp lệ.");
      return;
    }

    try {
      const nextTeamDrawnNumbers = { ...teamDrawnNumbers };
      const nextTeamDrawMethods = { ...(currentTournamentDoc?.teamDrawMethods || {}) };
      const existingClub = Object.keys(nextTeamDrawnNumbers).find(
        (name) => name !== clubName && nextTeamDrawnNumbers[name] === num
      );

      if (existingClub) {
        const confirmSwap = window.confirm(
          isEng 
            ? `Number ${num} is already assigned to ${existingClub}. Swap numbers?` 
            : `Số ${num} đã được gán cho CLB "${existingClub}". Bạn có muốn hoán đổi vị trí của họ?`
        );
        if (!confirmSwap) return;

        const currentVal = nextTeamDrawnNumbers[clubName] || null;
        nextTeamDrawnNumbers[existingClub] = currentVal as any;
        const currentMethod = nextTeamDrawMethods[clubName] || "btc";
        nextTeamDrawMethods[existingClub] = currentMethod;
      }

      nextTeamDrawnNumbers[clubName] = num;
      nextTeamDrawMethods[clubName] = "btc";
      await updateOnlineTournament(activeHistoryId, {
        teamDrawnNumbers: nextTeamDrawnNumbers,
        teamDrawMethods: nextTeamDrawMethods
      });

      showToast(isEng ? "Club SBD Updated!" : "Đã cập nhật Số thứ tự SBD của CLB!");
      setEditingSbdClubName(null);
    } catch (err) {
      console.error("Failed to update manual club SBD:", err);
    }
  };

  // Change Team Lane Layout Type
  const handleSetTeamLaneLayoutType = async (type: "parallel" | "sequential") => {
    if (!activeHistoryId) return;
    try {
      await updateOnlineTournament(activeHistoryId, {
        teamLaneLayoutType: type
      });
      showToast(
        isEng
          ? `Team lane layout set to: ${type === "parallel" ? "Parallel" : "Sequential"}`
          : `Đã đổi phương thức xếp bệ lane: ${type === "parallel" ? "Bắn Song Song" : "Bắn Nối Tiếp"}`
      );
    } catch (err) {
      console.error("Failed to update team lane layout type:", err);
    }
  };

  // Toggle bốc thăm trực tuyến status
  const handleToggleDrawingStatus = async () => {
    if (!activeHistoryId) return;
    try {
      const nextStatus = !isDrawingOpen;
      await updateOnlineTournament(activeHistoryId, {
        isDrawingOpen: nextStatus
      });
      showToast(
        isEng 
          ? `Lucky Draw is now ${nextStatus ? "OPEN" : "CLOSED"}!` 
          : `Cổng bốc thăm trực tuyến hiện đã ${nextStatus ? "MỞ" : "ĐÓNG"}!`
      );
    } catch (err) {
      console.error("Failed to toggle drawing status:", err);
      showToast(isEng ? "Failed to update status." : "Lỗi khi cập nhật trạng thái.");
    }
  };

  // Toggle đăng ký trực tuyến status
  const handleToggleRegistrationStatus = async () => {
    if (!activeHistoryId) return;
    try {
      const nextStatus = !isRegOpen;
      await updateOnlineTournament(activeHistoryId, {
        isRegistrationOpen: nextStatus
      });
      showToast(
        isEng 
          ? `Online Registration is now ${nextStatus ? "OPEN" : "CLOSED"}!` 
          : `Cổng đăng ký trực tuyến hiện đã ${nextStatus ? "MỞ" : "ĐÓNG"}!`
      );
    } catch (err) {
      console.error("Failed to toggle registration status:", err);
      showToast(isEng ? "Failed to update status." : "Lỗi khi cập nhật trạng thái.");
    }
  };

  // Set Forced Environment Mode
  const handleSetForcedMode = async (mode: "individual" | "team" | "free" | "locked") => {
    if (!activeHistoryId) return;
    try {
      const updates: Partial<TournamentData> = {
        forcedRefMode: mode
      };
      // If forced to a mode, sync competitionMode as well
      if (mode === "individual") {
        updates.competitionMode = "individual";
      } else if (mode === "team") {
        updates.competitionMode = "team";
      }
      await updateOnlineTournament(activeHistoryId, updates);
      showToast(
        isEng 
          ? `Referee Mode forced to: ${mode.toUpperCase()}!` 
          : `Đã khóa chỉ định môi trường chấm điểm: ${
              mode === "individual" ? "CÁ NHÂN" :
              mode === "team" ? "ĐỒNG ĐỘI" :
              mode === "locked" ? "KHÓA TOÀN BỘ (CHƯA THI ĐẤU)" : "TỰ DO"
            }!`
      );
    } catch (err) {
      console.error("Failed to set forced ref mode:", err);
      showToast(isEng ? "Failed to enforce mode." : "Lỗi khi thiết lập môi trường.");
    }
  };

  // Trigger Automatic Batch Draw for all athletes who haven't drawn SBD yet
  const handleBatchDrawRemaining = async () => {
    if (!activeHistoryId) return;
    try {
      const totalAthletesCount = masterAthletes.length;
      if (totalAthletesCount === 0) {
        showToast(isEng ? "No registered athletes to draw." : "Chưa có vận động viên nào đăng ký.");
        return;
      }

      const undrawnAthletes = masterAthletes.filter(a => !drawnNumbers[a.id]);
      if (undrawnAthletes.length === 0) {
        showToast(isEng ? "All athletes already have SBD." : "Tất cả vận động viên đã có SBD.");
        return;
      }

      // Collect numbers already drawn
      const existingNumbers = new Set(Object.values(drawnNumbers));
      const availableNumbers: number[] = [];
      for (let i = 1; i <= totalAthletesCount; i++) {
        if (!existingNumbers.has(i)) {
          availableNumbers.push(i);
        }
      }

      const sortedAvailable = [...availableNumbers].sort((a, b) => a - b);
      const nextDrawMethods = { ...(currentTournamentDoc?.drawMethods || {}) };

      // Helper function to calculate penalty for same-club SBD proximity
      const calculateClubPenalty = (candidateMap: Record<string, number>): number => {
        const clubToSbds: Record<string, number[]> = {};
        masterAthletes.forEach(a => {
          const club = ((a.team || a.club || "Tự do") as string).trim().toLowerCase();
          if (club === "tự do" || club === "") return; // Skip spacing check for independent shooters
          const num = candidateMap[a.id];
          if (num !== undefined) {
            if (!clubToSbds[club]) clubToSbds[club] = [];
            clubToSbds[club].push(num);
          }
        });

        let penalty = 0;
        for (const club in clubToSbds) {
          const sbds = clubToSbds[club].sort((a, b) => a - b);
          for (let i = 0; i < sbds.length - 1; i++) {
            const diff = sbds[i+1] - sbds[i];
            if (diff === 1) penalty += 1000;
            else if (diff === 2) penalty += 100;
            else if (diff === 3) penalty += 10;
          }
        }
        return penalty;
      };

      let bestDrawnNumbers = { ...drawnNumbers };
      let minPenalty = Infinity;

      // Run multiple randomized interleave attempts to find the absolute minimum club clustering penalty
      const attempts = 100;
      for (let attempt = 0; attempt < attempts; attempt++) {
        const candidateDrawnNumbers = { ...drawnNumbers };
        
        // Group undrawn by club
        const clubGroups: Record<string, Athlete[]> = {};
        undrawnAthletes.forEach(a => {
          const club = ((a.team || a.club || "Tự do") as string).trim().toLowerCase();
          if (!clubGroups[club]) clubGroups[club] = [];
          clubGroups[club].push(a);
        });

        // Shuffle within each group and shuffle keys
        const clubKeys = Object.keys(clubGroups).sort(() => Math.random() - 0.5);
        const queues = clubKeys.map(k => {
          const list = [...clubGroups[k]].sort(() => Math.random() - 0.5);
          return list;
        });

        // Interleave using greedy length-descending round-robin
        const interleaved: Athlete[] = [];
        const activeQueues = [...queues].sort((a, b) => b.length - a.length);

        while (activeQueues.length > 0) {
          for (let i = 0; i < activeQueues.length; i++) {
            const q = activeQueues[i];
            const item = q.shift();
            if (item) {
              interleaved.push(item);
            }
          }
          for (let i = activeQueues.length - 1; i >= 0; i--) {
            if (activeQueues[i].length === 0) {
              activeQueues.splice(i, 1);
            }
          }
        }

        // Pair with sorted available numbers
        interleaved.forEach((athlete, index) => {
          candidateDrawnNumbers[athlete.id] = sortedAvailable[index];
        });

        const penalty = calculateClubPenalty(candidateDrawnNumbers);
        if (penalty < minPenalty) {
          minPenalty = penalty;
          bestDrawnNumbers = candidateDrawnNumbers;
          if (penalty === 0) break; // Perfect separation found, exit early!
        }
      }

      // Mark the methods
      undrawnAthletes.forEach(a => {
        if (bestDrawnNumbers[a.id] !== undefined) {
          nextDrawMethods[a.id] = "btc";
        }
      });

      await updateOnlineTournament(activeHistoryId, {
        drawnNumbers: bestDrawnNumbers,
        drawMethods: nextDrawMethods
      });

      const drawnCount = undrawnAthletes.length;
      showToast(
        isEng 
          ? `Successfully drawn SBDs for ${drawnCount} athletes!` 
          : `Đã tự động bốc thăm SBD cho ${drawnCount} vận động viên còn lại!`
      );
    } catch (err) {
      console.error("Failed to perform batch draw:", err);
      showToast(isEng ? "Draw failed." : "Lỗi bốc thăm hàng loạt.");
    }
  };

  // Update a single athlete's SBD manually
  const handleSaveManualSbd = async (athleteId: string) => {
    if (!activeHistoryId) return;
    const num = Number(manualSbdValue);
    if (isNaN(num) || num < 1) {
      showToast(isEng ? "Invalid number." : "Số thứ tự không hợp lệ.");
      return;
    }

    try {
      const nextDrawnNumbers = { ...drawnNumbers };
      const nextDrawMethods = { ...(currentTournamentDoc?.drawMethods || {}) };
      // Check if number is already taken by another athlete
      const existingOwnerId = Object.keys(nextDrawnNumbers).find(
        (id) => id !== athleteId && nextDrawnNumbers[id] === num
      );

      if (existingOwnerId) {
        const ownerName = masterAthletes.find((a) => a.id === existingOwnerId)?.name || existingOwnerId;
        const confirmSwap = window.confirm(
          isEng 
            ? `Number ${num} is already assigned to ${ownerName}. Swap numbers?` 
            : `Số ${num} đã được gán cho VĐV "${ownerName}". Bạn có muốn hoán đổi vị trí của họ?`
        );
        if (!confirmSwap) return;

        // Swap numbers if confirmed
        const currentOwnerVal = nextDrawnNumbers[athleteId] || null;
        nextDrawnNumbers[existingOwnerId] = currentOwnerVal as any;
        const currentMethod = nextDrawMethods[athleteId] || "btc";
        nextDrawMethods[existingOwnerId] = currentMethod;
      }

      nextDrawnNumbers[athleteId] = num;
      nextDrawMethods[athleteId] = "btc";
      await updateOnlineTournament(activeHistoryId, {
        drawnNumbers: nextDrawnNumbers,
        drawMethods: nextDrawMethods
      });

      showToast(isEng ? "SBD Updated!" : "Đã cập nhật Số thứ tự SBD!");
      setEditingSbdAthleteId(null);
    } catch (err) {
      console.error("Failed to update manual SBD:", err);
    }
  };

  // Compile and Apply the next round sorting order
  const handleApplyNextRoundSorting = async () => {
    if (!activeHistoryId) return;
    try {
      const currentDistances = sorterEnv === "team"
        ? currentTournamentDoc?.teamDistances || []
        : currentTournamentDoc?.distances || [];

      if (currentDistances.length === 0) {
        showToast(isEng ? "No rounds configured." : "Chưa cấu hình vòng đấu/cự ly.");
        return;
      }

      const selectedDistance = currentDistances[selectedSorterRoundIdx];
      if (!selectedDistance) {
        showToast(isEng ? "Selected round is invalid." : "Vòng đấu đã chọn không hợp lệ.");
        return;
      }

      const effectiveShotsCount = sorterEnv === "team"
        ? selectedDistance.teamShotCount || currentTournamentDoc?.teamShotsCount || 5
        : selectedDistance.shotCount || currentTournamentDoc?.shotsCount || 5;

      const effectiveDirectMaxPoints = sorterEnv === "team"
        ? currentTournamentDoc?.teamDirectMaxShots
        : currentTournamentDoc?.directMaxShots;

      // Run qualification calculateRounds
      const roundResults = calculateRounds(
        masterAthletes,
        currentDistances,
        effectiveShotsCount,
        effectiveDirectMaxPoints
      );

      let orderIds: string[] = [];

      if (sorterEnv === "team") {
        // --- TEAM SORTING LOGIC ---
        // 1. Find all eligible clubs
        const clubsSet = new Set<string>(
          masterAthletes
            .filter((a) => a.team && a.team.trim() !== "" && a.team.trim() !== "Tự do" && a.isPrimaryTeam)
            .map((a) => a.team!.trim())
        );
        const sortedClubs: string[] = Array.from(clubsSet);

        // Helper to sum main shooters' score for a club in previous round
        const getClubPrevScore = (clubName: string) => {
          const mainShooters = masterAthletes.filter(
            (a) => a.team?.trim() === clubName && a.isPrimaryTeam
          );
          const prevRoundRes = roundResults[selectedSorterRoundIdx - 1];
          if (!prevRoundRes || !prevRoundRes.scores) return 0;
          let total = 0;
          for (const shooter of mainShooters) {
            const sc = prevRoundRes.scores[shooter.id];
            if (sc) {
              total += sc.displayScoreWithSolo !== undefined ? sc.displayScoreWithSolo : sc.displayScore;
            }
          }
          return total;
        };

        // Sort clubs
        sortedClubs.sort((clubA, clubB) => {
          const sbdA = (currentTournamentDoc?.teamDrawnNumbers || {})[clubA] || 999999;
          const sbdB = (currentTournamentDoc?.teamDrawnNumbers || {})[clubB] || 999999;

          if (selectedSorterRoundIdx === 0 || sortCriteria === "sbd") {
            // Round 1 or SBD strategy: sort strictly by club SBD
            return sbdA - sbdB;
          }

          // Points-based sorting
          const scoreA = getClubPrevScore(clubA);
          const scoreB = getClubPrevScore(clubB);

          if (sortCriteria === "points_asc") {
            if (scoreA !== scoreB) {
              return scoreA - scoreB;
            }
            return sbdA - sbdB; // Tie-break with club SBD
          } else {
            // points_desc
            if (scoreA !== scoreB) {
              return scoreB - scoreA;
            }
            return sbdA - sbdB; // Tie-break with club SBD
          }
        });

        // 2. Map sorted clubs back to their main shooters consecutively
        for (const club of sortedClubs) {
          const clubShooters = masterAthletes.filter(
            (a) => a.team?.trim() === club && a.isPrimaryTeam
          );
          // Sort shooters alphabetically for deterministic order within club
          clubShooters.sort((a, b) => a.name.localeCompare(b.name));
          orderIds.push(...clubShooters.map((s) => s.id));
        }
      } else {
        // --- INDIVIDUAL SORTING LOGIC ---
        let targetAthletes = [...masterAthletes];

        // If r > 0, filter by qualifiedIds
        if (selectedSorterRoundIdx > 0) {
          const roundRes = roundResults[selectedSorterRoundIdx];
          if (roundRes && roundRes.qualifiedIds) {
            const qualifiedSet = new Set(roundRes.qualifiedIds);
            targetAthletes = masterAthletes.filter(a => qualifiedSet.has(a.id));
          }
        }

        // Sort according to criteria
        targetAthletes.sort((a, b) => {
          const sbdA = drawnNumbers[a.id] || 999999;
          const sbdB = drawnNumbers[b.id] || 999999;

          if (sortCriteria === "sbd") {
            return sbdA - sbdB;
          }

          // Points-based sorting
          let scoreA = 0;
          let scoreB = 0;

          if (selectedSorterRoundIdx === 0) {
            // Round 1 points sorting
            scoreA = calculateTotalScore(a, currentDistances);
            scoreB = calculateTotalScore(b, currentDistances);
          } else {
            // Subsequent rounds points sorting (look at previous round index: selectedSorterRoundIdx - 1)
            const prevRoundRes = roundResults[selectedSorterRoundIdx - 1];
            if (prevRoundRes && prevRoundRes.scores) {
              const scA = prevRoundRes.scores[a.id];
              const scB = prevRoundRes.scores[b.id];
              scoreA = scA ? (scA.displayScoreWithSolo !== undefined ? scA.displayScoreWithSolo : scA.displayScore) : 0;
              scoreB = scB ? (scB.displayScoreWithSolo !== undefined ? scB.displayScoreWithSolo : scB.displayScore) : 0;
            }
          }

          if (sortCriteria === "points_asc") {
            if (scoreA !== scoreB) {
              return scoreA - scoreB;
            }
            return sbdA - sbdB; // Tie-break with SBD
          } else {
            if (scoreA !== scoreB) {
              return scoreB - scoreA;
            }
            return sbdA - sbdB; // Tie-break with SBD
          }
        });

        orderIds = targetAthletes.map((a) => a.id);
      }

      const updatedRoundShootingOrders = {
        ...(currentTournamentDoc?.roundShootingOrders || {}),
        [selectedDistance.id]: orderIds
      };

      const updatedRoundShootingOrderCriteria = {
        ...(currentTournamentDoc?.roundShootingOrderCriteria || {}),
        [selectedDistance.id]: sortCriteria
      };

      await updateOnlineTournament(activeHistoryId, {
        sortedAthleteOrder: orderIds, // Keep flat sortedAthleteOrder fallback
        roundShootingOrders: updatedRoundShootingOrders,
        roundShootingOrderCriteria: updatedRoundShootingOrderCriteria
      });

      showToast(
        isEng 
          ? `Shooting order updated & applied to round: ${selectedDistance.distance}!` 
          : `Đã áp dụng & cập nhật thứ tự lượt bắn cho cự ly: ${selectedDistance.distance}!`
      );
    } catch (err) {
      console.error("Failed to apply sorting:", err);
      showToast(isEng ? "Failed to save order." : "Lỗi khi lưu thứ tự vòng đấu.");
    }
  };

  // Helper to slice athletes into squads based on lane capacity
  const getSquadsList = () => {
    const listWithSbd = masterAthletes.map((a) => ({
      ...a,
      sbd: drawnNumbers[a.id] || 99999
    })).sort((a, b) => a.sbd - b.sbd);

    const squads: Array<typeof listWithSbd> = [];
    for (let i = 0; i < listWithSbd.length; i += laneCapacity) {
      squads.push(listWithSbd.slice(i, i + laneCapacity));
    }
    return squads;
  };

  const squads = getSquadsList();

  return (
    <div className="flex flex-col gap-6 animate-fadeIn" id="national-execution-hub">
      {/* ⚠️ Guard check */}
      {!isNational && (
        <div className="p-8 text-center bg-amber-50 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-900 rounded-2xl">
          <Shield className="w-12 h-12 text-amber-500 mx-auto mb-3" />
          <h2 className="text-sm font-black text-amber-800 dark:text-amber-400 uppercase tracking-widest">
            {isEng ? "NATIONAL DESIGNATION REQUIRED" : "YÊU CẦU CẤU HÌNH GIẢI QUỐC GIA"}
          </h2>
          <p className="text-xs text-amber-600 dark:text-amber-500 max-w-md mx-auto mt-2 leading-relaxed">
            {isEng 
              ? "This master execution hub is only unlocked for tournaments designated as 'National / Large-scale' in settings."
              : "Bảng điều hành thượng tầng này chỉ được kích hoạt cho các giải đấu được cấu hình là 'Giải Đấu Quốc Gia / Quy Mô Lớn' tại trang Cài đặt."}
          </p>
        </div>
      )}

      {isNational && (
        <>
          {/* Header Controls Panel */}
          <div className="bg-gradient-to-r from-rose-800 to-rose-950 text-white p-5 rounded-2xl border border-rose-700 shadow-md flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
            <div>
              <span className="text-[10px] font-extrabold uppercase tracking-widest text-amber-400 bg-amber-500/10 border border-amber-500/20 px-2.5 py-0.5 rounded">
                {isEng ? "Tournament Executive Hub" : "Hệ Điều Hành Thượng Tầng"}
              </span>
              <h1 className="text-lg font-black tracking-tight uppercase mt-1">
                {isEng ? "Master Orchestrator Center" : "ĐẦU NÃO ĐIỀU HÀNH GIẢI ĐẤU"}
              </h1>
              <p className="text-[10.5px] text-rose-200/90 leading-tight mt-0.5">
                {isEng 
                  ? "Real-time field monitoring, environment synchronization, and lane logistics."
                  : "Giám sát bàn súng, chỉ thị môi trường thi đấu, chia lượt bắn và đồng bộ Trọng tài thực địa."}
              </p>
            </div>

            {/* Quick status badges */}
            <div className="flex gap-2 text-[10px] font-black font-mono">
              <div className="bg-black/30 border border-white/10 px-3 py-1.5 rounded-xl flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                <span>LANE CAPACITY: {laneCapacity}</span>
              </div>
              <div className="bg-black/30 border border-white/10 px-3 py-1.5 rounded-xl flex items-center gap-1.5">
                <Users className="w-3.5 h-3.5 text-blue-300" />
                <span>VĐV REGISTERED: {masterAthletes.length}</span>
              </div>
            </div>
          </div>

          {/* Navigtion Tabs inside Executive Hub */}
          <div className="flex border-b border-gray-200 dark:border-slate-800 gap-1 sm:gap-2 overflow-x-auto scrollbar-none" id="executive-hub-tabs">
            <button
              onClick={() => setSubTab("enforcer")}
              className={`px-3 py-2 text-xs font-bold border-b-2 transition-all cursor-pointer flex items-center gap-1.5 shrink-0 ${
                subTab === "enforcer"
                  ? "border-rose-600 text-rose-600 dark:text-rose-400 font-extrabold bg-rose-500/5"
                  : "border-transparent text-slate-500 hover:text-slate-900 dark:hover:text-slate-300"
              }`}
            >
              <Lock className="w-3.5 h-3.5" />
              {isEng ? "Enforce Environment" : "Chỉ Định Môi Trường & Khóa"}
            </button>
            <button
              onClick={() => setSubTab("lucky_draw")}
              className={`px-3 py-2 text-xs font-bold border-b-2 transition-all cursor-pointer flex items-center gap-1.5 shrink-0 ${
                subTab === "lucky_draw"
                  ? "border-rose-600 text-rose-600 dark:text-rose-400 font-extrabold bg-rose-500/5"
                  : "border-transparent text-slate-500 hover:text-slate-900 dark:hover:text-slate-300"
              }`}
            >
              <Shuffle className="w-3.5 h-3.5" />
              {isEng ? "Lucky Draw / SBD" : "Bốc Thăm SBD / Số thứ tự"}
            </button>
            <button
              onClick={() => setSubTab("lane_monitor")}
              className={`px-3 py-2 text-xs font-bold border-b-2 transition-all cursor-pointer flex items-center gap-1.5 shrink-0 ${
                subTab === "lane_monitor"
                  ? "border-rose-600 text-rose-600 dark:text-rose-400 font-extrabold bg-rose-500/5"
                  : "border-transparent text-slate-500 hover:text-slate-900 dark:hover:text-slate-300"
              }`}
            >
              <Activity className="w-3.5 h-3.5" />
              {isEng ? "Live Lanes Telemetry" : "Giám Sát Bàn Súng Trực Tiếp"}
            </button>
            <button
              onClick={() => setSubTab("sorter")}
              className={`px-3 py-2 text-xs font-bold border-b-2 transition-all cursor-pointer flex items-center gap-1.5 shrink-0 ${
                subTab === "sorter"
                  ? "border-rose-600 text-rose-600 dark:text-rose-400 font-extrabold bg-rose-500/5"
                  : "border-transparent text-slate-500 hover:text-slate-900 dark:hover:text-slate-300"
              }`}
            >
              <ListOrdered className="w-3.5 h-3.5" />
              {isEng ? "Next Round Match Sorter" : "Sắp Xếp Lượt Bắn Vòng Sau"}
            </button>
          </div>

          {/* Subtab Contents */}

          {/* Subtab 1: Enforcer (Lock Environment Mode for Referees) */}
          <TeEnforcerTab forcedRefMode={forcedRefMode} handleSetForcedMode={handleSetForcedMode} isEng={isEng} subTab={subTab} />

          {/* Subtab 2: Lucky Draw / SBD (Bốc thăm Số thứ tự báo danh) */}
          <TeLuckyDrawTab currentTournamentDoc={currentTournamentDoc} drawEnv={drawEnv} drawnNumbers={drawnNumbers} editingSbdAthleteId={editingSbdAthleteId} editingSbdClubName={editingSbdClubName} handleBatchDrawRemaining={handleBatchDrawRemaining} handleSaveManualClubSbd={handleSaveManualClubSbd} handleSaveManualSbd={handleSaveManualSbd} handleTeamBatchDrawRemaining={handleTeamBatchDrawRemaining} handleToggleDrawingStatus={handleToggleDrawingStatus} handleToggleRegistrationStatus={handleToggleRegistrationStatus} isDrawingOpen={isDrawingOpen} isEng={isEng} isRegOpen={isRegOpen} manualClubSbdValue={manualClubSbdValue} manualSbdValue={manualSbdValue} masterAthletes={masterAthletes} qualifyingClubs={qualifyingClubs} setDrawEnv={setDrawEnv} setEditingSbdAthleteId={setEditingSbdAthleteId} setEditingSbdClubName={setEditingSbdClubName} setManualClubSbdValue={setManualClubSbdValue} setManualSbdValue={setManualSbdValue} subTab={subTab} teamDrawnNumbers={teamDrawnNumbers} />

          {/* Subtab 3: Live Lanes Telemetry (Giám sát Bàn súng thời gian thực) */}
          <TeLaneMonitorTab calculateTotalScore={calculateTotalScore} currentTournamentDoc={currentTournamentDoc} drawnNumbers={drawnNumbers} hasAnyPrimaryInHub={hasAnyPrimaryInHub} isEng={isEng} laneCapacity={laneCapacity} leaderboardAthletes={leaderboardAthletes} leaderboardTeamAthletes={leaderboardTeamAthletes} masterAthletes={masterAthletes} monitorEnv={monitorEnv} scheduleSearchQuery={scheduleSearchQuery} scheduleSquadFilter={scheduleSquadFilter} selectedMonitorRoundIdx={selectedMonitorRoundIdx} selectedMonitorSquad={selectedMonitorSquad} setScheduleSearchQuery={setScheduleSearchQuery} setScheduleSquadFilter={setScheduleSquadFilter} subTab={subTab} teamLaneLayoutType={teamLaneLayoutType} updateMonitorConfig={updateMonitorConfig} />

          {/* Subtab 4: Next Round Match Sorter (Sắp xếp lượt bắn vòng tiếp theo) */}
          <TeSorterTab calculateTotalScore={calculateTotalScore} currentTournamentDoc={currentTournamentDoc} drawnNumbers={drawnNumbers} handleApplyNextRoundSorting={handleApplyNextRoundSorting} handleSetTeamLaneLayoutType={handleSetTeamLaneLayoutType} isEng={isEng} laneCapacity={laneCapacity} masterAthletes={masterAthletes} selectedSorterRoundIdx={selectedSorterRoundIdx} setSelectedSorterRoundIdx={setSelectedSorterRoundIdx} setSortCriteria={setSortCriteria} setSorterEnv={setSorterEnv} sortCriteria={sortCriteria} sorterEnv={sorterEnv} subTab={subTab} teamLaneLayoutType={teamLaneLayoutType} />
        </>
      )}
    </div>
  );
};
