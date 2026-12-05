import { Athlete, DistanceConfig } from "../types";

export function getHitCount(hits: any[]): number {
  if (!hits || hits.length === 0) return 0;
  const val = hits[0];
  if (typeof val === "number") {
    return val;
  }
  if (typeof val === "string") {
    const parsed = parseInt(val, 10);
    return isNaN(parsed) ? 0 : parsed;
  }
  return hits.filter(Boolean).length;
}

export interface RoundResult {
  distance: DistanceConfig;
  roundIndex: number;
  qualifiedIds: string[]; // IDs of athletes who QUALIFIED to participate in this round
  eliminatedIds: string[]; // IDs of athletes who shot in this round but got ELIMINATED at the end of it
  scores: Record<string, {
    roundHits: number;
    roundScore: number;
    cumulativeHits: number;
    cumulativeScore: number;
    displayScore: number; // roundScore OR cumulativeScore based on isCumulative flag
    displayHits: number;
    accuracy: number;
    displayScoreWithSolo: number; // Hidden score including soloHits
  }>;
  pendingSoloIds?: string[]; // IDs of athletes with pending solo tie-breaks (no soloHits entered)
  pendingResoloIds?: string[]; // IDs of athletes who have equal tie-break scores of soloHits, requiring resolo
}

/**
 * Computes round-by-round scores, progression, and elimination.
 * Rounds are ordered exactly by the order of `distances` array.
 */
