import { SystemClub } from "../types";
import { getHitCount } from "./qualification";
import { compressImage as compressImageBase } from "./imageCompress";

/** Nén ảnh logo / ảnh CLB (tối đa 180px). */
export const compressImage = (base64Str: string, maxWidth = 180, maxHeight = 180): Promise<string> =>
  compressImageBase(base64Str, maxWidth, maxHeight);

/** Thống kê chi tiết CLB và thành tích PK, dùng cho danh bạ CLB. */
export const getDetailedClubStats = (club: SystemClub, tournamentsList: any[]) => {
  let totalShots = 0;
  let totalHits = 0;
  let podiums = 0;

  const normalizeId = (idStr: string) => {
    if (!idStr) return "";
    const cleaned = idStr.trim().toLowerCase().replace(/^vsc-0*/, "").replace(/^0+/, "");
    return cleaned || idStr.trim().toLowerCase();
  };
  const normalizeName = (s: string) => (s ? s.trim().toLowerCase().replace(/\s+/g, " ") : "");

  const memberEmails = new Set(club.members?.map(m => m.email?.toLowerCase().trim()).filter(Boolean) || []);
  const memberAthleteIds = new Set(club.members?.map(m => m.athleteId?.toLowerCase().trim()).filter(Boolean) || []);
  const memberNormIds = new Set(club.members?.map(m => normalizeId(m.athleteId)).filter(Boolean) || []);
  const memberNames = new Set(club.members?.map(m => m.name?.toLowerCase().trim()).filter(Boolean) || []);
  const memberNormNames = new Set(club.members?.map(m => normalizeName(m.name)).filter(Boolean) || []);
  const clubNameLower = club.name ? club.name.trim().toLowerCase() : "";

  // Track member contributions
  const memberContributions: Record<string, { shots: number; hits: number; accuracy: number }> = {};
  club.members?.forEach(m => {
    const defaultObj = { shots: 0, hits: 0, accuracy: 0 };
    if (m.userId) memberContributions[m.userId] = { ...defaultObj };
    if (m.athleteId) memberContributions[m.athleteId] = { ...defaultObj };
    if (m.email) memberContributions[m.email.toLowerCase().trim()] = { ...defaultObj };
    if (m.name) memberContributions[m.name.toLowerCase().trim()] = { ...defaultObj };
  });

  const seenMatchKeys = new Set<string>();

  tournamentsList.forEach(tour => {
    if (!tour) return;
    const tourTitle = tour.matchName || tour.name || "Giải đấu";
    const tourDate = tour.date || tour.startDate || (tour.createdAt?.seconds ? new Date(tour.createdAt.seconds * 1000).toISOString() : "");
    const compositeKey = `${tour.id || ""}-${tourTitle}-${tourDate}`.trim().toLowerCase();
    if (seenMatchKeys.has(compositeKey)) return;
    seenMatchKeys.add(compositeKey);

    // Collect all candidate athlete pools from the tournament
    const candidateAthletes = [
      ...(tour.masterAthletes || []),
      ...(tour.inputAthletes || []),
      ...(tour.athletes || []),
      ...(tour.teamInputAthletes || []),
      ...(tour.teamAthletes || []),
      ...(tour.teamMasterAthletes || []),
      ...(tour.indAthletes || [])
    ];

    const uniqueAthletesMap = new Map<string, any>();
    candidateAthletes.forEach(ath => {
      if (!ath) return;
      const idKey = ath.id ? ath.id.trim().toLowerCase() : "";
      const emailKey = ath.email ? ath.email.trim().toLowerCase() : "";
      const nameKey = ath.name ? ath.name.trim().toLowerCase() : "";
      const key = idKey || emailKey || nameKey;
      if (!key) return;

      const existing = uniqueAthletesMap.get(key);
      if (!existing) {
        uniqueAthletesMap.set(key, ath);
      } else {
        const existingScoreCount = existing.scores ? Object.keys(existing.scores).length : 0;
        const currentScoreCount = ath.scores ? Object.keys(ath.scores).length : 0;
        if (currentScoreCount >= existingScoreCount) {
          uniqueAthletesMap.set(key, ath);
        }
      }
    });

    const allAthletes = Array.from(uniqueAthletesMap.values());

    const isClubMemberOrTeam = (ath: any) => {
      if (!ath) return false;
      const athEmail = ath.email ? ath.email.toLowerCase().trim() : "";
      const athId = ath.id ? ath.id.toLowerCase().trim() : "";
      const athNormId = normalizeId(ath.id);
      const athName = ath.name ? ath.name.toLowerCase().trim() : "";
      const athNormName = normalizeName(ath.name);
      const athTeam = ath.team ? ath.team.toLowerCase().trim() : "";

      if (athEmail && memberEmails.has(athEmail)) return true;
      if (athId && memberAthleteIds.has(athId)) return true;
      if (athNormId && memberNormIds.has(athNormId)) return true;
      if (athName && memberNames.has(athName)) return true;
      if (athNormName && memberNormNames.has(athNormName)) return true;
      if (clubNameLower && athTeam && (athTeam === clubNameLower || athTeam.includes(clubNameLower))) return true;
      return false;
    };

    const tournamentMembers = allAthletes.filter(isClubMemberOrTeam);

    tournamentMembers.forEach(ath => {
      let memberShots = 0;
      let memberHits = 0;

      if (ath.scores) {
        Object.entries(ath.scores).forEach(([distId, scoreArr]: [string, any]) => {
          if (Array.isArray(scoreArr)) {
            const distConfig = tour.distances?.find((d: any) => d.id === distId);
            const roundShotCount = (distConfig?.shotCount !== undefined && distConfig?.shotCount !== null && distConfig?.shotCount !== "")
              ? Number(distConfig.shotCount)
              : (tour.shotsCount || 10);

            if (scoreArr.length > 1) {
              memberShots += scoreArr.length;
              memberHits += getHitCount(scoreArr);
            } else if (scoreArr.length === 1) {
              const hc = getHitCount(scoreArr);
              memberHits += hc;
              memberShots += roundShotCount;
            }
          }
        });
      }

      if (ath.soloHits) {
        Object.entries(ath.soloHits).forEach(([distId, h]: [string, any]) => {
          if (typeof h === "number" && h > 0) {
            const distConfig = tour.distances?.find((d: any) => d.id === distId);
            const roundShotCount = (distConfig?.shotCount !== undefined && distConfig?.shotCount !== null && distConfig?.shotCount !== "")
              ? Number(distConfig.shotCount)
              : (tour.shotsCount || 10);

            memberHits += h;
            memberShots += roundShotCount;
          }
        });
      }

      if (memberShots === 0 && memberHits > 0) {
        memberShots = memberHits;
      }

      totalShots += memberShots;
      totalHits += memberHits;

      // Find the actual club member reference to add contributions
      const matchedMember = club.members?.find(m => {
        const mEmail = m.email ? m.email.toLowerCase().trim() : "";
        const mId = m.athleteId ? m.athleteId.toLowerCase().trim() : "";
        const mNormId = normalizeId(m.athleteId);
        const mName = m.name ? m.name.toLowerCase().trim() : "";
        const mNormName = normalizeName(m.name);
        const mUserId = m.userId ? m.userId.toLowerCase().trim() : "";

        const athEmail = ath.email ? ath.email.toLowerCase().trim() : "";
        const athId = ath.id ? ath.id.toLowerCase().trim() : "";
        const athNormId = normalizeId(ath.id);
        const athName = ath.name ? ath.name.toLowerCase().trim() : "";
        const athNormName = normalizeName(ath.name);
        const athUserId = ath.userId ? ath.userId.toLowerCase().trim() : "";

        if (mUserId && athUserId && mUserId === athUserId) return true;
        if (mEmail && athEmail && mEmail === athEmail) return true;
        if (mId && athId && mId === athId) return true;
        if (mNormId && athNormId && mNormId === athNormId) return true;
        if (mName && athName && mName === athName) return true;
        if (mNormName && athNormName && mNormName === athNormName) return true;
        return false;
      });

      if (matchedMember) {
        const memberKey = matchedMember.userId || matchedMember.athleteId || matchedMember.email || matchedMember.name;
        const current = (matchedMember.userId && memberContributions[matchedMember.userId]) ||
                        (matchedMember.athleteId && memberContributions[matchedMember.athleteId]) ||
                        (matchedMember.email && memberContributions[matchedMember.email.toLowerCase().trim()]) ||
                        (matchedMember.name && memberContributions[matchedMember.name.toLowerCase().trim()]) ||
                        (memberKey && memberContributions[memberKey]) ||
                        { shots: 0, hits: 0, accuracy: 0 };

        current.shots += memberShots;
        current.hits += memberHits;
        current.accuracy = current.shots > 0 ? (current.hits / current.shots) * 100 : 0;

        if (matchedMember.userId) memberContributions[matchedMember.userId] = current;
        if (matchedMember.athleteId) memberContributions[matchedMember.athleteId] = current;
        if (matchedMember.email) memberContributions[matchedMember.email.toLowerCase().trim()] = current;
        if (matchedMember.name) memberContributions[matchedMember.name.toLowerCase().trim()] = current;
      }
    });

    // Count Individual Podiums (Top 3)
    const activeAthletes = allAthletes.filter(a => a.status !== "Bỏ thi");
    if (activeAthletes.length > 0) {
      const distances = tour.distances || [];
      const standings = activeAthletes.map(athlete => {
        let totalScore = 0;
        let totalAthleteHits = 0;

        if (distances.length > 0) {
          distances.forEach((dist: any) => {
            const hits = athlete.scores?.[dist.id] || [];
            const hitCount = getHitCount(hits);
            totalScore += hitCount * (dist.multiplier || 1);
            totalAthleteHits += hitCount;
          });
        } else if (athlete.scores) {
          Object.values(athlete.scores).forEach((scoreArr: any) => {
            if (Array.isArray(scoreArr)) {
              const hitCount = getHitCount(scoreArr);
              totalScore += hitCount;
              totalAthleteHits += hitCount;
            }
          });
        }

        if (athlete.soloHits) {
          Object.values(athlete.soloHits).forEach((h: any) => {
            if (typeof h === "number") {
              totalScore += h;
              totalAthleteHits += h;
            }
          });
        }

        return { ...athlete, totalScore, totalAthleteHits };
      }).sort((a, b) => b.totalScore - a.totalScore || b.totalAthleteHits - a.totalAthleteHits);

      standings.slice(0, Math.min(3, standings.length)).forEach(ath => {
        if (isClubMemberOrTeam(ath) && (ath.totalScore > 0 || ath.totalAthleteHits > 0)) {
          podiums++;
        }
      });
    }

    // Count Team Podiums
    const teamsList = [
      ...(tour.teamAthletes || []),
      ...(tour.teamInputAthletes || []),
      ...(tour.teamMasterAthletes || [])
    ];
    if (teamsList.length > 0) {
      const teamStandings = [...teamsList].sort((a, b) => {
        const scoreA = typeof a.score === "number" ? a.score : 0;
        const scoreB = typeof b.score === "number" ? b.score : 0;
        return scoreB - scoreA;
      });

      teamStandings.slice(0, Math.min(3, teamStandings.length)).forEach(team => {
        const tName = team.name ? team.name.toLowerCase().trim() : "";
        if (tName && clubNameLower && (tName === clubNameLower || tName.includes(clubNameLower))) {
          podiums++;
        }
      });
    }
  });

  // Calculate accuracies for contributions
  Object.keys(memberContributions).forEach(userId => {
    const item = memberContributions[userId];
    item.accuracy = item.shots > 0 ? (item.hits / item.shots) * 100 : 0;
  });

  const hitRate = totalShots > 0 ? (totalHits / totalShots) * 100 : 0;

  return {
    totalShots,
    totalHits,
    hitRate,
    podiums,
    memberContributions
  };
};

