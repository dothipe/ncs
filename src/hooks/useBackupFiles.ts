import { MatchHistoryItem } from "../types";
import { restoreBase64Avatars, saveAvatarsFromAthletes } from "../utils/avatarHelpers";

/** Dữ liệu và hàm cập nhật mà phần nhập/xuất file sao lưu cần. */
export interface BackupFilesContext {
  athletes: any;
  distances: any;
  history: any;
  masterAthletes: any;
  matchName: any;
  shotsCount: any;
  teamAthletes: any;
  teamDistances: any;
  teamShotsCount: any;
  language: any;
  setAthletes: any;
  setDistances: any;
  setHistory: any;
  setMatchName: any;
  setShotsCount: any;
  setTeamAthletes: any;
  setTeamDistances: any;
  setTeamShotsCount: any;
}

/**
 * Nhập / xuất file sao lưu JSON (giải đang mở, hoặc toàn bộ dữ liệu + lịch sử).
 * Tách ra từ App.tsx, giữ nguyên hành vi.
 */
export function useBackupFiles(ctx: BackupFilesContext) {
  const { athletes, distances, history, masterAthletes, matchName, shotsCount, teamAthletes, teamDistances, teamShotsCount, language, setAthletes, setDistances, setHistory, setMatchName, setShotsCount, setTeamAthletes, setTeamDistances, setTeamShotsCount } = ctx;

  // Validate and read imported text data backup (Active tournament configuration & active athletes only)
  const handleImportSingleBackup = (dataString: string): boolean => {
    try {
      const parsed = JSON.parse(dataString);
      if (
        typeof parsed === "object" &&
        parsed !== null &&
        Array.isArray(parsed.distances) &&
        Array.isArray(parsed.athletes)
      ) {
        const incomingName = (parsed.matchName || "Giải đấu mới").trim();

        // Find existing with same name in history
        const duplicateIdx = history.findIndex(
          (h) => h.matchName.trim().toLowerCase() === incomingName.toLowerCase()
        );

        let finalName = incomingName;
        let shouldOverwrite = false;
        let shouldAppendNew = true;
        let proceed = true;

        if (duplicateIdx > -1) {
          // If name matches, show overwrite, rename or cancel
          const isOverwrite = window.confirm(
            `Giải đấu "${incomingName}" đã tồn tại trong danh sách Lịch sử.\n\n` +
            `• Chọn [OK (Xác nhận)] để GHI ĐÈ giải cũ.\n` +
            `• Chọn [Hủy (Cancel)] để ĐỔI TÊN giải và lưu song song cả hai giải.`
          );

          if (isOverwrite) {
            shouldOverwrite = true;
            shouldAppendNew = false;
          } else {
            const newName = window.prompt(
              `Vui lòng nhập TÊN MỚI cho giải đấu phục hồi để tránh trùng lập:`,
              incomingName + " (Bản phục hồi)"
            );
            if (newName && newName.trim() !== "") {
              finalName = newName.trim();
              shouldAppendNew = true;
            } else {
              // User pressed Cancel on prompt or gave empty name -> cancel entirely
              proceed = false;
            }
          }
        }

        if (!proceed) {
          return false;
        }

        // Apply active states
        setMatchName(finalName);
        setDistances(parsed.distances);
        if (parsed.shotsCount) setShotsCount(parsed.shotsCount);

        const restoredAthletes = restoreBase64Avatars(parsed.athletes);
        setAthletes(restoredAthletes);
        saveAvatarsFromAthletes(restoredAthletes);

        // Sync team parameters if present
        if (parsed.teamDistances) setTeamDistances(parsed.teamDistances);
        if (parsed.teamShotsCount) setTeamShotsCount(parsed.teamShotsCount);
        if (parsed.teamAthletes) {
          const restoredTeam = restoreBase64Avatars(parsed.teamAthletes);
          setTeamAthletes(restoredTeam);
          saveAvatarsFromAthletes(restoredTeam);
        }

        // Put/Add this session into matches history
        const newHistoryItem: MatchHistoryItem = {
          id: shouldOverwrite ? history[duplicateIdx].id : `hist-${Date.now()}`,
          date: new Date().toISOString(),
          matchName: finalName,
          shotCount: parsed.shotsCount || shotsCount,
          distances: parsed.distances,
          athletes: restoredAthletes,
          masterCount: restoredAthletes.length,
          masterAthletes: restoredAthletes,
          teamDistances: parsed.teamDistances || [...teamDistances],
          teamShotCount: parsed.teamShotsCount || teamShotsCount,
          teamAthletes: parsed.teamAthletes ? restoreBase64Avatars(parsed.teamAthletes) : [...teamAthletes],
        };

        setHistory((prev) => {
          if (shouldOverwrite) {
            const updated = [...prev];
            updated[duplicateIdx] = newHistoryItem;
            return updated;
          } else if (shouldAppendNew) {
            // Append at the front (as modern/active item)
            return [newHistoryItem, ...prev];
          }
          return prev;
        });

        alert(language === "en" ? `Successfully restored tournament "${finalName}" and logged it in History.` : `Đã khôi phục thành công giải đấu "${finalName}" và ghi nhận vào Lịch Sử.`);
        return true;
      }
      return false;
    } catch {
      return false;
    }
  };

  // Validate and read full database backup (Active tournament + entire history log)
  const handleImportFullBackup = (dataString: string): boolean => {
    try {
      const parsed = JSON.parse(dataString);
      if (
        typeof parsed === "object" &&
        parsed !== null &&
        Array.isArray(parsed.distances) &&
        Array.isArray(parsed.athletes)
      ) {
        // 1. First restore active session from parsed
        const incomingActiveName = (parsed.matchName || "Giải đấu mới").trim();
        setMatchName(incomingActiveName);
        setDistances(parsed.distances);
        if (parsed.shotsCount) setShotsCount(parsed.shotsCount);

        const restoredAthletes = restoreBase64Avatars(parsed.athletes);
        setAthletes(restoredAthletes);
        saveAvatarsFromAthletes(restoredAthletes);

        // Sync team parameters if present
        if (parsed.teamDistances) setTeamDistances(parsed.teamDistances);
        if (parsed.teamShotsCount) setTeamShotsCount(parsed.teamShotsCount);
        if (parsed.teamAthletes) {
          const restoredTeam = restoreBase64Avatars(parsed.teamAthletes);
          setTeamAthletes(restoredTeam);
          saveAvatarsFromAthletes(restoredTeam);
        }

        // 2. Now process the history log array properly (checking duplicates)
        if (Array.isArray(parsed.history)) {
          const restoredHistory = restoreBase64Avatars(parsed.history);

          setHistory((currentHistory) => {
            const tempHistory = [...currentHistory];

            restoredHistory.forEach((importedItem: MatchHistoryItem) => {
              if (importedItem.athletes) saveAvatarsFromAthletes(importedItem.athletes);
              if (importedItem.masterAthletes) saveAvatarsFromAthletes(importedItem.masterAthletes);
              if (importedItem.teamAthletes) saveAvatarsFromAthletes(importedItem.teamAthletes);

              const collisionIdx = tempHistory.findIndex(
                (h) => h.matchName.trim().toLowerCase() === importedItem.matchName.trim().toLowerCase()
              );

              if (collisionIdx > -1) {
                // Duplicate found. Ask!
                const isOverwrite = window.confirm(
                  `Giải đấu "${importedItem.matchName}" đã tồn tại trong lịch sử của bạn.\n\n` +
                  `• Chọn [OK (Xác nhận)] để GHI ĐÈ dữ liệu từ file backup lên giải hiện tại.\n` +
                  `• Chọn [Hủy (Cancel)] để ĐỔI TÊN giải từ file backup và lưu song song.`
                );

                if (isOverwrite) {
                  // overwrite existing index keeping old ID
                  tempHistory[collisionIdx] = {
                    ...importedItem,
                    id: tempHistory[collisionIdx].id // keep existing id
                  };
                } else {
                  // Prompt for name change
                  const newName = window.prompt(
                    `Vui lòng nhập TÊN MỚI cho giải đấu "${importedItem.matchName}" để lưu mới:`,
                    importedItem.matchName + " (Bản phục hồi)"
                  );
                  if (newName && newName.trim() !== "") {
                    tempHistory.unshift({
                      ...importedItem,
                      id: `hist-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
                      matchName: newName.trim()
                    });
                  } else {
                    // skip/discard importing this particular duplicate item
                  }
                }
              } else {
                // No duplicate, prepend directly!
                tempHistory.unshift(importedItem);
              }
            });

            return tempHistory;
          });
        }
        return true;
      }
      return false;
    } catch {
      return false;
    }
  };

  // Export full JSON backup of the active session and historical events
  const handleExportBackup = () => {
    const backupData = {
      matchName,
      distances,
      shotsCount,
      athletes,
      history,
    };
    const jsonString = JSON.stringify(backupData, null, 2);
    const blob = new Blob([jsonString], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `slingshot-scoring_${matchName.replace(/\s+/g, "-")}_${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return { handleImportSingleBackup, handleImportFullBackup, handleExportBackup };
}