export function calculateRounds(
  athletes: Athlete[],
  distances: DistanceConfig[],
  shotsCount: number,
  directMaxPoints?: number
): RoundResult[] {
  const results: RoundResult[] = [];
  
  // Track continuous cumulative stats for each athlete ID
  const cumulativeScores: Record<string, number> = {};
  const cumulativeHits: Record<string, number> = {};
  
  // Initialize with all athletes who are competing (excluding retired/bỏ thi if desired, but we keep all for ranking and mark their skip status)
  let activeIds = athletes
    .filter(a => a.status !== "Bỏ thi")
    .map(a => a.id);

  // If there are no configured distances, return empty
  if (distances.length === 0) return [];

  for (let r = 0; r < distances.length; r++) {
    const dist = distances[r];
    const roundScores: Record<string, {
      roundHits: number;
      roundScore: number;
      cumulativeHits: number;
      cumulativeScore: number;
      displayScore: number;
      displayHits: number;
      accuracy: number;
      displayScoreWithSolo: number;
    }> = {};

    // To ensure athletes who missed out mathematically in earlier rounds but have actual scores in the database
    // are not lost or incorrectly marked as eliminated, we define currentRoundParticipants as activeIds PLUS 
    // any athlete who has actual non-empty scores recorded in this round.
    const currentRoundParticipants = athletes
      .filter(ath => ath.status !== "Bỏ thi" && (activeIds.includes(ath.id) || (ath.scores[dist.id] && ath.scores[dist.id].length > 0 && ath.scores[dist.id].some(v => v !== null && v !== undefined))))
      .map(ath => ath.id);

    // Calculate raw and cumulative scores for each athlete
    athletes.forEach(ath => {
      const isQualified = currentRoundParticipants.includes(ath.id);
      
      // If they are not qualified/active in this round, their round hits & score are 0
      const hits = isQualified ? (ath.scores[dist.id] || []) : [];
      const roundHits = getHitCount(hits);
      const roundScore = roundHits * dist.multiplier;

      // Cumulative stats up to this round
      const prevScore = cumulativeScores[ath.id] || 0;
      const prevHits = cumulativeHits[ath.id] || 0;

      const currCumulativeScore = prevScore + roundScore;
      const currCumulativeHits = prevHits + roundHits;

      // Update the cumulative state tracker
      cumulativeScores[ath.id] = currCumulativeScore;
      cumulativeHits[ath.id] = currCumulativeHits;

      // Display stats depend on isCumulative flag
      const displayScore = dist.isCumulative ? currCumulativeScore : roundScore;
      const displayHits = dist.isCumulative ? currCumulativeHits : roundHits;

      // Hidden/comparison score that includes solo shootout hits if isSolo is active
      const soloHits = dist.isSolo ? (ath.soloHits?.[dist.id] || 0) : 0;
      const displayScoreWithSolo = displayScore + (soloHits * 0.001);

      let accuracy = 0;
      if (directMaxPoints !== undefined && directMaxPoints > 0) {
        let totalMultiplier = 0;
        if (dist.isCumulative) {
          for (let i = 0; i <= r; i++) {
            const d = distances[i];
            const wasShot = ath.scores[d.id] && ath.scores[d.id].length > 0 && ath.scores[d.id].some(v => v !== null && v !== undefined);
            if (wasShot) {
              totalMultiplier += d.multiplier;
            }
          }
          if (totalMultiplier === 0) {
            totalMultiplier = dist.multiplier;
          }
        } else {
          totalMultiplier = dist.multiplier;
        }
        const totalPossPoints = directMaxPoints * totalMultiplier;
        accuracy = totalPossPoints > 0 ? (displayScore / totalPossPoints) * 100 : 0;
      } else {
        let totalPossShots = 0;
        if (dist.isCumulative) {
          for (let i = 0; i <= r; i++) {
            const d = distances[i];
            const wasShot = ath.scores[d.id] && ath.scores[d.id].length > 0 && ath.scores[d.id].some(v => v !== null && v !== undefined);
            if (wasShot) {
              totalPossShots += (d.shotCount || d.teamShotCount || shotsCount);
            }
          }
          if (totalPossShots === 0) {
            totalPossShots = (dist.shotCount || dist.teamShotCount || shotsCount);
          }
        } else {
          totalPossShots = (dist.shotCount || dist.teamShotCount || shotsCount);
        }
        accuracy = totalPossShots > 0 ? (displayHits / totalPossShots) * 100 : 0;
      }

      roundScores[ath.id] = {
        roundHits,
        roundScore,
        cumulativeHits: currCumulativeHits,
        cumulativeScore: currCumulativeScore,
        displayScore,
        displayHits,
        accuracy,
        displayScoreWithSolo,
      };
    });

    // Determine elimination at the end of the current round
    let nextRoundQualifiedIds: string[] = [];
    let currentRoundEliminatedIds: string[] = [];
    let roundPendingSoloIds: string[] = [];
    let roundResoloIds: string[] = [];

    if (dist.isElimination) {
      // Sort qualified athletes of the current round to decide who progresses
      const sortedQualified = [...currentRoundParticipants].sort((idA, idB) => {
        const scoreA = roundScores[idA]?.displayScoreWithSolo || 0;
        const scoreB = roundScores[idB]?.displayScoreWithSolo || 0;
        if (scoreB !== scoreA) {
          return scoreB - scoreA;
        }

        const accA = roundScores[idA]?.accuracy || 0;
        const accB = roundScores[idB]?.accuracy || 0;
        return accB - accA;
      });

      // Calculate how many athletes are targeted to advance
      let N = sortedQualified.length;
      const elimVal = dist.eliminationValue || 0;

      if (dist.eliminationType === "count" || dist.eliminationType === "fixed") {
        N = Math.min(sortedQualified.length, elimVal);
      } else {
        // Percent
        N = Math.max(1, Math.round(sortedQualified.length * (elimVal / 100)));
      }

      if (sortedQualified.length <= N) {
        // Everyone progresses because total athletes is less than or equal to the target limit
        nextRoundQualifiedIds = [...sortedQualified];
        currentRoundEliminatedIds = [];
      } else {
        const cutoffScore = roundScores[sortedQualified[N - 1]]?.displayScoreWithSolo || 0;

        // Partition athletes using the sorting score with solo
        const sures: string[] = []; // score strictly greater than cutoff
        const contenders: string[] = []; // score exactly equal to cutoff
        const purelyEliminated: string[] = []; // score strictly less than cutoff

        sortedQualified.forEach(id => {
          const score = roundScores[id]?.displayScoreWithSolo || 0;
          if (score > cutoffScore) {
            sures.push(id);
          } else if (score === cutoffScore) {
            contenders.push(id);
          } else {
            purelyEliminated.push(id);
          }
        });

        // We assign any pending solos to the declared roundPendingSoloIds

        if (dist.isSolo) {
          // SOLO is active: we must choose exactly (N - sures.length) players from contenders based on soloHits (solo tie-break hits)
          const slotsLeft = N - sures.length;

          if (slotsLeft > 0 && slotsLeft < contenders.length) {
            // Map athlete details for easy soloHits query
            const athleteMap = new Map(athletes.map(a => [a.id, a]));

            const unshotContenders: string[] = [];
            const pendingSoloContenders: string[] = [];

            contenders.forEach(id => {
              const ath = athleteMap.get(id);
              if (!ath) return;

              const rScores = ath.scores[dist.id];
              const isUnshotInThisRound = !rScores || rScores.length === 0 || rScores.every((val: any) => val === null);

              if (isUnshotInThisRound) {
                unshotContenders.push(id);
              } else {
                const hasSolo = ath?.soloHits !== undefined && ath.soloHits[dist.id] !== undefined && ath.soloHits[dist.id] !== null;
                if (!hasSolo) {
                  pendingSoloContenders.push(id);
                }
              }
            });

            // Only contenders who have actually shot but haven't entered their solo hits should be in pending solo shootoff
            roundPendingSoloIds = [...pendingSoloContenders];

            if (unshotContenders.length > 0 || pendingSoloContenders.length > 0) {
              // Shootoff is pending! None of the contenders are eliminated yet
              nextRoundQualifiedIds = [...sures, ...contenders];
              currentRoundEliminatedIds = [...purelyEliminated];
            } else {
              // Shootout is completed! Work out winner as usual
              const contendersWithSolo = contenders.map(id => {
                const ath = athleteMap.get(id);
                const soloHits = ath?.soloHits?.[dist.id] || 0;
                return { id, soloHits };
              });

              // Sort descending by soloHits
              contendersWithSolo.sort((a, b) => b.soloHits - a.soloHits);

              const winnerScoreBoundary = contendersWithSolo[slotsLeft - 1].soloHits;
              const loserScoreBoundary = contendersWithSolo[slotsLeft].soloHits;

              if (winnerScoreBoundary === loserScoreBoundary) {
                // We have a tie at the solo cutoff boundary! Resolo is required for anyone with this score.
                const resoloCandidates = contendersWithSolo.filter(c => c.soloHits === winnerScoreBoundary).map(c => c.id);
                roundResoloIds = resoloCandidates;

                const surelySoloPassed = contendersWithSolo.filter(c => c.soloHits > winnerScoreBoundary).map(c => c.id);
                const surelySoloFailed = contendersWithSolo.filter(c => c.soloHits < winnerScoreBoundary).map(c => c.id);

                // Tie candidates are temporarily on the qualified list (not eliminated yet, will resolo)
                nextRoundQualifiedIds = [...sures, ...surelySoloPassed, ...resoloCandidates];
                currentRoundEliminatedIds = [...surelySoloFailed, ...purelyEliminated];
              } else {
                // Clean split!
                const soloPassed = contendersWithSolo.slice(0, slotsLeft).map(c => c.id);
                const soloFailed = contendersWithSolo.slice(slotsLeft).map(c => c.id);

                nextRoundQualifiedIds = [...sures, ...soloPassed];
                currentRoundEliminatedIds = [...soloFailed, ...purelyEliminated];
              }
            }
          } else {
            // No tie-break shootout required (everyone either passes or fails anyway)
            nextRoundQualifiedIds = [...sures, ...contenders];
            currentRoundEliminatedIds = [...purelyEliminated];
          }
        } else {
          // SOLO is inactive: Everyone in contenders with same score as cutoff gets qualified
          nextRoundQualifiedIds = [...sures, ...contenders];
          currentRoundEliminatedIds = [...purelyEliminated];
        }
      }
    } else {
      // No elimination, everyone qualified progresses
      nextRoundQualifiedIds = [...currentRoundParticipants];
      currentRoundEliminatedIds = [];
    }

    results.push({
      distance: dist,
      roundIndex: r,
      qualifiedIds: [...currentRoundParticipants],
      eliminatedIds: currentRoundEliminatedIds,
      scores: roundScores,
      pendingSoloIds: roundPendingSoloIds,
      pendingResoloIds: roundResoloIds,
    });

    // Pass the qualified list to the next round
    activeIds = nextRoundQualifiedIds;
  }

  return results;
}

