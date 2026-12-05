import { useEffect, useRef } from "react";
import { MatchHistoryItem } from "../types";
import { stripBase64Avatars, restoreBase64Avatars } from "../utils/avatarHelpers";

/** Giá trị hiện tại của giải đang mở, dùng cho sao lưu tự động. */
export interface AutoBackupState {
  matchName: any;
  distances: any;
  shotsCount: any;
  athletes: any;
  teamDistances: any;
  teamShotsCount: any;
  teamAthletes: any;
  inputAthletes: any;
  teamInputAthletes: any;
  directMaxPoints: any;
  teamDirectMaxPoints: any;
  directMaxShots: any;
  teamDirectMaxShots: any;
  masterAthletes: any;
  history: any;
  userRole: any;
  activeHistoryId: any;
  currentTournamentDoc: any;
}

/**
 * SAO LƯU TỰ ĐỘNG 2 LỚP (tách ra từ App.tsx, giữ nguyên hành vi):
 * - mỗi 5 phút ghi đè bản mới nhất, mỗi 15 phút lưu 1 mốc thời gian (trên máy)
 * - mỗi 20 phút lưu 1 bản vào Lịch sử
 * Chỉ chạy khi đang mở giải và người dùng là admin / sub-admin của giải.
 */
export function useAutoBackup(state: AutoBackupState, setHistory: (fn: (prev: MatchHistoryItem[]) => MatchHistoryItem[]) => void) {
  const ref = useRef(state);
  ref.current = { ...state, inputAthletes: state.inputAthletes || [], teamInputAthletes: state.teamInputAthletes || [] };

  const performAutoBackup = (isTimeline: boolean) => {
    // Only perform background auto-backups when inside a tournament (activeHistoryId is set)
    if (!ref.current.activeHistoryId) return;

    // Only perform background auto-backups for active admins/owners and sub-admins
    if (ref.current.userRole !== "admin" && ref.current.userRole !== "subAdmin") return;

    // Check 15-minute creation gate
    let creationTimeMs = Date.now();
    const currentActiveId = ref.current.activeHistoryId;
    const currentDoc = ref.current.currentTournamentDoc;

    if (currentActiveId) {
      if (currentActiveId.startsWith("tour-") && currentDoc?.createdAt) {
        if (typeof currentDoc.createdAt.toDate === "function") {
          creationTimeMs = currentDoc.createdAt.toDate().getTime();
        } else if (currentDoc.createdAt.seconds) {
          creationTimeMs = currentDoc.createdAt.seconds * 1000;
        } else {
          const parsed = Date.parse(currentDoc.createdAt);
          if (!isNaN(parsed)) creationTimeMs = parsed;
        }
      } else {
        const storedCreated = localStorage.getItem(`slingshot_created_at_${currentActiveId}`);
        if (storedCreated) {
          creationTimeMs = Number(storedCreated);
        }
      }
    } else {
      const storedCreated = localStorage.getItem("slingshot_created_at_local");
      if (storedCreated) {
        creationTimeMs = Number(storedCreated);
      } else {
        const now = Date.now();
        localStorage.setItem("slingshot_created_at_local", now.toString());
        creationTimeMs = now;
      }
    }

    const minutesElapsed = (Date.now() - creationTimeMs) / (60 * 1000);
    if (minutesElapsed < 15) {
      console.log(`[AutoBackup] Skipped: only runs 15 minutes after creation. Elapsed: ${minutesElapsed.toFixed(1)}m`);
      return;
    }

    try {
      const backupData = {
        matchName: ref.current.matchName,
        distances: ref.current.distances,
        shotsCount: ref.current.shotsCount,
        athletes: stripBase64Avatars(ref.current.athletes),
        teamDistances: ref.current.teamDistances,
        teamShotsCount: ref.current.teamShotsCount,
        teamAthletes: stripBase64Avatars(ref.current.teamAthletes),
        inputAthletes: stripBase64Avatars(ref.current.inputAthletes),
        teamInputAthletes: stripBase64Avatars(ref.current.teamInputAthletes),
        directMaxPoints: ref.current.directMaxPoints,
        teamDirectMaxPoints: ref.current.teamDirectMaxPoints,
        directMaxShots: ref.current.directMaxShots,
        teamDirectMaxShots: ref.current.teamDirectMaxShots,
        masterAthletes: stripBase64Avatars(ref.current.masterAthletes),
        history: stripBase64Avatars(ref.current.history),
        activeHistoryId: currentActiveId,
        backedUpAt: new Date().toISOString(),
      };

      const dataStr = JSON.stringify(backupData);
      const timestamp = Date.now();
      const currentMatchName = ref.current.matchName || "Giải đấu không tên";

      // Read current local backups index
      const savedIndex = localStorage.getItem("vsc_device_backups_index");
      let backupsIndex: { id: string; timestamp: number; matchName: string; isTimeline: boolean }[] = [];
      if (savedIndex) {
        try {
          backupsIndex = JSON.parse(savedIndex);
        } catch {
          backupsIndex = [];
        }
      }

      if (isTimeline) {
        // Timeline Backup (Every 15 minutes - max 5 files)
        const newBackupId = `vsc_backup_timeline_${timestamp}`;
        localStorage.setItem(newBackupId, dataStr);

        backupsIndex.unshift({
          id: newBackupId,
          timestamp,
          matchName: currentMatchName,
          isTimeline: true
        });

        // Retain only latest 5 timeline archives
        const timelineBackups = backupsIndex.filter(b => b.isTimeline);
        if (timelineBackups.length > 5) {
          const toRemove = timelineBackups.slice(5);
          toRemove.forEach(b => {
            localStorage.removeItem(b.id);
          });
          backupsIndex = backupsIndex.filter(b => !toRemove.some(r => r.id === b.id));
        }
      } else {
        // Latest Backup (Every 5 minutes - overwrite)
        const latestId = "vsc_backup_latest";
        localStorage.setItem(latestId, dataStr);

        const latestIdx = backupsIndex.findIndex(b => b.id === latestId);
        const item = {
          id: latestId,
          timestamp,
          matchName: currentMatchName,
          isTimeline: false
        };
        if (latestIdx !== -1) {
          backupsIndex[latestIdx] = item;
        } else {
          backupsIndex.push(item);
        }
      }

      localStorage.setItem("vsc_device_backups_index", JSON.stringify(backupsIndex));
      window.dispatchEvent(new CustomEvent("vsc_backups_updated"));
      console.log(`[AutoBackup] Created ${isTimeline ? "Timeline" : "Latest"} local backup successfully.`);
    } catch (err) {
      console.warn("[AutoBackup] Failed to run background auto-backup:", err);
    }
  };

  const performHistoryAutoBackup = () => {
    // Only perform background auto-backups when inside a tournament (activeHistoryId is set)
    if (!ref.current.activeHistoryId) return;

    // Only perform background auto-backups for active admins/owners and sub-admins
    if (ref.current.userRole !== "admin" && ref.current.userRole !== "subAdmin") return;

    // Check 15-minute creation gate
    let creationTimeMs = Date.now();
    const currentActiveId = ref.current.activeHistoryId;
    const currentDoc = ref.current.currentTournamentDoc;

    if (currentActiveId) {
      if (currentActiveId.startsWith("tour-") && currentDoc?.createdAt) {
        if (typeof currentDoc.createdAt.toDate === "function") {
          creationTimeMs = currentDoc.createdAt.toDate().getTime();
        } else if (currentDoc.createdAt.seconds) {
          creationTimeMs = currentDoc.createdAt.seconds * 1000;
        } else {
          const parsed = Date.parse(currentDoc.createdAt);
          if (!isNaN(parsed)) creationTimeMs = parsed;
        }
      } else {
        const storedCreated = localStorage.getItem(`slingshot_created_at_${currentActiveId}`);
        if (storedCreated) {
          creationTimeMs = Number(storedCreated);
        }
      }
    } else {
      const storedCreated = localStorage.getItem("slingshot_created_at_local");
      if (storedCreated) {
        creationTimeMs = Number(storedCreated);
      } else {
        const now = Date.now();
        localStorage.setItem("slingshot_created_at_local", now.toString());
        creationTimeMs = now;
      }
    }

    const minutesElapsed = (Date.now() - creationTimeMs) / (60 * 1000);
    if (minutesElapsed < 15) {
      console.log(`[HistoryAutoBackup] Skipped: only runs 15 minutes after creation. Elapsed: ${minutesElapsed.toFixed(1)}m`);
      return;
    }

    try {
      const pad = (n: number) => n.toString().padStart(2, "0");
      const formatBackupTime = (date: Date) => {
        const hh = pad(date.getHours());
        const mm = pad(date.getMinutes());
        const DD = pad(date.getDate());
        const MM = pad(date.getMonth() + 1);
        const YYYY = date.getFullYear();
        return `${hh}:${mm} - ${DD}/${MM}/${YYYY}`;
      };

      const currentMatchName = ref.current.matchName || "Giải đấu không tên";
      const finalName = `${currentMatchName} (${formatBackupTime(new Date())})`;

      const restoredAthletes = restoreBase64Avatars(ref.current.athletes);

      const newHistoryItem: MatchHistoryItem = {
        id: `hist-auto-${Date.now()}`,
        date: new Date().toISOString(),
        matchName: finalName,
        shotCount: ref.current.shotsCount,
        distances: ref.current.distances,
        athletes: restoredAthletes,
        masterCount: restoredAthletes.length,
        masterAthletes: restoredAthletes,
        teamDistances: ref.current.teamDistances,
        teamShotCount: ref.current.teamShotsCount,
        teamAthletes: restoreBase64Avatars(ref.current.teamAthletes),
        isAutoBackup: true,
      };

      setHistory((prev) => [newHistoryItem, ...prev]);
      console.log(`[HistoryAutoBackup] Created history record archive: ${finalName}`);
    } catch (err) {
      console.warn("[HistoryAutoBackup] Failed to run history auto-backup:", err);
    }
  };

  // Run the background intervals
  useEffect(() => {
    // Overwrite backup runs every 5 minutes
    const latestTimer = setInterval(() => {
      performAutoBackup(false);
    }, 5 * 60 * 1000);

    // Snapshot timeline backup runs every 15 minutes
    const timelineTimer = setInterval(() => {
      performAutoBackup(true);
    }, 15 * 60 * 1000);

    // History auto-backup runs every 20 minutes (new requirement)
    const historyAutoTimer = setInterval(() => {
      performHistoryAutoBackup();
    }, 20 * 60 * 1000);

    return () => {
      clearInterval(latestTimer);
      clearInterval(timelineTimer);
      clearInterval(historyAutoTimer);
    };
  }, []);
}
