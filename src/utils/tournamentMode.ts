import { TournamentData } from "../lib/firebaseService";

/** Xác định loại giải (cá nhân / đồng đội / kết hợp / đối kháng) và nhãn hiển thị. */
export const resolveTournamentType = (tour: TournamentData): "individual" | "team" | "combined" | "versus" => {
  if (tour.tournamentType) return tour.tournamentType;
  if (tour.competitionMode === "team") return "team";
  if (tour.competitionMode === "individual") {
    if ((tour.teamDistances && tour.teamDistances.length > 0) || (tour.teamAthletes && tour.teamAthletes.length > 0)) {
      return "combined";
    }
    return "individual";
  }
  return "combined";
};

export const getTournamentModeLabel = (tour: TournamentData, lang: "vi" | "en" = "vi"): string => {
  const mode = resolveTournamentType(tour);
  if (mode === "combined") {
    return lang === "en" ? "Individual & Team (Combined)" : "Cá Nhân & Đồng Đội (Kết hợp)";
  } else if (mode === "team") {
    return lang === "en" ? "Team Standings" : "Đồng Đội";
  } else {
    return lang === "en" ? "Individual" : "Cá Nhân";
  }
};
