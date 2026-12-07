import React, { useState, useMemo, useEffect } from "react";
import { useLanguage } from "../context/LanguageContext";
import { Athlete, DistanceConfig, Club } from "../types";
import { VSCLogo, SlingshotIcon } from "./VSCLogo";
import { Trophy, Medal, Award, Star, Users, Target, Zap, Shield, TrendingUp, Tv, Share2 } from "lucide-react";
import { AVATAR_MALE } from "../utils/avatars";
import { calculateRounds, getHitCount, calculateTeamRounds, calculateTeamTotals, computeAthleteSurvival } from "../utils/qualification";
import { ChatWidget } from "./ChatWidget";
import { MdPodiumsGrid, MdTopListCard } from "./MainDashboardParts";

interface MainDashboardProps {
  athletes: Athlete[];
  distances: DistanceConfig[];
  shotsCount: number;
  matchName: string;
  masterAthletes?: Athlete[];
  teamAthletes?: Athlete[];
  teamDistances?: DistanceConfig[];
  teamShotsCount?: number;
  leaderboardTeamAthletes?: Athlete[];
  directMaxShots?: number;
  teamDirectMaxShots?: number;
  directMaxPoints?: number;
  teamDirectMaxPoints?: number;
  tournamentType?: "individual" | "team" | "combined";
  clubs?: Club[];
  onOpenLiveBoard?: () => void;
  onOpenExportModal?: () => void;
  currentTournamentDoc?: any;
  activeHistoryId?: string;
  currentUser?: any;
  onOpenAuthModal?: () => void;
  userRole?: string;
  systemClubs?: any[];
  systemAthletes?: any[];
}

