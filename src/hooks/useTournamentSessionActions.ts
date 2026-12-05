import { Athlete, MatchHistoryItem } from "../types";
import { auth } from "../firebase";
import { createOnlineTournament, updateOnlineTournament } from "../lib/firebaseService";
import { DEFAULT_DISTANCES, DEFAULT_SHOTS_COUNT } from "../initialData";
import { deviceStorage } from "../lib/storage";
import { restoreBase64Avatars } from "../utils/avatarHelpers";

/** Dữ liệu và hàm cập nhật từ App mà nhóm hàm này cần. */
export type UseTournamentSessionActionsContext = Record<string, any>;

/**
 * Lưu / thoát / khôi phục giải, xuất bản lên online và làm mới phiên
 * Tách ra từ App.tsx, giữ nguyên hành vi.
 */
export function useTournamentSessionActions(ctx: UseTournamentSessionActionsContext) {
  const { activeHistoryId, athletes, avatarUrl, bannerUrl, clubs, currentUser, directMaxPoints, directMaxShots, distances, draftPreviewItem, endDate, history, inputAthletes, laneCapacity, language, loadedTournamentIdRef, location, masterAthletes, matchName, onlineTournaments, participatingClubs, setActiveHistoryId, setActiveTab, setAthleteForceTab, setAthletes, setClubs, setCompetitionMode, setCurrentTournamentDoc, setDirectMaxPoints, setDistances, setDraftPreviewItem, setEndDate, setHeaderTempName, setHistory, setHomeFilter, setInputAthletes, setIsPublishDraftModalOpen, setIsTournamentConfigLoaded, setLocation, setMasterAthletes, setMatchName, setSettingsSubTab, setShotsCount, setStartDate, setStoredAthleteLists, setTeamAthletes, setTeamDirectMaxPoints, setTeamDistances, setTeamInputAthletes, setTeamShotsCount, shotsCount, startDate, t, teamAthletes, teamDirectMaxPoints, teamDirectMaxShots, teamDistances, teamInputAthletes, teamShotsCount, userRole } = ctx;

  const handleSaveCurrentSessionToHistory = (customName?: string) => {
    const nameToSave = customName?.trim() || `${matchName} (Lưu lúc ${new Date().toLocaleTimeString("vi-VN")})`;

    const newHistoryItem: MatchHistoryItem = {
      id: `hist-${Date.now()}`,
      date: new Date().toISOString(),
      matchName: nameToSave,
      shotCount: shotsCount,
      distances: [...distances],
      athletes: JSON.parse(JSON.stringify(athletes)), // Only save active tournament athletes (Ghi Điểm)
      masterCount: masterAthletes.length,
      masterAthletes: JSON.parse(JSON.stringify(masterAthletes)),
      teamDistances: [...teamDistances],
      teamShotCount: teamShotsCount,
      teamAthletes: JSON.parse(JSON.stringify(teamAthletes)),
      startDate: startDate,
      endDate: endDate,
      location: location,
      clubs: JSON.parse(JSON.stringify(clubs)),
    };

    setHistory((prev) => {
      // If we are saving from settings with an explicit non-temporary name that matches an existing tournament, overwrite it or prepend
      const existingIndex = prev.findIndex((h) => h.matchName.toLowerCase() === nameToSave.toLowerCase());
      if (existingIndex > -1) {
        const copy = [...prev];
        copy[existingIndex] = newHistoryItem;
        return copy;
      }
      return [newHistoryItem, ...prev];
    });
    alert(language === "en" ? `Successfully saved tournament "${nameToSave}" to history list.` : `Đã lưu thành công trận đấu "${nameToSave}" vào danh sách lịch sử.`);
  };

  // Exit current tournament and reset all tournament state variables back to defaults
  const handleExitTournament = async (filter: "all" | "all_list" | "active" | "followed" = "all") => {
    const isOnlineTourExit = !!(activeHistoryId && activeHistoryId.startsWith("tour-"));

    if (isOnlineTourExit && activeHistoryId && (userRole === "admin" || userRole === "referee")) {
      try {
        await updateOnlineTournament(activeHistoryId, {
          matchName,
          startDate,
          endDate,
          distances,
          shotsCount,
          athletes,
          teamDistances,
          teamShotsCount,
          teamAthletes,
          inputAthletes,
          teamInputAthletes,
          directMaxPoints,
          teamDirectMaxPoints,
          directMaxShots,
          teamDirectMaxShots,
          masterAthletes,
          bannerUrl,
          avatarUrl,
          laneCapacity,
          clubs: participatingClubs
        });
      } catch (err) {
        console.error("Failed to sync online tournament on exit:", err);
      }
    }

    // DISARM ALL AUTO-SYNC PUBLISHERS IMMEDIATELY BEFORE EXITING
    setIsTournamentConfigLoaded(false);
    setCurrentTournamentDoc(null);
    loadedTournamentIdRef.current = null;

    // Auto-save roster to stored athlete lists on exit ONLY for local offline draft sessions (not online tournaments)
    const rosterToSave = (masterAthletes && masterAthletes.length > 0) ? masterAthletes : athletes;
    if (!isOnlineTourExit && userRole === "admin" && matchName && matchName.trim() && rosterToSave && rosterToSave.length > 0) {
      const nameToUse = matchName.trim();
      setStoredAthleteLists((prev) => {
        const existingItem = prev?.find((item) => item.name.toLowerCase() === nameToUse.toLowerCase());
        const filtered = (prev || []).filter((item) => item.name.toLowerCase() !== nameToUse.toLowerCase());
        const updatedRecord = {
          id: existingItem?.id || `list-${Date.now()}`,
          name: nameToUse,
          createdAt: existingItem?.createdAt || new Date().toISOString(),
          athletes: JSON.parse(JSON.stringify(rosterToSave)),
        };
        return [updatedRecord, ...filtered];
      });
    }

    setActiveHistoryId(null);
    setAthletes([]);
    setTeamAthletes([]);
    setInputAthletes([]);
    setTeamInputAthletes([]);

    // Clear active session rosters from storage so home re-hydration doesn't resurrect stale scores
    deviceStorage.set("slingshot_athletes", []);
    deviceStorage.set("slingshot_team_athletes", []);
    deviceStorage.set("slingshot_input_athletes", []);
    deviceStorage.set("slingshot_team_input_athletes", []);

    try {
      const savedGlobal = localStorage.getItem("slingshot_master_athletes_global") || localStorage.getItem("slingshot_master_athletes");
      if (savedGlobal) {
        const parsed = restoreBase64Avatars(JSON.parse(savedGlobal));
        const cleaned = parsed.map((a: Athlete) => ({ ...a, scores: {}, soloHits: {}, soloRounds: {}, calledBy: "" }));
        setMasterAthletes(cleaned);
      } else {
        setMasterAthletes([]);
      }
    } catch (e) {
      setMasterAthletes([]);
    }
    setMatchName("");
    setHeaderTempName("");
    setStartDate("");
    setEndDate("");
    setLocation("");
    setDistances(JSON.parse(JSON.stringify(DEFAULT_DISTANCES)));
    setShotsCount(DEFAULT_SHOTS_COUNT);
    setTeamDistances(JSON.parse(JSON.stringify(DEFAULT_DISTANCES)));
    setTeamShotsCount(DEFAULT_SHOTS_COUNT);
    setCompetitionMode("individual");
    setDirectMaxPoints(undefined);
    setTeamDirectMaxPoints(undefined);
    setSettingsSubTab("config");
    setAthleteForceTab("athletes");

    // Explicitly delete cached active tournament identifier
    localStorage.removeItem("slingshot_active_history_id");
    deviceStorage.remove("slingshot_active_history_id");

    setHomeFilter(filter);
    setActiveTab("home");

    // Synchronously update URL search params to ensure state and URL are perfectly in sync
    const nextParams = new URLSearchParams();
    nextParams.set("tab", "home");
    nextParams.set("subtab", filter);
    const nextUrl = `${window.location.origin}${window.location.pathname}?${nextParams.toString()}`;
    window.history.pushState({
      tour: null,
      tab: "home",
      subtab: filter
    }, "", nextUrl);
  };

  // Restore scores state from archive
  const handleRestoreHistoryItem = (itemId: string) => {
    const target = history.find((h) => h.id === itemId);
    if (!target) return;

    // Put into draft preview mode (activeHistoryId is null to show Offline preview draft)
    setActiveHistoryId(null);
    setDraftPreviewItem(target);

    // Now restore target match fields locally
    setMatchName(target.matchName);
    setStartDate(target.startDate || "");
    setEndDate(target.endDate || "");
    setLocation(target.location || "");
    setDistances(target.distances);
    setShotsCount(target.shotCount);
    setAthletes(target.athletes);

    if (target.teamDistances) setTeamDistances(target.teamDistances);
    if (target.teamShotCount) setTeamShotsCount(target.teamShotCount);
    if (target.teamAthletes) setTeamAthletes(target.teamAthletes);
    if (target.clubs) {
      setClubs(target.clubs);
    } else {
      setClubs([]);
    }

    // Restore master list of that match fully into master registry (Quản lý VĐV), stripping leftover scores
    const rawMasters = target.masterAthletes && target.masterAthletes.length > 0
      ? target.masterAthletes
      : target.athletes;
    const restoredMasters = (rawMasters || []).map((a: Athlete) => ({
      ...a,
      scores: {},
      soloHits: {},
      soloRounds: {},
      calledBy: "",
    }));
    setMasterAthletes(restoredMasters);

    // Clear active temporary inputs
    setInputAthletes([]);
    setTeamInputAthletes([]);

    setActiveTab("scoring"); // redirect back to scorecards
    alert(language === "en" 
      ? `Opened offline DRAFT preview mode for tournament: "${target.matchName}". You can check the roster and scores, then click "Confirm Publish Online" on the top warning bar to sync with Cloud.`
      : `Đã mở chế độ xem trước BẢN NHÁP ngoại tuyến cho giải: "${target.matchName}". Bạn có thể kiểm tra danh sách thi đấu và bảng điểm, sau đó bấm "Xác nhận Đăng Online" ở thanh cảnh báo trên cùng để đồng bộ đám mây.`);
  };

  // Remove history snapshot
  const handleDeleteHistoryItem = (itemId: string) => {
    const target = history.find((h) => h.id === itemId);
    if (target) {
      const matchName = target.matchName;
      // Also delete the saved athlete roster list with the exact same tournament name
      setStoredAthleteLists((prev) => prev.filter((list) => list.name.toLowerCase() !== matchName.toLowerCase()));
    }
    setHistory((prev) => prev.filter((h) => h.id !== itemId));
  };

  const handleOverwriteOnlinePublish = async (selectedOnlineTourId: string) => {
    if (!draftPreviewItem) return;
    if (!selectedOnlineTourId) {
      alert(language === "en" ? "Please select an online tournament to overwrite!" : "Vui lòng chọn giải đấu online cần ghi đè!");
      return;
    }
    const targetTour = onlineTournaments.find(t => t.id === selectedOnlineTourId);
    if (!targetTour) return;

    const confirmText = language === "en"
      ? `⚠️ Are you sure you want to OVERWRITE all scores, athlete roster, and configuration of the online tournament "${targetTour.matchName}" with this draft data?\n\nAll old data of this online tournament will be permanently replaced!`
      : `⚠️ Bạn có chắc chắn muốn GHI ĐÈ toàn bộ điểm số, danh sách VĐV, và cấu hình của giải online "${targetTour.matchName}" bằng dữ liệu bản nháp này không?\n\nToàn bộ dữ liệu cũ của giải online này sẽ bị thay thế vĩnh viễn!`;
    if (!window.confirm(confirmText)) {
      return;
    }

    try {
      await updateOnlineTournament(selectedOnlineTourId, {
        matchName: targetTour.matchName,
        distances: draftPreviewItem.distances,
        shotsCount: draftPreviewItem.shotCount,
        athletes: draftPreviewItem.athletes,
        teamDistances: draftPreviewItem.teamDistances || [],
        teamShotsCount: draftPreviewItem.teamShotCount || DEFAULT_SHOTS_COUNT,
        teamAthletes: draftPreviewItem.teamAthletes || [],
        masterAthletes: draftPreviewItem.masterAthletes || draftPreviewItem.athletes || [],
        inputAthletes: draftPreviewItem.inputAthletes || [],
        teamInputAthletes: draftPreviewItem.teamInputAthletes || [],
        directMaxPoints: draftPreviewItem.directMaxPoints,
        teamDirectMaxPoints: draftPreviewItem.teamDirectMaxPoints,
        directMaxShots: draftPreviewItem.directMaxShots || 10,
        teamDirectMaxShots: draftPreviewItem.teamDirectMaxShots || 10,
        clubs: (clubs || []).filter(c =>
          (draftPreviewItem.athletes || []).some(a => a.team?.trim().toLowerCase() === c.name.trim().toLowerCase()) ||
          (draftPreviewItem.teamAthletes || []).some(a => a.team?.trim().toLowerCase() === c.name.trim().toLowerCase())
        ),
      });

      // Update local active state to this overwritten tournament
      setActiveHistoryId(selectedOnlineTourId);
      localStorage.setItem("slingshot_active_history_id", selectedOnlineTourId);
      setDraftPreviewItem(null);
      setIsPublishDraftModalOpen(false);
      setActiveTab("dashboard");

      alert(language === "en" ? `Successfully overwrote draft data onto online tournament "${targetTour.matchName}"!` : `Đã ghi đè thành công dữ liệu bản nháp lên giải online "${targetTour.matchName}"!`);
    } catch (err: any) {
      alert(language === "en" ? `Online overwrite error: ${err.message || err}` : `Lỗi ghi đè online: ${err.message || err}`);
    }
  };

  const handleCreateNewOnlinePublish = async (newOnlineTourName: string) => {
    if (!draftPreviewItem) return;
    if (!newOnlineTourName.trim()) {
      alert(language === "en" ? "Please enter a new tournament name!" : "Vui lòng nhập tên giải đấu mới!");
      return;
    }

    try {
      const currentUser = auth.currentUser;
      if (!currentUser) {
        alert(language === "en" ? "You need to log in to create an online tournament!" : "Bạn cần đăng nhập để khởi tạo giải đấu online!");
        return;
      }

      const creatorEmail = currentUser.email || "";
      const newTourId = await createOnlineTournament(
        newOnlineTourName.trim(),
        currentUser.uid,
        creatorEmail,
        {
          competitionMode: draftPreviewItem.teamAthletes && draftPreviewItem.teamAthletes.length > 0 ? "team" : "individual",
          isRegistrationOpen: true,
          isDrawingOpen: false,
          shotsCount: draftPreviewItem.shotCount,
          teamShotsCount: draftPreviewItem.teamShotCount || DEFAULT_SHOTS_COUNT,
          distances: draftPreviewItem.distances,
          teamDistances: draftPreviewItem.teamDistances || [],
          athletes: draftPreviewItem.athletes,
          teamAthletes: draftPreviewItem.teamAthletes || [],
          inputAthletes: draftPreviewItem.inputAthletes || [],
          teamInputAthletes: draftPreviewItem.teamInputAthletes || [],
          masterAthletes: draftPreviewItem.masterAthletes || draftPreviewItem.athletes || [],
          clubs: (clubs || []).filter(c =>
            (draftPreviewItem.athletes || []).some(a => a.team?.trim().toLowerCase() === c.name.trim().toLowerCase()) ||
            (draftPreviewItem.teamAthletes || []).some(a => a.team?.trim().toLowerCase() === c.name.trim().toLowerCase())
          ),
        }
      );

      // Track creation time local backup gate
      localStorage.setItem(`slingshot_created_at_${newTourId}`, Date.now().toString());

      // Update active tournament id
      setActiveHistoryId(newTourId);
      localStorage.setItem("slingshot_active_history_id", newTourId);
      setDraftPreviewItem(null);
      setIsPublishDraftModalOpen(false);
      setActiveTab("dashboard");

      alert(language === "en" ? `Successfully created and published new online tournament "${newOnlineTourName.trim()}"!` : `Đã tạo mới và đăng giải online "${newOnlineTourName.trim()}" thành công!`);
    } catch (err: any) {
      alert(language === "en" ? `Error creating online tournament: ${err.message || err}` : `Lỗi tạo giải mới online: ${err.message || err}`);
    }
  };

  // Clear all scores inside boxes back to unchecked, preserving the players list
  const handleResetSession = () => {
    setAthletes((prev) =>
      prev.map((athlete) => {
        const resetScores: Record<string, (boolean | null)[]> = {};
        distances.forEach((dist) => {
          resetScores[dist.id] = Array(shotsCount).fill(null);
        });
        return {
          ...athlete,
          scores: resetScores,
          soloHits: {},
          soloRounds: {},
          calledBy: "",
        };
      })
    );

    setTeamAthletes((prev) =>
      prev.map((athlete) => {
        const resetScores: Record<string, (boolean | null)[]> = {};
        teamDistances.forEach((dist) => {
          resetScores[dist.id] = Array(teamShotsCount).fill(null);
        });
        return {
          ...athlete,
          scores: resetScores,
          soloHits: {},
          soloRounds: {},
          calledBy: "",
        };
      })
    );

    setInputAthletes([]);
    setTeamInputAthletes([]);
    deviceStorage.set("slingshot_input_athletes", []);
    deviceStorage.set("slingshot_team_input_athletes", []);
  };

  return { handleExitTournament, handleOverwriteOnlinePublish, handleCreateNewOnlinePublish, handleSaveCurrentSessionToHistory, handleResetSession, handleRestoreHistoryItem, handleDeleteHistoryItem };
}
