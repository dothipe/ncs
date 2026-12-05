import { useEffect } from "react";
import { MatchHistoryItem, StoredAthleteList } from "../types";

/** Dữ liệu và hàm cập nhật từ App mà nhóm hàm này cần. */
export type UseTournamentAutoSaveContext = Record<string, any>;

/**
 * Tự lưu phiên giải vào máy khi dữ liệu thay đổi
 * Tách ra từ App.tsx, giữ nguyên hành vi.
 */
export function useTournamentAutoSave(ctx: UseTournamentAutoSaveContext) {
  const { activeHistoryId, athletes, distances, endDate, location, masterAthletes, matchName, setActiveHistoryId, setHistory, setStoredAthleteLists, shotsCount, startDate, teamAthletes, teamDistances, teamShotsCount } = ctx;

  // Auto-save tournament session data (including roster and point modifications) on changes
  useEffect(() => {
    if (!matchName || !matchName.trim()) {
      return;
    }
    if (athletes.length === 0 && masterAthletes.length === 0 && teamAthletes.length === 0) {
      return;
    }

    const isOnlineTour = !!(activeHistoryId && activeHistoryId.startsWith("tour-"));
    // DO NOT run local history auto-save if we are currently viewing an online tournament
    // Online tournaments are persisted directly in Firestore and must never overwrite local offline history archives.
    if (isOnlineTour) {
      return;
    }

    const athletesToSave = masterAthletes.length > 0 ? masterAthletes : athletes;

    // 1. Update or Insert the tournament snapshot in the history archive
    setHistory((prevHistory) => {
      let existingIndex = -1;
      if (activeHistoryId) {
        existingIndex = prevHistory.findIndex((h) => h.id === activeHistoryId);
      }
      if (existingIndex === -1 && !isOnlineTour) {
        existingIndex = prevHistory.findIndex(
          (h) => h.matchName.trim().toLowerCase() === matchName.trim().toLowerCase()
        );
      }

      const matchId = existingIndex > -1 ? prevHistory[existingIndex].id : activeHistoryId || `hist-${Date.now()}`;

      const updatedItem: MatchHistoryItem = {
        id: matchId,
        date: new Date().toISOString(),
        matchName: matchName.trim(),
        shotCount: shotsCount,
        distances: [...distances],
        athletes: JSON.parse(JSON.stringify(athletes)),
        masterCount: masterAthletes.length,
        masterAthletes: JSON.parse(JSON.stringify(masterAthletes)),
        teamDistances: [...teamDistances],
        teamShotCount: teamShotsCount,
        teamAthletes: JSON.parse(JSON.stringify(teamAthletes)),
        startDate: startDate,
        endDate: endDate,
        location: location,
      };

      // Set active history ID safely (ONLY if not an online tour)
      if (!isOnlineTour && activeHistoryId !== matchId) {
        setTimeout(() => setActiveHistoryId(matchId), 0);
      }

      if (existingIndex > -1) {
        const copy = [...prevHistory];
        copy[existingIndex] = updatedItem;
        return copy;
      } else {
        return [updatedItem, ...prevHistory];
      }
    });

    // 2. Update or Insert the saved roster list under the same tournament name
    setStoredAthleteLists((prevLists) => {
      const existingIdx = prevLists.findIndex(
        (list) => list.name.trim().toLowerCase() === matchName.trim().toLowerCase()
      );

      const listId = existingIdx > -1 ? prevLists[existingIdx].id : `list-${Date.now()}`;
      const updatedList: StoredAthleteList = {
        id: listId,
        name: matchName.trim(),
        createdAt: new Date().toISOString(),
        athletes: JSON.parse(JSON.stringify(athletesToSave)),
      };

      if (existingIdx > -1) {
        const copy = [...prevLists];
        copy[existingIdx] = updatedList;
        return copy;
      } else {
        return [updatedList, ...prevLists];
      }
    });

  }, [matchName, distances, shotsCount, athletes, masterAthletes, activeHistoryId, teamDistances, teamShotsCount, teamAthletes, startDate, endDate]);


}
