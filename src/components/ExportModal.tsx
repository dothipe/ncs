import React, { useState, useMemo, useRef } from "react";
import { toPng, toJpeg } from "html-to-image";
import { 
  X, 
  Download, 
  Share2, 
  Sparkles, 
  Image as ImageIcon, 
  Check, 
  Loader2, 
  FolderLock, 
  Smartphone, 
  Laptop,
  CheckCircle2,
  Info,
  Trophy,
  Shield,
  Target,
  Users,
  Medal,
  Award,
  Star
} from "lucide-react";
import { Athlete, DistanceConfig } from "../types";
import { VSCLogo } from "./VSCLogo";
import { getHitCount, calculateRounds, calculateTeamRounds, calculateTeamTotals, computeAthleteSurvival } from "../utils/qualification";
import { ExOptionsPanel, ExDashboardPages, ExScoringIndividualPages, ExScoringTeamPages } from "./ExportModalParts";

interface ExportModalProps {
  isOpen: boolean;
  onClose: () => void;
  matchName: string;
  athletes: Athlete[]; // This contains the currently active athletes participating
  distances: DistanceConfig[];
  shotsCount: number;
  directMaxShots?: number;
  teamDirectMaxShots?: number;
  competitionMode?: "individual" | "team";
  directMaxPoints?: number;
  teamDirectMaxPoints?: number;
  activeTab?: string;
  indAthletes?: Athlete[];
  indDistances?: DistanceConfig[];
  indShotsCount?: number;
  teamAthletes?: Athlete[];
  teamDistances?: DistanceConfig[];
  teamShotsCount?: number;
}