export const MainDashboard: React.FC<MainDashboardProps> = ({ 
  athletes, 
  distances, 
  shotsCount, 
  matchName, 
  masterAthletes,
  teamAthletes,
  teamDistances,
  teamShotsCount,
  leaderboardTeamAthletes,
  directMaxShots,
  teamDirectMaxShots,
  directMaxPoints,
  teamDirectMaxPoints,
  tournamentType = "combined",
  clubs,
  onOpenLiveBoard,
  onOpenExportModal,
  currentTournamentDoc,
  activeHistoryId,
  currentUser,
  onOpenAuthModal,
  userRole,
  systemClubs,
  systemAthletes
}) => {
  const { language, t } = useLanguage();
  
  const getEffectiveAvatar = (ath: Athlete | null): string => {
    if (!ath) return AVATAR_MALE;
    const systemProfile = systemAthletes?.find(
      a => (a.id && ath.id && a.id.trim().toLowerCase() === ath.id.trim().toLowerCase()) ||
           (a.name && ath.name && a.name.trim().toLowerCase() === ath.name.trim().toLowerCase())
    );
    return systemProfile?.avatarUrl || ath.avatarUrl || AVATAR_MALE;
  };

  // Resolve active source variables based on tournamentType
  const activeAthletesList = useMemo(() => {
    const source = (tournamentType === "team")
      ? (leaderboardTeamAthletes || teamAthletes || athletes)
      : athletes;

    if (tournamentType === "team") {
      return source.filter((a) => {
        const teamName = a.team ? a.team.trim() : "";
        const isFree = !teamName || 
                       teamName.toLowerCase().includes("tự do") || 
                       teamName === "Không Có" ||
                       teamName === "VĐV Tự Do (Không Đội)";
        return !isFree;
      });
    }
    return source;
  }, [tournamentType, athletes, teamAthletes, leaderboardTeamAthletes]);

  const activeDistances = useMemo(() => {
    if (tournamentType === "team") {
      return teamDistances || distances;
    }
    return distances;
  }, [tournamentType, distances, teamDistances]);

  const activeShotsCountVal = useMemo(() => {
    if (tournamentType === "team") {
      return teamShotsCount !== undefined ? teamShotsCount : shotsCount;
    }
    return shotsCount;
  }, [tournamentType, shotsCount, teamShotsCount]);

  const activeDirectMaxShots = useMemo(() => {
    if (tournamentType === "team") {
      return teamDirectMaxShots !== undefined ? teamDirectMaxShots : (directMaxShots || 10);
    }
    return directMaxShots || 10;
  }, [tournamentType, directMaxShots, teamDirectMaxShots]);

  const activeDirectMaxPoints = useMemo(() => {
    if (tournamentType === "team") {
      return teamDirectMaxPoints;
    }
    return directMaxPoints;
  }, [tournamentType, directMaxPoints, teamDirectMaxPoints]);

  const isDirectMode = activeShotsCountVal === 1;
  const isTeamDirectMode = teamShotsCount === 1;

  const effectiveShotsCount = isDirectMode ? activeDirectMaxShots : activeShotsCountVal;
  const effectiveTeamShotsCount = isTeamDirectMode ? (teamDirectMaxShots || 10) : (teamShotsCount !== undefined ? teamShotsCount : shotsCount);

  const [topXCount, setTopXCount] = useState<number>(10);
  const [dashboardTab, setDashboardTab] = useState<"survival" | "allRound">("survival");
  const [currentPage, setCurrentPage] = useState<number>(1);

  // Reset current page on display tab or Top X count changes
  useEffect(() => {
    setCurrentPage(1);
  }, [dashboardTab, topXCount]);

  // Keep overall preprocessed stats for highlight counts
  const processedAthletes = useMemo(() => {
    const hasMaxRoundScoreConf = activeDistances.some(d => d.isMaxRoundScore);

    return activeAthletesList.map((athlete) => {
      let totalScore = 0;
      let totalHits = 0;
      let maxScore = -1;

      activeDistances.forEach((dist) => {
        const hits = athlete.scores[dist.id] || [];
        const hitCount = getHitCount(hits);
        const score = hitCount * dist.multiplier;
        totalScore += score;
        totalHits += hitCount;
        if (score > maxScore) {
          maxScore = score;
        }
      });

      let totalMultiplierOfShotRounds = 0;
      let countShotRounds = 0;
      activeDistances.forEach((d) => {
        const wasShot = athlete.scores[d.id] && athlete.scores[d.id].length > 0 && athlete.scores[d.id].some(v => v !== null && v !== undefined);
        if (wasShot) {
          totalMultiplierOfShotRounds += d.multiplier;
          countShotRounds++;
        }
      });

      if (countShotRounds === 0 && activeDistances.length > 0) {
        totalMultiplierOfShotRounds = activeDistances[0].multiplier;
        countShotRounds = 1;
      }

      const totalPossShots = countShotRounds * effectiveShotsCount;
      let accuracy = 0;
      if (isDirectMode && activeDirectMaxPoints !== undefined && activeDirectMaxPoints > 0) {
        const totalPossiblePoints = activeDirectMaxPoints * totalMultiplierOfShotRounds;
        accuracy = totalPossiblePoints > 0 ? (totalScore / totalPossiblePoints) * 100 : 0;
      } else {
        accuracy = totalPossShots > 0 ? (totalHits / totalPossShots) * 100 : 0;
      }

      const finalScore = hasMaxRoundScoreConf ? (maxScore >= 0 ? maxScore : 0) : totalScore;
      const finalPossibleShots = isDirectMode && activeDirectMaxPoints !== undefined && activeDirectMaxPoints > 0
        ? activeDirectMaxPoints * totalMultiplierOfShotRounds
        : totalPossShots;

      return {
        ...athlete,
        totalScore: finalScore,
        totalHits,
        totalPossibleShots: finalPossibleShots,
        accuracy,
      };
    });
  }, [activeAthletesList, activeDistances, effectiveShotsCount, isDirectMode, activeDirectMaxPoints]);

  const teamStats = useMemo(() => {
    const teamsMap: Record<string, {
      teamName: string;
      totalScore: number;
      totalHits: number;
      totalShots: number;
      memberCount: number;
    }> = {};

    processedAthletes.forEach((athlete) => {
      const rawTeam = athlete.team.trim();
      const teamName = rawTeam === "" ? "VĐV Tự Do" : rawTeam;

      if (!teamsMap[teamName]) {
        teamsMap[teamName] = {
          teamName,
          totalScore: 0,
          totalHits: 0,
          totalShots: 0,
          memberCount: 0,
        };
      }

      teamsMap[teamName].totalScore += athlete.totalScore;
      teamsMap[teamName].totalHits += athlete.totalHits;
      teamsMap[teamName].totalShots += athlete.totalPossibleShots;
      teamsMap[teamName].memberCount += 1;
    });

    const list = Object.values(teamsMap);
    return list.sort((a, b) => b.totalScore - a.totalScore);
  }, [processedAthletes]);

  const hasAnyPrimary = useMemo(() => {
    const source = leaderboardTeamAthletes || teamAthletes || athletes;
    return source.some((a) => a.isPrimaryTeam);
  }, [leaderboardTeamAthletes, teamAthletes, athletes]);

  // 1. Resolve source athletes for team calculation based on team environment props
  const resolvedTeamAthletes = useMemo(() => {
    if (tournamentType === "individual") {
      return activeAthletesList; // use individual list, no isPrimaryTeam filter
    }
    const source = leaderboardTeamAthletes || teamAthletes || athletes;
    return source.filter((a) => {
      const teamName = a.team ? a.team.trim() : "";
      const isFree = !teamName || 
                     teamName.toLowerCase().includes("tự do") || 
                     teamName === "Không Có" ||
                     teamName === "VĐV Tự Do (Không Đội)";
      if (isFree) return false;
      return hasAnyPrimary ? a.isPrimaryTeam : true;
    });
  }, [leaderboardTeamAthletes, teamAthletes, athletes, activeAthletesList, tournamentType, hasAnyPrimary]);

  const activeTeamDistances = useMemo(() => {
    if (tournamentType === "individual") {
      return activeDistances;
    }
    return teamDistances || distances;
  }, [tournamentType, activeDistances, teamDistances, distances]);

  const activeTeamShotsCount = useMemo(() => {
    if (tournamentType === "individual") {
      return effectiveShotsCount;
    }
    return effectiveTeamShotsCount;
  }, [tournamentType, effectiveShotsCount, effectiveTeamShotsCount]);

  // 2. Compute qualifications and rounds results matching the Team competition mode
  const teamRoundResults = useMemo(() => {
    return calculateTeamRounds(resolvedTeamAthletes, activeTeamDistances, { isDirectMode, teamDirectMaxPoints: activeDirectMaxPoints, effectiveShotsCount: activeTeamShotsCount });
  }, [resolvedTeamAthletes, activeTeamDistances, activeTeamShotsCount, isDirectMode, activeDirectMaxPoints]);

  // Compute round by round results to establish survival indices
  const athleteSurvivalInfo = useMemo(() => {
    const roundResults = calculateRounds(activeAthletesList, activeDistances, effectiveShotsCount, activeDirectMaxPoints);
    
    return activeAthletesList.map((athlete) => {
      const { eliminatedInRoundIdx, survivalVal, survivalScore, survivalHits, survivalAccuracy, survivalSoloHits } = computeAthleteSurvival(athlete, activeDistances, { competitionMode: tournamentType, roundResults, teamRoundResults, isDirectMode, isPointModeActive: isDirectMode && activeDirectMaxPoints !== undefined && activeDirectMaxPoints > 0, effectiveDirectMaxPoints: activeDirectMaxPoints, effectiveShotsCount });

      let totalScore = 0;
      let totalHits = 0;
      activeDistances.forEach((dist) => {
        const hits = athlete.scores[dist.id] || [];
        const hitCount = getHitCount(hits);
        totalScore += hitCount * dist.multiplier;
        totalHits += hitCount;
      });

      let accuracy = 0;
      let totalMultiplierOfShotRounds = 0;
      let countShotRounds = 0;
      activeDistances.forEach((d) => {
        const wasShot = athlete.scores[d.id] && athlete.scores[d.id].length > 0 && athlete.scores[d.id].some(v => v !== null && v !== undefined);
        if (wasShot) {
          totalMultiplierOfShotRounds += d.multiplier;
          countShotRounds++;
        }
      });
      if (countShotRounds === 0 && activeDistances.length > 0) {
        totalMultiplierOfShotRounds = activeDistances[0].multiplier;
        countShotRounds = 1;
      }
      if (isDirectMode && activeDirectMaxPoints !== undefined && activeDirectMaxPoints > 0) {
        const totalPossiblePoints = activeDirectMaxPoints * totalMultiplierOfShotRounds;
        accuracy = totalPossiblePoints > 0 ? (totalScore / totalPossiblePoints) * 100 : 0;
      } else {
        const totalPossShots = countShotRounds * effectiveShotsCount;
        accuracy = totalPossShots > 0 ? (totalHits / totalPossShots) * 100 : 0;
      }

      return {
        ...athlete,
        survivalVal,
        survivalScore,
        survivalHits,
        survivalAccuracy,
        survivalSoloHits,
        totalScore,
        totalHits,
        accuracy,
        eliminatedInRoundIdx,
      };
    });
  }, [activeAthletesList, activeDistances, effectiveShotsCount, isDirectMode, activeDirectMaxPoints, teamRoundResults, tournamentType]);

  // Sort by survival length first, then score, then shootout soloHits, then accuracy
  const sortedSurvivalAthletes = useMemo(() => {
    return [...athleteSurvivalInfo].sort((a, b) => {
      const isABỏThi = a.status === "Bỏ thi";
      const isBBỏThi = b.status === "Bỏ thi";
      if (isABỏThi && !isBBỏThi) return 1;
      if (!isABỏThi && isBBỏThi) return -1;

      // 1. Who survived more rounds
      if (b.survivalVal !== a.survivalVal) {
        return b.survivalVal - a.survivalVal;
      }
      // 2. Cumulative score up to their last active round
      if (b.survivalScore !== a.survivalScore) {
        return b.survivalScore - a.survivalScore;
      }
      // 3. Shootout soloHits in their last active round
      if (b.survivalSoloHits !== a.survivalSoloHits) {
        return b.survivalSoloHits - a.survivalSoloHits;
      }
      // 4. Accuracy up to their last active round
      if (b.survivalAccuracy !== a.survivalAccuracy) {
        return b.survivalAccuracy - a.survivalAccuracy;
      }
      return a.name.localeCompare(b.name, "vi");
    });
  }, [athleteSurvivalInfo]);

  // Sort strictly by cumulative score, then accuracy
  const sortedAllRoundAthletes = useMemo(() => {
    return [...athleteSurvivalInfo].sort((a, b) => {
      const isABỏThi = a.status === "Bỏ thi";
      const isBBỏThi = b.status === "Bỏ thi";
      if (isABỏThi && !isBBỏThi) return 1;
      if (!isABỏThi && isBBỏThi) return -1;

      if (b.totalScore !== a.totalScore) {
        return b.totalScore - a.totalScore;
      }
      return b.accuracy - a.accuracy;
    });
  }, [athleteSurvivalInfo]);

  // Assign joint ranks for survival list
  const rankedSurvivalAthletes = useMemo(() => {
    return sortedSurvivalAthletes.map((athlete, idx) => {
      let betterCount = 0;
      for (let j = 0; j < idx; j++) {
        const other = sortedSurvivalAthletes[j];
        if (other.status === "Bỏ thi") continue;
        if (athlete.status === "Bỏ thi") continue;

        // Compare by same criteria as the sort: survivalVal, survivalScore, survivalSoloHits, survivalAccuracy
        if (other.survivalVal !== athlete.survivalVal) {
          if (other.survivalVal > athlete.survivalVal) betterCount++;
        } else if (other.survivalScore !== athlete.survivalScore) {
          if (other.survivalScore > athlete.survivalScore) betterCount++;
        } else if (other.survivalSoloHits !== athlete.survivalSoloHits) {
          if (other.survivalSoloHits > athlete.survivalSoloHits) betterCount++;
        } else if (other.survivalAccuracy !== athlete.survivalAccuracy) {
          if (other.survivalAccuracy > athlete.survivalAccuracy) betterCount++;
        }
      }
      return { ...athlete, dashboardRank: betterCount + 1 };
    });
  }, [sortedSurvivalAthletes]);

  // Assign joint ranks for all-round list
  const rankedAllRoundAthletes = useMemo(() => {
    return sortedAllRoundAthletes.map((athlete, idx) => {
      let betterCount = 0;
      for (let j = 0; j < idx; j++) {
        const other = sortedAllRoundAthletes[j];
        if (other.status === "Bỏ thi") continue;
        if (athlete.status === "Bỏ thi") continue;

        if (other.totalScore !== athlete.totalScore) {
          if (other.totalScore > athlete.totalScore) betterCount++;
        } else if (other.accuracy !== athlete.accuracy) {
          if (other.accuracy > athlete.accuracy) betterCount++;
        }
      }
      return { ...athlete, dashboardRank: betterCount + 1 };
    });
  }, [sortedAllRoundAthletes]);

  // Top 3 Survival individual list (matching Bảng Vàng Danh Dự Liveboard logic exactly)
  const top3SurvivalAthletes = useMemo(() => {
    // Bảng vàng chỉ xếp VĐV đã có điểm (chưa ai bắn thì để trống)
    const list = rankedSurvivalAthletes.filter(a => a.status !== "Bỏ thi" && (Number(a.survivalScore) || 0) > 0);
    const matched: any[] = [];

    const gold = list[0];
    matched.push(gold ? { ...gold, displayScore: gold.survivalScore, displayAccuracy: gold.survivalAccuracy } : {
      id: `empty-0`,
      name: "Chưa Có VĐV",
      team: "Tự Do",
      scores: {},
      avatarUrl: "",
      gender: "male" as const,
      note: "",
      registeredForCup: false,
      isPrimaryTeam: false,
      totalScore: 0,
      totalHits: 0,
      accuracy: 0,
      displayScore: 0,
      displayAccuracy: 0,
    });

    const silver = list[1];
    matched.push(silver ? { ...silver, displayScore: silver.survivalScore, displayAccuracy: silver.survivalAccuracy } : {
      id: `empty-1`,
      name: "Chưa Có VĐV",
      team: "Tự Do",
      scores: {},
      avatarUrl: "",
      gender: "male" as const,
      note: "",
      registeredForCup: false,
      isPrimaryTeam: false,
      totalScore: 0,
      totalHits: 0,
      accuracy: 0,
      displayScore: 0,
      displayAccuracy: 0,
    });

    const bronze = list[2];
    matched.push(bronze ? { ...bronze, displayScore: bronze.survivalScore, displayAccuracy: bronze.survivalAccuracy } : {
      id: `empty-2`,
      name: "Chưa Có VĐV",
      team: "Tự Do",
      scores: {},
      avatarUrl: "",
      gender: "male" as const,
      note: "",
      registeredForCup: false,
      isPrimaryTeam: false,
      totalScore: 0,
      totalHits: 0,
      accuracy: 0,
      displayScore: 0,
      displayAccuracy: 0,
    });

    return matched;
  }, [rankedSurvivalAthletes]);

  // Top 3 All-round individual list
  const top3AllRoundAthletes = useMemo(() => {
    // Bảng vàng chỉ xếp VĐV đã có điểm (chưa ai bắn thì để trống)
    const list = rankedAllRoundAthletes.filter(a => a.status !== "Bỏ thi" && (Number(a.totalScore) || 0) > 0);
    const matched: any[] = [];

    const gold = list[0];
    matched.push(gold ? { ...gold, displayScore: gold.totalScore, displayAccuracy: gold.accuracy } : {
      id: `empty-0`,
      name: "Chưa Có VĐV",
      team: "Tự Do",
      scores: {},
      avatarUrl: "",
      gender: "male" as const,
      note: "",
      registeredForCup: false,
      isPrimaryTeam: false,
      totalScore: 0,
      totalHits: 0,
      accuracy: 0,
      displayScore: 0,
      displayAccuracy: 0,
    });

    const silver = list[1];
    matched.push(silver ? { ...silver, displayScore: silver.totalScore, displayAccuracy: silver.accuracy } : {
      id: `empty-1`,
      name: "Chưa Có VĐV",
      team: "Tự Do",
      scores: {},
      avatarUrl: "",
      gender: "male" as const,
      note: "",
      registeredForCup: false,
      isPrimaryTeam: false,
      totalScore: 0,
      totalHits: 0,
      accuracy: 0,
      displayScore: 0,
      displayAccuracy: 0,
    });

    const bronze = list[2];
    matched.push(bronze ? { ...bronze, displayScore: bronze.totalScore, displayAccuracy: bronze.accuracy } : {
      id: `empty-2`,
      name: "Chưa Có VĐV",
      team: "Tự Do",
      scores: {},
      avatarUrl: "",
      gender: "male" as const,
      note: "",
      registeredForCup: false,
      isPrimaryTeam: false,
      totalScore: 0,
      totalHits: 0,
      accuracy: 0,
      displayScore: 0,
      displayAccuracy: 0,
    });

    return matched;
  }, [rankedAllRoundAthletes]);

  // 3. Compute active team scores matching direct qualifiers round results
  const activeTeamScores = useMemo(() => {
    return calculateTeamTotals(resolvedTeamAthletes, activeTeamDistances, teamRoundResults, { isDirectMode, hasAnyPrimary, primaryOnlyInSum: false });
  }, [resolvedTeamAthletes, activeTeamDistances, teamRoundResults, isDirectMode, hasAnyPrimary]);

  // 4. Compute exact team survival rankings matching TeamLeaderboard.tsx
  const teamRanks = useMemo(() => {
    const teamStats: Record<string, { survivalVal: number; score: number }> = {};
    resolvedTeamAthletes.forEach((ath) => {
      const rawTeam = ath.team.trim();
      const teamName = rawTeam === "" ? "VĐV Tự Do (Không Đội)" : rawTeam;
      if (!teamStats[teamName]) {
        let eliminatedInRoundIdx: number | null = null;
        for (let i = 0; i < teamRoundResults.length; i++) {
          if (teamRoundResults[i].eliminatedTeams.includes(teamName)) {
            eliminatedInRoundIdx = i;
            break;
          }
        }
        const sVal = eliminatedInRoundIdx === null ? activeTeamDistances.length : eliminatedInRoundIdx;
        teamStats[teamName] = {
          survivalVal: sVal,
          score: activeTeamScores[teamName] || 0,
        };
      }
    });

    const teamNames = Object.keys(teamStats);
    const ranks: Record<string, number> = {};
    teamNames.forEach((tName) => {
      const tStats = teamStats[tName];
      let betterTeamsCount = 0;
      teamNames.forEach((otherName) => {
        if (otherName === tName) return;
        const otherStats = teamStats[otherName];
        let isOtherBetter = false;
        if (otherStats.survivalVal !== tStats.survivalVal) {
          isOtherBetter = otherStats.survivalVal > tStats.survivalVal;
        } else {
          isOtherBetter = otherStats.score > tStats.score;
        }
        if (isOtherBetter) {
          betterTeamsCount++;
        }
      });
      ranks[tName] = betterTeamsCount + 1;
    });
    return ranks;
  }, [resolvedTeamAthletes, teamRoundResults, activeTeamScores, activeTeamDistances.length]);

  // 5. Compute exact team cumulative (all round) rankings matching TeamLeaderboard.tsx
  const teamRanksAllRound = useMemo(() => {
    const teamStats: Record<string, { score: number; survivalVal: number }> = {};
    const hasMaxRoundScoreConf = activeTeamDistances.some(d => d.isMaxRoundScore);
    const hasElimination = activeTeamDistances.some(d => d.isElimination);

    resolvedTeamAthletes.forEach((ath) => {
      const rawTeam = ath.team.trim();
      const teamName = rawTeam === "" ? "VĐV Tự Do (Không Đội)" : rawTeam;
      if (!teamStats[teamName]) {
        let totalScoreAll = 0;
        const members = resolvedTeamAthletes.filter((a) => {
          const r = a.team.trim();
          const t = r === "" ? "VĐV Tự Do (Không Đội)" : r;
          return t === teamName && (hasAnyPrimary ? a.isPrimaryTeam : true) && a.status !== "Bỏ thi";
        });

        if (hasMaxRoundScoreConf) {
          let teamScoreSum = 0;
          members.forEach((memb) => {
            let memberMaxScore = -1;
            activeTeamDistances.forEach((dist, rIdx) => {
              const isQualified = rIdx === 0 || (teamRoundResults[rIdx]?.qualifiedTeams.includes(teamName));
              if (isQualified) {
                const hits = memb.scores[dist.id] || [];
                const hitCount = getHitCount(hits);
                const score = hitCount * dist.multiplier;
                if (score > memberMaxScore) {
                  memberMaxScore = score;
                }
              }
            });
            teamScoreSum += memberMaxScore >= 0 ? memberMaxScore : 0;
          });
          totalScoreAll = teamScoreSum;
        } else {
          members.forEach((memb) => {
            activeTeamDistances.forEach((dist, rIdx) => {
              const isQualified = rIdx === 0 || (teamRoundResults[rIdx]?.qualifiedTeams.includes(teamName));
              if (isQualified) {
                const hits = memb.scores[dist.id] || [];
                const hitCount = getHitCount(hits);
                totalScoreAll += hitCount * dist.multiplier;
              }
            });
          });
        }

        let eliminatedInRoundIdx: number | null = null;
        for (let i = 0; i < teamRoundResults.length; i++) {
          if (teamRoundResults[i].eliminatedTeams.includes(teamName)) {
            eliminatedInRoundIdx = i;
            break;
          }
        }
        const sVal = eliminatedInRoundIdx === null ? activeTeamDistances.length : eliminatedInRoundIdx;

        teamStats[teamName] = { score: totalScoreAll, survivalVal: sVal };
      }
    });

    const teamNames = Object.keys(teamStats);
    const ranks: Record<string, number> = {};
    teamNames.forEach((tName) => {
      const tStats = teamStats[tName];
      let betterTeamsCount = 0;
      teamNames.forEach((otherName) => {
        if (otherName === tName) return;
        const otherStats = teamStats[otherName];
        let isOtherBetter = false;
        if (otherStats.survivalVal !== tStats.survivalVal) {
          isOtherBetter = otherStats.survivalVal > tStats.survivalVal;
        } else {
          isOtherBetter = otherStats.score > tStats.score;
        }

        if (isOtherBetter) {
          betterTeamsCount++;
        }
      });
      ranks[tName] = betterTeamsCount + 1;
    });
    return ranks;
  }, [resolvedTeamAthletes, activeTeamDistances, teamRoundResults]);

  // Unified helper function to compute team scores and rankings exactly like TeamLeaderboard.tsx
  const computeDashboardTeamData = (
    rawAthletes: any[],
    targetDistances: any[],
    targetShotsCount: number,
    competitionMode: "individual" | "team",
    activeTab: "survival" | "allRound",
    directShots?: number,
    teamDirectShots?: number,
    directPoints?: number,
    teamDirectPoints?: number
  ) => {
    const isDirectMode = targetShotsCount === 1;
    const effectiveShotsCount = isDirectMode
      ? (competitionMode === "team" ? (teamDirectShots || 10) : (directShots || 10))
      : targetShotsCount;

    const effectiveDirectMaxPoints = competitionMode === "team" ? teamDirectPoints : directPoints;
    const isPointModeActive = isDirectMode && effectiveDirectMaxPoints !== undefined && effectiveDirectMaxPoints > 0;

    const hasAnyPrimaryInDashboard = rawAthletes.some(a => a.isPrimaryTeam);

    // activeAthletes is standard filtered list
    const activeAthletes = rawAthletes.filter((a) => hasAnyPrimaryInDashboard ? a.isPrimaryTeam : true);

    let activeAthletesForCalculation = [];
    if (competitionMode === "team") {
      activeAthletesForCalculation = rawAthletes.filter((a) => hasAnyPrimaryInDashboard ? a.isPrimaryTeam : true);
    } else {
      if (activeTab === "survival") {
        activeAthletesForCalculation = rawAthletes.filter((a) => hasAnyPrimaryInDashboard ? a.isPrimaryTeam : true);
      } else {
        activeAthletesForCalculation = rawAthletes;
      }
    }

    const roundResults = calculateRounds(activeAthletes, targetDistances, effectiveShotsCount, effectiveDirectMaxPoints);

    const teamRoundResults: any[] = calculateTeamRounds(activeAthletes, targetDistances, { isDirectMode, teamDirectMaxPoints: effectiveDirectMaxPoints, effectiveShotsCount });

    const athleteSurvivalMap: Record<string, {
      eliminatedInRoundIdx: number | null;
      survivalVal: number;
      survivalScore: number;
      survivalHits: number;
      survivalShots?: number;
      survivalAccuracy: number;
    }> = {};

    const hasMaxRoundScoreConf = targetDistances.some(d => d.isMaxRoundScore);

    activeAthletes.forEach((athlete) => {
      const raw = athlete.team.trim();
      const teamName = raw === "" ? "VĐV Tự Do (Không Đội)" : raw;
      let eliminatedInRoundIdx: number | null = null;
      if (competitionMode === "team") {
        for (let i = 0; i < teamRoundResults.length; i++) {
          if (teamRoundResults[i].eliminatedTeams.includes(teamName)) {
            eliminatedInRoundIdx = i;
            break;
          }
        }
      } else {
        for (let i = 0; i < roundResults.length; i++) {
          let hasSubsequentParticipation = false;
          for (let j = i + 1; j < roundResults.length; j++) {
            if (roundResults[j].qualifiedIds.includes(athlete.id)) {
              hasSubsequentParticipation = true;
              break;
            }
          }
          if (hasSubsequentParticipation) {
            continue;
          }

          if (roundResults[i].eliminatedIds.includes(athlete.id)) {
            eliminatedInRoundIdx = i;
            break;
          }
        }
      }

      const survivalVal = eliminatedInRoundIdx === null ? targetDistances.length : eliminatedInRoundIdx;
      const lastActiveRoundIdx = eliminatedInRoundIdx === null ? (targetDistances.length - 1) : eliminatedInRoundIdx;

      let survivalScore = 0;
      let survivalHits = 0;
      let survivalAccuracy = 0;

      if (targetDistances.length > 0 && lastActiveRoundIdx >= 0) {
        if (hasMaxRoundScoreConf) {
          let maxScore = -1;
          let maxHits = 0;
          let maxAccuracy = 0;

          let cumulativeHitsSumInShotRounds = 0;
          let cumulativeScoreSumInShotRounds = 0;
          let cumulativeMultiplierSumInShotRounds = 0;
          let cumulativeCountInShotRounds = 0;

          for (let i = 0; i <= lastActiveRoundIdx; i++) {
            const dist = targetDistances[i];
            const hits = athlete.scores[dist.id] || [];
            const hitCount = getHitCount(hits);
            const score = hitCount * dist.multiplier;

            const wasShot = hits.length > 0 && hits.some(v => v !== null && v !== undefined);
            if (wasShot) {
              cumulativeHitsSumInShotRounds += hitCount;
              cumulativeScoreSumInShotRounds += score;
              cumulativeMultiplierSumInShotRounds += dist.multiplier;
              cumulativeCountInShotRounds++;
            }

            let accuracy = 0;
            if (isPointModeActive && effectiveDirectMaxPoints !== undefined) {
              const totalPossPoints = effectiveDirectMaxPoints * dist.multiplier;
              accuracy = totalPossPoints > 0 ? (score / totalPossPoints) * 100 : 0;
            } else {
              accuracy = effectiveShotsCount > 0 ? (hitCount / effectiveShotsCount) * 100 : 0;
            }

            if (score > maxScore) {
              maxScore = score;
              maxHits = hitCount;
              maxAccuracy = accuracy;
            }
          }

          survivalScore = maxScore >= 0 ? maxScore : 0;
          survivalHits = cumulativeHitsSumInShotRounds;
          let calculatedPossShots = 0;
          if (isPointModeActive && effectiveDirectMaxPoints !== undefined) {
            if (cumulativeMultiplierSumInShotRounds === 0 && targetDistances[lastActiveRoundIdx]) {
              cumulativeMultiplierSumInShotRounds = targetDistances[lastActiveRoundIdx].multiplier;
            }
            const totalPossPoints = effectiveDirectMaxPoints * cumulativeMultiplierSumInShotRounds;
            calculatedPossShots = totalPossPoints;
            survivalAccuracy = totalPossPoints > 0 ? (cumulativeScoreSumInShotRounds / totalPossPoints) * 100 : 0;
          } else {
            if (cumulativeCountInShotRounds === 0) {
              cumulativeCountInShotRounds = 1;
            }
            const totalPossShots = cumulativeCountInShotRounds * effectiveShotsCount;
            calculatedPossShots = totalPossShots;
            survivalAccuracy = totalPossShots > 0 ? (cumulativeHitsSumInShotRounds / totalPossShots) * 100 : 0;
          }
          athleteSurvivalMap[athlete.id] = {
            eliminatedInRoundIdx,
            survivalVal,
            survivalScore,
            survivalHits,
            survivalShots: calculatedPossShots,
            survivalAccuracy,
          };
        } else {
          const statsAtLastRound = roundResults[lastActiveRoundIdx]?.scores[athlete.id];
          if (statsAtLastRound) {
            survivalScore = statsAtLastRound.displayScore;
            survivalHits = statsAtLastRound.displayHits;
            
            let calculatedPossShots = 0;
            const lastRoundConf = targetDistances[lastActiveRoundIdx];
            if (isPointModeActive && effectiveDirectMaxPoints !== undefined) {
              let totalMultiplier = 0;
              if (lastRoundConf?.isCumulative) {
                for (let i = 0; i <= lastActiveRoundIdx; i++) {
                  totalMultiplier += targetDistances[i].multiplier;
                }
              } else {
                totalMultiplier = lastRoundConf ? lastRoundConf.multiplier : 1;
              }
              calculatedPossShots = effectiveDirectMaxPoints * totalMultiplier;
            } else {
              if (lastRoundConf?.isCumulative) {
                calculatedPossShots = (lastActiveRoundIdx + 1) * effectiveShotsCount;
              } else {
                calculatedPossShots = effectiveShotsCount;
              }
            }
            survivalAccuracy = statsAtLastRound.accuracy;
            athleteSurvivalMap[athlete.id] = {
              eliminatedInRoundIdx,
              survivalVal,
              survivalScore,
              survivalHits,
              survivalShots: calculatedPossShots,
              survivalAccuracy,
            };
          }
        }
      }
    });

    const activeTeamScores: Record<string, number> = calculateTeamTotals(activeAthletes, targetDistances, teamRoundResults, {
      isDirectMode, hasAnyPrimary: false, primaryOnlyInSum: false,
    });

    const teamRanks: Record<string, number> = {};
    const teamStatsMap: Record<string, { survivalVal: number; score: number }> = {};
    activeAthletes.forEach((ath) => {
      const rawTeam = ath.team.trim();
      const teamName = rawTeam === "" ? "VĐV Tự Do (Không Đội)" : rawTeam;
      if (!teamStatsMap[teamName]) {
        let eliminatedInRoundIdx: number | null = null;
        for (let i = 0; i < teamRoundResults.length; i++) {
          if (teamRoundResults[i].eliminatedTeams.includes(teamName)) {
            eliminatedInRoundIdx = i;
            break;
          }
        }
        const sVal = eliminatedInRoundIdx === null ? targetDistances.length : eliminatedInRoundIdx;
        teamStatsMap[teamName] = {
          survivalVal: sVal,
          score: activeTeamScores[teamName] || 0,
        };
      }
    });

    const teamNames = Object.keys(teamStatsMap);
    teamNames.forEach((tName) => {
      const tStats = teamStatsMap[tName];
      let betterTeamsCount = 0;
      teamNames.forEach((otherName) => {
        if (otherName === tName) return;
        const otherStats = teamStatsMap[otherName];
        let isOtherBetter = false;
        if (otherStats.survivalVal !== tStats.survivalVal) {
          isOtherBetter = otherStats.survivalVal > tStats.survivalVal;
        } else {
          isOtherBetter = otherStats.score > tStats.score;
        }
        if (isOtherBetter) {
          betterTeamsCount++;
        }
      });
      teamRanks[tName] = betterTeamsCount + 1;
    });

    const teamRanksAllRound: Record<string, number> = {};
    const teamStatsAllRoundMap: Record<string, { score: number; survivalVal: number }> = {};

    activeAthletes.forEach((ath) => {
      const rawTeam = ath.team.trim();
      const teamName = rawTeam === "" ? "VĐV Tự Do (Không Đội)" : rawTeam;
      if (!teamStatsAllRoundMap[teamName]) {
        let eliminatedInRoundIdx: number | null = null;
        for (let i = 0; i < teamRoundResults.length; i++) {
          if (teamRoundResults[i].eliminatedTeams.includes(teamName)) {
            eliminatedInRoundIdx = i;
            break;
          }
        }
        const sVal = eliminatedInRoundIdx === null ? targetDistances.length : eliminatedInRoundIdx;
        teamStatsAllRoundMap[teamName] = {
          score: activeTeamScores[teamName] || 0,
          survivalVal: sVal,
        };
      }
    });

    const teamNamesAllRound = Object.keys(teamStatsAllRoundMap);
    teamNamesAllRound.forEach((tName) => {
      const tStats = teamStatsAllRoundMap[tName];
      let betterTeamsCount = 0;
      teamNamesAllRound.forEach((otherName) => {
        if (otherName === tName) return;
        const otherStats = teamStatsAllRoundMap[otherName];
        let isOtherBetter = false;
        if (otherStats.survivalVal !== tStats.survivalVal) {
          isOtherBetter = otherStats.survivalVal > tStats.survivalVal;
        } else {
          isOtherBetter = otherStats.score > tStats.score;
        }

        if (isOtherBetter) {
          betterTeamsCount++;
        }
      });
      teamRanksAllRound[tName] = betterTeamsCount + 1;
    });

    const groups: Record<string, any[]> = {};
    activeAthletesForCalculation.forEach((ath) => {
      const rawTeam = ath.team.trim();
      const teamName = rawTeam === "" ? "VĐV Tự Do (Không Đội)" : rawTeam;

      let totalScore = 0;
      let totalHits = 0;
      let totalShots = 0;
      let accuracyVal = 0;

      if (competitionMode === "team") {
        if (hasMaxRoundScoreConf) {
          let maxScore = -1;
          let cumulativeHitsSumInShotRounds = 0;
          let cumulativeMultiplierSumInShotRounds = 0;
          let cumulativeCountInShotRounds = 0;

          targetDistances.forEach((dist, rIdx) => {
            const isQualified = rIdx === 0 || (teamRoundResults[rIdx]?.qualifiedTeams.includes(teamName));
            if (isQualified) {
              const hits = ath.scores[dist.id] || [];
              const hitCount = getHitCount(hits);
              const score = hitCount * dist.multiplier;

              const wasShot = hits.length > 0 && hits.some(v => v !== null && v !== undefined);
              if (wasShot) {
                cumulativeHitsSumInShotRounds += hitCount;
                cumulativeMultiplierSumInShotRounds += dist.multiplier;
                cumulativeCountInShotRounds++;
              }
              if (score > maxScore) {
                maxScore = score;
              }
            }
          });
          totalScore = maxScore >= 0 ? maxScore : 0;
          totalHits = cumulativeHitsSumInShotRounds;
          if (isPointModeActive && effectiveDirectMaxPoints !== undefined) {
            if (cumulativeMultiplierSumInShotRounds === 0 && targetDistances[0]) {
              cumulativeMultiplierSumInShotRounds = targetDistances[0].multiplier;
            }
            totalShots = effectiveDirectMaxPoints * cumulativeMultiplierSumInShotRounds;
          } else {
            if (cumulativeCountInShotRounds === 0) cumulativeCountInShotRounds = 1;
            totalShots = cumulativeCountInShotRounds * effectiveShotsCount;
          }
        } else {
          if (activeTab === "allRound") {
            // Complete cumulative stats (accumulate all rounds where they actually qualified)
            const teamName = ath.team.trim() === "" ? "VĐV Tự Do (Không Đội)" : ath.team.trim();
            targetDistances.forEach((dist, rIdx) => {
              const isQualified = rIdx === 0 || (teamRoundResults[rIdx]?.qualifiedTeams.includes(teamName));
              if (isQualified) {
                const hits = ath.scores[dist.id] || [];
                const hitCount = getHitCount(hits);
                const score = hitCount * dist.multiplier;
                totalScore += score;
                totalHits += hitCount;
              }
            });
            let totalMultiplierOfShotRounds = 0;
            let countShotRounds = 0;
            targetDistances.forEach((d, rIdx) => {
              const teamName = ath.team.trim() === "" ? "VĐV Tự Do (Không Đội)" : ath.team.trim();
              const isQualified = rIdx === 0 || (teamRoundResults[rIdx]?.qualifiedTeams.includes(teamName));
              if (isQualified) {
                const wasShot = ath.scores[d.id] && ath.scores[d.id].length > 0 && ath.scores[d.id].some(v => v !== null && v !== undefined);
                if (wasShot) {
                  totalMultiplierOfShotRounds += d.multiplier;
                  countShotRounds++;
                }
              }
            });
            if (countShotRounds === 0 && targetDistances.length > 0) {
              totalMultiplierOfShotRounds = targetDistances[0].multiplier;
              countShotRounds = 1;
            }
            if (isPointModeActive && effectiveDirectMaxPoints !== undefined) {
              totalShots = effectiveDirectMaxPoints * totalMultiplierOfShotRounds;
              accuracyVal = totalShots > 0 ? (totalScore / totalShots) * 100 : 0;
            } else {
              totalShots = countShotRounds * effectiveShotsCount;
              accuracyVal = totalShots > 0 ? (totalHits / totalShots) * 100 : 0;
            }
          } else {
            const survivalInfo = athleteSurvivalMap[ath.id];
            if (survivalInfo) {
              totalScore = survivalInfo.survivalScore;
              totalHits = survivalInfo.survivalHits;
              totalShots = survivalInfo.survivalShots ?? 0;
              accuracyVal = survivalInfo.survivalAccuracy;
            }
          }
        }
      } else {
        if (activeTab === "allRound") {
          if (hasMaxRoundScoreConf) {
            let maxScore = -1;
            let cumulativeHitsSumInShotRounds = 0;
            let cumulativeMultiplierSumInShotRounds = 0;
            let cumulativeCountInShotRounds = 0;

            targetDistances.forEach((dist) => {
              const hits = ath.scores[dist.id] || [];
              const hitCount = getHitCount(hits);
              const score = hitCount * dist.multiplier;

              const wasShot = hits.length > 0 && hits.some(v => v !== null && v !== undefined);
              if (wasShot) {
                cumulativeHitsSumInShotRounds += hitCount;
                cumulativeMultiplierSumInShotRounds += dist.multiplier;
                cumulativeCountInShotRounds++;
              }
              if (score > maxScore) {
                maxScore = score;
              }
            });

            totalScore = maxScore >= 0 ? maxScore : 0;
            totalHits = cumulativeHitsSumInShotRounds;
            if (isPointModeActive && effectiveDirectMaxPoints !== undefined) {
              if (cumulativeMultiplierSumInShotRounds === 0 && targetDistances[0]) {
                cumulativeMultiplierSumInShotRounds = targetDistances[0].multiplier;
              }
              totalShots = effectiveDirectMaxPoints * cumulativeMultiplierSumInShotRounds;
            } else {
              if (cumulativeCountInShotRounds === 0) cumulativeCountInShotRounds = 1;
              totalShots = cumulativeCountInShotRounds * effectiveShotsCount;
            }
          } else {
            targetDistances.forEach((dist) => {
              const hits = ath.scores[dist.id] || [];
              const hitCount = getHitCount(hits);
              totalScore += hitCount * dist.multiplier;
              totalHits += hitCount;
            });
            let totalMultiplierOfShotRounds = 0;
            let countShotRounds = 0;
            targetDistances.forEach((d) => {
              const wasShot = ath.scores[d.id] && ath.scores[d.id].length > 0 && ath.scores[d.id].some(v => v !== null && v !== undefined);
              if (wasShot) {
                totalMultiplierOfShotRounds += d.multiplier;
                countShotRounds++;
              }
            });
            if (countShotRounds === 0 && targetDistances.length > 0) {
              totalMultiplierOfShotRounds = targetDistances[0].multiplier;
              countShotRounds = 1;
            }
            if (isPointModeActive && effectiveDirectMaxPoints !== undefined) {
              totalShots = effectiveDirectMaxPoints * totalMultiplierOfShotRounds;
            } else {
              totalShots = countShotRounds * effectiveShotsCount;
            }
          }
        } else {
          const survivalInfo = athleteSurvivalMap[ath.id];
          if (survivalInfo) {
            totalScore = survivalInfo.survivalScore;
            totalHits = survivalInfo.survivalHits;
            totalShots = survivalInfo.survivalShots ?? 0;
            accuracyVal = survivalInfo.survivalAccuracy;
          }
        }
      }

      const mItem = {
        id: ath.id,
        name: ath.name,
        totalScore,
        totalHits,
        totalShots,
        accuracy: accuracyVal,
      };

      if (!groups[teamName]) {
        groups[teamName] = [];
      }
      groups[teamName].push(mItem);
    });

    const teamsArray = Object.entries(groups).map(([teamName, members]) => {
      let totalScore = members.reduce((sum, m) => sum + m.totalScore, 0);
      let totalHits = members.reduce((sum, m) => sum + m.totalHits, 0);
      let totalShots = members.reduce((sum, m) => sum + m.totalShots, 0);

      if (competitionMode === "team" && hasMaxRoundScoreConf) {
        let teamScoreSum = 0;
        let teamHitsSum = 0;
        let teamShotsSum = 0;

        const activeMembers = rawAthletes.filter((a) => {
          const raw = a.team.trim();
          const t = raw === "" ? "VĐV Tự Do (Không Đội)" : raw;
          return t === teamName && a.status !== "Bỏ thi" && (hasAnyPrimaryInDashboard ? a.isPrimaryTeam : true);
        });

        activeMembers.forEach((memb) => {
          let memberMaxScore = -1;
          let memberHitsAtMax = 0;
          let memberShotsAtMax = 0;

          targetDistances.forEach((dist, rIdx) => {
            const isQualified = rIdx === 0 || (teamRoundResults[rIdx]?.qualifiedTeams.includes(teamName));
            if (isQualified) {
              const hits = memb.scores[dist.id] || [];
              const hitCount = getHitCount(hits);
              const score = hitCount * dist.multiplier;
              let shotsCountForDist = 0;

              if (isPointModeActive && effectiveDirectMaxPoints !== undefined) {
                shotsCountForDist = effectiveDirectMaxPoints * dist.multiplier;
              } else {
                shotsCountForDist = effectiveShotsCount;
              }

              if (score > memberMaxScore) {
                memberMaxScore = score;
                memberHitsAtMax = hitCount;
                memberShotsAtMax = shotsCountForDist;
              }
            }
          });
          teamScoreSum += memberMaxScore >= 0 ? memberMaxScore : 0;
          teamHitsSum += memberHitsAtMax;
          teamShotsSum += memberShotsAtMax;
        });
        totalScore = teamScoreSum;
        totalHits = teamHitsSum;
        totalShots = teamShotsSum;
      }

      const averageAccuracy = isPointModeActive && effectiveDirectMaxPoints !== undefined
        ? (totalShots > 0 ? (totalScore / totalShots) * 100 : 0)
        : (totalShots > 0 ? (totalHits / totalShots) * 100 : 0);

      return {
        teamName,
        totalScore,
        totalHits,
        totalShots,
        averageAccuracy,
        memberCount: members.length,
      };
    });

    const filteredTeamsArray = (competitionMode === "team")
      ? teamsArray.filter((t) => {
          const name = t.teamName.toLowerCase();
          return !name.includes("tự do") && name !== "không có" && name !== "vđv tự do (không đội)";
        })
      : teamsArray;

    const sortedTeams = filteredTeamsArray.sort((a, b) => {
      if (competitionMode === "team") {
        if (activeTab === "survival") {
          const rankA = teamRanks[a.teamName] || 999;
          const rankB = teamRanks[b.teamName] || 999;
          if (rankA !== rankB) return rankA - rankB;
        } else {
          const rankA = teamRanksAllRound[a.teamName] || 999;
          const rankB = teamRanksAllRound[b.teamName] || 999;
          if (rankA !== rankB) return rankA - rankB;
        }
        return a.teamName.localeCompare(b.teamName, "vi");
      } else {
        if (a.totalScore !== b.totalScore) {
          return b.totalScore - a.totalScore;
        }
        if (b.averageAccuracy !== a.averageAccuracy) {
          return b.averageAccuracy - a.averageAccuracy;
        }
        return a.teamName.localeCompare(b.teamName, "vi");
      }
    });

    return sortedTeams.map((item) => ({
      teamName: item.teamName,
      totalScore: item.totalScore,
      memberCount: item.memberCount,
    }));
  };

  // 6. Aggregate survival stats matching the exact scoring layout
  const teamLeaderboardSurvivalData = useMemo(() => {
    if (tournamentType === "individual") {
      return computeDashboardTeamData(
        athletes,
        distances,
        shotsCount,
        "individual",
        "survival",
        directMaxShots,
        teamDirectMaxShots,
        directMaxPoints,
        teamDirectMaxPoints
      );
    }
    if (tournamentType === "team") {
      const activeTeamAthletes = leaderboardTeamAthletes || teamAthletes || athletes;
      const activeTeamDistancesList = teamDistances || distances;
      const activeTeamShotsCountVal = teamShotsCount || shotsCount;
      return computeDashboardTeamData(
        activeTeamAthletes,
        activeTeamDistancesList,
        activeTeamShotsCountVal,
        "team",
        "survival",
        directMaxShots,
        teamDirectMaxShots,
        directMaxPoints,
        teamDirectMaxPoints
      );
    }

    const groups: Record<string, { totalScore: number; memberCount: number }> = {};
    const hasMaxRoundScoreConf = activeTeamDistances.some(d => d.isMaxRoundScore);

    resolvedTeamAthletes.forEach((athlete) => {
      const rawTeam = athlete.team.trim();
      const teamName = rawTeam === "" ? "VĐV Tự Do (Không Đội)" : rawTeam;

      if (!groups[teamName]) {
        groups[teamName] = { totalScore: 0, memberCount: 0 };
      }
      groups[teamName].memberCount += 1;
    });

    const list = Object.entries(groups).map(([teamName, item]) => {
      let score = 0;
      if (hasMaxRoundScoreConf) {
        score = Math.floor(activeTeamScores[teamName] || 0);
      } else {
        const members = resolvedTeamAthletes.filter((a) => {
          const raw = a.team.trim();
          const t = raw === "" ? "VĐV Tự Do (Không Đội)" : raw;
          return t === teamName && a.status !== "Bỏ thi";
        });
        members.forEach((memb) => {
          let eliminatedInRoundIdx: number | null = null;
          for (let i = 0; i < teamRoundResults.length; i++) {
            if (teamRoundResults[i].eliminatedTeams.includes(teamName)) {
              eliminatedInRoundIdx = i;
              break;
            }
          }
          const lastActiveRoundIdx = eliminatedInRoundIdx === null ? (activeTeamDistances.length - 1) : eliminatedInRoundIdx;
          if (activeTeamDistances.length > 0 && lastActiveRoundIdx >= 0) {
            for (let r = 0; r <= lastActiveRoundIdx; r++) {
              const d = activeTeamDistances[r];
              const hits = memb.scores[d.id] || [];
              const hitCount = getHitCount(hits);
              score += hitCount * d.multiplier;
            }
          }
        });
      }

      return {
        teamName,
        totalScore: score,
        memberCount: item.memberCount,
      };
    });

    return list.sort((a, b) => {
      const rankA = teamRanks[a.teamName] || 999;
      const rankB = teamRanks[b.teamName] || 999;
      if (rankA !== rankB) {
        return rankA - rankB;
      }
      return a.teamName.localeCompare(b.teamName, "vi");
    });
  }, [
    athletes,
    distances,
    shotsCount,
    leaderboardTeamAthletes,
    teamAthletes,
    teamDistances,
    teamShotsCount,
    tournamentType,
    directMaxShots,
    teamDirectMaxShots,
    directMaxPoints,
    teamDirectMaxPoints,
    resolvedTeamAthletes,
    activeTeamDistances,
    teamRoundResults,
    teamRanks,
    activeTeamScores
  ]);

  // 7. Aggregate cumulative stats matching the exact scoring layout
  const teamLeaderboardAllRoundData = useMemo(() => {
    if (tournamentType === "individual") {
      return computeDashboardTeamData(
        athletes,
        distances,
        shotsCount,
        "individual",
        "allRound",
        directMaxShots,
        teamDirectMaxShots,
        directMaxPoints,
        teamDirectMaxPoints
      );
    }
    if (tournamentType === "team") {
      const activeTeamAthletes = leaderboardTeamAthletes || teamAthletes || athletes;
      const activeTeamDistancesList = teamDistances || distances;
      const activeTeamShotsCountVal = teamShotsCount || shotsCount;
      return computeDashboardTeamData(
        activeTeamAthletes,
        activeTeamDistancesList,
        activeTeamShotsCountVal,
        "team",
        "allRound",
        directMaxShots,
        teamDirectMaxShots,
        directMaxPoints,
        teamDirectMaxPoints
      );
    }

    const groups: Record<string, { totalScore: number; memberCount: number }> = {};
    const hasMaxRoundScoreConf = activeTeamDistances.some(d => d.isMaxRoundScore);

    resolvedTeamAthletes.forEach((athlete) => {
      const rawTeam = athlete.team.trim();
      const teamName = rawTeam === "" ? "VĐV Tự Do (Không Đội)" : rawTeam;

      if (!groups[teamName]) {
        groups[teamName] = { totalScore: 0, memberCount: 0 };
      }
      groups[teamName].memberCount += 1;
    });

    const list = Object.entries(groups).map(([teamName, item]) => {
      let score = 0;
      if (hasMaxRoundScoreConf) {
        const members = resolvedTeamAthletes.filter((a) => {
          const raw = a.team.trim();
          const t = raw === "" ? "VĐV Tự Do (Không Đội)" : raw;
          return t === teamName && (hasAnyPrimary ? a.isPrimaryTeam : true) && a.status !== "Bỏ thi";
        });

        let teamScoreSum = 0;
        members.forEach((memb) => {
          let memberMaxScore = -1;
          activeTeamDistances.forEach((dist, rIdx) => {
            const isQualified = rIdx === 0 || (teamRoundResults[rIdx]?.qualifiedTeams.includes(teamName));
            if (isQualified) {
              const hits = memb.scores[dist.id] || [];
              const hitCount = getHitCount(hits);
              const scoreVal = hitCount * dist.multiplier;
              if (scoreVal > memberMaxScore) {
                memberMaxScore = scoreVal;
              }
            }
          });
          teamScoreSum += memberMaxScore >= 0 ? memberMaxScore : 0;
        });
        score = teamScoreSum;
      } else {
        const members = resolvedTeamAthletes.filter((a) => {
          const raw = a.team.trim();
          const t = raw === "" ? "VĐV Tự Do (Không Đội)" : raw;
          return t === teamName;
        });
        members.forEach((memb) => {
          activeTeamDistances.forEach((d) => {
            const hits = memb.scores[d.id] || [];
            const hitCount = getHitCount(hits);
            score += hitCount * d.multiplier;
          });
        });
      }

      return {
        teamName,
        totalScore: score,
        memberCount: item.memberCount,
      };
    });

    return list.sort((a, b) => {
      const rankA = teamRanksAllRound[a.teamName] || 999;
      const rankB = teamRanksAllRound[b.teamName] || 999;
      if (rankA !== rankB) {
        return rankA - rankB;
      }
      return a.teamName.localeCompare(b.teamName, "vi");
    });
  }, [
    athletes,
    distances,
    shotsCount,
    leaderboardTeamAthletes,
    teamAthletes,
    teamDistances,
    teamShotsCount,
    tournamentType,
    directMaxShots,
    teamDirectMaxShots,
    directMaxPoints,
    teamDirectMaxPoints,
    resolvedTeamAthletes,
    activeTeamDistances,
    teamRanksAllRound,
    teamRoundResults
  ]);

  const top3SurvivalTeams = useMemo(() => {
    const list = teamLeaderboardSurvivalData.filter((t: any) => (Number(t.totalScore) || 0) > 0);
    while (list.length < 3) {
      list.push({
        teamName: "Chưa Có Đội",
        totalScore: 0,
        memberCount: 0,
      });
    }
    return list.slice(0, 3);
  }, [teamLeaderboardSurvivalData]);

  const top3AllRoundTeams = useMemo(() => {
    const list = teamLeaderboardAllRoundData.filter((t: any) => (Number(t.totalScore) || 0) > 0);
    while (list.length < 3) {
      list.push({
        teamName: "Chưa Có Đội",
        totalScore: 0,
        memberCount: 0,
      });
    }
    return list.slice(0, 3);
  }, [teamLeaderboardAllRoundData]);

  // Dynamically resolve target data based on actual select
  const currentTop3Athletes = dashboardTab === "survival" ? top3SurvivalAthletes : top3AllRoundAthletes;
  const currentTop3Teams = dashboardTab === "survival" ? top3SurvivalTeams : top3AllRoundTeams;

  const currentRankedList = dashboardTab === "survival" ? rankedSurvivalAthletes : rankedAllRoundAthletes;

  const slicedTopAthletes = useMemo(() => {
    const rawList = currentRankedList.slice(0, topXCount);
    return rawList.map(ath => ({
      ...ath,
      displayScore: dashboardTab === "survival" ? ath.survivalScore : ath.totalScore,
      displayAccuracy: dashboardTab === "survival" ? ath.survivalAccuracy : ath.accuracy,
    }));
  }, [currentRankedList, topXCount, dashboardTab]);

  const pagedAthletes = useMemo(() => {
    if (topXCount <= 25) {
      return slicedTopAthletes;
    }
    const startIdx = (currentPage - 1) * 25;
    return slicedTopAthletes.slice(startIdx, startIdx + 25);
  }, [slicedTopAthletes, currentPage, topXCount]);

  const totalPages = useMemo(() => {
    if (topXCount <= 25) {
      return 1;
    }
    return Math.ceil(slicedTopAthletes.length / 25);
  }, [slicedTopAthletes.length, topXCount]);

  // General Highlights
  const dashboardHighlights = useMemo(() => {
    const totals = processedAthletes.reduce(
      (acc, curr) => {
        acc.score += curr.totalScore;
        acc.hits += curr.totalHits;
        acc.shots += curr.totalPossibleShots;
        return acc;
      },
      { score: 0, hits: 0, shots: 0 }
    );

    const winner = processedAthletes.length > 0 
      ? [...processedAthletes].sort((a, b) => b.totalScore - a.totalScore)[0]
      : null;

    const avgAccuracy = totals.shots > 0 ? (totals.hits / totals.shots) * 100 : 0;

    return {
      totalMatchScore: totals.score,
      totalHits: totals.hits,
      avgAccuracy,
      highestScorer: winner && winner.totalScore > 0 ? winner : null,
      activeClubsCount: teamStats.filter((t) => t.teamName !== "VĐV Tự Do" && t.totalScore > 0).length,
    };
  }, [processedAthletes, teamStats]);

  // Calculate unique clubs count registered in Danh sách VĐV
  const registeredClubsCount = useMemo(() => {
    const list = masterAthletes || [];
    if (list.length === 0) {
      return teamStats.filter((t) => t.teamName !== "VĐV Tự Do" && t.teamName !== "VĐV Tự Do (Không Đội)").length;
    }
    const uniqueClubs = new Set<string>();
    list.forEach((m) => {
      const rawTeam = (m.team || "").trim();
      if (
        rawTeam !== "" && 
        rawTeam.toLowerCase() !== "tự do" && 
        rawTeam.toLowerCase() !== "vdv tự do" && 
        rawTeam.toLowerCase() !== "vđv tự do (không đội)"
      ) {
        uniqueClubs.add(rawTeam);
      }
    });
    return uniqueClubs.size;
  }, [masterAthletes, teamStats]);

  const getTeamAvatar = (teamName: string, place: 1 | 2 | 3) => {
    const club = clubs?.find(c => c.name.trim().toLowerCase() === teamName.trim().toLowerCase());
    const badgeColor = place === 1 ? "text-amber-500 fill-amber-100" : place === 2 ? "text-slate-300 fill-slate-100" : "text-amber-700/80 fill-orange-50";
    const borderColor = place === 1 ? "border-amber-400 ring-4 ring-amber-500/10" : place === 2 ? "border-slate-300 ring-2 ring-slate-400/5" : "border-amber-700/30 ring-2 ring-amber-800/5";
    const size = place === 1 ? "w-14 h-14" : "w-11 h-11";
    const badgeSize = place === 1 ? "w-5 h-5" : "w-4 h-4";
    const Icon = place === 1 ? Trophy : place === 2 ? Medal : Award;

    const clubLogoUrl = club ? ((club as any).logoUrl || club.avatarUrl) : null;

    if (club && clubLogoUrl) {
      return (
        <div className="relative flex justify-center items-center mb-1">
          <img 
            src={clubLogoUrl} 
            alt={teamName} 
            className={`${size} rounded-full object-cover border-2 ${borderColor} shadow-md`}
            referrerPolicy="no-referrer"
          />
          <div className="absolute -bottom-1 -right-1 bg-white dark:bg-slate-950 rounded-full p-0.5 shadow-xs border border-slate-100 dark:border-slate-800">
            <Icon className={`${badgeSize} ${badgeColor}`} />
          </div>
        </div>
      );
    }

    // Fallback if no avatar
    return (
      <div className="flex justify-center items-center mb-1">
        <Icon className={`${place === 1 ? "w-10 h-10" : place === 2 ? "w-7 h-7" : "w-6 h-6"} ${badgeColor} drop-shadow-md animate-bounce`} />
      </div>
    );
  };

  return (
    <div className="flex flex-col gap-6 animate-fadeIn" id="vsc-main-dashboard">
      
      {/* Dynamic Champion Header Card with Dual Vector Branding */}
      <div className="bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-900 text-white rounded-3xl p-6 sm:p-8 relative overflow-hidden border border-indigo-800 shadow-xl">
        {/* Abstract decorative SVG ring background */}
        <div className="absolute right-0 top-0 opacity-10 pointer-events-none translate-x-12 -translate-y-12">
          <svg width="400" height="400" viewBox="0 0 100 100" fill="none">
            <circle cx="50" cy="50" r="40" stroke="white" strokeWidth="1" />
            <circle cx="50" cy="50" r="30" stroke="white" strokeWidth="2" strokeDasharray="4 4" />
          </svg>
        </div>

        <div className="flex flex-col md:flex-row justify-between items-center gap-6 relative z-10">
          <div className="flex items-center gap-4.5">
            <VSCLogo size={80} className="shrink-0" />
            
            <div className="text-center md:text-left">
              <span className="text-[11px] font-extrabold tracking-widest text-[#f59e0b] uppercase bg-amber-500/10 border border-amber-500/20 px-3 py-1 rounded-full">
                {language === "en" ? "PROFESSIONAL NATIONAL TOURNAMENT" : "GIẢI ĐẤU QUỐC GIA CHUYÊN NGHIỆP"}
              </span>
              <h1 className="text-2xl sm:text-3.5xl font-black font-sans leading-none text-white tracking-tight mt-2 uppercase">
                Vietnam Slingshot Championship
              </h1>
              <div className="mt-2.5 bg-white/5 border border-white/10 rounded-2xl p-3 max-w-xl shadow-sm">
                <span className="text-[10px] text-amber-400 font-extrabold tracking-widest block uppercase font-mono mb-0.5">{language === "en" ? "ACTIVE TOURNAMENT:" : "GIẢI ĐẤU ĐANG DIỄN RA:"}</span>
                <span className="text-sm sm:text-base font-black text-white block leading-tight">{matchName}</span>
              </div>
              <p className="text-gray-300 text-xs sm:text-sm font-medium mt-2 max-w-xl">
                {language === "en" 
                  ? "Leaderboard honoring the best slingshot masters and clubs in the tournament. Real-time updates and automated rankings."
                  : "Bảng vàng Vinh Danh Tổng Hợp các danh thủ và câu lạc bộ bắn ná xuất sắc nhất giải đấu. Cập nhật thành tích thời gian thực và xếp hạng tự động."}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 bg-white/5 border border-white/10 p-3 rounded-2xl backdrop-blur-md">
            <SlingshotIcon size={64} className="shrink-0" />
            <div className="text-left shrink-0">
              <span className="text-[9px] uppercase font-mono font-bold text-gray-400 block tracking-wider">{language === "en" ? "Standard System" : "Hệ Thống Tiêu Chuẩn"}</span>
              <span className="text-sm font-black text-amber-300 block">{language === "en" ? "VIETNAM SLINGSHOT" : "NÁ CAO SU VIỆT NAM"}</span>
              <span className="text-xs text-white/80 block mt-0.5">&bull; {distances.length} {language === "en" ? "specialized shooting distances" : "cự ly bắn chuyên dụng"}</span>
            </div>
          </div>
        </div>
      </div>

      {/* 💬 TOURNAMENT LIVE CHAT ROOM (BTC ANNOUNCEMENTS & ATHLETE LIVE CHAT) */}
      <ChatWidget
        roomId={
          activeHistoryId 
            ? `tournament_${activeHistoryId}` 
            : currentTournamentDoc?.id 
            ? `tournament_${currentTournamentDoc.id}` 
            : `tournament_${(matchName || "vsc_championship").toLowerCase().replace(/[^a-z0-9]/g, "_")}`
        }
        roomType="tournament_live"
        currentUser={currentUser}
        language={language}
        onOpenAuthModal={onOpenAuthModal}
        isBtcOrAdmin={
          userRole === "admin" ||
          (currentUser?.email && (
            currentTournamentDoc?.creatorEmail?.toLowerCase() === currentUser?.email?.toLowerCase() ||
            ["vscvietnamslingshot@gmail.com", "nahnatofficial@gmail.com"].includes(currentUser?.email?.toLowerCase())
          ))
        }
        systemClubs={clubs || systemClubs}
        systemAthletes={systemAthletes}
        defaultExpanded={true}
        className="mb-2 shadow-sm"
      />

      {/* Overview Stats highlight bars */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Item 1 */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 flex items-center gap-3.5 shadow-sm">
          <div className="bg-amber-100 dark:bg-amber-950/40 p-2.5 rounded-xl">
            <Trophy className="w-5 h-5 text-amber-500" />
          </div>
          <div>
            <span className="text-[10px] uppercase font-bold text-gray-400 block font-sans">{language === "en" ? "Score Record" : "Kỷ Lục Điểm"}</span>
            <span className="text-sm sm:text-base font-black text-slate-800 dark:text-slate-100 block">
              {dashboardHighlights.highestScorer ? `${dashboardHighlights.highestScorer.totalScore}${language === "en" ? "pts" : "đ"}` : `0${language === "en" ? "pts" : "đ"}`}
            </span>
            <span className="text-[10px] text-slate-500 truncate block max-w-[120px]">
              {dashboardHighlights.highestScorer ? dashboardHighlights.highestScorer.name : (language === "en" ? "Not set" : "Chưa lập")}
            </span>
          </div>
        </div>

        {/* Item 2 */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 flex items-center gap-3.5 shadow-sm">
          <div className="bg-indigo-100 dark:bg-indigo-950/40 p-2.5 rounded-xl">
            <Shield className="w-5 h-5 text-indigo-500" />
          </div>
          <div>
            <span className="text-[10px] uppercase font-bold text-gray-400 block font-sans">{language === "en" ? "Club Base" : "Cơ Sở CLB"}</span>
            <span className="text-sm sm:text-base font-black text-slate-800 dark:text-slate-100 block">
              {registeredClubsCount} {language === "en" ? "Clubs" : "CLB"}
            </span>
            <span className="text-[10px] text-slate-500 block">{language === "en" ? "Participating" : "Tham gia giải đấu"}</span>
          </div>
        </div>

        {/* Item 3 */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 flex items-center gap-3.5 shadow-sm">
          <div className="bg-emerald-100 dark:bg-emerald-950/40 p-2.5 rounded-xl">
            <Target className="w-5 h-5 text-emerald-500" />
          </div>
          <div>
            <span className="text-[10px] uppercase font-bold text-gray-400 block font-sans">{language === "en" ? "Accuracy" : "Độ Chính Xác"}</span>
            <span className="text-sm sm:text-base font-black text-slate-800 dark:text-slate-100 block">
              {dashboardHighlights.avgAccuracy.toFixed(1)}% Acc
            </span>
            <span className="text-[10px] text-slate-500 block">{language === "en" ? "Entire tournament" : "Toàn giải thi đấu"}</span>
          </div>
        </div>

        {/* Item 4 */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 flex items-center gap-3.5 shadow-sm">
          <div className="bg-rose-100 dark:bg-rose-955/30 p-2.5 rounded-xl">
            <Users className="w-5 h-5 text-rose-500" />
          </div>
          <div>
            <span className="text-[10px] uppercase font-bold text-gray-400 block font-sans">{language === "en" ? "Athlete Count" : "Sĩ Số Đấu Thủ"}</span>
            <span className="text-sm sm:text-base font-black text-slate-800 dark:text-slate-100 block">
              {masterAthletes && masterAthletes.length > 0 ? masterAthletes.length : athletes.length} {language === "en" ? "Athletes" : "VĐV"}
            </span>
            <span className="text-[10px] text-slate-500 block">{language === "en" ? "Registered to compete" : "Đã đăng ký thi đấu"}</span>
          </div>
        </div>
      </div>

      {/* Tab Selector Area */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-slate-100/50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-2 rounded-2xl">
        <span className="text-xs font-black text-slate-700 dark:text-slate-350 uppercase tracking-wider px-3 flex items-center gap-2">
          <Zap className="w-4 h-4 text-amber-500 fill-amber-100" />
          {language === "en" ? "Honor Leaderboard Zone:" : "Khu Vực Bảng Vàng Danh Dự:"}
        </span>
        <div className="flex items-center gap-2 w-full sm:w-auto">
          {onOpenExportModal && (
            <button
              type="button"
              onClick={onOpenExportModal}
              className="px-3 py-2.5 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white rounded-xl transition-all shadow-md active:scale-95 cursor-pointer flex items-center justify-center"
              id="btn-export-share-dashboard"
              title={language === "en" ? "Share Image" : "Chia sẻ ảnh"}
            >
              <Share2 className="w-4 h-4" />
            </button>
          )}
          {onOpenLiveBoard && (
            <button
              type="button"
              onClick={onOpenLiveBoard}
              className="flex-1 sm:flex-none px-4 py-2.5 bg-gradient-to-r from-emerald-600 to-teal-700 hover:from-emerald-755 hover:to-teal-805 text-white text-xs sm:text-sm font-black uppercase rounded-xl transition-all shadow-md active:scale-95 cursor-pointer flex items-center justify-center gap-2 tracking-wider"
              id="btn-liveboard-dashboard"
            >
              <Tv className="w-4 h-4" />
              LIVE BOARD
            </button>
          )}
          <button
            type="button"
            onClick={() => setDashboardTab("survival")}
            className={`flex-1 sm:flex-none px-4 py-2.5 rounded-xl text-xs sm:text-sm font-black transition-all cursor-pointer flex items-center justify-center gap-2 border shadow-xs ${
              dashboardTab === "survival"
                ? "bg-gradient-to-r from-blue-600 to-indigo-700 text-white border-indigo-700 shadow-md transform scale-102"
                : "bg-white dark:bg-slate-950 text-slate-600 dark:text-slate-400 border-slate-200 dark:border-slate-850 hover:bg-slate-50"
            }`}
          >
            <Shield className="w-4 h-4" />
            {language === "en" ? "Survival" : "BXH Hiện Tại"}
          </button>
          <button
            type="button"
            onClick={() => setDashboardTab("allRound")}
            className={`flex-1 sm:flex-none px-4 py-2.5 rounded-xl text-xs sm:text-sm font-black transition-all cursor-pointer flex items-center justify-center gap-2 border shadow-xs ${
              dashboardTab === "allRound"
                ? "bg-gradient-to-r from-amber-500 to-amber-655 text-white border-amber-600 shadow-md transform scale-102"
                : "bg-white dark:bg-slate-950 text-slate-600 dark:text-slate-400 border-slate-200 dark:border-slate-850 hover:bg-slate-50"
            }`}
          >
            <Trophy className="w-4 h-4" />
            {language === "en" ? "All-Round (Cumulative)" : "Toàn Giải"}
          </button>
        </div>
      </div>

      {/* Podiums Side-by-side Grid */}
      <MdPodiumsGrid currentTop3Athletes={currentTop3Athletes} currentTop3Teams={currentTop3Teams} dashboardTab={dashboardTab} getEffectiveAvatar={getEffectiveAvatar} getTeamAvatar={getTeamAvatar} language={language} tournamentType={tournamentType} />

      {/* Roster Container: DANH SÁCH TOP X */}
      <MdTopListCard activeDistances={activeDistances} currentPage={currentPage} dashboardTab={dashboardTab} getEffectiveAvatar={getEffectiveAvatar} language={language} pagedAthletes={pagedAthletes} setCurrentPage={setCurrentPage} setTopXCount={setTopXCount} topXCount={topXCount} totalPages={totalPages} />

      </div>
    );
  };
