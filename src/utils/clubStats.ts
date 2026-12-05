import { SystemClub } from "../types";
import { getHitCount } from "./qualification";

/** Thống kê thành tích CLB (lượt bắn, tỉ lệ trúng, số lần lên bục...) từ danh sách giải. */
export const getClubStats = (club: SystemClub, tournamentsList: any[]) => {
  let totalShots = 0;
  let totalHits = 0;
  let podiums = 0;

  const memberEmails = new Set(club.members?.map(m => m.email?.toLowerCase().trim()).filter(Boolean) || []);
  const memberAthleteIds = new Set(club.members?.map(m => m.athleteId?.toLowerCase().trim()).filter(Boolean) || []);

  tournamentsList.forEach(tour => {
    // To avoid double counting the same athlete (e.g. if present in both tour.athletes and tour.masterAthletes)
    const uniqueAthletesMap = new Map<string, any>();
    
    // We process masterAthletes first, then overwrite/prefer inputAthletes and athletes which are the active ones with scores
    const candidateAthletes = [
      ...(tour.masterAthletes || []),
      ...(tour.inputAthletes || []),
      ...(tour.athletes || [])
    ];
    
    candidateAthletes.forEach(ath => {
      if (!ath) return;
      const idKey = ath.id ? ath.id.trim().toLowerCase() : "";
      const emailKey = ath.email ? ath.email.trim().toLowerCase() : "";
      const key = idKey || emailKey || (ath.name ? ath.name.trim().toLowerCase() : "");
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

    const tournamentMembers = allAthletes.filter(ath => {
      const emailMatch = ath.email && memberEmails.has(ath.email.toLowerCase().trim());
      const idMatch = ath.id && memberAthleteIds.has(ath.id.toLowerCase().trim());
      return emailMatch || idMatch;
    });

    tournamentMembers.forEach(ath => {
      const distances = tour.distances || [];
      distances.forEach((dist: any) => {
        const hits = ath.scores?.[dist.id] || [];
        const wasShot = Array.isArray(hits) && hits.length > 0 && hits.some(v => v !== null && v !== undefined);
        
        if (wasShot) {
          const hitCount = getHitCount(hits);
          const shotsCount = tour.shotsCount || 10;
          const isPointMode = shotsCount === 1 && tour.directMaxPoints !== undefined && tour.directMaxPoints > 0;
          
          let distShots = shotsCount;
          let distHits = hitCount;
          
          if (isPointMode) {
            const mult = dist.multiplier || 1;
            distShots = (tour.directMaxPoints || 1) * mult;
            distHits = hitCount * mult;
          }
          
          totalShots += distShots;
          totalHits += distHits;
        }
      });
    });

    if (tour.distances && tour.distances.length > 0) {
      const activeAthletes = allAthletes.filter(a => a.status !== "Bỏ thi");
      const standings = activeAthletes.map(athlete => {
        let totalScore = 0;
        tour.distances.forEach((dist: any) => {
          const hits = athlete.scores?.[dist.id] || [];
          const hitCount = getHitCount(hits);
          totalScore += hitCount * dist.multiplier;
        });
        return { ...athlete, totalScore };
      }).sort((a, b) => b.totalScore - a.totalScore);

      standings.slice(0, Math.min(3, standings.length)).forEach(ath => {
        const isMember = (ath.email && memberEmails.has(ath.email.toLowerCase().trim())) ||
                         (ath.id && memberAthleteIds.has(ath.id.toLowerCase().trim()));
        if (isMember) {
          podiums++;
        }
      });
    }

    const teamsList = tour.teamAthletes || [];
    if (teamsList.length > 0) {
      const teamStandings = [...teamsList].sort((a, b) => {
        const scoreA = typeof a.score === "number" ? a.score : 0;
        const scoreB = typeof b.score === "number" ? b.score : 0;
        return scoreB - scoreA;
      });

      teamStandings.slice(0, Math.min(3, teamStandings.length)).forEach(team => {
        if (team.name && team.name.toLowerCase().trim() === club.name.toLowerCase().trim()) {
          podiums++;
        }
      });
    }
  });

  const hitRate = totalShots > 0 ? (totalHits / totalShots) * 100 : 0;

  return {
    totalShots,
    totalHits,
    hitRate,
    podiums
  };
};