export const ExportModal: React.FC<ExportModalProps> = ({
  isOpen,
  onClose,
  matchName,
  athletes,
  distances,
  shotsCount,
  directMaxShots,
  teamDirectMaxShots,
  competitionMode,
  directMaxPoints,
  teamDirectMaxPoints,
  activeTab,
  indAthletes,
  indDistances,
  indShotsCount,
  teamAthletes,
  teamDistances,
  teamShotsCount,
}) => {
  const isDirectMode = shotsCount === 1;
  const effectiveShotsCount = isDirectMode
    ? (competitionMode === "team" ? (teamDirectMaxShots || 10) : (directMaxShots || 10))
    : shotsCount;
  const effectiveDirectMaxPoints = competitionMode === "team" ? teamDirectMaxPoints : directMaxPoints;
  // Config States
  const [selectedTabs, setSelectedTabs] = useState({
    dashboard: true,
    scoringIndividual: true,
    leaderboardIndividual: true,
    scoringTeam: true,
    leaderboardTeam: true,
    teams: true,
  });

  // Auto-select corresponding toggle on open
  React.useEffect(() => {
    if (isOpen) {
      if (activeTab === "dashboard") {
        setSelectedTabs({ dashboard: true, scoringIndividual: false, leaderboardIndividual: false, scoringTeam: false, leaderboardTeam: false, teams: false });
      } else if (activeTab === "scoring" || activeTab === "input_scores") {
        if (competitionMode === "team") {
          setSelectedTabs({ dashboard: false, scoringIndividual: false, leaderboardIndividual: false, scoringTeam: true, leaderboardTeam: false, teams: false });
        } else {
          setSelectedTabs({ dashboard: false, scoringIndividual: true, leaderboardIndividual: false, scoringTeam: false, leaderboardTeam: false, teams: false });
        }
      } else if (activeTab === "leaderboard") {
        if (competitionMode === "team") {
          setSelectedTabs({ dashboard: false, scoringIndividual: false, leaderboardIndividual: false, scoringTeam: false, leaderboardTeam: true, teams: false });
        } else {
          setSelectedTabs({ dashboard: false, scoringIndividual: false, leaderboardIndividual: true, scoringTeam: false, leaderboardTeam: false, teams: false });
        }
      } else if (activeTab === "teams") {
        setSelectedTabs({ dashboard: false, scoringIndividual: false, leaderboardIndividual: false, scoringTeam: false, leaderboardTeam: false, teams: true });
      } else {
        setSelectedTabs({ dashboard: true, scoringIndividual: true, leaderboardIndividual: true, scoringTeam: true, leaderboardTeam: true, teams: true });
      }
    }
  }, [isOpen, activeTab, competitionMode]);

  const [imageFormat, setImageFormat] = useState<"png" | "jpg">("png");
  const [aspectRatio, setAspectRatio] = useState<"9:16" | "16:9">("9:16");
  const [isExporting, setIsExporting] = useState(false);
  const [exportProgress, setExportProgress] = useState(0);
  const [progressText, setProgressText] = useState("");
  const [exportSuccess, setExportSuccess] = useState(false);

  // Reference for the capture section
  const exportContainerRef = useRef<HTMLDivElement>(null);

  // Helper to read hit count cleanly
  const getLeaderboardHitCount = (hits: any[]) => {
    if (isDirectMode && hits[0] !== null && hits[0] !== undefined) {
      const parsed = Number(hits[0]);
      return isNaN(parsed) ? 0 : parsed;
    }
    return hits ? hits.filter(Boolean).length : 0;
  };

  const isPointModeActive = isDirectMode && effectiveDirectMaxPoints !== undefined && effectiveDirectMaxPoints > 0;

  // 1. CÁ NHÂN (INDIVIDUAL) ENVIRONMENT CALCULATIONS
  const actualIndAthletes = indAthletes || athletes;
  const actualIndDistances = indDistances || distances;
  const actualIndShotsCount = indShotsCount !== undefined ? indShotsCount : shotsCount;
  const indIsDirectMode = actualIndShotsCount === 1;

  const getLeaderboardHitCountIndividual = (hits: any[]) => {
    if (indIsDirectMode && hits[0] !== null && hits[0] !== undefined) {
      const parsed = Number(hits[0]);
      return isNaN(parsed) ? 0 : parsed;
    }
    return hits ? hits.filter(Boolean).length : 0;
  };

  const effectiveShotsCountIndividual = indIsDirectMode ? (directMaxShots || 10) : actualIndShotsCount;
  const effectiveDirectMaxPointsIndividual = directMaxPoints;
  const isPointModeActiveIndividual = indIsDirectMode && effectiveDirectMaxPointsIndividual !== undefined && effectiveDirectMaxPointsIndividual > 0;
  
  const activeAthletesIndividual = actualIndAthletes;

  const roundResultsIndividual = useMemo(() => {
    return calculateRounds(activeAthletesIndividual, actualIndDistances, effectiveShotsCountIndividual, effectiveDirectMaxPointsIndividual);
  }, [activeAthletesIndividual, actualIndDistances, effectiveShotsCountIndividual, effectiveDirectMaxPointsIndividual]);

  const athletesWithSurvivalIndividual = useMemo(() => {
    return activeAthletesIndividual.map((athlete) => computeAthleteSurvival(athlete, actualIndDistances, { competitionMode: "individual", roundResults: roundResultsIndividual, teamRoundResults: [], isDirectMode: indIsDirectMode, isPointModeActive: isPointModeActiveIndividual, effectiveDirectMaxPoints: effectiveDirectMaxPointsIndividual, effectiveShotsCount: effectiveShotsCountIndividual }));
  }, [activeAthletesIndividual, actualIndDistances, roundResultsIndividual, indIsDirectMode, isPointModeActiveIndividual, effectiveDirectMaxPointsIndividual, effectiveShotsCountIndividual]);

  const leaderboardDataIndividual = useMemo(() => {
    const sorted = [...athletesWithSurvivalIndividual].sort((a, b) => {
      const isABỏThi = a.athlete.status === "Bỏ thi";
      const isBBỏThi = b.athlete.status === "Bỏ thi";
      if (isABỏThi && !isBBỏThi) return 1;
      if (!isABỏThi && isBBỏThi) return -1;

      if (b.survivalVal !== a.survivalVal) {
        return b.survivalVal - a.survivalVal;
      }
      if (b.survivalScore !== a.survivalScore) {
        return b.survivalScore - a.survivalScore;
      }
      if (b.survivalSoloHits !== a.survivalSoloHits) {
        return b.survivalSoloHits - a.survivalSoloHits;
      }
      if (b.survivalAccuracy !== a.survivalAccuracy) {
        return b.survivalAccuracy - a.survivalAccuracy;
      }
      return a.athlete.name.localeCompare(b.athlete.name, "vi");
    });

    return sorted.map((item, idx) => {
      let betterCount = 0;
      const athlete = item.athlete;

      for (let j = 0; j < idx; j++) {
        const other = sorted[j];
        if (other.athlete.status === "Bỏ thi") continue;

        if (other.survivalVal !== item.survivalVal) {
          if (other.survivalVal > item.survivalVal) betterCount++;
        } else if (other.survivalScore !== item.survivalScore) {
          if (other.survivalScore > item.survivalScore) betterCount++;
        } else if (other.survivalSoloHits !== item.survivalSoloHits) {
          if (other.survivalSoloHits > item.survivalSoloHits) betterCount++;
        } else if (other.survivalAccuracy !== item.survivalAccuracy) {
          if (other.survivalAccuracy > item.survivalAccuracy) betterCount++;
        }
      }

      return {
        ...athlete,
        totalScore: item.survivalScore,
        totalHits: item.survivalHits,
        accuracy: item.survivalAccuracy,
        survivalVal: item.survivalVal,
        baseRank: betterCount + 1,
        eliminatedInRoundIdx: item.eliminatedInRoundIdx,
      };
    });
  }, [athletesWithSurvivalIndividual]);


  // 2. ĐỒNG ĐỘI (TEAM) ENVIRONMENT CALCULATIONS
  const actualTeamAthletes = teamAthletes || athletes;
  const actualTeamDistances = teamDistances || distances;
  const actualTeamShotsCount = teamShotsCount !== undefined ? teamShotsCount : shotsCount;
  const teamIsDirectMode = actualTeamShotsCount === 1;

  const getLeaderboardHitCountTeam = (hits: any[]) => {
    if (teamIsDirectMode && hits[0] !== null && hits[0] !== undefined) {
      const parsed = Number(hits[0]);
      return isNaN(parsed) ? 0 : parsed;
    }
    return hits ? hits.filter(Boolean).length : 0;
  };

  const effectiveShotsCountTeam = teamIsDirectMode ? (teamDirectMaxShots || 10) : actualTeamShotsCount;
  const effectiveDirectMaxPointsTeam = teamDirectMaxPoints;
  const isPointModeActiveTeam = teamIsDirectMode && effectiveDirectMaxPointsTeam !== undefined && effectiveDirectMaxPointsTeam > 0;
  
  const activeAthletesTeam = useMemo(() => {
    return actualTeamAthletes.filter((a) => a.isPrimaryTeam);
  }, [actualTeamAthletes]);

  const roundResultsTeam = useMemo(() => {
    return calculateRounds(activeAthletesTeam, actualTeamDistances, effectiveShotsCountTeam, effectiveDirectMaxPointsTeam);
  }, [activeAthletesTeam, actualTeamDistances, effectiveShotsCountTeam, effectiveDirectMaxPointsTeam]);

  const teamRoundResultsTeam = useMemo(() => {
    return calculateTeamRounds(activeAthletesTeam, actualTeamDistances, { isDirectMode: teamIsDirectMode, teamDirectMaxPoints, effectiveShotsCount: effectiveShotsCountTeam });
  }, [activeAthletesTeam, actualTeamDistances, effectiveShotsCountTeam, teamIsDirectMode, teamDirectMaxPoints]);

  const activeTeamScoresTeam = useMemo(() => {
    return calculateTeamTotals(activeAthletesTeam, actualTeamDistances, teamRoundResultsTeam, { isDirectMode: teamIsDirectMode, hasAnyPrimary: true });
  }, [activeAthletesTeam, actualTeamDistances, teamRoundResultsTeam, teamIsDirectMode, teamDirectMaxPoints, effectiveShotsCountTeam]);

  const teamRanksTeam = useMemo(() => {
    const teamStats: Record<string, { survivalVal: number; score: number }> = {};
    activeAthletesTeam.forEach((ath) => {
      const rawTeam = ath.team.trim();
      const teamName = rawTeam === "" ? "VĐV Tự Do (Không Đội)" : rawTeam;
      if (!teamStats[teamName]) {
        let eliminatedInRoundIdx: number | null = null;
        for (let i = 0; i < teamRoundResultsTeam.length; i++) {
          if (teamRoundResultsTeam[i].eliminatedTeams.includes(teamName)) {
            eliminatedInRoundIdx = i;
            break;
          }
        }
        const sVal = eliminatedInRoundIdx === null ? actualTeamDistances.length : eliminatedInRoundIdx;
        teamStats[teamName] = {
          survivalVal: sVal,
          score: activeTeamScoresTeam[teamName] || 0,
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
  }, [activeAthletesTeam, actualTeamDistances, teamRoundResultsTeam, activeTeamScoresTeam]);

  const athletesWithSurvivalTeam = useMemo(() => {
    return activeAthletesTeam.map((athlete) => computeAthleteSurvival(athlete, actualTeamDistances, { competitionMode: "team", roundResults: roundResultsTeam, teamRoundResults: teamRoundResultsTeam, isDirectMode: teamIsDirectMode, isPointModeActive: isPointModeActiveTeam, effectiveDirectMaxPoints: effectiveDirectMaxPointsTeam, effectiveShotsCount: effectiveShotsCountTeam }));
  }, [activeAthletesTeam, actualTeamDistances, roundResultsTeam, teamRoundResultsTeam, teamIsDirectMode, isPointModeActiveTeam, effectiveDirectMaxPointsTeam, effectiveShotsCountTeam]);

  const leaderboardDataTeam = useMemo(() => {
    const sorted = [...athletesWithSurvivalTeam].sort((a, b) => {
      const isABỏThi = a.athlete.status === "Bỏ thi";
      const isBBỏThi = b.athlete.status === "Bỏ thi";
      if (isABỏThi && !isBBỏThi) return 1;
      if (!isABỏThi && isBBỏThi) return -1;

      const teamNameA = a.athlete.team.trim() === "" ? "VĐV Tự Do (Không Đội)" : a.athlete.team.trim();
      const teamNameB = b.athlete.team.trim() === "" ? "VĐV Tự Do (Không Đội)" : b.athlete.team.trim();
      const scoreA = activeTeamScoresTeam[teamNameA] || 0;
      const scoreB = activeTeamScoresTeam[teamNameB] || 0;

      // 1. Compare team survival / active status
      if (b.survivalVal !== a.survivalVal) {
        return b.survivalVal - a.survivalVal;
      }

      // 2. Compare team scores
      if (scoreB !== scoreA) {
        return scoreB - scoreA;
      }

      // Alphabetical team name grouping
      const teamNameComp = teamNameA.localeCompare(teamNameB, "vi");
      if (teamNameComp !== 0) {
        return teamNameComp;
      }

      // Tie-breaker within same team
      const totalScoreA = a.survivalScore;
      const totalScoreB = b.survivalScore;
      if (totalScoreB !== totalScoreA) {
        return totalScoreB - totalScoreA;
      }
      return b.survivalAccuracy - a.survivalAccuracy;
    });

    return sorted.map((item, idx) => {
      let betterCount = 0;
      const athlete = item.athlete;

      for (let j = 0; j < idx; j++) {
        const other = sorted[j];
        if (other.athlete.status === "Bỏ thi") continue;

        const teamNameSelf = athlete.team.trim() === "" ? "VĐV Tự Do (Không Đội)" : athlete.team.trim();
        const teamNameOther = other.athlete.team.trim() === "" ? "VĐV Tự Do (Không Đội)" : other.athlete.team.trim();
        const scoreSelf = activeTeamScoresTeam[teamNameSelf] || 0;
        const scoreOther = activeTeamScoresTeam[teamNameOther] || 0;

        if (other.survivalVal !== item.survivalVal) {
          if (other.survivalVal > item.survivalVal) betterCount++;
        } else if (scoreOther !== scoreSelf) {
          if (scoreOther > scoreSelf) betterCount++;
        } else if (teamNameOther !== teamNameSelf) {
          if (teamNameOther.localeCompare(teamNameSelf, "vi") < 0) {
            betterCount++;
          }
        } else {
          if (other.survivalScore > item.survivalScore) {
            betterCount++;
          } else if (other.survivalScore === item.survivalScore) {
            if (other.survivalAccuracy > item.survivalAccuracy) {
              betterCount++;
            }
          }
        }
      }

      return {
        ...athlete,
        totalScore: item.survivalScore,
        totalHits: item.survivalHits,
        accuracy: item.survivalAccuracy,
        survivalVal: item.survivalVal,
        baseRank: betterCount + 1,
        eliminatedInRoundIdx: item.eliminatedInRoundIdx,
      };
    });
  }, [athletesWithSurvivalTeam, activeTeamScoresTeam]);

  // Construct team standings (Trụ lại Cuối Cùng) for Team Environment
  const teamsDataTeam = useMemo(() => {
    const teamNames = Array.from(new Set(activeAthletesTeam.map((a) => {
      const raw = a.team.trim();
      return raw === "" ? "VĐV Tự Do (Không Đội)" : raw;
    }))) as string[];

    const teamsArray = teamNames.map((teamName) => {
      const members = activeAthletesTeam.filter((a) => {
        const raw = a.team.trim();
        const t = raw === "" ? "VĐV Tự Do (Không Đội)" : raw;
        return t === teamName && a.status !== "Bỏ thi";
      });

      const totalScore = activeTeamScoresTeam[teamName] || 0;

      let totalHits = 0;
      let totalShots = 0;

      members.forEach((athlete) => {
        actualTeamDistances.forEach((dist, rIdx) => {
          const isQualified = rIdx === 0 || (teamRoundResultsTeam[rIdx]?.qualifiedTeams.includes(teamName));
          if (isQualified) {
            const hits = athlete.scores[dist.id] || [];
            totalHits += getLeaderboardHitCountTeam(hits);
            totalShots += effectiveShotsCountTeam;
          }
        });
      });

      let survivalVal = actualTeamDistances.length;
      for (let i = 0; i < teamRoundResultsTeam.length; i++) {
        if (teamRoundResultsTeam[i].eliminatedTeams.includes(teamName)) {
          survivalVal = i;
          break;
        }
      }

      const sortedMembers = members.map(m => {
        const matchingSurvival = athletesWithSurvivalTeam.find(aws => aws.athlete.id === m.id);
        return {
          id: m.id,
          name: m.name,
          totalScore: matchingSurvival ? matchingSurvival.survivalScore : 0,
          totalHits: matchingSurvival ? matchingSurvival.survivalHits : 0,
          totalShots: teamIsDirectMode ? (effectiveDirectMaxPointsTeam || effectiveShotsCountTeam) : actualTeamDistances.length * effectiveShotsCountTeam,
          accuracy: matchingSurvival ? matchingSurvival.survivalAccuracy : 0,
        };
      }).sort((a, b) => b.totalScore - a.totalScore);

      return {
        teamName,
        totalScore,
        totalHits,
        totalShots,
        averageAccuracy: sortedMembers.length > 0 ? (sortedMembers.reduce((sum, m) => sum + m.accuracy, 0) / sortedMembers.length) : 0,
        memberCount: members.length,
        members: sortedMembers,
        survivalVal,
      };
    });

    return teamsArray.sort((a, b) => {
      const rankA = teamRanksTeam[a.teamName] || 999;
      const rankB = teamRanksTeam[b.teamName] || 999;
      return rankA - rankB;
    });
  }, [activeAthletesTeam, actualTeamDistances, effectiveShotsCountTeam, activeTeamScoresTeam, teamRanksTeam, athletesWithSurvivalTeam, teamRoundResultsTeam, teamIsDirectMode, effectiveDirectMaxPointsTeam]);


  // 3. UNIFIED ENVIRONMENT RETRIEVERS (BACKWARD COMPATIBLE FALLBACKS FOR GENERAL POSTER)
  const leaderboardData = useMemo(() => {
    return competitionMode === "team" ? leaderboardDataTeam : leaderboardDataIndividual;
  }, [competitionMode, leaderboardDataTeam, leaderboardDataIndividual]);

  const dashboardHighlights = useMemo(() => {
    if (!athletes || athletes.length === 0) {
      return { avgAccuracy: 0, bestScoreValue: 0, bestScoreName: "Chưa có" };
    }
    const totalAccuracy = leaderboardDataIndividual.reduce((sum, a) => sum + (a.accuracy || 0), 0);
    const avgAccuracy = leaderboardDataIndividual.length > 0 ? totalAccuracy / leaderboardDataIndividual.length : 0;
    
    const sortedByScore = [...leaderboardDataIndividual].sort((a, b) => (b.totalScore || 0) - (a.totalScore || 0));
    const bestAthlete = sortedByScore[0] || null;
    
    return {
      avgAccuracy,
      bestScoreValue: bestAthlete ? (bestAthlete.totalScore || 0) : 0,
      bestScoreName: bestAthlete ? bestAthlete.name : "Chưa có",
    };
  }, [leaderboardDataIndividual, athletes]);

  const teamsData = useMemo(() => {
    if (competitionMode === "team") {
      return teamsDataTeam;
    }
    const groups: Record<string, { id: string; name: string; totalScore: number; totalHits: number; totalShots: number; accuracy: number }[]> = {};
    athletes.forEach((athlete) => {
      const rawTeam = athlete.team?.trim();
      const teamName = !rawTeam ? "VĐV Tự Do" : rawTeam;

      let totalScore = 0;
      let totalHits = 0;

      distances.forEach((dist) => {
        const hits = athlete.scores[dist.id] || [];
        const hitCount = getHitCount(hits);
        totalScore += hitCount * dist.multiplier;
        totalHits += hitCount;
      });

      const totalShots = distances.length * effectiveShotsCountIndividual;
      let accuracy = 0;
      if (isDirectMode && effectiveDirectMaxPointsIndividual !== undefined && effectiveDirectMaxPointsIndividual > 0) {
        const totalPossiblePoints = effectiveDirectMaxPointsIndividual * distances.reduce((sum, d) => sum + d.multiplier, 0);
        accuracy = totalPossiblePoints > 0 ? (totalScore / totalPossiblePoints) * 100 : 0;
      } else {
        accuracy = totalShots > 0 ? (totalHits / totalShots) * 100 : 0;
      }

      if (!groups[teamName]) {
        groups[teamName] = [];
      }
      groups[teamName].push({
        id: athlete.id,
        name: athlete.name,
        totalScore,
        totalHits,
        totalShots,
        accuracy,
      });
    });

    const teamsArray = Object.entries(groups).map(([teamName, members]) => {
      const sortedMembers = [...members].sort((a, b) => b.totalScore - a.totalScore);
      const totalScore = members.reduce((sum, m) => sum + m.totalScore, 0);
      const totalHits = members.reduce((sum, m) => sum + m.totalHits, 0);
      let averageAccuracy = 0;
      if (isDirectMode && effectiveDirectMaxPointsIndividual !== undefined && effectiveDirectMaxPointsIndividual > 0) {
        const totalPossiblePoints = members.length * effectiveDirectMaxPointsIndividual * distances.reduce((sum, d) => sum + d.multiplier, 0);
        averageAccuracy = totalPossiblePoints > 0 ? (totalScore / totalPossiblePoints) * 100 : 0;
      } else {
        const totalShotsSum = members.reduce((sum, m) => sum + m.totalShots, 0);
        averageAccuracy = totalShotsSum > 0 ? (totalHits / totalShotsSum) * 105 : 0;
        averageAccuracy = Math.min(100, totalShotsSum > 0 ? (totalHits / totalShotsSum) * 100 : 0);
      }

      return {
        teamName,
        totalScore,
        totalHits,
        totalShots: isDirectMode ? (effectiveDirectMaxPointsIndividual || effectiveShotsCountIndividual) : (distances.length * effectiveShotsCountIndividual),
        averageAccuracy,
        memberCount: members.length,
        members: sortedMembers,
        survivalVal: distances.length,
      };
    });

    return teamsArray.sort((a, b) => b.totalScore - a.totalScore);
  }, [competitionMode, teamsDataTeam, athletes, distances, effectiveShotsCountIndividual, isDirectMode, effectiveDirectMaxPointsIndividual]);

  const athletesWithSurvival = useMemo(() => {
    return competitionMode === "team" ? athletesWithSurvivalTeam : athletesWithSurvivalIndividual;
  }, [competitionMode, athletesWithSurvivalTeam, athletesWithSurvivalIndividual]);

  const activeAthletes = useMemo(() => {
    return competitionMode === "team" ? activeAthletesTeam : activeAthletesIndividual;
  }, [competitionMode, activeAthletesTeam, activeAthletesIndividual]);


  // 4. CHUNKING & PACK-PAGINATION GENERATORS
  const paginatedLeaderboardIndividualVisible = useMemo(() => {
    const pages: typeof leaderboardDataIndividual[] = [];
    let currentPage: typeof leaderboardDataIndividual = [];
    const maxPageHeight = aspectRatio === "16:9" ? 380 : 930;
    const rowHeight = aspectRatio === "16:9" ? 60 : 72;
    let currentHeightSum = 0;

    leaderboardDataIndividual.forEach((ath) => {
      if (currentPage.length === 0) {
        currentPage.push(ath);
        currentHeightSum = rowHeight;
      } else {
        if (currentHeightSum + rowHeight <= maxPageHeight) {
          currentPage.push(ath);
          currentHeightSum += rowHeight;
        } else {
          pages.push(currentPage);
          currentPage = [ath];
          currentHeightSum = rowHeight;
        }
      }
    });

    if (currentPage.length > 0) {
      pages.push(currentPage);
    }
    return pages;
  }, [leaderboardDataIndividual, aspectRatio]);

  const paginatedLeaderboardTeamVisible = useMemo(() => {
    const pages: typeof leaderboardDataTeam[] = [];
    let currentPage: typeof leaderboardDataTeam = [];
    const maxPageHeight = aspectRatio === "16:9" ? 380 : 930;
    const rowHeight = aspectRatio === "16:9" ? 60 : 72;
    let currentHeightSum = 0;

    leaderboardDataTeam.forEach((ath) => {
      if (currentPage.length === 0) {
        currentPage.push(ath);
        currentHeightSum = rowHeight;
      } else {
        if (currentHeightSum + rowHeight <= maxPageHeight) {
          currentPage.push(ath);
          currentHeightSum += rowHeight;
        } else {
          pages.push(currentPage);
          currentPage = [ath];
          currentHeightSum = rowHeight;
        }
      }
    });

    if (currentPage.length > 0) {
      pages.push(currentPage);
    }
    return pages;
  }, [leaderboardDataTeam, aspectRatio]);

  const paginatedScoringIndividualVisible = useMemo(() => {
    const pages: Athlete[][] = [];
    let currentPage: Athlete[] = [];
    const maxPageHeight = aspectRatio === "16:9" ? 405 : 980;
    let currentHeightSum = 0;
    const colGap = 16;
    const rowGap = 14;

    activeAthletesIndividual.forEach((ath) => {
      const activeDistsCount = actualIndDistances.filter((dist) => {
        const hits = ath.scores?.[dist.id];
        return hits && hits.length > 0 && hits.some(v => v !== null && v !== undefined);
      }).length;
      
      const cardHeight = 98 + (54 * Math.max(1, activeDistsCount));
      
      if (aspectRatio === "16:9") {
        if (currentPage.length === 0) {
          currentPage.push(ath);
          currentHeightSum = cardHeight;
        } else {
          const proposedPage = [...currentPage, ath];
          let colLeftVal = 0;
          let colRightVal = 0;
          proposedPage.forEach((item) => {
            const itemDistsCount = actualIndDistances.filter((dist) => {
              const hits = item.scores?.[dist.id];
              return hits && hits.length > 0 && hits.some(v => v !== null && v !== undefined);
            }).length;
            const itemHeight = 98 + (54 * Math.max(1, itemDistsCount));
            if (colLeftVal <= colRightVal) {
              colLeftVal += itemHeight + (colLeftVal > 0 ? colGap : 0);
            } else {
              colRightVal += itemHeight + (colRightVal > 0 ? colGap : 0);
            }
          });
          
          if (colLeftVal <= maxPageHeight && colRightVal <= maxPageHeight) {
            currentPage.push(ath);
          } else {
            pages.push(currentPage);
            currentPage = [ath];
          }
        }
      } else {
        if (currentPage.length === 0) {
          currentPage.push(ath);
          currentHeightSum = cardHeight;
        } else {
          if (currentHeightSum + rowGap + cardHeight <= maxPageHeight) {
            currentPage.push(ath);
            currentHeightSum += rowGap + cardHeight;
          } else {
            pages.push(currentPage);
            currentPage = [ath];
            currentHeightSum = cardHeight;
          }
        }
      }
    });
    
    if (currentPage.length > 0) {
      pages.push(currentPage);
    }
    return pages;
  }, [activeAthletesIndividual, actualIndDistances, aspectRatio]);

  const paginatedScoringTeamVisible = useMemo(() => {
    const pages: Athlete[][] = [];
    let currentPage: Athlete[] = [];
    const maxPageHeight = aspectRatio === "16:9" ? 405 : 980;
    let currentHeightSum = 0;
    const colGap = 16;
    const rowGap = 14;

    activeAthletesTeam.forEach((ath) => {
      const activeDistsCount = actualTeamDistances.filter((dist) => {
        const hits = ath.scores?.[dist.id];
        return hits && hits.length > 0 && hits.some(v => v !== null && v !== undefined);
      }).length;
      
      const cardHeight = 98 + (54 * Math.max(1, activeDistsCount));
      
      if (aspectRatio === "16:9") {
        if (currentPage.length === 0) {
          currentPage.push(ath);
          currentHeightSum = cardHeight;
        } else {
          const proposedPage = [...currentPage, ath];
          let colLeftVal = 0;
          let colRightVal = 0;
          proposedPage.forEach((item) => {
            const itemDistsCount = actualTeamDistances.filter((dist) => {
              const hits = item.scores?.[dist.id];
              return hits && hits.length > 0 && hits.some(v => v !== null && v !== undefined);
            }).length;
            const itemHeight = 98 + (54 * Math.max(1, itemDistsCount));
            if (colLeftVal <= colRightVal) {
              colLeftVal += itemHeight + (colLeftVal > 0 ? colGap : 0);
            } else {
              colRightVal += itemHeight + (colRightVal > 0 ? colGap : 0);
            }
          });
          
          if (colLeftVal <= maxPageHeight && colRightVal <= maxPageHeight) {
            currentPage.push(ath);
          } else {
            pages.push(currentPage);
            currentPage = [ath];
          }
        }
      } else {
        if (currentPage.length === 0) {
          currentPage.push(ath);
          currentHeightSum = cardHeight;
        } else {
          if (currentHeightSum + rowGap + cardHeight <= maxPageHeight) {
            currentPage.push(ath);
            currentHeightSum += rowGap + cardHeight;
          } else {
            pages.push(currentPage);
            currentPage = [ath];
            currentHeightSum = cardHeight;
          }
        }
      }
    });
    
    if (currentPage.length > 0) {
      pages.push(currentPage);
    }
    return pages;
  }, [activeAthletesTeam, actualTeamDistances, aspectRatio]);

  const paginatedTeamsTeamVisible = useMemo(() => {
    const pages: typeof teamsDataTeam[] = [];
    let currentPage: typeof teamsDataTeam = [];
    const maxPageHeight = aspectRatio === "16:9" ? 410 : 930;
    const cardHeight = aspectRatio === "16:9" ? 135 : 165;
    const rowGap = 14;
    let currentHeightSum = 0;

    teamsDataTeam.forEach((team) => {
      if (currentPage.length === 0) {
        currentPage.push(team);
        currentHeightSum = cardHeight;
      } else {
        if (currentHeightSum + rowGap + cardHeight <= maxPageHeight) {
          currentPage.push(team);
          currentHeightSum += rowGap + cardHeight;
        } else {
          pages.push(currentPage);
          currentPage = [team];
          currentHeightSum = cardHeight;
        }
      }
    });

    if (currentPage.length > 0) {
      pages.push(currentPage);
    }
    return pages;
  }, [teamsDataTeam, aspectRatio]);


  // 5. BACKWARD-COMPATIBILITY POPULATIONS FOR LEGACY REFERENCES
  const paginatedLeaderboard = paginatedLeaderboardIndividualVisible;
  const paginatedScoring = paginatedScoringIndividualVisible;
  const paginatedTeams = paginatedTeamsTeamVisible;

  // Compute qualifications and rounds results
  const roundResults = roundResultsIndividual;
  const teamRoundResults = teamRoundResultsTeam;
  const activeTeamScores = activeTeamScoresTeam;
  const teamRanks = teamRanksTeam;

  // Helper to generate initials avatar fallback / real avatar securely with high quality
  const getAvatar = (name: string, gender?: string, avatarUrl?: string, sizeClass = "w-10 h-10") => {
    if (avatarUrl && avatarUrl.trim() !== "") {
      return (
        <img
          src={avatarUrl}
          alt={name}
          className={`${sizeClass} rounded-full object-cover border-2 border-indigo-500/40 bg-slate-800 shadow-sm shrink-0`}
          referrerPolicy="no-referrer"
        />
      );
    }
    const clean = name?.trim() || "";
    const initials = clean ? clean.split(" ").slice(-1)[0][0]?.toUpperCase() : "V";
    const bg = gender === "Nữ" 
      ? "bg-gradient-to-br from-pink-500 to-rose-600 shadow-sm shadow-rose-250" 
      : "bg-gradient-to-br from-indigo-500 to-blue-600 shadow-sm shadow-blue-250";
    return (
      <div className={`${sizeClass} rounded-full flex items-center justify-center text-white font-extrabold text-[12px] shrink-0 ${bg}`}>
        {initials}
      </div>
    );
  };

  // 5. Image export execution
  const handleExport = async () => {
    if (!exportContainerRef.current) return;
    setIsExporting(true);
    setExportProgress(5);
    setProgressText("Đang khởi tạo bối cảnh đồ họa...");
    setExportSuccess(false);

    try {
      // Find all exportable page elements inside container
      const pageElements = Array.from(
        exportContainerRef.current.querySelectorAll("[data-export-page]")
      ) as HTMLDivElement[];

      if (pageElements.length === 0) {
        throw new Error("Không tìm thấy trang nào để xuất.");
      }

      const totalPages = pageElements.length;
      const images: { name: string; blob: Blob }[] = [];

      // Loop through and capture each page
      for (let i = 0; i < totalPages; i++) {
        const pageEl = pageElements[i];
        const pageId = pageEl.getAttribute("id") || `trang-${i}`;
        const pageStep = Math.round(5 + (i / totalPages) * 80);
        
        setExportProgress(pageStep);
        setProgressText(`Đang xử lý xuất ảnh ${i + 1}/${totalPages}...`);

        // Extra short wait for canvas styles to stabilize
        await new Promise((resolve) => setTimeout(resolve, 300));

        // Capture options for high contrast sharpening
        const captureOptions = {
          pixelRatio: 2, // High DPI for crystal sharpness
          // Ảnh nào không tải được (mất mạng, chặn CORS) thì để trống thay vì làm hỏng cả lượt xuất
          imagePlaceholder: "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=",
          style: {
            transform: "scale(1)",
            transformOrigin: "top left",
          },
        };

        let dataUrl = "";
        if (imageFormat === "png") {
          dataUrl = await toPng(pageEl, captureOptions);
        } else {
          dataUrl = await toJpeg(pageEl, { ...captureOptions, quality: 0.95 });
        }

        // Convert base64 dataURL to Blob
        const response = await fetch(dataUrl);
        const blob = await response.blob();
        images.push({
          name: `${pageId}.${imageFormat}`,
          blob,
        });
      }

      setExportProgress(90);
      setProgressText("Đang tối ưu hóa file tải xuống...");

      // Direct sequential save triggers for all environments (mobile & desktop)
      setProgressText("Đang tải các hình ảnh trực tiếp về thiết bị...");
      for (let idx = 0; idx < images.length; idx++) {
        const file = images[idx];
        const link = document.createElement("a");
        link.href = URL.createObjectURL(file.blob);
        link.download = file.name;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        // Wait briefly between triggers so the browser handles them securely
        await new Promise((resolve) => setTimeout(resolve, 400));
      }

      setExportProgress(100);
      setProgressText("Xuất ảnh và đóng gói thành công!");
      setExportSuccess(true);
      setTimeout(() => {
        setIsExporting(false);
      }, 1500);

    } catch (err: any) {
      console.error(err);
      setProgressText(`Lỗi: ${err?.message || "Không thể khởi tạo ảnh canvas"}`);
      setTimeout(() => {
        setIsExporting(false);
      }, 3000);
    }
  };

  // Pre-calculate count of pages being rendered based on toggle state
  const totalRenderedPages = useMemo(() => {
    let pages = 0;
    if (selectedTabs.dashboard && athletes.length > 0) pages += 1;
    if (selectedTabs.scoringIndividual && athletes.length > 0) pages += paginatedScoringIndividualVisible.length;
    if (selectedTabs.leaderboardIndividual && athletes.length > 0) pages += paginatedLeaderboardIndividualVisible.length;
    if (selectedTabs.scoringTeam && activeAthletesTeam.length > 0) pages += paginatedScoringTeamVisible.length;
    if (selectedTabs.leaderboardTeam && activeAthletesTeam.length > 0) pages += paginatedLeaderboardTeamVisible.length;
    if (selectedTabs.teams && teamsDataTeam.length > 0) pages += paginatedTeamsTeamVisible.length;
    return pages;
  }, [
    selectedTabs,
    athletes,
    activeAthletesTeam,
    teamsDataTeam,
    paginatedScoringIndividualVisible,
    paginatedLeaderboardIndividualVisible,
    paginatedScoringTeamVisible,
    paginatedLeaderboardTeamVisible,
    paginatedTeamsTeamVisible
  ]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-slate-900/60 dark:bg-black/80 backdrop-blur-md flex items-center justify-center p-4 z-50 overflow-y-auto">
      
      {/* Outer Modal Container */}
      <ExOptionsPanel aspectRatio={aspectRatio} athletes={athletes} exportProgress={exportProgress} handleExport={handleExport} imageFormat={imageFormat} isExporting={isExporting} onClose={onClose} paginatedLeaderboardIndividualVisible={paginatedLeaderboardIndividualVisible} paginatedLeaderboardTeamVisible={paginatedLeaderboardTeamVisible} paginatedScoringIndividualVisible={paginatedScoringIndividualVisible} paginatedScoringTeamVisible={paginatedScoringTeamVisible} paginatedTeamsTeamVisible={paginatedTeamsTeamVisible} progressText={progressText} selectedTabs={selectedTabs} setAspectRatio={setAspectRatio} setImageFormat={setImageFormat} setSelectedTabs={setSelectedTabs} totalRenderedPages={totalRenderedPages} />

      {/* ========================================== */}
      {/* HIDDEN OFF-SCREEN GRAPHICS ENGINE STAGE  */}
      {/* ========================================== */}
      <div 
        ref={exportContainerRef}
        style={{ position: "absolute", left: "-9999px", top: "-9999px" }} 
        className="flex flex-col bg-slate-50 p-2 select-none pointer-events-none"
      >
        {/* Render each actual exportable page */}
        
        {/* PAGE type: DASHBOARD */}
        <ExDashboardPages actualTeamDistances={actualTeamDistances} aspectRatio={aspectRatio} athletes={athletes} dashboardHighlights={dashboardHighlights} getAvatar={getAvatar} leaderboardDataIndividual={leaderboardDataIndividual} matchName={matchName} selectedTabs={selectedTabs} teamsDataTeam={teamsDataTeam} />

        {/* PAGE type: LEADERBOARD INDIVIDUAL */}
        {selectedTabs.leaderboardIndividual && athletes.length > 0 && paginatedLeaderboardIndividualVisible.map((chunk, chunkIdx) => {
          const totalPages = paginatedLeaderboardIndividualVisible.length;
          return (
            <div 
              key={`leaderboard-ind-${chunkIdx}`}
              id={`export-leaderboard-individual-${chunkIdx + 1}`}
              data-export-page="leaderboard-individual"
              className={`${aspectRatio === "16:9" ? "w-[1422px] h-[800px]" : "w-[800px] h-[1422px]"} bg-slate-50 text-slate-900 flex flex-col justify-between overflow-hidden relative shadow-2xl shrink-0`}
              style={{ width: aspectRatio === "16:9" ? "1422px" : "800px", height: aspectRatio === "16:9" ? "800px" : "1422px" }}
            >
              <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(99,102,241,0.06),transparent_60%)] z-0" />
              <div className="absolute inset-0 bg-[radial-gradient(circle_at_bottom_left,rgba(59,130,246,0.04),transparent_50%)] z-0" />

              {/* Poster Header */}
              <div className="h-[140px] bg-gradient-to-r from-indigo-900 via-indigo-950 to-indigo-900 border-b border-indigo-200 px-8 flex items-center justify-between shrink-0 relative z-10 shadow-sm text-white">
                <div className="flex items-center gap-4">
                  <div className="bg-white/10 p-1.5 rounded-2xl border border-white/20 shrink-0 shadow-sm">
                    <VSCLogo size={50} />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-[9px] uppercase font-serif font-black tracking-widest bg-amber-400 text-slate-950 px-2 rounded-full leading-none py-0.5">
                        VSC OFFICIAL
                      </span>
                      <span className="text-[9.5px] uppercase font-mono tracking-widest text-indigo-305 font-black leading-none animate-pulse">
                        INDIVIDUAL LEADERBOARD
                      </span>
                    </div>
                    <h1 className="text-sm font-black text-white uppercase tracking-tight leading-tight mt-1 truncate max-w-[420px]">
                      {matchName}
                    </h1>
                  </div>
                </div>
                <div className="text-right">
                  <span className="text-[10px] font-black text-amber-300 uppercase font-mono tracking-widest block">
                    BẢNG CÁ NHÂN (CÁ NHÂN)
                  </span>
                  <span className="text-[10px] text-indigo-200 font-bold block mt-0.5 font-sans">
                    {new Date().toLocaleDateString("vi-VN")} {new Date().toLocaleTimeString("vi-VN", { hour: '2-digit', minute: '2-digit' })}
                  </span>
                </div>
              </div>

              {/* Poster Main Body content inside */}
              <div className="flex-1 p-8 flex flex-col gap-4 relative z-10 justify-start overflow-hidden">
                
                {/* Banner title / subheaders */}
                <div className="text-center bg-indigo-50 border border-indigo-100 p-3 rounded-2xl shrink-0">
                  <h3 className="text-xs font-black uppercase text-indigo-900 tracking-wider">
                    {`Bảng Xếp Hạng Cá Nhân Chung Cuộc - Trang ${chunkIdx + 1}`}
                  </h3>
                </div>

                {/* Main Table */}
                <div className="flex-1 overflow-hidden border border-slate-200 rounded-3xl bg-white shadow-sm flex flex-col justify-start">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead className="bg-slate-50 text-slate-550 font-bold uppercase text-[9px] tracking-wider border-b border-slate-205 shrink-0 select-none">
                      <tr>
                        <th className={`${aspectRatio === "16:9" ? "py-2.5" : "py-4"} px-4 text-center w-14 font-extrabold`}>Hạng</th>
                        <th className={`${aspectRatio === "16:9" ? "py-2.5" : "py-4"} px-3 font-extrabold`}>Họ và Tên VĐV</th>
                        <th className={`${aspectRatio === "16:9" ? "py-2.5" : "py-4"} px-3 font-extrabold`}>Câu Lạc Bộ / Đội</th>
                        <th className={`${aspectRatio === "16:9" ? "py-2.5" : "py-4"} px-3 text-center w-24 font-extrabold`}>Acc %</th>
                        <th className={`${aspectRatio === "16:9" ? "py-2.5" : "py-4"} px-4 text-right w-24 font-extrabold`}>Tổng Điểm</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 font-sans">
                      {chunk.map((ath, idx) => {
                        const globalRank = leaderboardDataIndividual.findIndex(x => x.id === ath.id) + 1;
                        let rankBgClass = "bg-slate-100 text-slate-550 border-slate-200";
                        if (globalRank === 1) rankBgClass = "bg-amber-400 text-slate-950 border-amber-400 font-black shadow-sm";
                        else if (globalRank === 2) rankBgClass = "bg-slate-200 text-slate-805 border-slate-300 font-black shadow-sm";
                        else if (globalRank === 3) rankBgClass = "bg-orange-200 text-orange-950 border-orange-355 font-black shadow-sm";

                        return (
                          <tr key={`exp-chunk-ind-${ath.id || "ath"}-${idx}`} className="hover:bg-slate-50">
                            <td className={`${aspectRatio === "16:9" ? "py-2.5" : "py-4"} px-4 text-center shrink-0`}>
                              <span className={`w-7 h-7 rounded-xl border flex items-center justify-center mx-auto text-xs font-mono font-black ${rankBgClass}`}>
                                {globalRank}
                              </span>
                            </td>

                            <td className={`${aspectRatio === "16:9" ? "py-2.5" : "py-4"} px-3`}>
                              <div className="flex items-center gap-2.5 min-w-0">
                                {getAvatar(ath.name, ath.gender, ath.avatarUrl)}
                                <div className="min-w-0">
                                  <span className="text-xs font-bold text-slate-900 block truncate leading-tight">{ath.name}</span>
                                  <span className="text-[10px] text-slate-450 block tracking-wider font-mono uppercase mt-0.5 font-semibold">ID: {ath.id}</span>
                                </div>
                              </div>
                            </td>

                            <td className={`${aspectRatio === "16:9" ? "py-2.5" : "py-4"} px-3 text-slate-500 font-semibold truncate max-w-[140px]`}>
                              {ath.team || "VĐV Tự Do"}
                            </td>

                            <td className={`${aspectRatio === "16:9" ? "py-2.5" : "py-4"} px-3 text-center text-emerald-600 font-bold font-mono`}>
                              {ath.accuracy.toFixed(1)}% Acc
                            </td>

                            <td className={`${aspectRatio === "16:9" ? "py-2.5" : "py-4"} px-4 text-right`}>
                              <div className="bg-amber-50 border border-amber-200 px-2.5 py-1 rounded-xl inline-block shadow-sm">
                                <span className="text-xs font-black font-mono text-amber-600 leading-none">{ath.totalScore}</span>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>

              </div>

              {/* Poster Footer */}
              <div className="h-[100px] bg-indigo-950 border-t border-indigo-900 px-8 flex items-center justify-between shrink-0 relative z-10 text-indigo-200">
                <span className="text-[11px] text-indigo-200 font-bold max-w-[480px]">
                  Ứng dụng tính điểm Ná Slingshot chính thức • Kênh truyền thông: vsc.vietnamslingshot
                </span>
                <div className="flex items-center gap-2 shrink-0">
                  <span className="text-[10px] uppercase font-mono tracking-widest text-indigo-305 font-black">
                    Trang {chunkIdx + 1} / {totalPages}
                  </span>
                </div>
              </div>
            </div>
          );
        })}

        {/* PAGE type: LEADERBOARD TEAM */}
        {selectedTabs.leaderboardTeam && activeAthletesTeam.length > 0 && paginatedLeaderboardTeamVisible.map((chunk, chunkIdx) => {
          const totalPages = paginatedLeaderboardTeamVisible.length;
          return (
            <div 
              key={`leaderboard-team-${chunkIdx}`}
              id={`export-leaderboard-team-${chunkIdx + 1}`}
              data-export-page="leaderboard-team"
              className={`${aspectRatio === "16:9" ? "w-[1422px] h-[800px]" : "w-[800px] h-[1422px]"} bg-slate-50 text-slate-900 flex flex-col justify-between overflow-hidden relative shadow-2xl shrink-0`}
              style={{ width: aspectRatio === "16:9" ? "1422px" : "800px", height: aspectRatio === "16:9" ? "800px" : "1422px" }}
            >
              <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(99,102,241,0.06),transparent_60%)] z-0" />
              <div className="absolute inset-0 bg-[radial-gradient(circle_at_bottom_left,rgba(59,130,246,0.04),transparent_50%)] z-0" />

              {/* Poster Header */}
              <div className="h-[140px] bg-gradient-to-r from-indigo-900 via-indigo-950 to-indigo-900 border-b border-indigo-200 px-8 flex items-center justify-between shrink-0 relative z-10 shadow-sm text-white">
                <div className="flex items-center gap-4">
                  <div className="bg-white/10 p-1.5 rounded-2xl border border-white/20 shrink-0 shadow-sm">
                    <VSCLogo size={50} />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-[9px] uppercase font-serif font-black tracking-widest bg-amber-400 text-slate-950 px-2 rounded-full leading-none py-0.5">
                        VSC OFFICIAL
                      </span>
                      <span className="text-[9.5px] uppercase font-mono tracking-widest text-indigo-305 font-black leading-none animate-pulse">
                        MEMBER LEADERBOARD
                      </span>
                    </div>
                    <h1 className="text-sm font-black text-white uppercase tracking-tight leading-tight mt-1 truncate max-w-[420px]">
                      {matchName}
                    </h1>
                  </div>
                </div>
                <div className="text-right">
                  <span className="text-[10px] font-black text-amber-300 uppercase font-mono tracking-widest block">
                    BẢNG CÁ NHÂN TEAM (ĐỒNG ĐỘI)
                  </span>
                  <span className="text-[10px] text-indigo-200 font-bold block mt-0.5 font-sans">
                    {new Date().toLocaleDateString("vi-VN")} {new Date().toLocaleTimeString("vi-VN", { hour: '2-digit', minute: '2-digit' })}
                  </span>
                </div>
              </div>

              {/* Poster Main Body content inside */}
              <div className="flex-1 p-8 flex flex-col gap-4 relative z-10 justify-start overflow-hidden">
                
                {/* Banner title / subheaders */}
                <div className="text-center bg-indigo-50 border border-indigo-100 p-3 rounded-2xl shrink-0">
                  <h3 className="text-xs font-black uppercase text-indigo-900 tracking-wider">
                    {`Bảng Xếp Hạng Cá Nhân Team - Trang ${chunkIdx + 1}`}
                  </h3>
                </div>

                {/* Main Table */}
                <div className="flex-1 overflow-hidden border border-slate-200 rounded-3xl bg-white shadow-sm flex flex-col justify-start">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead className="bg-slate-50 text-slate-550 font-bold uppercase text-[9px] tracking-wider border-b border-slate-205 shrink-0 select-none">
                      <tr>
                        <th className={`${aspectRatio === "16:9" ? "py-2.5" : "py-4"} px-4 text-center w-14 font-extrabold`}>Hạng</th>
                        <th className={`${aspectRatio === "16:9" ? "py-2.5" : "py-4"} px-3 font-extrabold`}>Họ và Tên VĐV</th>
                        <th className={`${aspectRatio === "16:9" ? "py-2.5" : "py-4"} px-3 font-extrabold`}>Câu Lạc Bộ / Đội</th>
                        <th className={`${aspectRatio === "16:9" ? "py-2.5" : "py-4"} px-3 text-center w-24 font-extrabold`}>Acc %</th>
                        <th className={`${aspectRatio === "16:9" ? "py-2.5" : "py-4"} px-4 text-right w-24 font-extrabold`}>Tổng Điểm</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 font-sans">
                      {chunk.map((ath, idx) => {
                        const globalRank = leaderboardDataTeam.findIndex(x => x.id === ath.id) + 1;
                        let rankBgClass = "bg-slate-100 text-slate-550 border-slate-200";
                        if (globalRank === 1) rankBgClass = "bg-amber-400 text-slate-950 border-amber-400 font-black shadow-sm";
                        else if (globalRank === 2) rankBgClass = "bg-slate-200 text-slate-805 border-slate-300 font-black shadow-sm";
                        else if (globalRank === 3) rankBgClass = "bg-orange-200 text-orange-950 border-orange-355 font-black shadow-sm";

                        return (
                          <tr key={`exp-chunk-team-${ath.id || "ath"}-${idx}`} className="hover:bg-slate-50">
                            <td className={`${aspectRatio === "16:9" ? "py-2.5" : "py-4"} px-4 text-center shrink-0`}>
                              <span className={`w-7 h-7 rounded-xl border flex items-center justify-center mx-auto text-xs font-mono font-black ${rankBgClass}`}>
                                {globalRank}
                              </span>
                            </td>

                            <td className={`${aspectRatio === "16:9" ? "py-2.5" : "py-4"} px-3`}>
                              <div className="flex items-center gap-2.5 min-w-0">
                                {getAvatar(ath.name, ath.gender, ath.avatarUrl)}
                                <div className="min-w-0">
                                  <span className="text-xs font-bold text-slate-900 block truncate leading-tight">{ath.name}</span>
                                  <span className="text-[10px] text-slate-450 block tracking-wider font-mono uppercase mt-0.5 font-semibold">ID: {ath.id}</span>
                                </div>
                              </div>
                            </td>

                            <td className={`${aspectRatio === "16:9" ? "py-2.5" : "py-4"} px-3 text-slate-500 font-semibold truncate max-w-[140px]`}>
                              {ath.team || "VĐV Tự Do"}
                            </td>

                            <td className={`${aspectRatio === "16:9" ? "py-2.5" : "py-4"} px-3 text-center text-emerald-600 font-bold font-mono`}>
                              {ath.accuracy.toFixed(1)}% Acc
                            </td>

                            <td className={`${aspectRatio === "16:9" ? "py-2.5" : "py-4"} px-4 text-right`}>
                              <div className="bg-amber-50 border border-amber-200 px-2.5 py-1 rounded-xl inline-block shadow-sm">
                                <span className="text-xs font-black font-mono text-amber-600 leading-none">{ath.totalScore}</span>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>

              </div>

              {/* Poster Footer */}
              <div className="h-[100px] bg-indigo-950 border-t border-indigo-900 px-8 flex items-center justify-between shrink-0 relative z-10 text-indigo-200">
                <span className="text-[11px] text-indigo-200 font-bold max-w-[480px]">
                  Ứng dụng tính điểm Ná Slingshot chính thức • Kênh truyền thông: vsc.vietnamslingshot
                </span>
                <div className="flex items-center gap-2 shrink-0">
                  <span className="text-[10px] uppercase font-mono tracking-widest text-indigo-305 font-black">
                    Trang {chunkIdx + 1} / {totalPages}
                  </span>
                </div>
              </div>
            </div>
          );
        })}

        {/* PAGE type: TEAM LEADERBOARD (UPDATED: Responsive structure for 9:16 and 16:9 layouts) */}
        {selectedTabs.teams && teamsDataTeam.length > 0 && paginatedTeamsTeamVisible.map((chunk, chunkIdx) => {
          const totalPages = paginatedTeamsTeamVisible.length;
          return (
            <div 
              key={`teams-${chunkIdx}`}
              id={`export-teams-${chunkIdx + 1}`}
              data-export-page="teams"
              className={`${aspectRatio === "16:9" ? "w-[1422px] h-[800px]" : "w-[800px] h-[1422px]"} bg-slate-50 text-slate-900 flex flex-col justify-between overflow-hidden relative shadow-2xl shrink-0`}
              style={{ width: aspectRatio === "16:9" ? "1422px" : "800px", height: aspectRatio === "16:9" ? "800px" : "1422px" }}
            >
              {/* Bright background decorations */}
              <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(99,102,241,0.06),transparent_60%)] z-0" />
              <div className="absolute inset-0 bg-[radial-gradient(circle_at_bottom_left,rgba(59,130,246,0.04),transparent_50%)] z-0" />

              {/* Poster Header */}
              <div className="h-[140px] bg-gradient-to-r from-indigo-900 via-indigo-950 to-indigo-900 border-b border-indigo-200 px-8 flex items-center justify-between shrink-0 relative z-10 shadow-sm text-white">
                <div className="flex items-center gap-4">
                  <div className="bg-white/10 p-1.5 rounded-2xl border border-white/20 shrink-0 shadow-sm">
                    <VSCLogo size={50} />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-[9px] uppercase font-serif font-black tracking-widest bg-amber-400 text-slate-950 px-2 rounded-full leading-none py-0.5">
                        VSC OFFICIAL
                      </span>
                      <span className="text-[9.5px] uppercase font-mono tracking-widest text-indigo-305 font-black leading-none">
                        CHAMPIONS
                      </span>
                    </div>
                    <h1 className="text-sm font-black text-white uppercase tracking-tight leading-tight mt-1 truncate max-w-[420px]">
                      {matchName}
                    </h1>
                  </div>
                </div>
                <div className="text-right">
                  <span className="text-[10px] font-black text-amber-300 uppercase font-mono tracking-widest block">
                    BẢNG ĐỒNG ĐỘI TEAM
                  </span>
                  <span className="text-[10px] text-indigo-200 font-bold block mt-0.5 font-sans">
                    {new Date().toLocaleDateString("vi-VN")} {new Date().toLocaleTimeString("vi-VN", { hour: '2-digit', minute: '2-digit' })}
                  </span>
                </div>
              </div>

              {/* Poster Main Body content inside */}
              <div className="flex-1 p-8 flex flex-col gap-3.5 relative z-10 justify-start overflow-hidden">
                
                {/* Banner title */}
                <div className="text-center bg-indigo-50 border border-indigo-100 p-3 rounded-2xl shrink-0">
                  <h3 className="text-xs font-black uppercase text-indigo-900 tracking-wider">
                    {`Bảng Điểm Đồng Đội Team - Trang ${chunkIdx + 1}`}
                  </h3>
                </div>

                {/* Team cards listing (Layout fit optimized precisely for height compatibility) */}
                <div className="flex-1 flex flex-col gap-3.5 overflow-hidden py-1 justify-start">
                  {chunk.map((team) => {
                    const globalIdx = teamsDataTeam.findIndex(t => t.teamName === team.teamName) + 1;
                    
                    let medalAccent = "border-slate-200 bg-white";
                    let markerColor = "text-slate-500 bg-slate-100 border-slate-200";
                    if (globalIdx === 1) { medalAccent = "border-amber-450 bg-amber-50/20"; markerColor = "text-slate-950 bg-amber-400 border-amber-400 font-black shadow-sm"; }
                    else if (globalIdx === 2) { medalAccent = "border-slate-350 bg-slate-50/40"; markerColor = "text-slate-900 bg-slate-200 border-slate-300 font-black shadow-sm"; }
                    else if (globalIdx === 3) { medalAccent = "border-orange-300 bg-orange-50/10"; markerColor = "text-orange-950 bg-orange-200 border-orange-300 font-black shadow-sm"; }

                    return (
                      <div 
                        key={team.teamName}
                        className={`border p-3.5 rounded-2xl flex gap-4 relative overflow-hidden shadow-sm transition-all ${aspectRatio === "16:9" ? "h-[135px]" : "h-[165px]"} ${medalAccent}`}
                      >
                        {/* Ring background accent */}
                        <div className="absolute right-0 top-0 w-32 h-32 bg-indigo-500/5 rounded-full blur-2xl -mr-12 -mt-12 animate-pulse" />

                        {/* LEFT PANEL: Team main metrics (40% width) */}
                        <div className="w-[40%] flex flex-col justify-between border-r border-slate-200 pr-4 shrink-0">
                          <div className="flex items-center gap-2.5 min-w-0">
                            <span className={`text-[12px] font-black font-mono shrink-0 w-7 h-7 rounded-xl flex items-center justify-center border ${markerColor}`}>
                              #{globalIdx}
                            </span>
                            <div className="min-w-0 flex-1">
                              <h4 className="text-xs font-black text-slate-800 truncate leading-none">{team.teamName}</h4>
                              <span className="text-[9px] text-slate-500 font-bold block mt-1.5 uppercase tracking-wide leading-none">
                                {team.memberCount} Tuyển Thủ
                              </span>
                            </div>
                          </div>
                          
                          <div className="text-left mt-2 leading-none shrink-0">
                            <span className="text-sm font-black text-indigo-600 font-mono block leading-none">
                              {team.totalScore} Điểm
                            </span>
                            <span className="text-[9.5px] font-black text-emerald-600 font-mono block mt-1 leading-none">
                              {team.averageAccuracy.toFixed(1)}% Acc
                            </span>
                            <span className="text-[9.5px] font-black text-indigo-500 font-mono block mt-1.5 leading-none">
                              Trụ: {team.survivalVal === actualTeamDistances.length ? "Chung cuộc" : `Vòng ${team.survivalVal + 1}`}
                            </span>
                          </div>
                        </div>

                        {/* RIGHT PANEL: Top 3 contributing performers with custom avatars (60% width) */}
                        <div className="w-[60%] flex flex-col justify-between gap-1 shrink-0 pl-1">
                          <span className="text-[9.5px] uppercase font-black text-slate-500 block tracking-wider leading-none mb-1 shrink-0">
                            Xạ thủ chủ lực đóng góp:
                          </span>
                          <div className="flex-1 flex flex-col justify-between py-0.5">
                            {team.members.slice(0, 3).map((member, memberIdx) => {
                              const athleteDetails = athletes.find(a => a.id === member.id);
                              return (
                                <div key={member.id} className="flex justify-between items-center text-xs text-slate-650">
                                  <span className="font-extrabold text-slate-700 truncate leading-tight block text-[11px] flex items-center gap-1.5 max-w-[130px]">
                                    {getAvatar(member.name, athleteDetails?.gender, athleteDetails?.avatarUrl, `${aspectRatio === "16:9" ? "w-5 h-5" : "w-6 h-6"} border border-slate-200 shrink-0`)}
                                    <span className="truncate block">{member.name}</span>
                                  </span>
                                  <div className="flex items-center gap-1.5 font-mono leading-none shrink-0 border-none">
                                    <span className="text-[8.5px] text-slate-450 font-semibold">{member.accuracy.toFixed(1)}%</span>
                                    <span className="font-black text-indigo-600 bg-indigo-50 border border-indigo-100 px-1.5 py-0.5 rounded leading-none text-[10px] shadow-sm">
                                      {member.totalScore}đ
                                    </span>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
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
        })}

        {/* PAGE type: SCORING BOARD INDIVIDUAL DETAILS */}
        <ExScoringIndividualPages actualIndDistances={actualIndDistances} aspectRatio={aspectRatio} athletes={athletes} competitionMode={competitionMode} effectiveDirectMaxPointsIndividual={effectiveDirectMaxPointsIndividual} effectiveShotsCountIndividual={effectiveShotsCountIndividual} getAvatar={getAvatar} getLeaderboardHitCountIndividual={getLeaderboardHitCountIndividual} indIsDirectMode={indIsDirectMode} isDirectMode={isDirectMode} matchName={matchName} paginatedScoringIndividualVisible={paginatedScoringIndividualVisible} selectedTabs={selectedTabs} shotsCount={shotsCount} />

        {/* PAGE type: SCORING BOARD TEAM DETAILS */}
        <ExScoringTeamPages activeAthletesTeam={activeAthletesTeam} actualTeamDistances={actualTeamDistances} actualTeamShotsCount={actualTeamShotsCount} aspectRatio={aspectRatio} effectiveDirectMaxPointsTeam={effectiveDirectMaxPointsTeam} effectiveShotsCountTeam={effectiveShotsCountTeam} getAvatar={getAvatar} getLeaderboardHitCountTeam={getLeaderboardHitCountTeam} matchName={matchName} paginatedScoringTeamVisible={paginatedScoringTeamVisible} selectedTabs={selectedTabs} teamIsDirectMode={teamIsDirectMode} />

      </div>

    </div>
  );
};