export const getPkPerformanceStats = (club: SystemClub, challengesList: any[], allClubsList: SystemClub[]) => {
  const stats: Record<string, { 
    id: string;
    uid: string; 
    name: string; 
    wins: number; 
    losses: number; 
    draws: number; 
    elo: number; 
    streak: number; 
    isClub?: boolean;
  }> = {};

  challengesList.forEach((challenge) => {
    if (challenge.status !== "completed" || !challenge.scores) return;

    let challengerKey = challenge.challengerUid;
    let opponentKey = challenge.opponentUid;
    let finalChallengerName = challenge.challengerName;
    let finalOpponentName = challenge.opponentName || "Đối thủ";

    if (challenge.type === "team_vs_team") {
      const cleanChName = challenge.challengerName?.trim().toLowerCase();
      const cleanOpName = challenge.opponentName?.trim().toLowerCase();

      const matchChClub = allClubsList.find(c => c.name?.trim().toLowerCase() === cleanChName);
      const matchOpClub = allClubsList.find(c => c.name?.trim().toLowerCase() === cleanOpName);

      challengerKey = matchChClub ? `club-${matchChClub.id}` : `club-${challenge.challengerUid}`;
      opponentKey = matchOpClub ? `club-${matchOpClub.id}` : `club-${challenge.opponentUid}`;

      if (matchChClub) {
        finalChallengerName = matchChClub.name;
      }
      if (matchOpClub) {
        finalOpponentName = matchOpClub.name;
      }
    } else {
      challengerKey = challenge.challengerUid;
      opponentKey = challenge.opponentUid;
    }

    if (!challengerKey || !opponentKey) return;

    if (!stats[challengerKey]) {
      stats[challengerKey] = { 
        id: challengerKey,
        uid: challenge.challengerUid, 
        name: finalChallengerName, 
        wins: 0, 
        losses: 0, 
        draws: 0, 
        elo: 1000, 
        streak: 0,
        isClub: challenge.type === "team_vs_team"
      };
    }
    if (!stats[opponentKey]) {
      stats[opponentKey] = { 
        id: opponentKey,
        uid: challenge.opponentUid!, 
        name: finalOpponentName, 
        wins: 0, 
        losses: 0, 
        draws: 0, 
        elo: 1000, 
        streak: 0,
        isClub: challenge.type === "team_vs_team"
      };
    }

    const scores = challenge.scores;
    const chScores = scores.challengerScores || [];
    const opScores = scores.opponentScores || [];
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

    const rCh = stats[challengerKey].elo;
    const rOp = stats[opponentKey].elo;
    const expectedCh = 1 / (1 + Math.pow(10, (rOp - rCh) / 400));
    const expectedOp = 1 / (1 + Math.pow(10, (rCh - rOp) / 400));
    const K = 32;

    if (challengerWin) {
      stats[challengerKey].wins += 1;
      stats[challengerKey].streak += 1;
      stats[opponentKey].losses += 1;
      stats[opponentKey].streak = 0;

      stats[challengerKey].elo = Math.round(rCh + K * (1 - expectedCh));
      stats[opponentKey].elo = Math.round(rOp + K * (0 - expectedOp));
    } else if (opponentWin) {
      stats[opponentKey].wins += 1;
      stats[opponentKey].streak += 1;
      stats[challengerKey].losses += 1;
      stats[challengerKey].streak = 0;

      stats[opponentKey].elo = Math.round(rOp + K * (1 - expectedOp));
      stats[challengerKey].elo = Math.round(rCh + K * (0 - expectedCh));
    } else {
      stats[challengerKey].draws += 1;
      stats[opponentKey].draws += 1;

      stats[challengerKey].elo = Math.round(rCh + K * (0.5 - expectedCh));
      stats[opponentKey].elo = Math.round(rOp + K * (0.5 - expectedOp));
    }
  });

  const clubKey = `club-${club.id}`;
  const clubData = stats[clubKey] || { wins: 0, losses: 0, draws: 0, elo: 1000, streak: 0 };
  const clubTotalMatches = clubData.wins + clubData.losses + clubData.draws;
  const clubWinRate = clubTotalMatches > 0 ? Math.round((clubData.wins / clubTotalMatches) * 100) : 0;

  let totalMemberElo = 0;
  let memberCountWithElo = 0;
  let totalMemberWins = 0;
  let totalMemberLosses = 0;
  let totalMemberDraws = 0;

  const clubMembers = club.members || [];
  clubMembers.forEach(m => {
    let foundStat = null;
    if (m.userId && stats[m.userId]) {
      foundStat = stats[m.userId];
    } else if (m.athleteId && stats[m.athleteId]) {
      foundStat = stats[m.athleteId];
    } else {
      const cleanMName = m.name?.trim().toLowerCase();
      const matched = Object.values(stats).find(s => !s.isClub && s.name?.trim().toLowerCase() === cleanMName);
      if (matched) {
        foundStat = matched;
      }
    }

    if (foundStat) {
      totalMemberElo += foundStat.elo;
      memberCountWithElo++;
      totalMemberWins += foundStat.wins;
      totalMemberLosses += foundStat.losses;
      totalMemberDraws += foundStat.draws;
    }
  });

  const avgMemberElo = memberCountWithElo > 0 ? Math.round(totalMemberElo / memberCountWithElo) : 1000;
  const totalMemberMatches = totalMemberWins + totalMemberLosses + totalMemberDraws;
  const memberWinRate = totalMemberMatches > 0 ? Math.round((totalMemberWins / totalMemberMatches) * 100) : 0;

  return {
    clubElo: clubData.elo,
    clubWins: clubData.wins,
    clubLosses: clubData.losses,
    clubDraws: clubData.draws,
    clubTotalMatches,
    clubWinRate,
    avgMemberElo,
    totalMemberWins,
    totalMemberLosses,
    totalMemberDraws,
    totalMemberMatches,
    memberWinRate,
    memberCountWithElo
  };
};