/** Đọc số phát trúng: chế độ nhập số (1 ô) thì lấy số đã nhập, còn lại đếm phát trúng. */
export function readHitCount(hits: any[] | undefined | null, isDirectMode: boolean): number {
  if (!hits) return 0;
  if (isDirectMode && hits[0] !== null && hits[0] !== undefined) {
    const parsed = Number(hits[0]);
    return isNaN(parsed) ? 0 : parsed;
  }
  return getHitCount(hits);
}

export interface TeamRoundOptions {
  isDirectMode: boolean;
  teamDirectMaxPoints?: number;
  effectiveShotsCount: number;
  /** Ghi đè mức điểm tối đa dùng để tính % chính xác (mặc định: teamDirectMaxPoints khi ở chế độ nhập số). */
  accuracyMaxPoints?: number;
}

/**
 * Tính điểm và loại theo vòng cho thi đấu ĐỒNG ĐỘI (dùng chung cho mọi màn hình:
 * bảng xếp hạng đồng đội, bảng LED, xuất ảnh, trang chủ, điều hành giải).
 */
export function calculateTeamRounds(activeAthletes: Athlete[], distances: DistanceConfig[], opts: TeamRoundOptions): any[] {
  const { isDirectMode, effectiveShotsCount } = opts;
  const maxPts = opts.accuracyMaxPoints !== undefined ? opts.accuracyMaxPoints : (isDirectMode ? opts.teamDirectMaxPoints : undefined);
  const usePoints = maxPts !== undefined && maxPts > 0;
  const results: any[] = [];
  const teamCumulativeScores: Record<string, number> = {};
  const teamCumulativeHits: Record<string, number> = {};

  const activeTeams = Array.from(new Set(activeAthletes.map((a) => {
    const raw = a.team.trim();
    return raw === "" ? "VĐV Tự Do (Không Đội)" : raw;
  }))) as string[];

  for (let r = 0; r < distances.length; r++) {
    const dist = distances[r];
    const teamRoundScores: Record<string, {
      roundHits: number;
      roundScore: number;
      cumulativeHits: number;
      cumulativeScore: number;
      displayScore: number;
      accuracy: number;
      displayScoreWithSolo: number;
      hasUnshotMember: boolean;
      hasAnySoloEntered: boolean;
      teamSoloHits: number;
    }> = {};

    const currentRoundTeams = Array.from(new Set(activeAthletes.map((a) => {
      const raw = a.team.trim();
      return raw === "" ? "VĐV Tự Do (Không Đội)" : raw;
    }))).filter((tName) => activeTeams.includes(tName as string)) as string[];

    currentRoundTeams.forEach((teamName: string) => {
      const members = activeAthletes.filter((a) => {
        const raw = a.team.trim();
        const t = raw === "" ? "VĐV Tự Do (Không Đội)" : raw;
        return t === teamName;
      });

      const activeMembers = members.filter(memb => memb.status !== "Bỏ thi");

      // Check if any active sibling has not shot in this round at all
      const hasUnshotMember = activeMembers.some((memb) => {
        const hits = memb.scores[dist.id] || [];
        return !hits || hits.length === 0 || hits.every((v) => v === null || v === undefined);
      });

      let roundHits = 0;
      let totalSoloHits = 0;
      let hasAnySoloEntered = false;

      activeMembers.forEach((memb) => {
        const hits = memb.scores[dist.id] || [];
        roundHits += readHitCount(hits, isDirectMode);
        const soloVal = memb.soloHits?.[dist.id];
        if (soloVal !== undefined && soloVal !== null) {
          totalSoloHits += soloVal;
          hasAnySoloEntered = true;
        }
      });

      const roundScore = roundHits * dist.multiplier;
      const prevScore = teamCumulativeScores[teamName] || 0;
      const prevHits = teamCumulativeHits[teamName] || 0;

      const currCumulativeScore = prevScore + roundScore;
      const currCumulativeHits = prevHits + roundHits;

      teamCumulativeScores[teamName] = currCumulativeScore;
      teamCumulativeHits[teamName] = currCumulativeHits;

      const displayScore = dist.isCumulative ? currCumulativeScore : roundScore;
      const displayHits = dist.isCumulative ? currCumulativeHits : roundHits;

      let accuracy = 0;
      let totalPossPoints = 0;
      let totalPossShots = 0;

      activeMembers.forEach((memb) => {
        if (dist.isCumulative) {
          for (let i = 0; i <= r; i++) {
            const distI = distances[i];
            const wasShot = memb.scores[distI.id] && memb.scores[distI.id].length > 0 && memb.scores[distI.id].some(v => v !== null && v !== undefined);
            if (wasShot) {
              if (usePoints) {
                totalPossPoints += (maxPts as number) * distI.multiplier;
              } else {
                totalPossShots += effectiveShotsCount;
              }
            }
          }
        } else {
          const wasShot = memb.scores[dist.id] && memb.scores[dist.id].length > 0 && memb.scores[dist.id].some(v => v !== null && v !== undefined);
          if (wasShot) {
            if (usePoints) {
              totalPossPoints += (maxPts as number) * dist.multiplier;
            } else {
              totalPossShots += effectiveShotsCount;
            }
          } else {
            if (usePoints) {
              totalPossPoints += (maxPts as number) * dist.multiplier;
            } else {
              totalPossShots += effectiveShotsCount;
            }
          }
        }
      });

      if (usePoints) {
        if (totalPossPoints === 0) {
          totalPossPoints = activeMembers.length * (maxPts as number) * dist.multiplier;
        }
        accuracy = totalPossPoints > 0 ? (displayScore / totalPossPoints) * 100 : 0;
      } else {
        if (totalPossShots === 0) {
          const totalShotsCountInRounds = dist.isCumulative ? (r + 1) * effectiveShotsCount : effectiveShotsCount;
          totalPossShots = activeMembers.length * totalShotsCountInRounds;
        }
        accuracy = totalPossShots > 0 ? (displayHits / totalPossShots) * 100 : 0;
      }

      const displayScoreWithSolo = displayScore + (totalSoloHits * 0.001);

      teamRoundScores[teamName] = {
        roundHits,
        roundScore,
        cumulativeHits: currCumulativeHits,
        cumulativeScore: currCumulativeScore,
        displayScore,
        accuracy,
        displayScoreWithSolo,
        hasUnshotMember,
        hasAnySoloEntered,
        teamSoloHits: totalSoloHits,
      };
    });

    let nextRoundTeams: string[] = [];
    let currentRoundEliminatedTeams: string[] = [];
    let roundPendingSoloTeams: string[] = [];
    let roundResoloTeams: string[] = [];

    if (dist.isElimination) {
      const sortedTeams = [...currentRoundTeams].sort((tA: string, tB: string) => {
        const scoreA = teamRoundScores[tA]?.displayScoreWithSolo || 0;
        const scoreB = teamRoundScores[tB]?.displayScoreWithSolo || 0;
        if (scoreB !== scoreA) {
          return scoreB - scoreA;
        }
        const accA = teamRoundScores[tA]?.accuracy || 0;
        const accB = teamRoundScores[tB]?.accuracy || 0;
        return accB - accA;
      });

      let N = sortedTeams.length;
      const elimVal = dist.eliminationValue || 0;

      if (dist.eliminationType === "count" || dist.eliminationType === "fixed") {
        N = Math.min(sortedTeams.length, elimVal);
      } else {
        N = Math.max(1, Math.round(sortedTeams.length * (elimVal / 100)));
      }

      if (sortedTeams.length <= N) {
        nextRoundTeams = [...sortedTeams];
        currentRoundEliminatedTeams = [];
      } else {
        const cutoffBaseScore = teamRoundScores[sortedTeams[N - 1]]?.displayScore || 0;

        const sures = sortedTeams.filter((t) => (teamRoundScores[t]?.displayScore || 0) > cutoffBaseScore);
        const contenders = sortedTeams.filter((t) => (teamRoundScores[t]?.displayScore || 0) === cutoffBaseScore);
        const purelyEliminated = sortedTeams.filter((t) => (teamRoundScores[t]?.displayScore || 0) < cutoffBaseScore);

        const slotsLeft = N - sures.length;

        const anyTeamUnfinished = currentRoundTeams.some((t) => teamRoundScores[t]?.hasUnshotMember);

        if (anyTeamUnfinished) {
          nextRoundTeams = [...currentRoundTeams];
          currentRoundEliminatedTeams = [];
        } else {
          if (dist.isSolo && slotsLeft > 0 && slotsLeft < contenders.length) {
            const finishedContendersWithNoSolo = contenders.filter((t) => !teamRoundScores[t]?.hasAnySoloEntered);
            roundPendingSoloTeams = [...finishedContendersWithNoSolo];

            if (finishedContendersWithNoSolo.length > 0) {
              nextRoundTeams = [...sures, ...contenders];
              currentRoundEliminatedTeams = [];
            } else {
              const contendersWithSolo = contenders.map((t) => ({
                id: t,
                soloHits: teamRoundScores[t]?.teamSoloHits || 0,
              }));

              contendersWithSolo.sort((a, b) => b.soloHits - a.soloHits);

              const winnerScoreBoundary = contendersWithSolo[slotsLeft - 1].soloHits;
              const loserScoreBoundary = contendersWithSolo[slotsLeft].soloHits;

              if (winnerScoreBoundary === loserScoreBoundary) {
                const resoloCandidates = contendersWithSolo.filter((c) => c.soloHits === winnerScoreBoundary).map((c) => c.id);
                roundResoloTeams = resoloCandidates;

                const surelySoloPassed = contendersWithSolo.filter((c) => c.soloHits > winnerScoreBoundary).map((c) => c.id);
                const surelySoloFailed = contendersWithSolo.filter((c) => c.soloHits < winnerScoreBoundary).map((c) => c.id);

                nextRoundTeams = [...sures, ...surelySoloPassed, ...resoloCandidates];
                currentRoundEliminatedTeams = [...surelySoloFailed, ...purelyEliminated];
              } else {
                const soloPassed = contendersWithSolo.slice(0, slotsLeft).map((c) => c.id);
                const soloFailed = contendersWithSolo.slice(slotsLeft).map((c) => c.id);

                nextRoundTeams = [...sures, ...soloPassed];
                currentRoundEliminatedTeams = [...soloFailed, ...purelyEliminated];
              }
            }
          } else {
            nextRoundTeams = [...sures, ...contenders];
            currentRoundEliminatedTeams = [...purelyEliminated];
          }
        }
      }
    } else {
      nextRoundTeams = [...currentRoundTeams];
      currentRoundEliminatedTeams = [];
    }

    results.push({
      distance: dist,
      roundIndex: r,
      qualifiedTeams: [...currentRoundTeams],
      eliminatedTeams: currentRoundEliminatedTeams,
      pendingSoloTeams: roundPendingSoloTeams,
      pendingResoloTeams: roundResoloTeams,
      scores: teamRoundScores,
    });

    activeTeams.length = 0;
    activeTeams.push(...nextRoundTeams);
  }

  return results;
}

