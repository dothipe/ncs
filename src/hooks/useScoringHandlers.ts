import { useCallback } from "react";
import { Athlete } from "../types";
import { updateOnlineTournament } from "../lib/firebaseService";
import { deviceStorage } from "../lib/storage";
import { saveAvatarsFromAthletes, stripBase64Avatars } from "../utils/avatarHelpers";

/** Dữ liệu và hàm cập nhật từ App mà nhóm hàm này cần. */
export type UseScoringHandlersContext = Record<string, any>;

/**
 * Ghi điểm, sửa / xóa / di chuyển VĐV và lưu điểm
 * Tách ra từ App.tsx, giữ nguyên hành vi.
 */
export function useScoringHandlers(ctx: UseScoringHandlersContext) {
  const { activeHistoryId, athletes, competitionMode, currentTournamentDoc, currentUser, distances, handleExitTournament, handleSelectTournament, inputAthletes, isGlobalAdmin, isScoringEditAuthorized, language, masterAthletes, pendingTabTarget, setActiveTab, setAthletes, setHasUnsavedChanges, setInputAthletes, setIsAddingAthleteToTournament, setIsSaveConfirmModalOpen, setIsSavingScores, setMasterAthletes, setPendingAddAthlete, setPendingScoreToggle, setPendingScrollAthleteId, setPendingTabTarget, setSaveStatus, setShowUnlockScoreModal, setSingleAthleteToSave, setTeamAthletes, setTeamInputAthletes, shotsCount, singleAthleteToSave, teamAthletes, teamDistances, teamInputAthletes, teamShotsCount, userRole } = ctx;

  const executeToggleScore = (athleteId: string, distanceId: string, shotIndex: number) => {
    if (competitionMode === "individual") {
      setInputAthletes((prev) => prev.filter((a) => a.id !== athleteId));
      setAthletes((prev) => {
        const next = prev.map((athlete) => {
          if (athlete.id !== athleteId) return athlete;

          const currentScores = athlete.scores[distanceId] 
            ? [...athlete.scores[distanceId]] 
            : Array(shotsCount).fill(null);

          // adjust length if mismatched
          if (currentScores.length < shotsCount) {
            const diff = shotsCount - currentScores.length;
            currentScores.push(...Array(diff).fill(null));
          }

          const val = currentScores[shotIndex];
          if (val === true) {
            currentScores[shotIndex] = false; // 2nd click -> Red X / Miss
          } else if (val === false) {
            currentScores[shotIndex] = null; // 3rd click -> Empty/Unchecked
          } else {
            currentScores[shotIndex] = true; // 1st click -> Checked / Hit
          }

          return {
            ...athlete,
            scores: {
              ...athlete.scores,
              [distanceId]: currentScores,
            },
          };
        });

        if (activeHistoryId?.startsWith("tour-")) {
          updateOnlineTournament(activeHistoryId, {
            athletes: next,
            inputAthletes: stripBase64Avatars(inputAthletes.filter((a) => a.id !== athleteId))
          }).catch(err => console.error("Immediate toggle save failed:", err));
        }

        return next;
      });
    } else {
      setTeamInputAthletes((prev) => prev.filter((a) => a.id !== athleteId));
      setTeamAthletes((prev) => {
        const next = prev.map((athlete) => {
          if (athlete.id !== athleteId) return athlete;

          const currentScores = athlete.scores[distanceId] 
            ? [...athlete.scores[distanceId]] 
            : Array(teamShotsCount).fill(null);

          // adjust length if mismatched
          if (currentScores.length < teamShotsCount) {
            const diff = teamShotsCount - currentScores.length;
            currentScores.push(...Array(diff).fill(null));
          }

          const val = currentScores[shotIndex];
          if (val === true) {
            currentScores[shotIndex] = false; // 2nd click -> Red X / Miss
          } else if (val === false) {
            currentScores[shotIndex] = null; // 3rd click -> Empty/Unchecked
          } else {
            currentScores[shotIndex] = true; // 1st click -> Checked / Hit
          }

          return {
            ...athlete,
            scores: {
              ...athlete.scores,
              [distanceId]: currentScores,
            },
          };
        });

        if (activeHistoryId?.startsWith("tour-")) {
          updateOnlineTournament(activeHistoryId, {
            teamAthletes: next,
            teamInputAthletes: stripBase64Avatars(teamInputAthletes.filter((a) => a.id !== athleteId))
          }).catch(err => console.error("Immediate team toggle save failed:", err));
        }

        return next;
      });
    }
  };

  const handleToggleScore = (athleteId: string, distanceId: string, shotIndex: number) => {
    if (!isScoringEditAuthorized) {
      setPendingScoreToggle({ athleteId, distanceId, shotIndex });
      setShowUnlockScoreModal(true);
      return;
    }
    executeToggleScore(athleteId, distanceId, shotIndex);
  };

  // Modifies an athlete details safely
  const handleUpdateAthlete = (athleteId: string, name: string, team: string, customId?: string) => {
    if (userRole !== "admin") {
      alert(language === "en" ? "Only Admin can edit athlete details!" : "Chỉ Admin mới có quyền chỉnh sửa thông tin VĐV!");
      return;
    }
    const checkId = customId ? customId.trim() : athleteId;
    const isIdTaken = masterAthletes.some((a) => a.id === checkId && a.id !== athleteId);
    const finalId = isIdTaken ? athleteId : checkId;

    // Update in Master Roster first
    setMasterAthletes((prev) =>
      prev.map((ma) => {
        if (ma.id !== athleteId) return ma;
        return {
          ...ma,
          id: finalId,
          name,
          team,
        };
      })
    );

    // Update in active tournament
    if (competitionMode === "individual") {
      setAthletes((prev) => {
        return prev.map((athlete) => {
          if (athlete.id !== athleteId) return athlete;

          // If distances or scores fields are missing, re-populate them
          const finalScores = { ...athlete.scores };
          distances.forEach((d) => {
            if (!finalScores[d.id]) {
              finalScores[d.id] = Array(shotsCount).fill(null);
            }
          });

          return {
            ...athlete,
            id: finalId,
            name,
            team,
            scores: finalScores,
          };
        });
      });
    } else {
      setTeamAthletes((prev) => {
        return prev.map((athlete) => {
          if (athlete.id !== athleteId) return athlete;

          // If distances or scores fields are missing, re-populate them
          const finalScores = { ...athlete.scores };
          teamDistances.forEach((d) => {
            if (!finalScores[d.id]) {
              finalScores[d.id] = Array(teamShotsCount).fill(null);
            }
          });

          return {
            ...athlete,
            id: finalId,
            name,
            team,
            scores: finalScores,
          };
        });
      });
    }
  };

  // Delete an athlete
  const handleDeleteAthlete = (athleteId: string) => {
    if (userRole !== "admin") {
      alert(language === "en" ? "Only Admin can delete athletes from the main board!" : "Chỉ Admin mới có quyền xóa VĐV khỏi bảng điểm chính!");
      return;
    }
    if (competitionMode === "individual") {
      setAthletes((prev) => {
        const nextAthletes = prev.filter((a) => a.id !== athleteId);
        const nextInputAthletes = inputAthletes.filter((a) => a.id !== athleteId);
        if (activeHistoryId?.startsWith("tour-")) {
          updateOnlineTournament(activeHistoryId, {
            athletes: nextAthletes,
            inputAthletes: stripBase64Avatars(nextInputAthletes)
          }).catch(err => console.error("Immediate delete save failed:", err));
        }
        return nextAthletes;
      });
      setInputAthletes((prev) => prev.filter((a) => a.id !== athleteId));
    } else {
      setTeamAthletes((prev) => {
        const nextTeamAthletes = prev.filter((a) => a.id !== athleteId);
        const nextTeamInputAthletes = teamInputAthletes.filter((a) => a.id !== athleteId);
        if (activeHistoryId?.startsWith("tour-")) {
          updateOnlineTournament(activeHistoryId, {
            teamAthletes: nextTeamAthletes,
            teamInputAthletes: stripBase64Avatars(nextTeamInputAthletes)
          }).catch(err => console.error("Immediate team delete save failed:", err));
        }
        return nextTeamAthletes;
      });
      setTeamInputAthletes((prev) => prev.filter((a) => a.id !== athleteId));
    }
  };

  // Move athlete position in the main scoring list
  const handleMoveAthlete = (athleteId: string, direction: "up" | "down") => {
    if (userRole !== "admin") {
      alert(language === "en" ? "Only Admin can reorder athletes!" : "Chỉ Admin mới có quyền thay đổi thứ tự VĐV!");
      return;
    }
    if (competitionMode === "individual") {
      setAthletes((prev) => {
        const idx = prev.findIndex((a) => a.id === athleteId);
        if (idx === -1) return prev;
        const targetIdx = direction === "up" ? idx - 1 : idx + 1;
        if (targetIdx < 0 || targetIdx >= prev.length) return prev;
        const copy = [...prev];
        const temp = copy[idx];
        copy[idx] = copy[targetIdx];
        copy[targetIdx] = temp;
        return copy;
      });
    } else {
      setTeamAthletes((prev) => {
        const idx = prev.findIndex((a) => a.id === athleteId);
        if (idx === -1) return prev;
        const targetIdx = direction === "up" ? idx - 1 : idx + 1;
        if (targetIdx < 0 || targetIdx >= prev.length) return prev;
        const copy = [...prev];
        const temp = copy[idx];
        copy[idx] = copy[targetIdx];
        copy[targetIdx] = temp;
        return copy;
      });
    }
  };

  // Toggle score for inputAthletes
  const handleToggleInputScore = (athleteId: string, distanceId: string, shotIndex: number) => {
    const list = competitionMode === "individual" ? inputAthletes : teamInputAthletes;
    const targetA = list.find((a) => a.id === athleteId);
    if (!isGlobalAdmin && targetA?.calledBy && targetA.calledBy.toLowerCase().trim() !== (currentUser?.email || "anonymous").toLowerCase().trim()) {
      return;
    }
    setHasUnsavedChanges(true);
    if (competitionMode === "individual") {
      setInputAthletes((prev) =>
        prev.map((athlete) => {
          if (athlete.id !== athleteId) return athlete;

          const currentScores = athlete.scores[distanceId] 
            ? [...athlete.scores[distanceId]] 
            : Array(shotsCount).fill(null);

          // adjust length if mismatched
          if (currentScores.length < shotsCount) {
            const diff = shotsCount - currentScores.length;
            currentScores.push(...Array(diff).fill(null));
          }

          const val = currentScores[shotIndex];
          if (val === true) {
            currentScores[shotIndex] = false; // 2nd click -> Red X / Miss
          } else if (val === false) {
            currentScores[shotIndex] = null; // 3rd click -> Empty/Unchecked
          } else {
            currentScores[shotIndex] = true; // 1st click -> Checked / Hit
          }

          return {
            ...athlete,
            scores: {
              ...athlete.scores,
              [distanceId]: currentScores,
            },
          };
        })
      );
    } else {
      setTeamInputAthletes((prev) =>
        prev.map((athlete) => {
          if (athlete.id !== athleteId) return athlete;

          const currentScores = athlete.scores[distanceId] 
            ? [...athlete.scores[distanceId]] 
            : Array(teamShotsCount).fill(null);

          // adjust length if mismatched
          if (currentScores.length < teamShotsCount) {
            const diff = teamShotsCount - currentScores.length;
            currentScores.push(...Array(diff).fill(null));
          }

          const val = currentScores[shotIndex];
          if (val === true) {
            currentScores[shotIndex] = false; // 2nd click -> Red X / Miss
          } else if (val === false) {
            currentScores[shotIndex] = null; // 3rd click -> Empty/Unchecked
          } else {
            currentScores[shotIndex] = true; // 1st click -> Checked / Hit
          }

          return {
            ...athlete,
            scores: {
              ...athlete.scores,
              [distanceId]: currentScores,
            },
          };
        })
      );
    }
  };

  const executeDirectScoreUpdate = (athleteId: string, distanceId: string, value: number | null) => {
    if (competitionMode === "individual") {
      setInputAthletes((prev) => prev.filter((a) => a.id !== athleteId));
      setAthletes((prev) => {
        const next = prev.map((athlete) => {
          if (athlete.id !== athleteId) return athlete;

          const currentScores = athlete.scores[distanceId] 
            ? [...athlete.scores[distanceId]] 
            : [null];

          currentScores[0] = value;

          return {
            ...athlete,
            scores: {
              ...athlete.scores,
              [distanceId]: currentScores,
            },
          };
        });

        if (activeHistoryId?.startsWith("tour-")) {
          updateOnlineTournament(activeHistoryId, {
            athletes: next,
            inputAthletes: stripBase64Avatars(inputAthletes.filter((a) => a.id !== athleteId))
          }).catch(err => console.error("Immediate direct score save failed:", err));
        }

        return next;
      });
    } else {
      setTeamInputAthletes((prev) => prev.filter((a) => a.id !== athleteId));
      setTeamAthletes((prev) => {
        const next = prev.map((athlete) => {
          if (athlete.id !== athleteId) return athlete;

          const currentScores = athlete.scores[distanceId] 
            ? [...athlete.scores[distanceId]] 
            : [null];

          currentScores[0] = value;

          return {
            ...athlete,
            scores: {
              ...athlete.scores,
              [distanceId]: currentScores,
            },
          };
        });

        if (activeHistoryId?.startsWith("tour-")) {
          updateOnlineTournament(activeHistoryId, {
            teamAthletes: next,
            teamInputAthletes: stripBase64Avatars(teamInputAthletes.filter((a) => a.id !== athleteId))
          }).catch(err => console.error("Immediate team direct score save failed:", err));
        }

        return next;
      });
    }
  };

  const handleUpdateDirectScore = (athleteId: string, distanceId: string, value: number | null) => {
    if (!isScoringEditAuthorized) {
      alert(language === "en" ? "You have not enabled score editing permissions! Please enable them to continue." : "Bạn chưa bật quyền chỉnh sửa điểm số! Vui lòng bật quyền để tiếp tục.");
      return;
    }
    executeDirectScoreUpdate(athleteId, distanceId, value);
  };

  const handleUpdateDirectInputScore = (athleteId: string, distanceId: string, value: number | null) => {
    const list = competitionMode === "individual" ? inputAthletes : teamInputAthletes;
    const targetA = list.find((a) => a.id === athleteId);
    if (!isGlobalAdmin && targetA?.calledBy && targetA.calledBy.toLowerCase().trim() !== (currentUser?.email || "anonymous").toLowerCase().trim()) {
      return;
    }
    setHasUnsavedChanges(true);
    if (competitionMode === "individual") {
      setInputAthletes((prev) =>
        prev.map((athlete) => {
          if (athlete.id !== athleteId) return athlete;

          const currentScores = athlete.scores[distanceId] 
            ? [...athlete.scores[distanceId]] 
            : [null];

          currentScores[0] = value;

          return {
            ...athlete,
            scores: {
              ...athlete.scores,
              [distanceId]: currentScores,
            },
          };
        })
      );
    } else {
      setTeamInputAthletes((prev) =>
        prev.map((athlete) => {
          if (athlete.id !== athleteId) return athlete;

          const currentScores = athlete.scores[distanceId] 
            ? [...athlete.scores[distanceId]] 
            : [null];

          currentScores[0] = value;

          return {
            ...athlete,
            scores: {
              ...athlete.scores,
              [distanceId]: currentScores,
            },
          };
        })
      );
    }
  };

  // Update solo shootout hits for main athletes
  const handleUpdateSoloHits = (athleteId: string, distanceId: string, rounds: any[]) => {
    const sum = rounds.reduce<number>((s, r) => {
      if (Array.isArray(r)) {
        return s + r.filter((v: any) => v === true).length;
      } else if (typeof r === 'number') {
        return s + r;
      }
      return s;
    }, 0);

    const isAnyActive = rounds.some(r => {
      if (Array.isArray(r)) return r.some(v => v === true || v === false);
      return r !== null && r !== undefined;
    });

    const finalSum = isAnyActive ? sum : null;

    if (competitionMode === "individual") {
      setAthletes((prev) =>
        prev.map((athlete) => {
          if (athlete.id !== athleteId) return athlete;
          return {
            ...athlete,
            soloHits: {
              ...(athlete.soloHits || {}),
              [distanceId]: finalSum as any,
            },
            soloRounds: {
              ...(athlete.soloRounds || {}),
              [distanceId]: rounds as any,
            },
          };
        })
      );
    } else {
      setTeamAthletes((prev) =>
        prev.map((athlete) => {
          if (athlete.id !== athleteId) return athlete;
          return {
            ...athlete,
            soloHits: {
              ...(athlete.soloHits || {}),
              [distanceId]: finalSum as any,
            },
            soloRounds: {
              ...(athlete.soloRounds || {}),
              [distanceId]: rounds as any,
            },
          };
        })
      );
    }
  };

  // Update solo shootout hits for input board athletes
  const handleUpdateInputSoloHits = (athleteId: string, distanceId: string, rounds: any[]) => {
    const sum = rounds.reduce<number>((s, r) => {
      if (Array.isArray(r)) {
        return s + r.filter((v: any) => v === true).length;
      } else if (typeof r === 'number') {
        return s + r;
      }
      return s;
    }, 0);

    const isAnyActive = rounds.some(r => {
      if (Array.isArray(r)) return r.some(v => v === true || v === false);
      return r !== null && r !== undefined;
    });

    const finalSum = isAnyActive ? sum : null;

    setHasUnsavedChanges(true);
    if (competitionMode === "individual") {
      setInputAthletes((prev) =>
        prev.map((athlete) => {
          if (athlete.id !== athleteId) return athlete;
          return {
            ...athlete,
            soloHits: {
              ...(athlete.soloHits || {}),
              [distanceId]: finalSum as any,
            },
            soloRounds: {
              ...(athlete.soloRounds || {}),
              [distanceId]: rounds as any,
            },
          };
        })
      );
    } else {
      setTeamInputAthletes((prev) =>
        prev.map((athlete) => {
          if (athlete.id !== athleteId) return athlete;
          return {
            ...athlete,
            soloHits: {
              ...(athlete.soloHits || {}),
              [distanceId]: finalSum as any,
            },
            soloRounds: {
              ...(athlete.soloRounds || {}),
              [distanceId]: rounds as any,
            },
          };
        })
      );
    }
  };

  // Update input athlete details
  const handleUpdateInputAthlete = (athleteId: string, name: string, team: string, customId?: string) => {
    const checkId = customId ? customId.trim() : athleteId;
    if (customId && customId.trim() !== athleteId) {
      const isIdTaken = masterAthletes.some((a) => a.id.trim().toLowerCase() === checkId.toLowerCase() && a.id !== athleteId);
      if (isIdTaken) {
        const existingAthlete = masterAthletes.find((a) => a.id.trim().toLowerCase() === checkId.toLowerCase());
        alert(language === "en" 
          ? `Athlete ID "${checkId}" already exists on the system (belongs to athlete "${existingAthlete?.name || ''}" - ${existingAthlete?.team || 'Independent'}). Please choose a different ID!` 
          : `Mã số VĐV (ID) "${checkId}" đã tồn tại trên hệ thống (thuộc VĐV "${existingAthlete?.name || ''}" - ${existingAthlete?.team || 'Tự do'}). Vui lòng chọn Mã số khác!`);
        return;
      }
    }
    const finalId = checkId;

    setHasUnsavedChanges(true);
    // Update in Master Roster first
    setMasterAthletes((prev) =>
      prev.map((ma) => {
        if (ma.id !== athleteId) return ma;
        return {
          ...ma,
          id: finalId,
          name,
          team,
        };
      })
    );

    // Update in inputAthletes or teamInputAthletes
    if (competitionMode === "individual") {
      setInputAthletes((prev) => {
        return prev.map((athlete) => {
          if (athlete.id !== athleteId) return athlete;

          const finalScores = { ...athlete.scores };
          distances.forEach((d) => {
            if (!finalScores[d.id]) {
              finalScores[d.id] = Array(shotsCount).fill(null);
            }
          });

          return {
            ...athlete,
            id: finalId,
            name,
            team,
            scores: finalScores,
          };
        });
      });
    } else {
      setTeamInputAthletes((prev) => {
        return prev.map((athlete) => {
          if (athlete.id !== athleteId) return athlete;

          const finalScores = { ...athlete.scores };
          teamDistances.forEach((d) => {
            if (!finalScores[d.id]) {
              finalScores[d.id] = Array(teamShotsCount).fill(null);
            }
          });

          return {
            ...athlete,
            id: finalId,
            name,
            team,
            scores: finalScores,
          };
        });
      });
    }
  };

  // Delete an input athlete
  const handleDeleteInputAthlete = (athleteId: string) => {
    setHasUnsavedChanges(true);
    let nextList: Athlete[] = [];
    const currentList = competitionMode === "individual" ? inputAthletes : teamInputAthletes;
    const athleteObj = currentList.find((a) => a.id === athleteId);

    if (competitionMode === "individual") {
      nextList = inputAthletes.filter((a) => a.id !== athleteId);
      setInputAthletes(nextList);
      deviceStorage.set("slingshot_input_athletes", stripBase64Avatars(nextList));
      if (activeHistoryId && activeHistoryId.startsWith("tour-")) {
        updateOnlineTournament(activeHistoryId, { inputAthletes: stripBase64Avatars(nextList) });
      }
    } else {
      nextList = teamInputAthletes.filter((a) => a.id !== athleteId);
      setTeamInputAthletes(nextList);
      deviceStorage.set("slingshot_team_input_athletes", stripBase64Avatars(nextList));
      if (activeHistoryId && activeHistoryId.startsWith("tour-")) {
        updateOnlineTournament(activeHistoryId, { teamInputAthletes: stripBase64Avatars(nextList) });
      }
    }

    if (athleteObj) {
      handleAddAuditLog(language === "en"
        ? `Released/Unlocked athlete: ${athleteObj.name} (ID: ${athleteObj.id})`
        : `Đã giải phóng/Mở khóa cho VĐV: ${athleteObj.name} (Mã VĐV: ${athleteObj.id})`
      );
    }
  };

  // Move input athlete position
  const handleMoveInputAthlete = (athleteId: string, direction: "up" | "down") => {
    setHasUnsavedChanges(true);
    if (competitionMode === "individual") {
      setInputAthletes((prev) => {
        const idx = prev.findIndex((a) => a.id === athleteId);
        if (idx === -1) return prev;
        const targetIdx = direction === "up" ? idx - 1 : idx + 1;
        if (targetIdx < 0 || targetIdx >= prev.length) return prev;
        const copy = [...prev];
        const temp = copy[idx];
        copy[idx] = copy[targetIdx];
        copy[targetIdx] = temp;
        return copy;
      });
    } else {
      setTeamInputAthletes((prev) => {
        const idx = prev.findIndex((a) => a.id === athleteId);
        if (idx === -1) return prev;
        const targetIdx = direction === "up" ? idx - 1 : idx + 1;
        if (targetIdx < 0 || targetIdx >= prev.length) return prev;
        const copy = [...prev];
        const temp = copy[idx];
        copy[idx] = copy[targetIdx];
        copy[targetIdx] = temp;
        return copy;
      });
    }
  };

  // Save/Transfer scores from input board to Ghi Điểm page
  const handleSaveInputScoresToMain = () => {
    const activeInputList = competitionMode === "individual" ? inputAthletes : teamInputAthletes;
    const myEmail = (currentUser?.email || "anonymous").toLowerCase().trim();
    const isOnlineTour = activeHistoryId?.startsWith("tour-");
    const refereeInputList = activeInputList.filter((a) => {
      if (isOnlineTour) {
        const caller = (a.calledBy || "").toLowerCase().trim();
        return caller === myEmail;
      }
      return true;
    });

    if (refereeInputList.length === 0) {
      alert(language === "en" ? "There are no athletes called by you in the scoring grid!" : "Không có vận động viên nào do bạn gọi trong bảng Nhập Điểm!");
      return;
    }
    setSaveStatus(null);
    setIsSaveConfirmModalOpen(true);
  };

  const executeSaveScores = async () => {
    setIsSavingScores(true);
    setSaveStatus(null);

    const activeInputList = competitionMode === "individual" ? inputAthletes : teamInputAthletes;
    const myEmail = (currentUser?.email || "anonymous").toLowerCase().trim();
    const isOnlineTour = activeHistoryId?.startsWith("tour-");
    const refereeInputList = activeInputList.filter((a) => {
      if (isOnlineTour) {
        const caller = (a.calledBy || "").toLowerCase().trim();
        return caller === myEmail;
      }
      return true;
    });

    if (refereeInputList.length === 0) {
      setSaveStatus({ 
        success: false, 
        message: language === "en" ? "There are no athletes called by you in the scoring grid!" : "Không có vận động viên nào do bạn gọi trong bảng Nhập Điểm!" 
      });
      setIsSavingScores(false);
      return;
    }

    let nextAthletes = [...athletes];
    let nextTeamAthletes = [...teamAthletes];
    let nextInputAthletes = [...inputAthletes];
    let nextTeamInputAthletes = [...teamInputAthletes];

    if (competitionMode === "individual") {
      const mergedAthletes = [...athletes];
      refereeInputList.forEach((ia) => {
        const existingIdx = mergedAthletes.findIndex((a) => a.id === ia.id);
        if (existingIdx !== -1) {
          mergedAthletes[existingIdx] = {
            ...mergedAthletes[existingIdx],
            scores: {
              ...mergedAthletes[existingIdx].scores,
              ...ia.scores,
            },
            soloHits: {
              ...(mergedAthletes[existingIdx].soloHits || {}),
              ...(ia.soloHits || {}),
            },
            soloRounds: {
              ...(mergedAthletes[existingIdx].soloRounds || {}),
              ...(ia.soloRounds || {}),
            },
          };
        } else {
          mergedAthletes.push(ia);
        }
      });
      nextAthletes = mergedAthletes;
      nextInputAthletes = inputAthletes.filter((ia) => {
        return !refereeInputList.some((r) => r.id === ia.id);
      });
    } else {
      const mergedAthletes = [...teamAthletes];
      refereeInputList.forEach((ia) => {
        const existingIdx = mergedAthletes.findIndex((a) => a.id === ia.id);
        if (existingIdx !== -1) {
          mergedAthletes[existingIdx] = {
            ...mergedAthletes[existingIdx],
            scores: {
              ...mergedAthletes[existingIdx].scores,
              ...ia.scores,
            },
            soloHits: {
              ...(mergedAthletes[existingIdx].soloHits || {}),
              ...(ia.soloHits || {}),
            },
            soloRounds: {
              ...(mergedAthletes[existingIdx].soloRounds || {}),
              ...(ia.soloRounds || {}),
            },
          };
        } else {
          mergedAthletes.push(ia);
        }
      });
      nextTeamAthletes = mergedAthletes;
      nextTeamInputAthletes = teamInputAthletes.filter((ia) => {
        return !refereeInputList.some((r) => r.id === ia.id);
      });
    }

    const firstImported = refereeInputList[0];
    if (firstImported) {
      setPendingScrollAthleteId(firstImported.id);
    }

    // Instantly update states to provide lightning fast feedback
    setAthletes(nextAthletes);
    setTeamAthletes(nextTeamAthletes);
    setInputAthletes(nextInputAthletes);
    setTeamInputAthletes(nextTeamInputAthletes);
    setHasUnsavedChanges(false);

    // Local storage writes (sync)
    saveAvatarsFromAthletes(nextAthletes);
    saveAvatarsFromAthletes(nextTeamAthletes);
    deviceStorage.set("slingshot_athletes", stripBase64Avatars(nextAthletes));
    deviceStorage.set("slingshot_team_athletes", stripBase64Avatars(nextTeamAthletes));
    deviceStorage.set("slingshot_input_athletes", stripBase64Avatars(nextInputAthletes));
    deviceStorage.set("slingshot_team_input_athletes", stripBase64Avatars(nextTeamInputAthletes));

    // Handle any pending tab changes instantly
    if (pendingTabTarget) {
      if (pendingTabTarget.type === "tab") {
        setActiveTab((pendingTabTarget.value as any) || "dashboard");
      } else if (pendingTabTarget.type === "exit") {
        handleExitTournament((pendingTabTarget.value as any) || "all");
      } else if (pendingTabTarget.type === "select_tour") {
        const { id, tournament, targetTab } = pendingTabTarget.payload || {};
        handleSelectTournament(id, tournament, targetTab);
      }
      setPendingTabTarget(null);
    } else {
      // Stay at input_scores
      setActiveTab("input_scores");
    }

    // Close modal and loading states instantly
    setIsSaveConfirmModalOpen(false);
    setIsSavingScores(false);
    setSaveStatus(null);

    // Asynchronously perform background Firestore update
    if (activeHistoryId && activeHistoryId.startsWith("tour-")) {
      const athleteNames = refereeInputList.map((a) => `${a.name} (Mã: ${a.id})`).join(", ");
      handleAddAuditLog(language === "en"
        ? `Saved scores for athletes: ${athleteNames}`
        : `Đã lưu và đồng bộ điểm cho các VĐV: ${athleteNames}`
      );
      updateOnlineTournament(activeHistoryId, {
        athletes: nextAthletes,
        teamAthletes: nextTeamAthletes,
        inputAthletes: nextInputAthletes,
        teamInputAthletes: nextTeamInputAthletes,
      }).catch((err) => {
        console.error("Background full cloud save failed:", err);
      });
    }
  };

  const executeSaveSingleAthlete = async () => {
    if (!singleAthleteToSave) return;
    setIsSavingScores(true);
    setSaveStatus(null);

    const target = singleAthleteToSave;
    let nextAthletes = [...athletes];
    let nextTeamAthletes = [...teamAthletes];
    let nextInputAthletes = [...inputAthletes];
    let nextTeamInputAthletes = [...teamInputAthletes];

    if (competitionMode === "individual") {
      const mergedAthletes = [...athletes];
      const existingIdx = mergedAthletes.findIndex((a) => a.id === target.id);
      if (existingIdx !== -1) {
        mergedAthletes[existingIdx] = {
          ...mergedAthletes[existingIdx],
          scores: {
            ...mergedAthletes[existingIdx].scores,
            ...target.scores,
          },
          soloHits: {
            ...(mergedAthletes[existingIdx].soloHits || {}),
            ...(target.soloHits || {}),
          },
          soloRounds: {
            ...(mergedAthletes[existingIdx].soloRounds || {}),
            ...(target.soloRounds || {}),
          },
        };
      } else {
        mergedAthletes.push(target);
      }
      nextAthletes = mergedAthletes;
      nextInputAthletes = inputAthletes.filter((a) => a.id !== target.id);
    } else {
      const mergedAthletes = [...teamAthletes];
      const existingIdx = mergedAthletes.findIndex((a) => a.id === target.id);
      if (existingIdx !== -1) {
        mergedAthletes[existingIdx] = {
          ...mergedAthletes[existingIdx],
          scores: {
            ...mergedAthletes[existingIdx].scores,
            ...target.scores,
          },
          soloHits: {
            ...(mergedAthletes[existingIdx].soloHits || {}),
            ...(target.soloHits || {}),
          },
          soloRounds: {
            ...(mergedAthletes[existingIdx].soloRounds || {}),
            ...(target.soloRounds || {}),
          },
        };
      } else {
        mergedAthletes.push(target);
      }
      nextTeamAthletes = mergedAthletes;
      nextTeamInputAthletes = teamInputAthletes.filter((a) => a.id !== target.id);
    }

    setPendingScrollAthleteId(target.id);

    // Instantly update states to provide lightning fast feedback
    setAthletes(nextAthletes);
    setTeamAthletes(nextTeamAthletes);
    setInputAthletes(nextInputAthletes);
    setTeamInputAthletes(nextTeamInputAthletes);

    const currentActiveList = competitionMode === "individual" ? nextInputAthletes : nextTeamInputAthletes;
    if (currentActiveList.length === 0) {
      setHasUnsavedChanges(false);
    }

    // Local storage writes (sync)
    saveAvatarsFromAthletes(nextAthletes);
    saveAvatarsFromAthletes(nextTeamAthletes);
    deviceStorage.set("slingshot_athletes", stripBase64Avatars(nextAthletes));
    deviceStorage.set("slingshot_team_athletes", stripBase64Avatars(nextTeamAthletes));
    deviceStorage.set("slingshot_input_athletes", stripBase64Avatars(nextInputAthletes));
    deviceStorage.set("slingshot_team_input_athletes", stripBase64Avatars(nextTeamInputAthletes));

    // Close modal instantly
    setSingleAthleteToSave(null);
    setIsSavingScores(false);
    setSaveStatus(null);

    // Asynchronously perform background Firestore update
    if (activeHistoryId && activeHistoryId.startsWith("tour-")) {
      handleAddAuditLog(language === "en"
        ? `Saved scores for athlete: ${target.name} (ID: ${target.id})`
        : `Đã lưu và đồng bộ điểm cho VĐV: ${target.name} (Mã VĐV: ${target.id})`
      );
      updateOnlineTournament(activeHistoryId, {
        athletes: nextAthletes,
        teamAthletes: nextTeamAthletes,
        inputAthletes: nextInputAthletes,
        teamInputAthletes: nextTeamInputAthletes,
      }).catch((err) => {
        console.error("Single background cloud save failed:", err);
      });
    }
  };

  // Increments and appends a new athlete with a unique auto ID
  const handleAddAthleteCustom = (name: string, team: string) => {
    const activeAthList = competitionMode === "individual" ? athletes : teamAthletes;
    const finalName = name.trim() || `VĐV Mới ${activeAthList.length + 1}`;

    // Auto-generate numeric ID based on maximum current numeric ID + 1, skipping any existing IDs
    let nextIdNum = 1;
    const existingIdsSet = new Set([
      ...activeAthList.map((a) => a.id.trim().toLowerCase()),
      ...masterAthletes.map((a) => a.id.trim().toLowerCase()),
    ]);
    while (existingIdsSet.has(nextIdNum.toString().padStart(4, "0").toLowerCase())) {
      nextIdNum++;
    }
    const finalId = nextIdNum.toString().padStart(4, "0");

    if (competitionMode === "individual") {
      const freshScores: Record<string, (boolean | null)[]> = {};
      distances.forEach((dist) => {
        freshScores[dist.id] = Array(shotsCount).fill(null);
      });

      const newAthlete: Athlete = {
        id: finalId,
        name: finalName,
        team: team.trim(),
        scores: freshScores,
      };
      setAthletes((prev) => [...prev, newAthlete]);
    } else {
      const freshScores: Record<string, (boolean | null)[]> = {};
      teamDistances.forEach((dist) => {
        freshScores[dist.id] = Array(teamShotsCount).fill(null);
      });

      const newAthlete: Athlete = {
        id: finalId,
        name: finalName,
        team: team.trim(),
        scores: freshScores,
      };
      setTeamAthletes((prev) => [...prev, newAthlete]);
    }
  };

  // Instantly triggers adding athlete view (when clicking the giant '+' button at bottom)
  const handleAddBlankAthlete = () => {
    if (userRole !== "admin") {
      alert(language === "en" ? "Only Admin can add or call athletes from this page!" : "Chỉ Admin mới có quyền gọi VĐV vào giải đấu từ phần GHI ĐIỂM này!");
      return;
    }
    if (!isScoringEditAuthorized) {
      setPendingAddAthlete(true);
      setShowUnlockScoreModal(true);
      return;
    }
    setIsAddingAthleteToTournament(true);
  };

  // Add message to tournament auditLog
  const handleAddAuditLog = useCallback(async (msg: string) => {
    if (!activeHistoryId || !activeHistoryId.startsWith("tour-")) return;
    const timeStr = new Date().toLocaleString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh" });
    const userIdentifier = currentUser?.email || currentUser?.uid || "Unknown";
    const newEntry = `[${timeStr}] ${userIdentifier}: ${msg}\n`;

    // Read current log
    const currentLog = currentTournamentDoc?.auditLog || "";
    const updatedLog = newEntry + currentLog;

    try {
      await updateOnlineTournament(activeHistoryId, { auditLog: updatedLog });
    } catch (err) {
      console.error("Failed to append audit log:", err);
    }
  }, [activeHistoryId, currentUser, currentTournamentDoc]);

  return { handleAddBlankAthlete, handleUpdateDirectScore, handleUpdateInputAthlete, executeToggleScore, executeSaveScores, executeSaveSingleAthlete, handleDeleteInputAthlete, handleAddAuditLog, handleUpdateInputSoloHits, handleToggleInputScore, executeDirectScoreUpdate, handleMoveInputAthlete, handleUpdateDirectInputScore, handleUpdateSoloHits, handleToggleScore, handleSaveInputScoresToMain, handleDeleteAthlete, handleAddAthleteCustom, handleUpdateAthlete, handleMoveAthlete };
}
