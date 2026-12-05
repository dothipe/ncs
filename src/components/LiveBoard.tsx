import React, { useState, useMemo, useEffect, useRef } from "react";
import { Athlete, DistanceConfig, Club } from "../types";
import { calculateRounds, getHitCount, calculateTeamRounds, calculateTeamTotals, computeAthleteSurvival } from "../utils/qualification";
import { SmartGuideTrigger } from "./GuidesView";
import { 
  X, 
  Tv, 
  ChevronLeft, 
  ChevronRight, 
  Trophy, 
  Shield, 
  Target, 
  Users, 
  User, 
  CheckCircle2, 
  TrendingUp, 
  Medal, 
  Award,
  Sparkles,
  Zap,
  Play,
  Pause
} from "lucide-react";
import { LbTvSlideTeams, LbTvSlideLanes, LbTvSlideWarmup, LbTvSlideWaiting, LbLeftColumn, LbRightColumn } from "./LiveBoardParts";

interface LiveBoardProps {
  isOpen: boolean;
  onClose: () => void;
  matchName: string;
  athletes: Athlete[];
  distances: DistanceConfig[];
  shotsCount: number;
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
  laneCapacity?: number;
  currentTournamentDoc?: any;
}

export const LiveBoard: React.FC<LiveBoardProps> = ({
  isOpen,
  onClose,
  matchName,
  athletes,
  distances,
  shotsCount,
  teamAthletes,
  teamDistances,
  teamShotsCount,
  leaderboardTeamAthletes,
  directMaxShots,
  teamDirectMaxShots,
  directMaxPoints,
  teamDirectMaxPoints,
  tournamentType = "combined",
  clubs = [],
  laneCapacity: propLaneCapacity,
  currentTournamentDoc
}) => {
  // Resolve active source variables based on tournamentType
  const activeAthletesList = useMemo(() => {
    if (tournamentType === "team") {
      return leaderboardTeamAthletes || teamAthletes || athletes;
    }
    return athletes;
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

  const [localLaneCapacity, setLocalLaneCapacity] = useState<number>(() => {
    const saved = localStorage.getItem("slingshot_active_tournament_lane_capacity");
    return saved ? Number(saved) : 10;
  });

  const laneCapacity = propLaneCapacity !== undefined ? propLaneCapacity : localLaneCapacity;

  // Keep laneCapacity synchronized with changes in Settings
  useEffect(() => {
    if (isOpen) {
      const saved = localStorage.getItem("slingshot_active_tournament_lane_capacity");
      if (saved) {
        setLocalLaneCapacity(Number(saved));
      }
    }
  }, [isOpen]);
  const [activeFlight, setActiveFlight] = useState<number>(1);
  const [activeMobileTab, setActiveMobileTab] = useState<"board" | "flight" | "topx">("flight");
  const [activeFlightSubTab, setActiveFlightSubTab] = useState<"current" | "next" | "test">("current");
  const [topXLimit, setTopXLimit] = useState<number>(10);
  const [isCustomTopX, setIsCustomTopX] = useState<boolean>(false);
  const [selectedRoundIndex, setSelectedRoundIndex] = useState<number>(0);

  // TV Presentation Mode States
  const [isTvMode, setIsTvMode] = useState<boolean>(false);
  const [tvSlideIdx, setTvSlideIdx] = useState<number>(0); // 0: Podium/Hall of Fame, 1: Top X, 2: Active, 3: Ready, 4: Warmup
  const [isTvPaused, setIsTvPaused] = useState<boolean>(false);
  const [tvSlideSecondsRemaining, setTvSlideSecondsRemaining] = useState<number>(10);
  const [tvLanePageIdx, setTvLanePageIdx] = useState<number>(0);

  const scrollRef1 = useRef<HTMLDivElement>(null);
  const scrollRef2 = useRef<HTMLDivElement>(null);
  const scrollRef3 = useRef<HTMLDivElement>(null);
  const scrollRef4 = useRef<HTMLDivElement>(null);

  const getTvSlideDuration = (idx: number) => {
    if (idx === 0) return 5;   // Bảng vàng: 5s
    if (idx === 1) return 15;  // Top X: 15s
    if (idx === 2) return 20;  // Đang bắn: 20s
    if (idx === 3) return 15;  // Chờ bắn: 15s
    if (idx === 4) return 15;  // Bắn thử: 15s
    return 10;
  };

  useEffect(() => {
    if (!isTvMode || isTvPaused) return;

    let activeRef: React.RefObject<HTMLDivElement | null>;
    if (tvSlideIdx === 1) {
      activeRef = scrollRef1;
    } else if (tvSlideIdx === 2) {
      activeRef = scrollRef2;
    } else if (tvSlideIdx === 3) {
      activeRef = scrollRef3;
    } else if (tvSlideIdx === 4) {
      activeRef = scrollRef4;
    } else {
      return;
    }

    const durationSeconds = getTvSlideDuration(tvSlideIdx);

    const el = activeRef.current;
    if (!el) return;

    el.scrollTop = 0;

    let frameId: number;
    let startTime: number | null = null;
    const durationMs = durationSeconds * 1000;
    const delayMs = 1500;
    const scrollDurationMs = Math.max(1000, durationMs - 3000);

    const scrollStep = (timestamp: number) => {
      if (!startTime) startTime = timestamp;
      const elapsed = timestamp - startTime;

      if (elapsed > delayMs) {
        const scrollElapsed = elapsed - delayMs;
        const progress = Math.min(1, scrollElapsed / scrollDurationMs);
        const maxScroll = el.scrollHeight - el.clientHeight;
        
        if (maxScroll > 0) {
          el.scrollTop = progress * maxScroll;
        }
      }

      if (elapsed < durationMs) {
        frameId = requestAnimationFrame(scrollStep);
      }
    };

    frameId = requestAnimationFrame(scrollStep);
    return () => cancelAnimationFrame(frameId);
  }, [isTvMode, isTvPaused, tvSlideIdx]);

  useEffect(() => {
    if (isTvMode) {
      setTvSlideSecondsRemaining(getTvSlideDuration(tvSlideIdx));
    }
  }, [tvSlideIdx, isTvMode]);

  const handleSetTvSlide = (idx: number) => {
    setTvSlideIdx(idx);
    setTvLanePageIdx(0);
    setTvSlideSecondsRemaining(getTvSlideDuration(idx));
  };

  // Resolve active monitoring parameters for National / Large-scale tournaments
  const isNational = !!currentTournamentDoc?.isNational;
  const activeMonitorEnv = isNational ? (currentTournamentDoc?.activeMonitorEnv || "individual") : "individual";
  const activeMonitorRoundIdx = isNational ? (currentTournamentDoc?.activeMonitorRoundIdx ?? 0) : selectedRoundIndex;

  // Keep the local activeFlight & selectedRoundIndex in sync with BTC's admin selection for national tournaments
  useEffect(() => {
    if (isNational && currentTournamentDoc) {
      if (currentTournamentDoc.activeMonitorRoundIdx !== undefined && currentTournamentDoc.activeMonitorRoundIdx !== selectedRoundIndex) {
        setSelectedRoundIndex(currentTournamentDoc.activeMonitorRoundIdx);
      }
      if (currentTournamentDoc.activeMonitorSquad !== undefined && currentTournamentDoc.activeMonitorSquad !== activeFlight) {
        setActiveFlight(currentTournamentDoc.activeMonitorSquad);
      }
    }
  }, [
    isNational,
    currentTournamentDoc?.activeMonitorRoundIdx,
    currentTournamentDoc?.activeMonitorSquad,
    selectedRoundIndex,
    activeFlight
  ]);

  // Master lane data computation matching TournamentExecutionHub
  const lanesDataByFlight = useMemo(() => {
    const currentDistances = activeMonitorEnv === "team"
      ? (teamDistances && teamDistances.length > 0 ? teamDistances : distances)
      : distances;

    const activeRound = currentDistances[activeMonitorRoundIdx] || currentDistances[0];
    if (!activeRound) return { getSquadLanes: (s: number) => [], totalFlightsPossible: 1, effectiveShotsCount: 5, activeRound: null };

    const effectiveShotsCount = activeMonitorEnv === "team"
      ? activeRound.teamShotCount || teamShotsCount || shotsCount || 5
      : activeRound.shotCount || shotsCount || 5;

    const effectiveDirectMaxPoints = activeMonitorEnv === "team"
      ? teamDirectMaxShots
      : directMaxShots;

    const activeAthletesForMonitor = activeMonitorEnv === "team"
      ? (leaderboardTeamAthletes && leaderboardTeamAthletes.length > 0 ? leaderboardTeamAthletes : teamAthletes || athletes)
      : (athletes || []);

    const hasAnyPrimaryInMonitor = activeAthletesForMonitor.some(a => a.isPrimaryTeam);

    // Run qualification calculateRounds
    const roundResults = calculateRounds(
      activeAthletesForMonitor,
      currentDistances,
      effectiveShotsCount,
      effectiveDirectMaxPoints
    );

    // Get ordered athletes for this round
    let orderedAthletesForRound = activeMonitorEnv === "team"
      ? activeAthletesForMonitor.filter(a => hasAnyPrimaryInMonitor ? a.isPrimaryTeam : true)
      : [...activeAthletesForMonitor];

    // If subsequent round, filter only qualified athletes
    if (activeMonitorRoundIdx > 0) {
      const roundRes = roundResults[activeMonitorRoundIdx];
      if (roundRes && roundRes.qualifiedIds) {
        const qualifiedSet = new Set(roundRes.qualifiedIds);
        orderedAthletesForRound = orderedAthletesForRound.filter(a => qualifiedSet.has(a.id));
      }
    }

    // Determine sorting strategy criteria for this round, defaulting to "sbd"
    const activeCriteria = currentTournamentDoc?.roundShootingOrderCriteria?.[activeRound.id] || "sbd";

    // Sort athletes/clubs dynamically based on activeCriteria
    if (activeMonitorEnv === "team") {
      const clubsSet = new Set<string>(
        orderedAthletesForRound
          .filter((a) => a.team && a.team.trim() !== "" && a.team.trim() !== "Tự do")
          .map((a) => a.team!.trim())
      );
      const sortedClubs = Array.from(clubsSet);

      const getClubPrevScore = (clubName: string) => {
        const mainShooters = orderedAthletesForRound.filter(
          (a) => a.team?.trim() === clubName
        );
        if (activeMonitorRoundIdx === 0) {
          let total = 0;
          for (const shooter of mainShooters) {
            let scoreSum = 0;
            if (shooter.scores) {
              scoreSum = Object.values(shooter.scores).reduce((acc: number, val: any) => {
                const count = (val && Array.isArray(val)) ? val.filter((v: any) => v === true).length : 0;
                return acc + count;
              }, 0) as number;
            }
            total += scoreSum;
          }
          return total;
        } else {
          const prevRoundRes = roundResults[activeMonitorRoundIdx - 1];
          if (!prevRoundRes || !prevRoundRes.scores) return 0;
          let total = 0;
          for (const shooter of mainShooters) {
            const sc = prevRoundRes.scores[shooter.id];
            if (sc) {
              const addScore = sc.displayScoreWithSolo !== undefined ? sc.displayScoreWithSolo : sc.displayScore;
              total += (addScore as number) || 0;
            }
          }
          return total;
        }
      };

      sortedClubs.sort((clubA, clubB) => {
        const sbdA = (currentTournamentDoc?.teamDrawnNumbers || {})[clubA] || 999999;
        const sbdB = (currentTournamentDoc?.teamDrawnNumbers || {})[clubB] || 999999;

        if (activeMonitorRoundIdx === 0 || activeCriteria === "sbd") {
          return sbdA - sbdB;
        }

        const scoreA = getClubPrevScore(clubA);
        const scoreB = getClubPrevScore(clubB);

        if (activeCriteria === "points_asc") {
          if (scoreA !== scoreB) return scoreA - scoreB;
          return sbdA - sbdB;
        } else {
          if (scoreA !== scoreB) return scoreB - scoreA;
          return sbdA - sbdB;
        }
      });

      let sortedTeamAthletes: Athlete[] = [];
      for (const club of sortedClubs) {
        const clubShooters = orderedAthletesForRound.filter(
          (a) => a.team?.trim() === club
        );
        clubShooters.sort((a, b) => a.name.localeCompare(b.name));
        sortedTeamAthletes.push(...clubShooters);
      }
      orderedAthletesForRound = sortedTeamAthletes;
    } else {
      const drawnNumbers = currentTournamentDoc?.drawnNumbers || {};
      orderedAthletesForRound.sort((a, b) => {
        const sbdA = drawnNumbers[a.id] || 999999;
        const sbdB = drawnNumbers[b.id] || 999999;

        if (activeCriteria === "sbd") {
          return sbdA - sbdB;
        }

        let scoreA = 0;
        let scoreB = 0;

        if (activeMonitorRoundIdx === 0) {
          scoreA = (a.scores && Object.values(a.scores).reduce((acc: number, val: any) => {
            const count = (val && Array.isArray(val)) ? val.filter((v: any) => v === true).length : 0;
            return acc + count;
          }, 0) as number) || 0;
          scoreB = (b.scores && Object.values(b.scores).reduce((acc: number, val: any) => {
            const count = (val && Array.isArray(val)) ? val.filter((v: any) => v === true).length : 0;
            return acc + count;
          }, 0) as number) || 0;
        } else {
          const prevRoundRes = roundResults[activeMonitorRoundIdx - 1];
          if (prevRoundRes && prevRoundRes.scores) {
            const scA = prevRoundRes.scores[a.id];
            const scB = prevRoundRes.scores[b.id];
            scoreA = scA ? (scA.displayScoreWithSolo !== undefined ? scA.displayScoreWithSolo : scA.displayScore) : 0;
            scoreB = scB ? (scB.displayScoreWithSolo !== undefined ? scB.displayScoreWithSolo : scB.displayScore) : 0;
          }
        }

        if (activeCriteria === "points_asc") {
          if (scoreA !== scoreB) return scoreA - scoreB;
          return sbdA - sbdB;
        } else {
          if (scoreA !== scoreB) return scoreB - scoreA;
          return sbdA - sbdB;
        }
      });
    }

    const squadClubs: string[] = [];
    if (activeMonitorEnv === "team") {
      orderedAthletesForRound.forEach(a => {
        if (a.team && !squadClubs.includes(a.team.trim())) {
          squadClubs.push(a.team.trim());
        }
      });
    }

    // Define packedSquads for parallel team mode
    let packedSquads: Array<Array<Athlete | null>> = [];
    const teamLaneLayoutType = currentTournamentDoc?.teamLaneLayoutType || "sequential";
    if (activeMonitorEnv === "team" && teamLaneLayoutType === "parallel") {
      const teamsInOrder: Array<{ teamName: string; athletes: Athlete[] }> = [];
      orderedAthletesForRound.forEach(athlete => {
        const teamName = athlete.team?.trim() || "Tự do";
        let existing = teamsInOrder.find(t => t.teamName === teamName);
        if (!existing) {
          existing = { teamName, athletes: [] };
          teamsInOrder.push(existing);
        }
        existing.athletes.push(athlete);
      });

      const remainingTeams = [...teamsInOrder];

      while (remainingTeams.length > 0) {
        const currentSquad: Array<Athlete | null> = Array(laneCapacity).fill(null);
        let currentEmptyIdx = 0;

        while (currentEmptyIdx < laneCapacity && remainingTeams.length > 0) {
          const spaceLeft = laneCapacity - currentEmptyIdx;
          let foundTeamIdx = -1;
          for (let i = 0; i < remainingTeams.length; i++) {
            if (remainingTeams[i].athletes.length <= spaceLeft) {
              foundTeamIdx = i;
              break;
            }
          }

          if (foundTeamIdx !== -1) {
            const teamToPlace = remainingTeams[foundTeamIdx];
            teamToPlace.athletes.forEach((ath, offset) => {
              currentSquad[currentEmptyIdx + offset] = ath;
            });
            currentEmptyIdx += teamToPlace.athletes.length;
            remainingTeams.splice(foundTeamIdx, 1);
          } else {
            if (currentEmptyIdx === 0) {
              const teamToPlace = remainingTeams[0];
              const fitCount = Math.min(teamToPlace.athletes.length, laneCapacity);
              for (let offset = 0; offset < fitCount; offset++) {
                currentSquad[offset] = teamToPlace.athletes[offset];
              }
              currentEmptyIdx = fitCount;
              
              if (teamToPlace.athletes.length > laneCapacity) {
                teamToPlace.athletes = teamToPlace.athletes.slice(laneCapacity);
              } else {
                remainingTeams.shift();
              }
            } else {
              break;
            }
          }
        }
        packedSquads.push(currentSquad);
      }
    }

    const totalFlightsPossible = activeMonitorEnv === "team"
      ? (teamLaneLayoutType === "sequential"
          ? (Math.ceil(squadClubs.length / laneCapacity) || 1)
          : (packedSquads.length || 1)
        )
      : (Math.ceil(orderedAthletesForRound.length / laneCapacity) || 1);

    const getSquadLanes = (s: number) => {
      const lanes: Array<{
        laneNum: number;
        name: string | null;
        sbd: number | null;
        isClub: boolean;
        team?: string | null;
        clubShooters?: Athlete[];
        athleteObj?: Athlete | null;
      }> = [];
      for (let idx = 0; idx < laneCapacity; idx++) {
        const laneNum = idx + 1;
        if (activeMonitorEnv === "team" && teamLaneLayoutType === "sequential") {
          const clubName = squadClubs[(s - 1) * laneCapacity + idx] || null;
          const clubSbd = clubName ? ((currentTournamentDoc?.teamDrawnNumbers || {})[clubName] || null) : null;
          const clubShooters = clubName 
            ? activeAthletesForMonitor.filter(a => a.team?.trim() === clubName && (hasAnyPrimaryInMonitor ? a.isPrimaryTeam : true))
            : [];
          lanes.push({
            laneNum,
            name: clubName,
            sbd: clubSbd,
            isClub: true,
            clubShooters
          });
        } else if (activeMonitorEnv === "team" && teamLaneLayoutType === "parallel") {
          const squadAthletes = packedSquads[s - 1] || [];
          const activeAthleteOnLane = squadAthletes[idx] || null;
          const sbd = activeAthleteOnLane ? ((currentTournamentDoc?.drawnNumbers || {})[activeAthleteOnLane.id] || null) : null;
          lanes.push({
            laneNum,
            name: activeAthleteOnLane ? activeAthleteOnLane.name : null,
            sbd,
            isClub: false,
            team: activeAthleteOnLane ? activeAthleteOnLane.team : null,
            athleteObj: activeAthleteOnLane
          });
        } else {
          const athleteIndex = (s - 1) * laneCapacity + idx;
          const activeAthleteOnLane = orderedAthletesForRound[athleteIndex] || null;
          const sbd = activeAthleteOnLane ? ((currentTournamentDoc?.drawnNumbers || {})[activeAthleteOnLane.id] || null) : null;
          lanes.push({
            laneNum,
            name: activeAthleteOnLane ? activeAthleteOnLane.name : null,
            sbd,
            isClub: false,
            team: activeAthleteOnLane ? activeAthleteOnLane.team : null,
            athleteObj: activeAthleteOnLane
          });
        }
      }
      return lanes;
    };

    return {
      getSquadLanes,
      totalFlightsPossible,
      effectiveShotsCount,
      activeRound
    };
  }, [
    activeMonitorEnv,
    activeMonitorRoundIdx,
    currentTournamentDoc,
    distances,
    teamDistances,
    athletes,
    teamAthletes,
    leaderboardTeamAthletes,
    laneCapacity,
    shotsCount,
    teamShotsCount,
    directMaxShots,
    teamDirectMaxShots,
  ]);

  const [isPortrait, setIsPortrait] = useState<boolean>(false);
  const top10ContainerRef = useRef<HTMLDivElement>(null);
  const [top10Fading, setTop10Fading] = useState<boolean>(false);

  // Handle portrait/landscape auto-rotation warning overlay
  useEffect(() => {
    const checkOrientation = () => {
      // Small screen devices in portrait orientation are restricted to rotate
      setIsPortrait(window.innerHeight > window.innerWidth && window.innerWidth < 1024);
    };

    checkOrientation();
    window.addEventListener("resize", checkOrientation);
    return () => window.removeEventListener("resize", checkOrientation);
  }, []);

  // Safeguard selectedRoundIndex if distances array is updated or shortened
  useEffect(() => {
    if (activeDistances.length > 0 && selectedRoundIndex >= activeDistances.length) {
      setSelectedRoundIndex(activeDistances.length - 1);
      setActiveFlight(1);
    }
  }, [activeDistances, selectedRoundIndex]);

  const getLastActiveRound = (athlete: Athlete) => {
    if (!activeDistances || activeDistances.length === 0) return 1;
    for (let i = activeDistances.length - 1; i >= 0; i--) {
      const distId = activeDistances[i].id;
      const scores = athlete.scores?.[distId];
      if (scores && scores.some(s => s !== null && s !== undefined)) {
        return i + 1;
      }
    }
    return 1;
  };

  const hasAnyPrimary = useMemo(() => {
    const source = leaderboardTeamAthletes && leaderboardTeamAthletes.length > 0 
      ? leaderboardTeamAthletes 
      : (teamAthletes && teamAthletes.length > 0 ? teamAthletes : []);
    return source.some((a) => a.isPrimaryTeam);
  }, [leaderboardTeamAthletes, teamAthletes]);

  // -----------------------------------------------------------------
  // TEAM SURVIVAL RANKINGS (For Team Podium)
  // -----------------------------------------------------------------
  const resolvedTeamAthletes = useMemo(() => {
    if (tournamentType === "individual") {
      return activeAthletesList; // use individual list, no isPrimaryTeam filter
    }
    const source = leaderboardTeamAthletes && leaderboardTeamAthletes.length > 0 
      ? leaderboardTeamAthletes 
      : (teamAthletes && teamAthletes.length > 0 ? teamAthletes : []);
    return source.filter((a) => hasAnyPrimary ? a.isPrimaryTeam : true);
  }, [leaderboardTeamAthletes, teamAthletes, activeAthletesList, tournamentType, hasAnyPrimary]);

  const activeTeamDistances = useMemo(() => {
    if (tournamentType === "individual") {
      return activeDistances;
    }
    return teamDistances && teamDistances.length > 0 ? teamDistances : (distances || []);
  }, [tournamentType, activeDistances, teamDistances, distances]);

  const activeTeamShotsCount = useMemo(() => {
    if (tournamentType === "individual") {
      return effectiveShotsCount;
    }
    return effectiveTeamShotsCount;
  }, [tournamentType, effectiveShotsCount, effectiveTeamShotsCount]);

  const teamRoundResults = useMemo(() => {
    return calculateTeamRounds(resolvedTeamAthletes, activeTeamDistances, { isDirectMode: isTeamDirectMode, teamDirectMaxPoints, effectiveShotsCount: activeTeamShotsCount });
  }, [resolvedTeamAthletes, activeTeamDistances, activeTeamShotsCount, isTeamDirectMode, teamDirectMaxPoints]);

  // -----------------------------------------------------------------
  // INDIVIDUAL SURVIVAL RANKINGS (For Podium & Top 10)
  // -----------------------------------------------------------------
  const roundResults = useMemo(() => {
    return calculateRounds(activeAthletesList, activeDistances, effectiveShotsCount, activeDirectMaxPoints);
  }, [activeAthletesList, activeDistances, effectiveShotsCount, activeDirectMaxPoints]);

  const athleteSurvivalInfo = useMemo(() => {
    const hasMaxRoundScoreConf = activeDistances.some(d => d.isMaxRoundScore);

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

      // If configuration hasMaxRoundScoreConf is active, we also find the max score among all distances
      if (hasMaxRoundScoreConf) {
        let maxScoreAll = -1;
        activeDistances.forEach((dist) => {
          const hits = athlete.scores[dist.id] || [];
          const hitCount = getHitCount(hits);
          const score = hitCount * dist.multiplier;
          if (score > maxScoreAll) {
            maxScoreAll = score;
          }
        });
        totalScore = maxScoreAll >= 0 ? maxScoreAll : 0;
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
  }, [activeAthletesList, roundResults, activeDistances, effectiveShotsCount, isDirectMode, activeDirectMaxPoints, teamRoundResults, tournamentType]);

  const activeRoundAthletes = useMemo(() => {
    if (selectedRoundIndex === 0) {
      return athleteSurvivalInfo;
    }
    const qualifiedIds = roundResults[selectedRoundIndex]?.qualifiedIds || [];
    const filtered = athleteSurvivalInfo.filter(a => qualifiedIds.includes(a.id));

    // Sort athletes starting from Round 2 (selectedRoundIndex >= 1) by their score in the previous round ascending (lowest score shoots first)
    const prevRoundResult = roundResults[selectedRoundIndex - 1];
    if (prevRoundResult) {
      return [...filtered].sort((a, b) => {
        const scoreA = prevRoundResult.scores[a.id]?.displayScoreWithSolo ?? 0;
        const scoreB = prevRoundResult.scores[b.id]?.displayScoreWithSolo ?? 0;
        if (scoreA !== scoreB) {
          return scoreA - scoreB;
        }
        // Fallback: accuracy in previous round ascending
        const accA = prevRoundResult.scores[a.id]?.accuracy ?? 0;
        const accB = prevRoundResult.scores[b.id]?.accuracy ?? 0;
        return accA - accB;
      });
    }
    return filtered;
  }, [athleteSurvivalInfo, selectedRoundIndex, roundResults]);

  const sortedSurvivalAthletes = useMemo(() => {
    return [...athleteSurvivalInfo].sort((a, b) => {
      const isABỏThi = a.status === "Bỏ thi";
      const isBBỏThi = b.status === "Bỏ thi";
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
      return a.name.localeCompare(b.name, "vi");
    });
  }, [athleteSurvivalInfo]);

  const rankedSurvivalAthletes = useMemo(() => {
    return sortedSurvivalAthletes.map((athlete, idx) => {
      let betterCount = 0;
      for (let j = 0; j < idx; j++) {
        const other = sortedSurvivalAthletes[j];
        if (other.status === "Bỏ thi") continue;
        if (athlete.status === "Bỏ thi") continue;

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

  const top3SurvivalAthletes = useMemo(() => {
    const list = rankedSurvivalAthletes.filter(a => a.status !== "Bỏ thi");
    const matched: any[] = [];
    
    // Position 1 (Gold)
    const gold = list[0];
    matched.push(gold || null);

    // Position 2 (Silver)
    const silver = list[1];
    matched.push(silver || null);

    // Position 3 (Bronze)
    const bronze = list[2];
    matched.push(bronze || null);

    return matched;
  }, [rankedSurvivalAthletes]);

  // Top X Survival List
  const top10SurvivalAthletes = useMemo(() => {
    return rankedSurvivalAthletes.filter(a => a.status !== "Bỏ thi").slice(0, topXLimit);
  }, [rankedSurvivalAthletes, topXLimit]);

  // Top 10 autoscroller algorithm - decoupled from athletes updates to prevent constant resets
  useEffect(() => {
    if (!isOpen) return;

    const container = top10ContainerRef.current;
    if (!container) return;

    let scrollInterval: any = null;
    let fadeTimeout: any = null;
    let resetTimeout: any = null;
    let fallbackTimeout: any = null;

    const startScrolling = () => {
      if (!container) return;
      if (container.scrollHeight <= container.clientHeight) return;

      scrollInterval = setInterval(() => {
        if (!container) return;
        if (container.scrollHeight <= container.clientHeight) {
          clearInterval(scrollInterval);
          return;
        }

        container.scrollTop += 1;

        // Check if bottomed out
        const isAtBottom = container.scrollTop + container.clientHeight >= container.scrollHeight - 2;
        if (isAtBottom) {
          clearInterval(scrollInterval);

          fadeTimeout = setTimeout(() => {
            setTop10Fading(true);

            resetTimeout = setTimeout(() => {
              if (container) container.scrollTop = 0;
              setTop10Fading(false);

              fallbackTimeout = setTimeout(() => {
                startScrolling();
              }, 1500);
            }, 600);
          }, 1500);
        }
      }, 35);
    };

    // Initial wait before starting scroller
    const initialDelay = setTimeout(() => {
      startScrolling();
    }, 1500);

    return () => {
      clearTimeout(initialDelay);
      clearInterval(scrollInterval);
      clearTimeout(fadeTimeout);
      clearTimeout(resetTimeout);
      clearTimeout(fallbackTimeout);
    };
  }, [isOpen, top10SurvivalAthletes.length]);


  const activeTeamScores = useMemo(() => {
    return calculateTeamTotals(resolvedTeamAthletes, activeTeamDistances, teamRoundResults, { isDirectMode: isTeamDirectMode, hasAnyPrimary, primaryOnlyInSum: false });
  }, [resolvedTeamAthletes, activeTeamDistances, teamRoundResults, isTeamDirectMode, hasAnyPrimary]);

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

  const teamLeaderboardSurvivalData = useMemo(() => {
    const groups: Record<string, { totalScore: number; memberCount: number }> = {};
    const hasMaxRoundScoreConf = activeTeamDistances.some(d => d.isMaxRoundScore);

    resolvedTeamAthletes.forEach((athlete) => {
      const rawTeam = athlete.team.trim();
      const teamName = rawTeam === "" ? "VĐV Tự Do (Không Đội)" : rawTeam;

      let score = 0;
      let eliminatedInRoundIdx: number | null = null;
      for (let i = 0; i < teamRoundResults.length; i++) {
        if (teamRoundResults[i].eliminatedTeams.includes(teamName)) {
          eliminatedInRoundIdx = i;
          break;
        }
      }
      const lastActiveRoundIdx = eliminatedInRoundIdx === null ? (activeTeamDistances.length - 1) : eliminatedInRoundIdx;

      if (activeTeamDistances.length > 0 && lastActiveRoundIdx >= 0) {
        if (hasMaxRoundScoreConf) {
          let maxScore = -1;
          for (let r = 0; r <= lastActiveRoundIdx; r++) {
            const d = activeTeamDistances[r];
            const hits = athlete.scores[d.id] || [];
            const hitCount = getHitCount(hits);
            const rScore = hitCount * d.multiplier;
            if (rScore > maxScore) {
              maxScore = rScore;
            }
          }
          score = maxScore >= 0 ? maxScore : 0;
        } else {
          for (let r = 0; r <= lastActiveRoundIdx; r++) {
            const d = activeTeamDistances[r];
            const hits = athlete.scores[d.id] || [];
            const hitCount = getHitCount(hits);
            score += hitCount * d.multiplier;
          }
        }
      }

      if (!groups[teamName]) {
        groups[teamName] = { totalScore: 0, memberCount: 0 };
      }
      groups[teamName].totalScore += score;
      groups[teamName].memberCount += 1;
    });

    const list = Object.entries(groups).map(([teamName, item]) => {
      let eliminatedInRoundIdx: number | null = null;
      for (let i = 0; i < teamRoundResults.length; i++) {
        if (teamRoundResults[i].eliminatedTeams.includes(teamName)) {
          eliminatedInRoundIdx = i;
          break;
        }
      }
      const sVal = eliminatedInRoundIdx === null ? activeTeamDistances.length : eliminatedInRoundIdx;

      let teamSoloHits = 0;
      resolvedTeamAthletes.forEach((athlete) => {
        const rawTeam = athlete.team.trim();
        const tName = rawTeam === "" ? "VĐV Tự Do (Không Đội)" : rawTeam;
        if (tName === teamName) {
          activeTeamDistances.forEach((distance) => {
            const soloVal = athlete.soloHits?.[distance.id];
            const soloHitsNum = (soloVal === null || soloVal === undefined) ? 0 : soloVal;
            teamSoloHits += soloHitsNum;
          });
        }
      });

      return {
        teamName,
        totalScore: item.totalScore,
        memberCount: item.memberCount,
        totalSurvivalVal: sVal,
        totalSoloHits: teamSoloHits,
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
  }, [resolvedTeamAthletes, activeTeamDistances, teamRoundResults, teamRanks]);

  const top3SurvivalTeams = useMemo(() => {
    const list = [...teamLeaderboardSurvivalData];
    const top3: any[] = [];
    
    // Position 1 (Gold)
    const gold = list[0] || null;
    top3.push(gold);

    // Position 2 (Silver)
    const silver = list[1] || null;
    top3.push(silver);

    // Position 3 (Bronze)
    const bronze = list[2] || null;
    top3.push(bronze);

    return top3;
  }, [teamLeaderboardSurvivalData]);

  const getTeamAvatar = (teamName: string, place: 1 | 2 | 3) => {
    const club = clubs?.find(c => c.name.trim().toLowerCase() === teamName.trim().toLowerCase());
    const badgeColor = place === 1 ? "text-teal-400 fill-teal-450/20" : place === 2 ? "text-slate-300 fill-slate-400/20" : "text-amber-500 fill-amber-600/20";
    const borderColor = place === 1 ? "border-teal-400 ring-4 ring-teal-500/10" : place === 2 ? "border-slate-500 ring-2 ring-slate-400/5" : "border-amber-700/50 ring-2 ring-amber-800/5";
    const size = place === 1 ? "w-12 h-12" : "w-10 h-10";
    const badgeSize = place === 1 ? "w-4 h-4" : "w-3.5 h-3.5";
    const Icon = place === 1 ? Trophy : place === 2 ? Medal : Award;

    const logoUrl = club ? ((club as any).logoUrl || club.avatarUrl) : null;

    if (club && logoUrl) {
      return (
        <div className="relative flex justify-center items-center mb-2">
          <img 
            src={logoUrl} 
            alt={teamName} 
            className={`${size} rounded-full object-cover border ${borderColor} shadow-md`}
            referrerPolicy="no-referrer"
          />
          <div className="absolute -bottom-1 -right-1 bg-[#0b1329] rounded-full p-0.5 shadow-xs border border-[#1f2d50]">
            <Icon className={`${badgeSize} ${badgeColor}`} />
          </div>
        </div>
      );
    }

    // Fallback if no avatar
    const initialText = teamName.split(" ").map(w => w[0]).join("").slice(0, 2).toUpperCase() || "?";
    return (
      <div className="relative flex justify-center items-center mb-2">
        <div className={`${size} rounded-full bg-[#111a2e] border ${borderColor} flex items-center justify-center shadow-md font-sans text-xs font-black text-slate-300 uppercase tracking-wide`}>
          {initialText}
        </div>
        <div className="absolute -bottom-1 -right-1 bg-[#0b1329] rounded-full p-0.5 shadow-xs border border-[#1f2d50]">
          <Icon className={`${badgeSize} ${badgeColor}`} />
        </div>
      </div>
    );
  };


  // -----------------------------------------------------------------
  // ACTIVE LANE FLIGHT PARTITIONING & SEQUENCING
  // -----------------------------------------------------------------
  // Safe filtering: only show competitors in active lists (ignore "Bỏ thi" for actual flight but user wants to see statuses)
  // Let's preserve the original ordering from Quản Lý VĐV (meaning "athletes" prop array)
  const currentGroup1 = useMemo(() => {
    const startIdx = (activeFlight - 1) * laneCapacity;
    const endIdx = activeFlight * laneCapacity;
    return activeRoundAthletes.slice(startIdx, endIdx);
  }, [activeRoundAthletes, activeFlight, laneCapacity]);

  const currentGroup2 = useMemo(() => {
    const startIdx = activeFlight * laneCapacity;
    const endIdx = (activeFlight + 1) * laneCapacity;
    return activeRoundAthletes.slice(startIdx, endIdx);
  }, [activeRoundAthletes, activeFlight, laneCapacity]);

  const currentGroup3 = useMemo(() => {
    const startIdx = (activeFlight + 1) * laneCapacity;
    const endIdx = (activeFlight + 2) * laneCapacity;
    return activeRoundAthletes.slice(startIdx, endIdx);
  }, [activeRoundAthletes, activeFlight, laneCapacity]);

  const currentGroup1Lanes = useMemo(() => {
    if (isNational && lanesDataByFlight.getSquadLanes) {
      return lanesDataByFlight.getSquadLanes(activeFlight);
    }
    const drawnNumbers = currentTournamentDoc?.drawnNumbers || {};
    return Array.from({ length: laneCapacity }).map((_, slotIdx) => {
      const ath = currentGroup1[slotIdx] || null;
      return {
        laneNum: slotIdx + 1,
        name: ath ? ath.name : null,
        sbd: ath ? (drawnNumbers[ath.id] || null) : null,
        isClub: false,
        team: ath ? ath.team : null,
        athleteObj: ath
      };
    });
  }, [isNational, lanesDataByFlight, activeFlight, currentGroup1, laneCapacity, currentTournamentDoc]);

  const currentGroup2Lanes = useMemo(() => {
    if (isNational && lanesDataByFlight.getSquadLanes) {
      return lanesDataByFlight.getSquadLanes(activeFlight + 1);
    }
    const drawnNumbers = currentTournamentDoc?.drawnNumbers || {};
    return Array.from({ length: laneCapacity }).map((_, slotIdx) => {
      const ath = currentGroup2[slotIdx] || null;
      return {
        laneNum: slotIdx + 1,
        name: ath ? ath.name : null,
        sbd: ath ? (drawnNumbers[ath.id] || null) : null,
        isClub: false,
        team: ath ? ath.team : null,
        athleteObj: ath
      };
    });
  }, [isNational, lanesDataByFlight, activeFlight, currentGroup2, laneCapacity, currentTournamentDoc]);

  const currentGroup3Lanes = useMemo(() => {
    if (isNational && lanesDataByFlight.getSquadLanes) {
      return lanesDataByFlight.getSquadLanes(activeFlight + 2);
    }
    const drawnNumbers = currentTournamentDoc?.drawnNumbers || {};
    return Array.from({ length: laneCapacity }).map((_, slotIdx) => {
      const ath = currentGroup3[slotIdx] || null;
      return {
        laneNum: slotIdx + 1,
        name: ath ? ath.name : null,
        sbd: ath ? (drawnNumbers[ath.id] || null) : null,
        isClub: false,
        team: ath ? ath.team : null,
        athleteObj: ath
      };
    });
  }, [isNational, lanesDataByFlight, activeFlight, currentGroup3, laneCapacity, currentTournamentDoc]);

  const totalFlightsPossible = useMemo(() => {
    if (isNational && lanesDataByFlight.totalFlightsPossible !== undefined) {
      return lanesDataByFlight.totalFlightsPossible;
    }
    return Math.max(1, Math.ceil(activeRoundAthletes.length / laneCapacity));
  }, [isNational, lanesDataByFlight, activeRoundAthletes, laneCapacity]);



  // TV Slides Auto-Rotation Timer
  useEffect(() => {
    if (!isTvMode || isTvPaused) return;
    const timer = setInterval(() => {
      setTvSlideSecondsRemaining((prev) => {
        if (prev <= 1) {
          const nextIdx = (tvSlideIdx + 1) % 5;
          setTvSlideIdx(nextIdx);
          setTvLanePageIdx(0);
          return getTvSlideDuration(nextIdx);
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [isTvMode, isTvPaused, tvSlideIdx]);

  if (!isOpen) return null;

  if (isTvMode) {
    return (
      <div className="fixed inset-0 z-50 bg-[#030712] text-white flex flex-col justify-between font-sans select-none overflow-hidden px-8 py-4 animate-fadeIn" id="live-board-tv-backdrop">
        <style>{`
          .scrollbar-none::-webkit-scrollbar {
            display: none;
          }
          .scrollbar-none {
            -ms-overflow-style: none;
            scrollbar-width: none;
          }
        `}</style>
        
        {/* TOP STATUS BAR */}
        <div className="flex items-center justify-between border-b border-slate-800 pb-5">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-2xl bg-gradient-to-tr from-emerald-500 to-indigo-600 flex items-center justify-center text-white shadow-xl shadow-emerald-500/10 border border-emerald-400/40">
              <Tv className="w-8 h-8 animate-pulse text-emerald-300" />
            </div>
            <div>
              <span className="text-[10px] font-black text-emerald-400 uppercase tracking-[0.25em] flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-ping"></span>
                TIVI LIVE BROADCAST BOARD
                <SmartGuideTrigger guideId="tv_mode_guide" className="bg-emerald-500/10 hover:bg-emerald-500/25 border-emerald-500/20 text-emerald-400 font-black text-[9px] px-1.5 py-0.5 ml-1" />
              </span>
              <h1 className="text-3xl font-black uppercase tracking-wider bg-gradient-to-r from-emerald-400 via-teal-300 to-indigo-300 bg-clip-text text-transparent">
                {matchName || "GIẢI VÔ ĐỊCH NÁ CAO SU VIỆT NAM"}
              </h1>
            </div>
          </div>

          {/* Slide Progress indicator */}
          <div className="flex items-center gap-6">
            <div className="text-right">
              <span className="text-[10px] font-black text-slate-500 uppercase tracking-widest block">CHUYỂN SLIDE TRONG</span>
              <span className="text-3xl font-mono font-black text-amber-400">
                {tvSlideSecondsRemaining}s
              </span>
            </div>
            
            {/* Slide Navigation Tabs */}
            <div className="flex gap-2">
              {[0, 1, 2, 3, 4].map((idx) => (
                <button
                  key={`tv-indicator-${idx}`}
                  onClick={() => handleSetTvSlide(idx)}
                  className={`h-9 rounded-xl transition-all flex items-center justify-center font-black text-[10px] uppercase cursor-pointer px-4 border ${
                    tvSlideIdx === idx
                      ? "bg-gradient-to-r from-emerald-500 to-indigo-600 text-white border-emerald-400 shadow-lg shadow-emerald-950/45"
                      : "bg-slate-900/60 text-slate-400 border-slate-800 hover:bg-slate-800"
                  }`}
                >
                  {idx === 0 && "🏆 BẢNG VÀNG"}
                  {idx === 1 && "📈 TOP X"}
                  {idx === 2 && "🎯 ĐANG BẮN"}
                  {idx === 3 && "⏱️ CHỜ BẮN"}
                  {idx === 4 && "⚡ BẮN THỬ"}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* MAIN SLIDE BODY */}
        <div className="flex-1 flex flex-col justify-center py-3 min-h-0 overflow-hidden relative">
          
          {/* SLIDE 0: BẢNG VÀNG CÁ NHÂN & ĐỒNG ĐỘI */}
          <LbTvSlideTeams clubs={clubs} top3SurvivalAthletes={top3SurvivalAthletes} top3SurvivalTeams={top3SurvivalTeams} tvSlideIdx={tvSlideIdx} />

          {/* SLIDE 1: BẢNG XẾP HẠNG TOP X */}
          {tvSlideIdx === 1 && (() => {
            const drawnNumbers = currentTournamentDoc?.drawnNumbers || {};

            const renderRow = (item: any, globalIndex: number) => {
              if (!item) {
                return (
                  <div key={`tv-empty-row-${globalIndex}`} className="flex items-center justify-center border border-dashed border-slate-900 p-6 rounded-3xl bg-slate-950/20 text-slate-700 text-lg font-bold h-[115px]">
                    HÀNG TRỐNG
                  </div>
                );
              }

              const place = globalIndex + 1;
              const badgeBg = place === 1 ? "bg-amber-400 text-black font-black" : place === 2 ? "bg-slate-300 text-black font-black" : place === 3 ? "bg-amber-600 text-white font-black" : "bg-slate-900 text-slate-400 font-bold font-mono";
              const sbd = drawnNumbers[item.id] || currentTournamentDoc?.drawnNumbers?.[item.id] || null;

              return (
                <div key={`tv-lb-row-${item.id}`} className="flex items-center justify-between bg-slate-950/90 border border-slate-900 px-8 py-5 rounded-3xl shadow-xl h-[115px] hover:border-teal-500/30 transition-all">
                  <div className="flex items-center gap-6 min-w-0">
                    <div className={`w-16 h-16 rounded-2xl flex items-center justify-center text-3xl shadow-md shrink-0 ${badgeBg}`}>
                      {place}
                    </div>
                    <div className="min-w-0">
                      <h4 className="text-2xl font-black text-slate-100 truncate uppercase tracking-wide">
                        {item.name}
                      </h4>
                      <div className="flex items-center gap-3.5 mt-2 flex-wrap">
                        <span className="text-sm text-slate-450 font-mono font-black bg-slate-900/80 border border-slate-800/80 px-2.5 py-0.5 rounded">
                          SBD: {sbd ? String(sbd).padStart(3, "0") : "---"}
                        </span>
                        <span className="text-sm bg-slate-900 border border-slate-800 text-slate-400 font-black px-2.5 py-0.5 rounded uppercase">
                          {item.team || "Tự Do"}
                        </span>
                        {item.category && (
                          <span className="text-sm bg-indigo-950/80 text-indigo-400 border border-indigo-900/40 font-black uppercase px-2.5 py-0.5 rounded tracking-wide">
                            {item.category}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="text-right shrink-0">
                    <div className="text-3xl font-black text-teal-400 font-mono">
                      {item.survivalScore || 0} ĐIỂM
                    </div>
                    <div className="text-xs text-slate-400 font-black font-mono mt-1 uppercase tracking-wider">
                      {item.survivalSoloHits || 0} HIT / {item.survivalVal || 0} VÒNG
                    </div>
                  </div>
                </div>
              );
            };

            return (
              <div className="flex flex-col h-full bg-slate-950/60 border border-slate-900 p-8 rounded-3xl relative shadow-2xl animate-fadeIn">
                <div className="flex items-center justify-between pb-4 border-b border-slate-900 mb-6">
                  <h2 className="text-3xl font-black text-teal-400 uppercase tracking-widest flex items-center gap-3">
                    <TrendingUp className="w-9 h-9 text-teal-400" />
                    BẢNG XẾP HẠNG TOP X DẪN ĐẦU
                  </h2>
                  <span className="text-xs bg-teal-950 text-teal-300 border border-teal-900 px-5 py-2 rounded-full font-black uppercase tracking-widest font-mono">
                    SỐ LIỆU ĐỒNG BỘ THỜI GIAN THỰC
                  </span>
                </div>

                {/* Single list with Auto-Scroll */}
                <div ref={scrollRef1} className="flex-1 min-h-0 overflow-y-auto scrollbar-none">
                  <div className="grid grid-cols-1 gap-5 pb-4">
                    {rankedSurvivalAthletes.slice(0, 10).map((item, i) => renderRow(item, i))}
                  </div>
                </div>
              </div>
            );
          })()}

                    {/* SLIDE 2: KHU VỰC THI ĐẤU - ĐANG BẮN */}
          <LbTvSlideLanes activeFlight={activeFlight} activeMonitorRoundIdx={activeMonitorRoundIdx} currentGroup1Lanes={currentGroup1Lanes} distances={distances} isDirectMode={isDirectMode} lanesDataByFlight={lanesDataByFlight} scrollRef2={scrollRef2} selectedRoundIndex={selectedRoundIndex} shotsCount={shotsCount} totalFlightsPossible={totalFlightsPossible} tvSlideIdx={tvSlideIdx} />

          {/* SLIDE 3: KHU VỰC THI ĐẤU - CHỜ BẮN */}
          <LbTvSlideWarmup activeFlight={activeFlight} currentGroup2Lanes={currentGroup2Lanes} scrollRef3={scrollRef3} tvSlideIdx={tvSlideIdx} />

          {/* SLIDE 4: KHU VỰC THI ĐẤU - BẮN THỬ */}
          <LbTvSlideWaiting activeFlight={activeFlight} currentGroup3Lanes={currentGroup3Lanes} scrollRef4={scrollRef4} tvSlideIdx={tvSlideIdx} /></div>{/* BOTTOM FLOATING CONTROLLER FOR PRESENTATION ADMIN */}
        <div className="flex items-center justify-between border-t border-slate-900 pt-3">
          {/* Active slide progress indicator ribbon */}
          <div className="flex items-center gap-3 text-[10px] font-black text-slate-500 uppercase tracking-widest">
            <span>SƠ ĐỒ TRÌNH CHIẾU TV</span>
            <div className="flex items-center gap-1">
              {[0, 1, 2, 3, 4].map((idx) => (
                <div
                  key={`tv-progress-dot-${idx}`}
                  className={`h-1.5 rounded-full transition-all duration-500 ${
                    tvSlideIdx === idx
                      ? "w-6 bg-gradient-to-r from-emerald-500 to-indigo-500"
                      : "w-1.5 bg-slate-800"
                  }`}
                />
              ))}
            </div>
          </div>

          {/* Controls button overlay - flattened and compact */}
          <div className="flex items-center gap-3 bg-slate-950/80 border border-slate-900/60 px-3 py-1.5 rounded-xl shadow-lg">
            {/* Previous button */}
            <button
              onClick={() => handleSetTvSlide((tvSlideIdx - 1 + 5) % 5)}
              className="w-8 h-8 bg-slate-900 hover:bg-slate-800 text-white rounded-lg flex items-center justify-center active:scale-95 transition-all cursor-pointer border border-slate-800"
              title="Slide trước"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>

            {/* Pause/Play button */}
            <button
              onClick={() => setIsTvPaused(!isTvPaused)}
              className={`px-3 py-1.5 rounded-lg flex items-center gap-1.5 font-black text-[10px] uppercase cursor-pointer border transition-all h-8 ${
                isTvPaused
                  ? "bg-amber-500 text-black border-amber-400 hover:bg-amber-600"
                  : "bg-slate-900 text-amber-400 border-slate-800 hover:bg-slate-800"
              }`}
            >
              {isTvPaused ? (
                <>
                  <Play className="w-3.5 h-3.5 fill-black" />
                  <span>TIẾP TỤC</span>
                </>
              ) : (
                <>
                  <Pause className="w-3.5 h-3.5 fill-amber-400" />
                  <span>TẠM DỪNG</span>
                </>
              )}
            </button>

            {/* Next button */}
            <button
              onClick={() => handleSetTvSlide((tvSlideIdx + 1) % 5)}
              className="w-8 h-8 bg-slate-900 hover:bg-slate-800 text-white rounded-lg flex items-center justify-center active:scale-95 transition-all cursor-pointer border border-slate-800"
              title="Slide tiếp theo"
            >
              <ChevronRight className="w-4 h-4" />
            </button>

            <div className="h-4 w-px bg-slate-800"></div>

            {/* Close TV Mode back to live board */}
            <button
              onClick={() => setIsTvMode(false)}
              className="px-4 py-1.5 bg-gradient-to-r from-rose-600 to-rose-700 hover:from-rose-700 hover:to-rose-800 text-white font-black text-[10px] rounded-lg flex items-center gap-1 active:scale-95 transition-all cursor-pointer shadow-md shadow-rose-950/10 uppercase tracking-wider h-8"
            >
              Thoát TV
            </button>
          </div>
        </div>

      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-50 bg-[#090d16] text-slate-100 flex flex-col font-sans select-none overflow-y-auto md:overflow-hidden" id="live-board-backdrop">
      
      {/* Dynamic Header Action Bar representing control widgets */}
      <header className="px-6 py-4 bg-[#0e1424] border-b border-[#1b2640] flex flex-col md:flex-row items-center justify-between gap-4 shrink-0 shadow-lg relative">
        
        {/* Championship Brand Title Layout */}
        <div className="flex items-center gap-3 self-start md:self-auto pr-12 md:pr-0">
          <div className="w-10 h-10 rounded-full bg-gradient-to-tr from-[#059669] to-[#047857] flex items-center justify-center text-white shrink-0 shadow-md shadow-[#059669]/10 border border-[#10b981]/25">
            <Tv className="w-5 h-5 animate-pulse" />
          </div>
          <div>
            <h1 className="text-base sm:text-lg font-black tracking-wider uppercase bg-gradient-to-r from-emerald-400 via-teal-300 to-indigo-300 bg-clip-text text-transparent">
              LIVE BROADCAST BOARD
            </h1>
            <p className="text-[10px] text-emerald-400 font-extrabold uppercase tracking-widest flex items-center gap-1.5 mt-0.5">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-ping inline-block"></span>
              {matchName || "Bảng hiển thị trực tuyến"}
            </p>
          </div>
        </div>

        {/* Right side block combining Lane Capacity input and the Close button */}
        <div className="flex items-center gap-3 shrink-0 self-stretch md:self-auto flex-wrap md:flex-nowrap justify-end w-full md:w-auto">
          {/* TV Presentation Mode Button */}
          <button
            onClick={() => {
              setIsTvMode(true);
              setTvSlideIdx(0);
              setTvSlideSecondsRemaining(10);
              setIsTvPaused(false);
            }}
            className="px-4 py-2 bg-gradient-to-r from-emerald-500 via-teal-600 to-indigo-600 hover:from-emerald-600 hover:to-indigo-700 text-white font-black text-xs rounded-xl flex items-center gap-2 active:scale-95 transition-all cursor-pointer shadow-lg shadow-emerald-950/30 shrink-0 border border-emerald-400/20 uppercase tracking-widest animate-pulse"
            title="Chuyển sang Chế độ Trình chiếu Tivi"
          >
            <Tv className="w-4 h-4 shrink-0 text-emerald-300" />
            <span>Chế độ Tivi</span>
          </button>

          {/* Exit screen takeover back to app button */}
          <button
            onClick={onClose}
            className="absolute top-4 right-4 md:static w-[38px] h-[38px] bg-gradient-to-r from-rose-600 to-rose-700 hover:from-rose-700 hover:to-rose-800 text-white rounded-xl flex items-center justify-center active:scale-95 transition-all cursor-pointer shadow-lg shadow-rose-950/20 shrink-0"
            title="Đóng Trực Chiếu"
          >
            <X className="w-5 h-5 shrink-0" />
          </button>
        </div>

      </header>

      {/* Responsive Mobile Layout Swapper (Moved BELOW header) */}
      <div className="flex md:hidden items-center justify-center gap-1 bg-[#141b30] p-1 border-b border-[#232f52] shrink-0 select-none">
        <button
          onClick={() => setActiveMobileTab("flight")}
          className={`flex-1 py-1.5 text-[10px] sm:text-xs font-black rounded-lg transition-all uppercase tracking-wider ${
            activeMobileTab === "flight" ? "bg-emerald-600 text-white shadow-md font-black" : "text-slate-400"
          }`}
        >
          🎯 THI ĐẤU
        </button>
        <button
          onClick={() => setActiveMobileTab("board")}
          className={`flex-1 py-1.5 text-[10px] sm:text-xs font-black rounded-lg transition-all uppercase tracking-wider ${
            activeMobileTab === "board" ? "bg-emerald-600 text-white shadow-md font-black" : "text-slate-400"
          }`}
        >
          🏆 BẢNG VÀNG
        </button>
        <button
          onClick={() => setActiveMobileTab("topx")}
          className={`flex-1 py-1.5 text-[10px] sm:text-xs font-black rounded-lg transition-all uppercase tracking-wider ${
            activeMobileTab === "topx" ? "bg-emerald-600 text-white shadow-md font-black" : "text-slate-400"
          }`}
        >
          📈 TOP X
        </button>
      </div>



      {/* Main Container Stage Body */}
      <div className="flex-none md:flex-1 w-full overflow-visible md:overflow-hidden px-4 pb-4 pt-2 md:p-6 flex flex-col md:flex-row gap-6 h-auto md:h-full">

        {/* ========================================================================= */}
        {/* COLUMN 1: HALL OF FAME PODIUMS AND LEADERBOARDS (Visible on desktop or mobile tab) */}
        {/* ========================================================================= */}
        <LbLeftColumn activeMobileTab={activeMobileTab} getLastActiveRound={getLastActiveRound} getTeamAvatar={getTeamAvatar} isCustomTopX={isCustomTopX} setIsCustomTopX={setIsCustomTopX} setTopXLimit={setTopXLimit} top10ContainerRef={top10ContainerRef} top10Fading={top10Fading} top10SurvivalAthletes={top10SurvivalAthletes} top3SurvivalAthletes={top3SurvivalAthletes} top3SurvivalTeams={top3SurvivalTeams} topXLimit={topXLimit} tournamentType={tournamentType} />

        {/* ========================================================================= */}
        {/* COLUMN 2: ACTIVE FLIGHT MULTI-COLUMN INTERFACING (Lượt bắn biểu diễn)   */}
        {/* ========================================================================= */}
        <LbRightColumn activeFlight={activeFlight} activeFlightSubTab={activeFlightSubTab} activeMobileTab={activeMobileTab} currentGroup1Lanes={currentGroup1Lanes} currentGroup2Lanes={currentGroup2Lanes} currentGroup3Lanes={currentGroup3Lanes} distances={distances} isDirectMode={isDirectMode} lanesDataByFlight={lanesDataByFlight} selectedRoundIndex={selectedRoundIndex} setActiveFlight={setActiveFlight} setActiveFlightSubTab={setActiveFlightSubTab} setSelectedRoundIndex={setSelectedRoundIndex} shotsCount={shotsCount} totalFlightsPossible={totalFlightsPossible} />

      </div>

    </div>
  );
};