export interface TeamTotalsOptions {
  isDirectMode: boolean;
  /** Giải có đánh dấu VĐV bắn chính: chỉ VĐV bắn chính được tính điểm đội. */
  hasAnyPrimary: boolean;
  /** Ở chế độ tổng thường, có lọc VĐV bắn chính không (BXH "500 anh em" thì không). Mặc định: có. */
  primaryOnlyInSum?: boolean;
  /** "all" = toàn giải; số = chỉ vòng đó. Mặc định "all". */
  selectedRound?: "all" | number;
  /** Kết quả cá nhân theo vòng (cần khi chọn 1 vòng). */
  roundResults?: RoundResult[];
}

const teamKeyOf = (a: Athlete) => {
  const raw = (a.team || "").trim();
  return raw === "" ? "VĐV Tự Do (Không Đội)" : raw;
};

/**
 * Tổng điểm hiển thị của từng đội (dùng chung cho BXH, bảng LED, xuất ảnh, tổng quan).
 * Phần lẻ 0.001 x số trúng solo dùng để phân định khi bằng điểm.
 */
export function calculateTeamTotals(
  activeAthletes: Athlete[],
  distances: DistanceConfig[],
  teamRoundResults: any[],
  opts: TeamTotalsOptions
): Record<string, number> {
  const { isDirectMode, hasAnyPrimary } = opts;
  const primaryOnlyInSum = opts.primaryOnlyInSum !== false;
  const selectedRound = opts.selectedRound === undefined ? "all" : opts.selectedRound;
  const roundResults = opts.roundResults || [];
  const qualifiedIn = (rIdx: number, teamName: string) =>
    rIdx === 0 || !!teamRoundResults[rIdx]?.qualifiedTeams?.includes(teamName);
  const soloOf = (a: Athlete, distId?: string) => {
    const v = distId ? a.soloHits?.[distId] : undefined;
    return v === null || v === undefined ? 0 : v;
  };

  const scores: Record<string, number> = {};
  const hasMaxRoundScoreConf = distances.some((d) => d.isMaxRoundScore);

  if (selectedRound === "all" && hasMaxRoundScoreConf) {
    // Mỗi VĐV lấy vòng có điểm cao nhất
    const teamsList = Array.from(new Set(activeAthletes.map(teamKeyOf)));
    teamsList.forEach((teamName) => {
      const members = activeAthletes.filter(
        (a) => teamKeyOf(a) === teamName && (hasAnyPrimary ? a.isPrimaryTeam : true) && a.status !== "Bỏ thi"
      );
      let teamScoreSum = 0;
      let teamSoloSum = 0;
      members.forEach((athlete) => {
        let maxScore = -1;
        let maxSoloHits = 0;
        distances.forEach((distance, rIdx) => {
          if (!qualifiedIn(rIdx, teamName)) return;
          const score = readHitCount(athlete.scores[distance.id] || [], isDirectMode) * distance.multiplier;
          if (score > maxScore) {
            maxScore = score;
            maxSoloHits = soloOf(athlete, distance.id);
          }
        });
        teamScoreSum += maxScore >= 0 ? maxScore : 0;
        teamSoloSum += maxSoloHits;
      });
      scores[teamName] = teamScoreSum + teamSoloSum * 0.001;
    });
    return scores;
  }

  activeAthletes.forEach((athlete) => {
    if (primaryOnlyInSum && !(hasAnyPrimary ? athlete.isPrimaryTeam : true)) return;
    const teamName = teamKeyOf(athlete);
    let personalScore = 0;
    let personalSolo = 0;

    if (selectedRound === "all") {
      const lastIdx = distances.length - 1;
      const lastRound = distances[lastIdx];
      if (lastRound && !lastRound.isCumulative) {
        // Vòng cuối tính độc lập: chỉ lấy điểm vòng cuối
        if (qualifiedIn(lastIdx, teamName)) {
          personalScore = readHitCount(athlete.scores[lastRound.id] || [], isDirectMode) * lastRound.multiplier;
          personalSolo = soloOf(athlete, lastRound.id);
        }
      } else {
        // Cộng dồn: cộng các vòng đội còn thi đấu
        distances.forEach((distance, rIdx) => {
          if (!qualifiedIn(rIdx, teamName)) return;
          personalScore += readHitCount(athlete.scores[distance.id] || [], isDirectMode) * distance.multiplier;
          personalSolo += soloOf(athlete, distance.id);
        });
      }
    } else if (qualifiedIn(selectedRound, teamName)) {
      const stats = roundResults[selectedRound]?.scores[athlete.id];
      personalScore = stats ? stats.displayScore : 0;
      personalSolo += soloOf(athlete, distances[selectedRound]?.id);
    }

    scores[teamName] = (scores[teamName] || 0) + personalScore + personalSolo * 0.001;
  });
  return scores;
}

