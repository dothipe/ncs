import React, { useState, useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { DistanceConfig, Athlete, MatchHistoryItem, StoredAthleteList } from "../types";
import { Settings, Plus, Edit2, Trash2, Calendar, FileDown, FileUp, RefreshCw, Trophy, Target, PlusCircle, Smartphone, CheckCircle, Users, Lock, Unlock, X, AlertTriangle, Shield, HelpCircle } from "lucide-react";
import { getHitCount } from "../utils/qualification";
import { auth } from "../firebase";
import { createOnlineTournament, updateOnlineTournament, getVscSystemAthletes, getNextTournamentSequenceId, getFriendlyErrorMessage } from "../lib/firebaseService";
import { useLanguage } from "../context/LanguageContext";
import { SmartGuideTrigger } from "./GuidesView";
import { compressImage } from "../utils/imageCompress";
import { SpGeneralConfigCard, SpIndividualDistances, SpTeamDistances, SpRolesMatrixCard, SpNewTournamentModal, SpDeleteDistanceConfirm, SpLockConfirm } from "./SettingsPanelParts";

interface SettingsPanelProps {
  currentTournamentDoc?: any;
  matchName: string;
  setMatchName: (name: string) => void;
  distances: DistanceConfig[];
  setDistances: (distances: DistanceConfig[]) => void;
  shotsCount: number;
  setShotsCount: (count: number) => void;
  athletes: Athlete[];
  setAthletes: (athletes: Athlete[]) => void;
  masterAthletes: Athlete[];
  setMasterAthletes: (athletes: Athlete[]) => void;
  history: MatchHistoryItem[];
  setHistory: (history: MatchHistoryItem[]) => void;
  onSaveCurrentSessionToHistory: (customName?: string) => void;
  onResetSession: () => void;
  onImportBackup: (data: string) => boolean;
  storedAthleteLists: StoredAthleteList[];
  setStoredAthleteLists: React.Dispatch<React.SetStateAction<StoredAthleteList[]>>;
  activeHistoryId: string | null;
  setActiveHistoryId: (id: string | null) => void;
  startDate: string;
  setStartDate: (date: string) => void;
  endDate: string;
  setEndDate: (date: string) => void;
  location: string;
  setLocation: (loc: string) => void;
  bannerUrl: string;
  setBannerUrl: (url: string) => void;
  avatarUrl: string;
  setAvatarUrl: (url: string) => void;
  
  // New Team mode configurations
  teamDistances: DistanceConfig[];
  setTeamDistances: (distances: DistanceConfig[]) => void;
  teamShotsCount: number;
  setTeamShotsCount: (count: number) => void;
  teamAthletes: Athlete[];
  setTeamAthletes: (athletes: Athlete[]) => void;
  directMaxShots: number;
  setDirectMaxShots: (max: number) => void;
  teamDirectMaxShots: number;
  setTeamDirectMaxShots: (max: number) => void;
  directMaxPoints: number | undefined;
  setDirectMaxPoints: (max: number | undefined) => void;
  teamDirectMaxPoints: number | undefined;
  setTeamDirectMaxPoints: (max: number | undefined) => void;
  referees?: string[];
  onUpdateReferees?: (refList: string[]) => void;
  subAdmins?: string[];
  onUpdateSubAdmins?: (subList: string[]) => void;
  auditLog?: string;
  onAddAuditLog?: (actionText: string) => void;
  isNewTournamentModalOpen?: boolean;
  setIsNewTournamentModalOpen?: (open: boolean) => void;
  setInputAthletes?: (athletes: Athlete[]) => void;
  setTeamInputAthletes?: (athletes: Athlete[]) => void;
  setClubs?: React.Dispatch<React.SetStateAction<any[]>>;
  tournamentType?: "individual" | "team" | "combined";
  setTournamentType?: (type: "individual" | "team" | "combined") => void;
  laneCapacity?: number;
  setLaneCapacity?: (capacity: number) => void;
  setActiveTab?: (tab: any) => void;
  onExitTournament?: () => void;
  userRole?: string;
}


export const SettingsPanel: React.FC<SettingsPanelProps> = ({
  currentTournamentDoc,
  matchName,
  setMatchName,
  distances,
  setDistances,
  shotsCount,
  setShotsCount,
  athletes,
  setAthletes,
  masterAthletes,
  setMasterAthletes,
  history,
  setHistory,
  onSaveCurrentSessionToHistory,
  onResetSession,
  onImportBackup,
  storedAthleteLists,
  setStoredAthleteLists,
  activeHistoryId,
  setActiveHistoryId,
  startDate,
  setStartDate,
  endDate,
  setEndDate,
  location,
  setLocation,
  bannerUrl,
  setBannerUrl,
  avatarUrl,
  setAvatarUrl,
  setClubs,
  teamDistances,
  setTeamDistances,
  teamShotsCount,
  setTeamShotsCount,
  teamAthletes,
  setTeamAthletes,
  directMaxShots,
  setDirectMaxShots,
  teamDirectMaxShots,
  setTeamDirectMaxShots,
  directMaxPoints,
  setDirectMaxPoints,
  teamDirectMaxPoints,
  setTeamDirectMaxPoints,
  referees,
  onUpdateReferees,
  subAdmins,
  onUpdateSubAdmins,
  auditLog,
  onAddAuditLog,
  isNewTournamentModalOpen: externalIsNewTournamentModalOpen,
  setIsNewTournamentModalOpen: externalSetIsNewTournamentModalOpen,
  setInputAthletes,
  setTeamInputAthletes,
  tournamentType = "combined",
  setTournamentType,
  laneCapacity: propLaneCapacity,
  setLaneCapacity: propSetLaneCapacity,
  setActiveTab,
  onExitTournament,
  userRole = "spectator",
}) => {
  const { language } = useLanguage();
  const [tempMatchName, setTempMatchName] = useState(matchName);
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  // Individual fields
  const [newDistanceStr, setNewDistanceStr] = useState("");
  const [newMultiplierVal, setNewMultiplierVal] = useState(10);
  const [newShotCount, setNewShotCount] = useState<number | "">(""); // Custom round shots (blank = default)
  const [newIsCumulative, setNewIsCumulative] = useState(false);
  const [newIsElimination, setNewIsElimination] = useState(false);
  const [newIsMaxRoundScore, setNewIsMaxRoundScore] = useState(false);
  const [newEliminationType, setNewEliminationType] = useState<"count" | "percent">("percent");
  const [newEliminationValue, setNewEliminationValue] = useState(50);
  const [newIsSolo, setNewIsSolo] = useState(false);
  const [newSoloShotCount, setNewSoloShotCount] = useState<number | "">("");

  // Team fields
  const [newTeamDistanceStr, setNewTeamDistanceStr] = useState("");
  const [newTeamMultiplierVal, setNewTeamMultiplierVal] = useState(10);
  const [newTeamShotCount, setNewTeamShotCount] = useState<number | "">(""); // Custom round team shots (blank = default)
  const [newTeamIsCumulative, setNewTeamIsCumulative] = useState(false);
  const [newTeamIsElimination, setNewTeamIsElimination] = useState(false);
  const [newTeamIsMaxRoundScore, setNewTeamIsMaxRoundScore] = useState(false);
  const [newTeamEliminationType, setNewTeamEliminationType] = useState<"count" | "percent">("percent");
  const [newTeamEliminationValue, setNewTeamEliminationValue] = useState(50);
  const [newTeamIsSolo, setNewTeamIsSolo] = useState(false);
  const [newTeamSoloShotCount, setNewTeamSoloShotCount] = useState<number | "">("");

  const [editingDistanceId, setEditingDistanceId] = useState<string | null>(null);
  const [editingDistanceType, setEditingDistanceType] = useState<"individual" | "team" | null>(null);
  const [editingDistanceStr, setEditingDistanceStr] = useState("");
  const [editingMultiplierVal, setEditingMultiplierVal] = useState(10);
  const [editingShotCount, setEditingShotCount] = useState<number | "">(""); // Custom round shots during editing
  const [editingIsCumulative, setEditingIsCumulative] = useState(false);
  const [editingIsElimination, setEditingIsElimination] = useState(false);
  const [editingIsMaxRoundScore, setEditingIsMaxRoundScore] = useState(false);
  const [editingEliminationType, setEditingEliminationType] = useState<"count" | "percent">("percent");
  const [editingEliminationValue, setEditingEliminationValue] = useState(50);
  const [editingIsSolo, setEditingIsSolo] = useState(false);
  const [editingSoloShotCount, setEditingSoloShotCount] = useState<number | "">("");

  const [importText, setImportText] = useState("");
  const [importError, setImportError] = useState("");
  const [importSuccess, setImportSuccess] = useState(false);

  const [confirmDeleteDistanceId, setConfirmDeleteDistanceId] = useState<string | null>(null);
  const [confirmDeleteDistanceType, setConfirmDeleteDistanceType] = useState<"individual" | "team" | null>(null);
  const [distanceError, setDistanceError] = useState("");
  const [confirmReset, setConfirmReset] = useState(false);
  const distanceToDelete = confirmDeleteDistanceId 
    ? (confirmDeleteDistanceType === "individual" 
        ? distances.find(d => d.id === confirmDeleteDistanceId) 
        : teamDistances.find(d => d.id === confirmDeleteDistanceId))
    : null;
  const [confirmCreateNew, setConfirmCreateNew] = useState(false);
  const [newTournamentName, setNewTournamentName] = useState("");
  const [tournamentError, setTournamentError] = useState("");

  // States for tracking configuration changes before locking
  const [snapshotMatchName, setSnapshotMatchName] = useState<string>("");
  const [snapshotTournamentDesc, setSnapshotTournamentDesc] = useState<string>("");
  const [snapshotLaneCapacity, setSnapshotLaneCapacity] = useState<number>(10);
  const [snapshotShotsCount, setSnapshotShotsCount] = useState<number>(5);
  const [snapshotTeamShotsCount, setSnapshotTeamShotsCount] = useState<number>(5);
  const [isConfirmLockModalOpen, setIsConfirmLockModalOpen] = useState(false);
  const [lockPendingChanges, setLockPendingChanges] = useState<string[]>([]);

  const [isResolvingSubAdmin, setIsResolvingSubAdmin] = useState(false);
  const [isResolvingReferee, setIsResolvingReferee] = useState(false);
  const [isResolvingHeadRef, setIsResolvingHeadRef] = useState(false);

  const handleResolveAndAddSubAdmin = async () => {
    const inputEl = document.getElementById("subadmin-email-input") as HTMLInputElement;
    const rawVal = inputEl?.value?.trim();
    if (!rawVal) {
      alert(language === "en" ? "Please enter email, Athlete ID, or Athlete Name!" : "Vui lòng nhập Email, Mã VĐV, hoặc Tên VĐV!");
      return;
    }

    setIsResolvingSubAdmin(true);
    try {
      const systemAthletes = await getVscSystemAthletes();
      const cleanVal = rawVal.toLowerCase().trim();
      let found = systemAthletes.find(a => a.id && a.id.trim().toLowerCase() === cleanVal);
      if (!found) {
        found = systemAthletes.find(a => a.name && a.name.trim().toLowerCase() === cleanVal);
      }
      if (!found && cleanVal.startsWith("vsc-")) {
        const numPart = cleanVal.replace("vsc-", "");
        found = systemAthletes.find(a => a.id && a.id.trim().toLowerCase().endsWith(numPart));
      }
      if (!found) {
        found = systemAthletes.find(a => a.email && a.email.trim().toLowerCase() === cleanVal);
      }

      let emailToAdd = "";
      if (found) {
        if (found.email && found.email.trim()) {
          emailToAdd = found.email.trim().toLowerCase();
        } else {
          alert(language === "en" 
            ? `Found athlete "${found.name}" (${found.id}) but they have not linked an email account yet!` 
            : `Tìm thấy VĐV "${found.name}" (${found.id}) nhưng chưa liên kết email tài khoản!`);
          setIsResolvingSubAdmin(false);
          return;
        }
      } else {
        if (cleanVal.includes("@")) {
          emailToAdd = cleanVal;
        } else {
          alert(language === "en"
            ? `Could not find any VSC System Athlete with ID/Name: "${rawVal}" and it is not a valid email!`
            : `Không tìm thấy VĐV Hệ thống nào có ID/Tên: "${rawVal}" và đây không phải là email hợp lệ!`);
          setIsResolvingSubAdmin(false);
          return;
        }
      }

      if (onUpdateSubAdmins) {
        const currentSubAdmins = subAdmins || [];
        const lowercasedSubAdmins = currentSubAdmins.map(s => s.toLowerCase());
        if (lowercasedSubAdmins.includes(emailToAdd)) {
          alert(language === "en" ? "This Sub Admin email already exists." : "Email Sub Admin này đã tồn tại.");
          setIsResolvingSubAdmin(false);
          return;
        }
        onUpdateSubAdmins([...currentSubAdmins, emailToAdd]);
        inputEl.value = "";
        
        if (found) {
          onAddAuditLog?.(language === "en" 
            ? `Added Sub Admin: ${found.name} (${found.id}) via linked email: ${emailToAdd}`
            : `Đã thêm Sub Admin: ${found.name} (${found.id}) qua email liên kết: ${emailToAdd}`);
        } else {
          onAddAuditLog?.(language === "en" 
            ? `Added Sub Admin email: ${emailToAdd}`
            : `Đã thêm email Sub Admin: ${emailToAdd}`);
        }
      }
    } catch (err) {
      console.error("Resolve Sub Admin failed:", err);
    } finally {
      setIsResolvingSubAdmin(false);
    }
  };

  const handleResolveAndSetHeadReferee = async () => {
    const inputEl = document.getElementById("headref-email-input") as HTMLInputElement;
    const rawVal = inputEl?.value?.trim();
    if (!rawVal) {
      alert(language === "en" ? "Please enter email, Athlete ID, or Athlete Name!" : "Vui lòng nhập Email, Mã VĐV, hoặc Tên VĐV!");
      return;
    }

    setIsResolvingHeadRef(true);
    try {
      const systemAthletes = await getVscSystemAthletes();
      const cleanVal = rawVal.toLowerCase().trim();
      let found = systemAthletes.find(a => a.id && a.id.trim().toLowerCase() === cleanVal);
      if (!found) {
        found = systemAthletes.find(a => a.name && a.name.trim().toLowerCase() === cleanVal);
      }
      if (!found && cleanVal.startsWith("vsc-")) {
        const numPart = cleanVal.replace("vsc-", "");
        found = systemAthletes.find(a => a.id && a.id.trim().toLowerCase().endsWith(numPart));
      }
      if (!found) {
        found = systemAthletes.find(a => a.email && a.email.trim().toLowerCase() === cleanVal);
      }

      let emailToAdd = "";
      if (found) {
        if (found.email && found.email.trim()) {
          emailToAdd = found.email.trim().toLowerCase();
        } else {
          alert(language === "en" 
            ? `Found athlete "${found.name}" (${found.id}) but they have not linked an email account yet!` 
            : `Tìm thấy VĐV "${found.name}" (${found.id}) nhưng chưa liên kết email tài khoản!`);
          setIsResolvingHeadRef(false);
          return;
        }
      } else {
        if (cleanVal.includes("@")) {
          emailToAdd = cleanVal;
        } else {
          alert(language === "en"
            ? `Could not find any VSC System Athlete with ID/Name: "${rawVal}" and it is not a valid email!`
            : `Không tìm thấy VĐV Hệ thống nào có ID/Tên: "${rawVal}" và đây không phải là email hợp lệ!`);
          setIsResolvingHeadRef(false);
          return;
        }
      }

      if (activeHistoryId && activeHistoryId.startsWith("tour-")) {
        await updateOnlineTournament(activeHistoryId, { headReferee: emailToAdd });
        onAddAuditLog?.(language === "en"
          ? `Designated Head Referee email: ${emailToAdd}`
          : `Đã chỉ định email Trưởng ban trọng tài: ${emailToAdd}`);
        if (inputEl) inputEl.value = "";
      }
    } catch (err) {
      console.error("Resolve Head Referee failed:", err);
    } finally {
      setIsResolvingHeadRef(false);
    }
  };

  const handleResolveAndAddReferee = async () => {
    const inputEl = document.getElementById("referee-email-input") as HTMLInputElement;
    const rawVal = inputEl?.value?.trim();
    if (!rawVal) {
      alert(language === "en" ? "Please enter email, Athlete ID, or Athlete Name!" : "Vui lòng nhập Email, Mã VĐV, hoặc Tên VĐV!");
      return;
    }

    setIsResolvingReferee(true);
    try {
      const systemAthletes = await getVscSystemAthletes();
      const cleanVal = rawVal.toLowerCase().trim();
      let found = systemAthletes.find(a => a.id && a.id.trim().toLowerCase() === cleanVal);
      if (!found) {
        found = systemAthletes.find(a => a.name && a.name.trim().toLowerCase() === cleanVal);
      }
      if (!found && cleanVal.startsWith("vsc-")) {
        const numPart = cleanVal.replace("vsc-", "");
        found = systemAthletes.find(a => a.id && a.id.trim().toLowerCase().endsWith(numPart));
      }
      if (!found) {
        found = systemAthletes.find(a => a.email && a.email.trim().toLowerCase() === cleanVal);
      }

      let emailToAdd = "";
      if (found) {
        if (found.email && found.email.trim()) {
          emailToAdd = found.email.trim().toLowerCase();
        } else {
          alert(language === "en" 
            ? `Found athlete "${found.name}" (${found.id}) but they have not linked an email account yet!` 
            : `Tìm thấy VĐV "${found.name}" (${found.id}) nhưng chưa liên kết email tài khoản!`);
          setIsResolvingReferee(false);
          return;
        }
      } else {
        if (cleanVal.includes("@")) {
          emailToAdd = cleanVal;
        } else {
          alert(language === "en"
            ? `Could not find any VSC System Athlete with ID/Name: "${rawVal}" and it is not a valid email!`
            : `Không tìm thấy VĐV Hệ thống nào có ID/Tên: "${rawVal}" và đây không phải là email hợp lệ!`);
          setIsResolvingReferee(false);
          return;
        }
      }

      if (onUpdateReferees && referees) {
        const lowercasedReferees = referees.map(r => r.toLowerCase());
        if (lowercasedReferees.includes(emailToAdd)) {
          alert(language === "en" ? "This referee email already exists." : "Email trọng tài này đã tồn tại.");
          setIsResolvingReferee(false);
          return;
        }
        onUpdateReferees([...referees, emailToAdd]);
        inputEl.value = "";
        
        if (found) {
          onAddAuditLog?.(language === "en" 
            ? `Added Referee: ${found.name} (${found.id}) via linked email: ${emailToAdd}`
            : `Đã thêm Trọng tài: ${found.name} (${found.id}) qua email liên kết: ${emailToAdd}`);
        } else {
          onAddAuditLog?.(language === "en" 
            ? `Added Referee email: ${emailToAdd}`
            : `Đã thêm email Trọng tài: ${emailToAdd}`);
        }
      }
    } catch (err) {
      console.error("Resolve referee failed:", err);
    } finally {
      setIsResolvingReferee(false);
    }
  };

  // States for Tournament Configuration
  const [tournamentId, setTournamentId] = useState<string>(() => {
    let saved = localStorage.getItem("slingshot_active_tournament_id");
    if (!saved) {
      const currentSeqStr = localStorage.getItem("slingshot_active_tournament_seq") || "1";
      const paddedStr = currentSeqStr.padStart(4, "0");
      saved = `G-${paddedStr}`;
      localStorage.setItem("slingshot_active_tournament_id", saved);
      localStorage.setItem("slingshot_active_tournament_seq", currentSeqStr);
    }
    return saved;
  });
  const [tournamentDesc, setTournamentDesc] = useState<string>(() => {
    return localStorage.getItem("slingshot_active_tournament_desc") || "Giải Bắn Ná Hoàn Toàn Tự Do Và Chuyên Nghiệp. Áp dụng luật tính điểm luỹ kế.";
  });
  // Diễn giải / Luật bắn: lưu lên giải online (trước đây chỉ lưu trên máy nên bị mất / lẫn giữa các giải)
  const descSaveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const descLastEditRef = useRef(0);
  const handleTournamentDescEdited = (val: string) => {
    if (!activeHistoryId || !activeHistoryId.startsWith("tour-")) return;
    descLastEditRef.current = Date.now();
    if (descSaveTimerRef.current) clearTimeout(descSaveTimerRef.current);
    const tid = activeHistoryId;
    descSaveTimerRef.current = setTimeout(() => {
      descSaveTimerRef.current = null;
      updateOnlineTournament(tid, { tournamentDesc: val }).catch((err) => console.error("Lỗi lưu diễn giải giải đấu:", err));
    }, 1000);
  };
  useEffect(() => {
    const d = currentTournamentDoc?.tournamentDesc;
    if (!activeHistoryId || currentTournamentDoc?.id !== activeHistoryId || typeof d !== "string") return;
    if (descSaveTimerRef.current || Date.now() - descLastEditRef.current < 3000) return;
    setTournamentDesc(d);
    localStorage.setItem("slingshot_active_tournament_desc", d);
  }, [activeHistoryId, currentTournamentDoc?.id, currentTournamentDoc?.tournamentDesc]);
  const [isTournamentLocked, setIsTournamentLocked] = useState<boolean>(() => {
    const saved = localStorage.getItem("slingshot_active_tournament_is_locked");
    return saved !== "false"; // default to locked (true)
  });
  const [localLaneCapacity, setLocalLaneCapacity] = useState<number>(() => {
    const saved = localStorage.getItem("slingshot_active_tournament_lane_capacity");
    return saved ? Number(saved) : 10;
  });
  const laneCapacity = propLaneCapacity !== undefined ? propLaneCapacity : localLaneCapacity;
  const setLaneCapacityValue = (val: number) => {
    if (propSetLaneCapacity) {
      propSetLaneCapacity(val);
    } else {
      setLocalLaneCapacity(val);
    }
    localStorage.setItem("slingshot_active_tournament_lane_capacity", val.toString());
  };

  // Local editing states to prevent real-time data destruction on typing/backspacing
  const [editLaneCapacity, setEditLaneCapacity] = useState<number | "">(laneCapacity || 10);
  const [editShotsCount, setEditShotsCount] = useState<number | "">(shotsCount || 5);
  const [editTeamShotsCount, setEditTeamShotsCount] = useState<number | "">(teamShotsCount || 5);

  // Modal State for started tournament
  const [localIsNewTournamentModalOpen, setLocalIsNewTournamentModalOpen] = useState(false);
  const isNewTournamentModalOpen = externalIsNewTournamentModalOpen !== undefined ? externalIsNewTournamentModalOpen : localIsNewTournamentModalOpen;
  const setIsNewTournamentModalOpen = externalSetIsNewTournamentModalOpen !== undefined ? externalSetIsNewTournamentModalOpen : setLocalIsNewTournamentModalOpen;

  const [modalTournamentId, setModalTournamentId] = useState("");
  const [modalTournamentName, setModalTournamentName] = useState("");
  const [modalTournamentDesc, setModalTournamentDesc] = useState("");
  const [modalStartDate, setModalStartDate] = useState("");
  const [modalEndDate, setModalEndDate] = useState("");
  const [modalLaneCapacity, setModalLaneCapacity] = useState(10);
  const [modalShotsCount, setModalShotsCount] = useState(5);
  const [modalTeamShotsCount, setModalTeamShotsCount] = useState(5);
  const [modalDirectMaxShots, setModalDirectMaxShots] = useState(10);
  const [modalDirectMaxPoints, setModalDirectMaxPoints] = useState<number | undefined>(undefined);
  const [modalTeamDirectMaxShots, setModalTeamDirectMaxShots] = useState(10);
  const [modalTeamDirectMaxPoints, setModalTeamDirectMaxPoints] = useState<number | undefined>(undefined);
  const [modalTournamentType, setModalTournamentType] = useState<"individual" | "team" | "combined" | "versus">("combined");
  const [modalIsNational, setModalIsNational] = useState(false);
  const [hoveringIsNational, setHoveringIsNational] = useState(false);
  const [hoveringQuickIsNational, setHoveringQuickIsNational] = useState(false);
  const [modalHeadReferee, setModalHeadReferee] = useState("");

  useEffect(() => {
    if (isNewTournamentModalOpen && !modalTournamentId) {
      const today = new Date();
      const todayStr = today.toLocaleDateString("vi-VN");
      const todayIso = today.toISOString().split("T")[0]; // YYYY-MM-DD
      
      // Calculate local progressive ID first
      const currentSeqStr = localStorage.getItem("slingshot_active_tournament_seq") || "0";
      const nextSeq = Math.max(1, Number(currentSeqStr) + 1);
      const nextSeqStr = nextSeq.toString().padStart(4, "0");
      setModalTournamentId(`G-${nextSeqStr}`);

      // Query globally across all tournaments to ensure progressive increment
      getNextTournamentSequenceId()
        .then((globalNextId) => {
          if (globalNextId) {
            setModalTournamentId(globalNextId);
          }
        })
        .catch((err) => console.warn("Error getting next progressive tournament ID:", err));

      setModalTournamentName(matchName ? `${matchName} (${todayStr})` : `Giải đấu ${todayStr}`);
      setModalTournamentDesc(language === "en" ? "Standard competition structure." : "Áp dụng cơ cấu thi đấu chuẩn VSC.");
      setModalStartDate(todayIso);
      setModalEndDate(todayIso);
      setModalLaneCapacity(laneCapacity);
      setModalShotsCount(shotsCount);
      setModalTeamShotsCount(teamShotsCount);
      setModalDirectMaxShots(directMaxShots || 10);
      setModalDirectMaxPoints(directMaxPoints);
      setModalTeamDirectMaxShots(teamDirectMaxShots || 10);
      setModalTeamDirectMaxPoints(teamDirectMaxPoints);
      setModalTournamentType(tournamentType);
      setModalIsNational(false);
      setModalHeadReferee("");
      setTournamentError("");
    } else if (!isNewTournamentModalOpen) {
      setModalTournamentId("");
    }
  }, [isNewTournamentModalOpen, laneCapacity, shotsCount, teamShotsCount, directMaxShots, directMaxPoints, teamDirectMaxShots, teamDirectMaxPoints, tournamentType]);

  useEffect(() => {
    if (isTournamentLocked) {
      setTempMatchName(matchName);
      setSnapshotMatchName("");
      setSnapshotTournamentDesc("");
      setSnapshotLaneCapacity(10);
      setSnapshotShotsCount(5);
      setSnapshotTeamShotsCount(5);
      setEditLaneCapacity(laneCapacity);
      setEditShotsCount(shotsCount);
      setEditTeamShotsCount(teamShotsCount);
    }
  }, [matchName, isTournamentLocked, laneCapacity, shotsCount, teamShotsCount]);

  const handleSaveMatchName = () => {
    const trimmed = tempMatchName.trim();
    if (!trimmed) return;

    const oldName = matchName.trim();
    if (oldName && oldName.toLowerCase() !== trimmed.toLowerCase()) {
      setStoredAthleteLists((prev) => {
        return prev.map((item) => {
          if (item.name.trim().toLowerCase() === oldName.toLowerCase()) {
            return { ...item, name: trimmed };
          }
          return item;
        });
      });

      setHistory((prev) => {
        return prev.map((item) => {
          if (item.matchName.trim().toLowerCase() === oldName.toLowerCase()) {
            return { ...item, matchName: trimmed };
          }
          return item;
        });
      });
    }

    setMatchName(trimmed);
  };

  // Add individual distance safely
  const handleAddDistance = () => {
    if (!newDistanceStr.trim()) return;
    
    const targetShotCount = Number(newShotCount) > 0 ? Number(newShotCount) : undefined;
    const newId = `dist-${Date.now()}`;
    const newDist: DistanceConfig = {
      id: newId,
      distance: newDistanceStr.trim(),
      multiplier: Number(newMultiplierVal) || 10,
      shotCount: targetShotCount,
      isCumulative: newIsCumulative,
      isElimination: newIsElimination,
      isMaxRoundScore: newIsMaxRoundScore,
      eliminationType: newEliminationType,
      eliminationValue: newIsElimination ? (newEliminationValue || 50) : undefined,
      isSolo: newIsElimination ? newIsSolo : false,
      soloShotCount: (newIsElimination && newIsSolo && Number(newSoloShotCount) > 0) ? Number(newSoloShotCount) : undefined,
    };

    const updatedDistances = [...distances, newDist];
    setDistances(updatedDistances);

    const updatedAthletes = athletes.map((athlete) => {
      const newScores = { ...athlete.scores };
      newScores[newId] = Array(targetShotCount || shotsCount).fill(null);
      return {
        ...athlete,
        scores: newScores,
      };
    });
    setAthletes(updatedAthletes);

    // Clear form inputs
    setNewDistanceStr("");
    setNewMultiplierVal(10);
    setNewShotCount("");
    setNewIsCumulative(false);
    setNewIsElimination(false);
    setNewIsMaxRoundScore(false);
    setNewEliminationType("percent");
    setNewEliminationValue(50);
    setNewIsSolo(false);
    setNewSoloShotCount("");
  };

  // Add team distance safely
  const handleAddTeamDistance = () => {
    if (!newTeamDistanceStr.trim()) return;
    
    const targetTeamShotCount = Number(newTeamShotCount) > 0 ? Number(newTeamShotCount) : undefined;
    const newId = `dist-team-${Date.now()}`;
    const newDist: DistanceConfig = {
      id: newId,
      distance: newTeamDistanceStr.trim(),
      multiplier: Number(newTeamMultiplierVal) || 10,
      teamShotCount: targetTeamShotCount,
      isCumulative: newTeamIsCumulative,
      isElimination: newTeamIsElimination,
      isMaxRoundScore: newTeamIsMaxRoundScore,
      eliminationType: newTeamEliminationType,
      eliminationValue: newTeamIsElimination ? (newTeamEliminationValue || 50) : undefined,
      isSolo: newTeamIsSolo,
      soloShotCount: (newTeamIsElimination && newTeamIsSolo && Number(newTeamSoloShotCount) > 0) ? Number(newTeamSoloShotCount) : undefined,
    };

    const updatedDistances = [...teamDistances, newDist];
    setTeamDistances(updatedDistances);

    const updatedAthletes = teamAthletes.map((athlete) => {
      const newScores = { ...athlete.scores };
      newScores[newId] = Array(targetTeamShotCount || teamShotsCount).fill(null);
      return {
        ...athlete,
        scores: newScores,
      };
    });
    setTeamAthletes(updatedAthletes);

    // Clear form inputs
    setNewTeamDistanceStr("");
    setNewTeamMultiplierVal(10);
    setNewTeamShotCount("");
    setNewTeamIsCumulative(false);
    setNewTeamIsElimination(false);
    setNewTeamIsMaxRoundScore(false);
    setNewTeamEliminationType("percent");
    setNewTeamEliminationValue(50);
    setNewTeamIsSolo(false);
    setNewTeamSoloShotCount("");
  };

  // Safe adjust of shots count for individuals (1 to 30)
  const handleShotsCountChange = (newCount: number) => {
    if (newCount < 1 || newCount > 30) return;
    const updatedAthletes = athletes.map((athlete) => {
      const newScores: Record<string, (boolean | null)[]> = {};
      distances.forEach((dist) => {
        const existingScores = athlete.scores[dist.id] || [];
        if (existingScores.length === newCount) {
          newScores[dist.id] = existingScores;
        } else if (existingScores.length < newCount) {
          newScores[dist.id] = [...existingScores, ...Array(newCount - existingScores.length).fill(null)];
        } else {
          newScores[dist.id] = existingScores.slice(0, newCount);
        }
      });
      return {
        ...athlete,
        scores: newScores,
      };
    });
    setShotsCount(newCount);
    setAthletes(updatedAthletes);
  };

  // Safe adjust of shots count for team (1 to 30)
  const handleTeamShotsCountChange = (newCount: number) => {
    if (newCount < 1 || newCount > 30) return;
    const updatedAthletes = teamAthletes.map((athlete) => {
      const newScores: Record<string, (boolean | null)[]> = {};
      teamDistances.forEach((dist) => {
        const existingScores = athlete.scores[dist.id] || [];
        if (existingScores.length === newCount) {
          newScores[dist.id] = existingScores;
        } else if (existingScores.length < newCount) {
          newScores[dist.id] = [...existingScores, ...Array(newCount - existingScores.length).fill(null)];
        } else {
          newScores[dist.id] = existingScores.slice(0, newCount);
        }
      });
      return {
        ...athlete,
        scores: newScores,
      };
    });
    setTeamShotsCount(newCount);
    setTeamAthletes(updatedAthletes);
  };

  // Export fully verified JSON containing both Individual and Team mode database snapshots
  const handleExportJSON = () => {
    const currentSession = {
      matchName,
      distances,
      shotsCount,
      athletes,
      teamDistances,
      teamShotsCount,
      teamAthletes,
    };
    const jsonString = JSON.stringify(currentSession, null, 2);
    const blob = new Blob([jsonString], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `slingshot-scoring_${matchName.replace(/\s+/g, "-")}_${new Date().toISOString().slice(0,10)}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  // Export inclusive CSV covering both brackets
  const handleExportCSV = () => {
    let csvContent = "\ufeff"; // BOM for excel utf8
    csvContent += "HẠNG MỤC,MÃ SỐ,HỌ TÊN,ĐỘI / CLB,CỰ LY,ĐIỂM NHÂN,LƯỢT TRÚNG,TỔNG PHÁT BẮN,CHI TIẾT LƯỢT,ĐIỂM DÒNG,TỔNG ĐIỂM VĐV\n";

    // Individual records
    athletes.forEach((athlete) => {
      let totalScore = 0;
      distances.forEach((dist) => {
        const hits = athlete.scores[dist.id] || [];
        const hitCount = getHitCount(hits);
        totalScore += hitCount * dist.multiplier;
      });

      distances.forEach((dist, idx) => {
        const hits = athlete.scores[dist.id] || [];
        const hitCount = getHitCount(hits);
        const rowScore = hitCount * dist.multiplier;
        const hitDetails = hits.map(h => typeof h === "number" ? h.toString() : (h ? "1" : "0")).join("|");

        csvContent += `"Cá Nhân","${athlete.id}","${athlete.name}","${athlete.team}","${dist.distance}",${dist.multiplier},${hitCount},${shotsCount},"${hitDetails}",${rowScore},${idx === 0 ? totalScore : ""}\n`;
      });
    });

    // Team records
    teamAthletes.forEach((athlete) => {
      let totalScore = 0;
      teamDistances.forEach((dist) => {
        const hits = athlete.scores[dist.id] || [];
        const hitCount = getHitCount(hits);
        totalScore += hitCount * dist.multiplier;
      });

      teamDistances.forEach((dist, idx) => {
        const hits = athlete.scores[dist.id] || [];
        const hitCount = getHitCount(hits);
        const rowScore = hitCount * dist.multiplier;
        const hitDetails = hits.map(h => typeof h === "number" ? h.toString() : (h ? "1" : "0")).join("|");

        csvContent += `"Đồng Đội","${athlete.id}","${athlete.name}","${athlete.team}","${dist.distance}",${dist.multiplier},${hitCount},${teamShotsCount},"${hitDetails}",${rowScore},${idx === 0 ? totalScore : ""}\n`;
      });
    });

    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `slingshot-scoring-leaderboard_${new Date().toISOString().slice(0,10)}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="flex flex-col gap-6">
      <div className={`grid grid-cols-1 ${
        tournamentType === "combined" ? "lg:grid-cols-3" : "lg:grid-cols-2"
      } gap-6`}>
      
      {/* 1. General Setup & Integrated Backup/Export (Gộp chung theo yêu cầu) */}
      <SpGeneralConfigCard activeHistoryId={activeHistoryId} avatarUrl={avatarUrl} bannerUrl={bannerUrl} currentTournamentDoc={currentTournamentDoc} directMaxPoints={directMaxPoints} directMaxShots={directMaxShots} editLaneCapacity={editLaneCapacity} editShotsCount={editShotsCount} editTeamShotsCount={editTeamShotsCount} endDate={endDate} fileInputRef={fileInputRef} handleExportCSV={handleExportCSV} handleExportJSON={handleExportJSON} handleResolveAndAddReferee={handleResolveAndAddReferee} handleResolveAndAddSubAdmin={handleResolveAndAddSubAdmin} handleResolveAndSetHeadReferee={handleResolveAndSetHeadReferee} handleSaveMatchName={handleSaveMatchName} handleShotsCountChange={handleShotsCountChange} handleTeamShotsCountChange={handleTeamShotsCountChange} importError={importError} importSuccess={importSuccess} isResolvingHeadRef={isResolvingHeadRef} isResolvingReferee={isResolvingReferee} isResolvingSubAdmin={isResolvingSubAdmin} isTournamentLocked={isTournamentLocked} laneCapacity={laneCapacity} language={language} location={location} matchName={matchName} onAddAuditLog={onAddAuditLog} onImportBackup={onImportBackup} onUpdateReferees={onUpdateReferees} onUpdateSubAdmins={onUpdateSubAdmins} referees={referees} setAvatarUrl={setAvatarUrl} setBannerUrl={setBannerUrl} setConfirmReset={setConfirmReset} setDirectMaxPoints={setDirectMaxPoints} setDirectMaxShots={setDirectMaxShots} setEditLaneCapacity={setEditLaneCapacity} setEditShotsCount={setEditShotsCount} setEditTeamShotsCount={setEditTeamShotsCount} setEndDate={setEndDate} setHoveringQuickIsNational={setHoveringQuickIsNational} setImportError={setImportError} setImportSuccess={setImportSuccess} setIsConfirmLockModalOpen={setIsConfirmLockModalOpen} setIsTournamentLocked={setIsTournamentLocked} setLaneCapacityValue={setLaneCapacityValue} setLocation={setLocation} setLockPendingChanges={setLockPendingChanges} setSnapshotLaneCapacity={setSnapshotLaneCapacity} setSnapshotMatchName={setSnapshotMatchName} setSnapshotShotsCount={setSnapshotShotsCount} setSnapshotTeamShotsCount={setSnapshotTeamShotsCount} setSnapshotTournamentDesc={setSnapshotTournamentDesc} setStartDate={setStartDate} setTeamDirectMaxPoints={setTeamDirectMaxPoints} setTeamDirectMaxShots={setTeamDirectMaxShots} setTempMatchName={setTempMatchName} setTournamentDesc={setTournamentDesc} setTournamentType={setTournamentType} shotsCount={shotsCount} snapshotLaneCapacity={snapshotLaneCapacity} snapshotMatchName={snapshotMatchName} snapshotShotsCount={snapshotShotsCount} snapshotTeamShotsCount={snapshotTeamShotsCount} snapshotTournamentDesc={snapshotTournamentDesc} startDate={startDate} subAdmins={subAdmins} teamDirectMaxPoints={teamDirectMaxPoints} teamDirectMaxShots={teamDirectMaxShots} teamShotsCount={teamShotsCount} tempMatchName={tempMatchName} tournamentDesc={tournamentDesc} tournamentId={tournamentId} tournamentType={tournamentType} onTournamentDescEdited={handleTournamentDescEdited} />

      {/* 2. Individual Distance & Scopes Management */}
      <SpIndividualDistances athletes={athletes} distanceError={distanceError} distances={distances} editingDistanceId={editingDistanceId} editingDistanceStr={editingDistanceStr} editingDistanceType={editingDistanceType} editingEliminationType={editingEliminationType} editingEliminationValue={editingEliminationValue} editingIsCumulative={editingIsCumulative} editingIsElimination={editingIsElimination} editingIsMaxRoundScore={editingIsMaxRoundScore} editingIsSolo={editingIsSolo} editingMultiplierVal={editingMultiplierVal} editingShotCount={editingShotCount} editingSoloShotCount={editingSoloShotCount} handleAddDistance={handleAddDistance} language={language} newDistanceStr={newDistanceStr} newEliminationType={newEliminationType} newEliminationValue={newEliminationValue} newIsCumulative={newIsCumulative} newIsElimination={newIsElimination} newIsMaxRoundScore={newIsMaxRoundScore} newIsSolo={newIsSolo} newMultiplierVal={newMultiplierVal} newShotCount={newShotCount} newSoloShotCount={newSoloShotCount} setAthletes={setAthletes} setConfirmDeleteDistanceId={setConfirmDeleteDistanceId} setConfirmDeleteDistanceType={setConfirmDeleteDistanceType} setDistanceError={setDistanceError} setDistances={setDistances} setEditingDistanceId={setEditingDistanceId} setEditingDistanceStr={setEditingDistanceStr} setEditingDistanceType={setEditingDistanceType} setEditingEliminationType={setEditingEliminationType} setEditingEliminationValue={setEditingEliminationValue} setEditingIsCumulative={setEditingIsCumulative} setEditingIsElimination={setEditingIsElimination} setEditingIsMaxRoundScore={setEditingIsMaxRoundScore} setEditingIsSolo={setEditingIsSolo} setEditingMultiplierVal={setEditingMultiplierVal} setEditingShotCount={setEditingShotCount} setEditingSoloShotCount={setEditingSoloShotCount} setNewDistanceStr={setNewDistanceStr} setNewEliminationType={setNewEliminationType} setNewEliminationValue={setNewEliminationValue} setNewIsCumulative={setNewIsCumulative} setNewIsElimination={setNewIsElimination} setNewIsMaxRoundScore={setNewIsMaxRoundScore} setNewIsSolo={setNewIsSolo} setNewMultiplierVal={setNewMultiplierVal} setNewShotCount={setNewShotCount} setNewSoloShotCount={setNewSoloShotCount} setTeamAthletes={setTeamAthletes} setTeamDistances={setTeamDistances} shotsCount={shotsCount} teamAthletes={teamAthletes} teamDistances={teamDistances} teamShotsCount={teamShotsCount} tournamentType={tournamentType} />

      {/* 3. New Team Distance & Scopes Management (Placed to the right as requested) */}
      <SpTeamDistances athletes={athletes} distances={distances} editingDistanceId={editingDistanceId} editingDistanceStr={editingDistanceStr} editingDistanceType={editingDistanceType} editingEliminationType={editingEliminationType} editingEliminationValue={editingEliminationValue} editingIsCumulative={editingIsCumulative} editingIsElimination={editingIsElimination} editingIsMaxRoundScore={editingIsMaxRoundScore} editingIsSolo={editingIsSolo} editingMultiplierVal={editingMultiplierVal} editingShotCount={editingShotCount} editingSoloShotCount={editingSoloShotCount} handleAddTeamDistance={handleAddTeamDistance} language={language} newTeamDistanceStr={newTeamDistanceStr} newTeamEliminationType={newTeamEliminationType} newTeamEliminationValue={newTeamEliminationValue} newTeamIsCumulative={newTeamIsCumulative} newTeamIsElimination={newTeamIsElimination} newTeamIsMaxRoundScore={newTeamIsMaxRoundScore} newTeamIsSolo={newTeamIsSolo} newTeamMultiplierVal={newTeamMultiplierVal} newTeamShotCount={newTeamShotCount} newTeamSoloShotCount={newTeamSoloShotCount} setAthletes={setAthletes} setConfirmDeleteDistanceId={setConfirmDeleteDistanceId} setConfirmDeleteDistanceType={setConfirmDeleteDistanceType} setDistanceError={setDistanceError} setDistances={setDistances} setEditingDistanceId={setEditingDistanceId} setEditingDistanceStr={setEditingDistanceStr} setEditingDistanceType={setEditingDistanceType} setEditingEliminationType={setEditingEliminationType} setEditingEliminationValue={setEditingEliminationValue} setEditingIsCumulative={setEditingIsCumulative} setEditingIsElimination={setEditingIsElimination} setEditingIsMaxRoundScore={setEditingIsMaxRoundScore} setEditingIsSolo={setEditingIsSolo} setEditingMultiplierVal={setEditingMultiplierVal} setEditingShotCount={setEditingShotCount} setEditingSoloShotCount={setEditingSoloShotCount} setNewTeamDistanceStr={setNewTeamDistanceStr} setNewTeamEliminationType={setNewTeamEliminationType} setNewTeamEliminationValue={setNewTeamEliminationValue} setNewTeamIsCumulative={setNewTeamIsCumulative} setNewTeamIsElimination={setNewTeamIsElimination} setNewTeamIsMaxRoundScore={setNewTeamIsMaxRoundScore} setNewTeamIsSolo={setNewTeamIsSolo} setNewTeamMultiplierVal={setNewTeamMultiplierVal} setNewTeamShotCount={setNewTeamShotCount} setNewTeamSoloShotCount={setNewTeamSoloShotCount} setTeamAthletes={setTeamAthletes} setTeamDistances={setTeamDistances} shotsCount={shotsCount} teamAthletes={teamAthletes} teamDistances={teamDistances} teamShotsCount={teamShotsCount} tournamentType={tournamentType} />

      </div> {/* End of the main grid */}

      {/* NHẬT KÝ THAY ĐỔI & GHI ĐIỂM (Full-width Scale 100%, Located Above Permissions Matrix) */}
      <div className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 rounded-2xl shadow-sm flex flex-col gap-3 font-sans text-slate-800 dark:text-slate-100 mt-2">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b dark:border-slate-800 pb-3 gap-3">
          <div className="flex items-center gap-2.5">
            <div className="p-2 bg-amber-50 dark:bg-amber-950/40 text-amber-600 dark:text-amber-400 rounded-xl">
              <Smartphone className="w-5 h-5 text-amber-500" />
            </div>
            <div>
              <h3 className="text-sm sm:text-base font-extrabold text-slate-900 dark:text-white uppercase tracking-wide flex items-center gap-2">
                {language === "en" ? "SCORING AUDIT & CHANGE LOG" : "NHẬT KÝ THAY ĐỔI & GHI ĐIỂM"}
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                {language === "en" 
                  ? "Real-time records of referee scoring, score adjustments, and athlete calling operations." 
                  : "Nhật ký ghi lại theo thời gian thực các thao tác nhập điểm, cập nhật kết quả và gọi vận động viên của trọng tài."}
              </p>
            </div>
          </div>
          {activeHistoryId && (
            <span className="text-[10px] font-mono font-bold text-amber-700 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/40 px-2.5 py-1 rounded-lg border border-amber-200/50 dark:border-amber-900/30 self-start sm:self-auto">
              ID: {activeHistoryId}
            </span>
          )}
        </div>

        <div className="bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl p-4 max-h-72 overflow-y-auto font-mono text-[11px] text-slate-700 dark:text-slate-300 whitespace-pre-wrap leading-relaxed select-text shadow-2xs">
          {auditLog && auditLog.trim() ? (
            auditLog
          ) : (
            <span className="italic text-slate-400">
              {language === "en" ? "No scoring actions or changes logged yet." : "Chưa có thao tác ghi điểm hoặc thay đổi nào được ghi lại."}
            </span>
          )}
        </div>
      </div>

      {/* Permissions Overview Table Card */}
      <SpRolesMatrixCard language={language} userRole={userRole} />


      <SpNewTournamentModal activeHistoryId={activeHistoryId} athletes={athletes} distances={distances} hoveringIsNational={hoveringIsNational} isNewTournamentModalOpen={isNewTournamentModalOpen} language={language} masterAthletes={masterAthletes} matchName={matchName} modalDirectMaxPoints={modalDirectMaxPoints} modalDirectMaxShots={modalDirectMaxShots} modalEndDate={modalEndDate} modalHeadReferee={modalHeadReferee} modalIsNational={modalIsNational} modalLaneCapacity={modalLaneCapacity} modalShotsCount={modalShotsCount} modalStartDate={modalStartDate} modalTeamDirectMaxPoints={modalTeamDirectMaxPoints} modalTeamDirectMaxShots={modalTeamDirectMaxShots} modalTeamShotsCount={modalTeamShotsCount} modalTournamentDesc={modalTournamentDesc} modalTournamentId={modalTournamentId} modalTournamentName={modalTournamentName} modalTournamentType={modalTournamentType} onSaveCurrentSessionToHistory={onSaveCurrentSessionToHistory} setActiveHistoryId={setActiveHistoryId} setActiveTab={setActiveTab} setAthletes={setAthletes} setAvatarUrl={setAvatarUrl} setBannerUrl={setBannerUrl} setDirectMaxPoints={setDirectMaxPoints} setDirectMaxShots={setDirectMaxShots} setEndDate={setEndDate} setHoveringIsNational={setHoveringIsNational} setInputAthletes={setInputAthletes} setIsNewTournamentModalOpen={setIsNewTournamentModalOpen} setIsTournamentLocked={setIsTournamentLocked} setLaneCapacityValue={setLaneCapacityValue} setMasterAthletes={setMasterAthletes} setMatchName={setMatchName} setModalDirectMaxPoints={setModalDirectMaxPoints} setModalDirectMaxShots={setModalDirectMaxShots} setModalEndDate={setModalEndDate} setModalIsNational={setModalIsNational} setModalLaneCapacity={setModalLaneCapacity} setModalShotsCount={setModalShotsCount} setModalStartDate={setModalStartDate} setModalTeamDirectMaxPoints={setModalTeamDirectMaxPoints} setModalTeamDirectMaxShots={setModalTeamDirectMaxShots} setModalTeamShotsCount={setModalTeamShotsCount} setModalTournamentDesc={setModalTournamentDesc} setModalTournamentName={setModalTournamentName} setModalTournamentType={setModalTournamentType} setShotsCount={setShotsCount} setStartDate={setStartDate} setStoredAthleteLists={setStoredAthleteLists} setTeamAthletes={setTeamAthletes} setTeamDirectMaxPoints={setTeamDirectMaxPoints} setTeamDirectMaxShots={setTeamDirectMaxShots} setTeamInputAthletes={setTeamInputAthletes} setTeamShotsCount={setTeamShotsCount} setTournamentDesc={setTournamentDesc} setTournamentError={setTournamentError} setTournamentId={setTournamentId} setTournamentType={setTournamentType} teamDistances={teamDistances} tournamentError={tournamentError} />

      {/* Session Reset Confirmation Modal */}
      {confirmReset && typeof document !== "undefined" && createPortal(
        <div 
          className="fixed inset-0 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4 z-[9999] animate-fadeIn text-slate-800 dark:text-slate-101"
          onClick={() => setConfirmReset(false)}
        >
          <div 
            className="bg-white dark:bg-slate-900 rounded-2xl shadow-xl max-w-sm w-full border border-slate-200 dark:border-slate-800 animate-scaleUp p-5 flex flex-col gap-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-3 text-amber-600 animate-bounce">
              <div className="p-2 bg-amber-50 dark:bg-amber-950/30 rounded-full">
                <AlertTriangle className="w-5 h-5 text-amber-600" />
              </div>
              <h3 className="text-sm sm:text-base font-extrabold text-slate-900 dark:text-slate-101 uppercase tracking-wide font-sans">
                {language === "en" ? "Reset All Scores?" : "Reset Toàn Bộ Điểm Số?"}
              </h3>
            </div>
            
            <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed font-sans">
              {language === "en" 
                ? "Are you sure you want to reset the current individual & team scoreboards to empty? All recorded scores will be completely cleared from this tournament."
                : "Bạn có chắc chắn muốn khôi phục toàn bộ bảng điểm cá nhân & đồng đội hiện tại về trống? Toàn bộ điểm số đã ghi sẽ bị xóa sạch khỏi giải đấu hiện hành."}
            </p>

            <div className="flex gap-2 justify-end font-sans mt-1">
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="px-3 py-1.5 border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 rounded-lg text-xs font-bold transition-all cursor-pointer"
              >
                {language === "en" ? "Cancel" : "Hủy bỏ"}
              </button>
              <button
                type="button"
                onClick={() => {
                  onResetSession();
                  setConfirmReset(false);
                }}
                className="px-4 py-1.5 bg-amber-600 hover:bg-amber-705 text-white rounded-lg text-xs font-bold transition-all cursor-pointer shadow-xs active:scale-95"
              >
                {language === "en" ? "Confirm Reset" : "Xác nhận Reset"}
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}

      {/* Distance Deletion Confirmation Modal */}
      <SpDeleteDistanceConfirm activeHistoryId={activeHistoryId} athletes={athletes} confirmDeleteDistanceId={confirmDeleteDistanceId} confirmDeleteDistanceType={confirmDeleteDistanceType} distanceToDelete={distanceToDelete} distances={distances} language={language} setAthletes={setAthletes} setConfirmDeleteDistanceId={setConfirmDeleteDistanceId} setConfirmDeleteDistanceType={setConfirmDeleteDistanceType} setDistanceError={setDistanceError} setDistances={setDistances} setInputAthletes={setInputAthletes} setTeamAthletes={setTeamAthletes} setTeamDistances={setTeamDistances} setTeamInputAthletes={setTeamInputAthletes} teamAthletes={teamAthletes} teamDistances={teamDistances} />

      {/* Configuration Lock Confirmation Modal */}
      <SpLockConfirm editLaneCapacity={editLaneCapacity} editShotsCount={editShotsCount} editTeamShotsCount={editTeamShotsCount} handleSaveMatchName={handleSaveMatchName} handleShotsCountChange={handleShotsCountChange} handleTeamShotsCountChange={handleTeamShotsCountChange} isConfirmLockModalOpen={isConfirmLockModalOpen} language={language} lockPendingChanges={lockPendingChanges} setIsConfirmLockModalOpen={setIsConfirmLockModalOpen} setIsTournamentLocked={setIsTournamentLocked} setLaneCapacityValue={setLaneCapacityValue} snapshotMatchName={snapshotMatchName} tempMatchName={tempMatchName} />

      {hoveringQuickIsNational && typeof document !== "undefined" && createPortal(
        <div className="fixed inset-0 z-[10070] flex items-center justify-center p-4 bg-slate-950/20 pointer-events-none">
          <div className="w-80 sm:w-96 bg-slate-950 text-slate-200 text-xs leading-relaxed p-4 rounded-2xl shadow-2xl border border-slate-800 animate-fadeIn pointer-events-auto">
            <div className="font-extrabold text-sm mb-1.5 text-amber-500 flex items-center gap-1.5 animate-pulse">
              <AlertTriangle className="w-4 h-4 text-amber-500 shrink-0" />
              <span>{language === "en" ? "IMPORTANT: Tournament Scale Warning" : "LƯU Ý: Cảnh báo Quy mô Giải đấu"}</span>
            </div>
            <p className="font-medium text-[11px] leading-relaxed">
              {language === "en"
                ? "When checking this, you will have additional settings to run large-scale tournaments. Please use caution. For training or small local tournaments, this option is not necessary!"
                : "Khi tích vào nút này, bạn sẽ có thêm nhiều cài đặt để điều hành giải lớn, hãy thận trọng khi tích vào nút này. Nếu chỉ sử dụng cho luyện tập, các giải off nội bộ nhỏ thì không cần phải sử dụng nút tích Giải Quốc Gia Quy Mô Lớn này!"}
            </p>
          </div>
        </div>,
        document.body
      )}
    </div>
  );
};