export interface SurvivalContext {
  competitionMode: string;
  roundResults: RoundResult[];
  teamRoundResults: any[];
  isDirectMode: boolean;
  isPointModeActive: boolean;
  effectiveDirectMaxPoints?: number;
  effectiveShotsCount: number;
}

export interface AthleteSurvival {
  athlete: Athlete;
  eliminatedInRoundIdx: number | null;
  isSoloPendingGlobal: boolean;
  isResoloPendingGlobal: boolean;
  survivalVal: number;
  survivalScore: number;
  survivalHits: number;
  survivalAccuracy: number;
  survivalSoloHits: number;
  isUnshot: boolean;
}

/**
 * Trạng thái "trụ hạng" của 1 VĐV: bị loại ở vòng nào, đang chờ solo,
 * và điểm / số trúng / % chính xác dùng để xếp hạng chung cuộc.
 */
export function computeAthleteSurvival(athlete: Athlete, distances: DistanceConfig[], ctx: SurvivalContext): AthleteSurvival {
  const { competitionMode, roundResults, teamRoundResults, isDirectMode, isPointModeActive, effectiveDirectMaxPoints, effectiveShotsCount } = ctx;
  const hasMaxRoundScoreConf = distances.some(d => d.isMaxRoundScore);
  // Find which round they were eliminated in (if any) or if they have a pending solo/resolo
  let eliminatedInRoundIdx: number | null = null;
  let isSoloPendingGlobal = false;
  let isResoloPendingGlobal = false;

  if (competitionMode === "team") {
    const raw = athlete.team.trim();
    const teamName = raw === "" ? "VĐV Tự Do (Không Đội)" : raw;
    for (let i = 0; i < teamRoundResults.length; i++) {
      if (teamRoundResults[i].eliminatedTeams.includes(teamName)) {
        eliminatedInRoundIdx = i;
        break;
      }
    }

    for (let i = 0; i < teamRoundResults.length; i++) {
      if (teamRoundResults[i].pendingSoloTeams?.includes(teamName)) {
        isSoloPendingGlobal = true;
        break;
      }
      if (teamRoundResults[i].pendingResoloTeams?.includes(teamName)) {
        isResoloPendingGlobal = true;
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

      if (roundResults[i].pendingSoloIds?.includes(athlete.id)) {
        isSoloPendingGlobal = true;
        break;
      }
      if (roundResults[i].pendingResoloIds?.includes(athlete.id)) {
        isResoloPendingGlobal = true;
        break;
      }
      if (roundResults[i].eliminatedIds.includes(athlete.id)) {
        eliminatedInRoundIdx = i;
        break;
      }
    }
  }

  const survivalVal = eliminatedInRoundIdx === null ? distances.length : eliminatedInRoundIdx;
  const lastActiveRoundIdx = eliminatedInRoundIdx === null ? (distances.length - 1) : eliminatedInRoundIdx;

  let survivalScore = 0;
  let survivalHits = 0;
  let survivalAccuracy = 0;
  let survivalSoloHits = 0;

  if (distances.length > 0 && lastActiveRoundIdx >= 0) {
    if (hasMaxRoundScoreConf) {
      let maxScore = -1;
      let maxHits = 0;
      let maxAccuracy = 0;
      let maxSoloHits = 0;

      let cumulativeHitsSumInShotRounds = 0;
      let cumulativeScoreSumInShotRounds = 0;
      let cumulativeMultiplierSumInShotRounds = 0;
      let cumulativeCountInShotRounds = 0;

      for (let i = 0; i <= lastActiveRoundIdx; i++) {
        const isQualifiedForRound = competitionMode === "team"
          ? (i === 0 || teamRoundResults[i]?.qualifiedTeams.includes(athlete.team.trim() === "" ? "VĐV Tự Do (Không Đội)" : athlete.team.trim()))
          : (i === 0 || roundResults[i]?.qualifiedIds.includes(athlete.id));

        if (isQualifiedForRound) {
          const dist = distances[i];
          const hits = athlete.scores[dist.id] || [];
          const hitCount = readHitCount(hits, isDirectMode);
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
            const distShotCount = (dist.shotCount !== undefined && dist.shotCount !== null && (dist.shotCount as any) !== "")
              ? Number(dist.shotCount)
              : effectiveShotsCount;
            accuracy = distShotCount > 0 ? (hitCount / distShotCount) * 100 : 0;
          }

          const soloHits = dist.isSolo ? (athlete.soloHits?.[dist.id] || 0) : 0;

          if (score > maxScore) {
            maxScore = score;
            maxHits = hitCount;
            maxAccuracy = accuracy;
            maxSoloHits = soloHits;
          }
        }
      }

      survivalScore = maxScore >= 0 ? maxScore : 0;
      survivalHits = maxHits;
      if (isPointModeActive && effectiveDirectMaxPoints !== undefined) {
        if (cumulativeMultiplierSumInShotRounds === 0 && distances[lastActiveRoundIdx]) {
          cumulativeMultiplierSumInShotRounds = distances[lastActiveRoundIdx].multiplier;
        }
        const totalPossPoints = effectiveDirectMaxPoints * cumulativeMultiplierSumInShotRounds;
        survivalAccuracy = totalPossPoints > 0 ? (cumulativeScoreSumInShotRounds / totalPossPoints) * 100 : 0;
      } else {
        let dynamicTotalPossShots = 0;
        for (let r = 0; r <= lastActiveRoundIdx; r++) {
          const isQualifiedForRound = competitionMode === "team"
            ? (r === 0 || teamRoundResults[r]?.qualifiedTeams.includes(athlete.team.trim() === "" ? "VĐV Tự Do (Không Đội)" : athlete.team.trim()))
            : (r === 0 || roundResults[r]?.qualifiedIds.includes(athlete.id));

          if (isQualifiedForRound) {
            const d = distances[r];
            const rScores = athlete.scores[d.id] || [];
            const wasShot = rScores.length > 0 && rScores.some(v => v !== null && v !== undefined);
            if (wasShot) {
              const distShotCount = (d.shotCount !== undefined && d.shotCount !== null && (d.shotCount as any) !== "")
                ? Number(d.shotCount)
                : effectiveShotsCount;
              dynamicTotalPossShots += distShotCount;
            }
          }
        }
        if (dynamicTotalPossShots === 0) {
          const fallbackDist = distances[lastActiveRoundIdx];
          const distShotCount = (fallbackDist && fallbackDist.shotCount !== undefined && fallbackDist.shotCount !== null && (fallbackDist.shotCount as any) !== "")
            ? Number(fallbackDist.shotCount)
            : effectiveShotsCount;
          dynamicTotalPossShots = distShotCount;
        }
        survivalAccuracy = dynamicTotalPossShots > 0 ? (cumulativeHitsSumInShotRounds / dynamicTotalPossShots) * 100 : 0;
      }
      survivalSoloHits = maxSoloHits;
    } else {
      const statsAtLastRound = roundResults[lastActiveRoundIdx]?.scores[athlete.id];
      if (statsAtLastRound) {
        survivalScore = statsAtLastRound.displayScore;
        survivalHits = statsAtLastRound.displayHits;
        survivalAccuracy = statsAtLastRound.accuracy;
      }
      const lastActiveDist = distances[lastActiveRoundIdx];
      if (lastActiveDist && lastActiveDist.isSolo) {
        survivalSoloHits = athlete.soloHits?.[lastActiveDist.id] || 0;
      }
    }
  }

  let isUnshot = false;
  for (let r = 0; r < distances.length; r++) {
    const isQualifiedForRound = competitionMode === "team"
      ? (r === 0 || teamRoundResults[r]?.qualifiedTeams.includes(athlete.team.trim() === "" ? "VĐV Tự Do (Không Đội)" : athlete.team.trim()))
      : (r === 0 || roundResults[r]?.qualifiedIds.includes(athlete.id));
    if (isQualifiedForRound) {
      const rDist = distances[r];
      const rScores = rDist ? athlete.scores[rDist.id] : undefined;
      const isUnshotInThisRound = !rScores || rScores.length === 0 || rScores.every((val: any) => val === null);
      if (isUnshotInThisRound) {
        isUnshot = true;
        break;
      }
    }
  }

  return {
    athlete,
    eliminatedInRoundIdx,
    isSoloPendingGlobal,
    isResoloPendingGlobal,
    survivalVal,
    survivalScore,
    survivalHits,
    survivalAccuracy,
    survivalSoloHits,
    isUnshot,
  };
}
