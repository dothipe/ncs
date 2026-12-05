import React, { useState, useEffect, useMemo } from "react";
import { createPortal } from "react-dom";
import { useLanguage } from "../context/LanguageContext";
import { Athlete, DistanceConfig, StoredAthleteList, Club, VSC_DEFAULT_LOGO } from "../types";
import { getUserProfileByEmail, saveVscSystemAthletes, subscribeToVscSystemAthletes, saveVscSystemClub, deleteVscSystemClub, findLinkedEmailAndAvatarForAthlete } from "../lib/firebaseService";
import { sendNotification } from "../lib/notificationService";
import { db } from "../firebase";
import { collection, query, where, getDocs } from "firebase/firestore";
import { VIETNAM_PROVINCES } from "../utils/provinces";
import { AVATAR_MALE, AVATAR_FEMALE } from "../utils/avatars";
export { AVATAR_MALE, AVATAR_FEMALE };
import { 
  User, 
  Users,
  MapPin, 
  Calendar, 
  CreditCard, 
  Flag, 
  Search, 
  UserPlus, 
  Trash2, 
  Edit3, 
  Check, 
  X, 
  Camera, 
  Building,
  Image as ImageIcon,
  CheckCircle,
  PlusCircle,
  UserCheck,
  FileSpreadsheet,
  Download,
  Upload,
  RefreshCw,
  Trophy,
  ArrowUp,
  ArrowDown,
  Eye,
  GripVertical
} from "lucide-react";
import { compressImage } from "../utils/imageCompress";

interface AthleteManagementProps {
  athletes: Athlete[];
  setAthletes: React.Dispatch<React.SetStateAction<Athlete[]>>;
  distances: DistanceConfig[];
  shotsCount: number;
  storedAthleteLists: StoredAthleteList[];
  setStoredAthleteLists: React.Dispatch<React.SetStateAction<StoredAthleteList[]>>;
  currentActiveAthletes: Athlete[];
  setCurrentActiveAthletes: React.Dispatch<React.SetStateAction<Athlete[]>>;
  matchName: string;
  clubs: Club[];
  setClubs: React.Dispatch<React.SetStateAction<Club[]>>;
  currentUser?: any;
  forceTab?: "athletes" | "clubs" | "vsc_system";
  hideVscSystemTab?: boolean;
  userRole?: string;
  activeHistoryId?: string | null;
  currentTournamentDoc?: any;
  updateOnlineTournament?: (id: string, updates: any, immediate?: boolean) => Promise<void>;
  setActiveIndividualAthletes?: React.Dispatch<React.SetStateAction<Athlete[]>>;
  setTeamAthletes?: React.Dispatch<React.SetStateAction<Athlete[]>>;
  setInputAthletes?: React.Dispatch<React.SetStateAction<Athlete[]>>;
  setTeamInputAthletes?: React.Dispatch<React.SetStateAction<Athlete[]>>;
}

export function deduplicateAthletes(list: Athlete[]): Athlete[] {
  if (!Array.isArray(list)) return [];
  const seen = new Set<string>();
  return list.filter(a => {
    if (!a || !a.id) return false;
    const key = a.id.toString().trim();
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}


import { PRESET_AVATARS } from "../utils/avatars";
import { PRESET_COUNTRIES } from "../utils/countries";
import { AmRosterPanel, AmDeleteAthleteConfirm, AmAthleteFormModal, AmAddSystemAthleteModal } from "./AthleteManagementParts";
import { AmAthleteListPanel } from "./AthleteManagementList";

export const AthleteManagement: React.FC<AthleteManagementProps> = ({ 
  athletes, 
  setAthletes,
  distances,
  shotsCount,
  storedAthleteLists,
  setStoredAthleteLists,
  currentActiveAthletes,
  setCurrentActiveAthletes,
  matchName,
  clubs,
  setClubs,
  currentUser,
  forceTab,
  hideVscSystemTab,
  userRole,
  activeHistoryId,
  currentTournamentDoc,
  updateOnlineTournament,
  setActiveIndividualAthletes,
  setTeamAthletes,
  setInputAthletes,
  setTeamInputAthletes
}) => {
  const { language, t } = useLanguage();

  // Helper to send real-time notification to athlete
  const handleNotifyAthlete = async (athleteEmail: string | undefined, actionType: "added" | "removed") => {
    if (!athleteEmail) return;
    try {
      const emailQueryVal = athleteEmail.trim().toLowerCase();
      if (!emailQueryVal) return;
      
      const usersRef = collection(db, "users");
      const q = query(usersRef, where("email", "==", emailQueryVal));
      const userSnap = await getDocs(q);
      
      if (!userSnap.empty) {
        const targetUserId = userSnap.docs[0].id;
        const tournamentIdStr = activeHistoryId || localStorage.getItem("slingshot_active_tournament_id") || "";
        
        if (actionType === "added") {
          await sendNotification(
            targetUserId,
            "tournament_added",
            language === "en" ? "Tournament invitation" : "Bạn đã được thêm vào giải đấu",
            language === "en"
              ? `You have been added to the tournament "${matchName}" by the organizer.`
              : `Chào mừng! Bạn đã được ban tổ chức thêm vào giải đấu "${matchName}". Bấm để xem chi tiết.`,
            `tour=${tournamentIdStr}&tab=dashboard`,
            currentUser?.uid || "",
            currentUser?.displayName || "Ban tổ chức"
          );
        } else {
          await sendNotification(
            targetUserId,
            "tournament_removed",
            language === "en" ? "Removed from tournament" : "Bạn đã bị xóa khỏi giải đấu",
            language === "en"
              ? `You have been removed from the tournament "${matchName}".`
              : `Thông báo: Bạn đã bị xóa khỏi danh sách vận động viên tham gia giải đấu "${matchName}".`,
            "tab=home",
            currentUser?.uid || "",
            currentUser?.displayName || "Ban tổ chức"
          );
        }
      }
    } catch (err) {
      console.error("Error notifying athlete:", err);
    }
  };

  const [searchTerm, setSearchTerm] = useState("");
  const [leftTab, setLeftTab] = useState<"athletes" | "clubs" | "vsc_system">(forceTab || "athletes");

  const canModifyClub = (club: Club) => {
    if (userRole === "admin") return true;
    if (!club.creatorId) {
      return userRole === "admin" || userRole === "subAdmin";
    }
    return currentUser && club.creatorId === currentUser.uid;
  };

  useEffect(() => {
    if (forceTab) {
      setLeftTab(forceTab);
    }
  }, [forceTab]);
  const [vscSystemAthletes, setVscSystemAthletes] = useState<Athlete[]>(() => {
    try {
      const saved = localStorage.getItem("slingshot_vsc_system_athletes");
      return saved ? deduplicateAthletes(JSON.parse(saved)) : [];
    } catch {
      return [];
    }
  });

  // Sync with Firestore Cloud subscription
  useEffect(() => {
    let unsubscribe: (() => void) | undefined;
    try {
      unsubscribe = subscribeToVscSystemAthletes((remoteAthletes) => {
        if (remoteAthletes) {
          const deduplicated = deduplicateAthletes(remoteAthletes);
          setVscSystemAthletes(deduplicated);
          localStorage.setItem("slingshot_vsc_system_athletes", JSON.stringify(deduplicated));
        }
      });
    } catch (err) {
      console.warn("Could not subscribe VSC system athletes:", err);
    }
    return () => {
      if (unsubscribe) unsubscribe();
    };
  }, [currentUser?.uid]);

  const updateVscSystemAthletesAndKeepSync = async (newList: Athlete[]) => {
    const deduplicated = deduplicateAthletes(newList);
    setVscSystemAthletes(deduplicated);
    localStorage.setItem("slingshot_vsc_system_athletes", JSON.stringify(deduplicated));
    try {
      await saveVscSystemAthletes(deduplicated);
    } catch (err) {
      console.warn("Failed to sync system athletes to Firestore:", err);
    }
  };

  // Roster auto-save and synchronization is handled globally in the main App.tsx auto-save loop to ensure state consistency and prevent race conditions.

  const isVscTab = leftTab === "vsc_system";
  const currentRoster = isVscTab ? vscSystemAthletes : athletes;

  const moveAthleteUp = (athlete: Athlete, e: React.MouseEvent) => {
    e.stopPropagation();
    const currentList = isVscTab ? vscSystemAthletes : athletes;
    const idx = currentList.findIndex(a => a.id === athlete.id);
    if (idx <= 0) return;

    const newList = [...currentList];
    const temp = newList[idx];
    newList[idx] = newList[idx - 1];
    newList[idx - 1] = temp;

    if (isVscTab) {
      updateVscSystemAthletesAndKeepSync(newList);
    } else {
      setAthletes(newList);
    }
  };

  const moveAthleteDown = (athlete: Athlete, e: React.MouseEvent) => {
    e.stopPropagation();
    const currentList = isVscTab ? vscSystemAthletes : athletes;
    const idx = currentList.findIndex(a => a.id === athlete.id);
    if (idx === -1 || idx >= currentList.length - 1) return;

    const newList = [...currentList];
    const temp = newList[idx];
    newList[idx] = newList[idx + 1];
    newList[idx + 1] = temp;

    if (isVscTab) {
      updateVscSystemAthletesAndKeepSync(newList);
    } else {
      setAthletes(newList);
    }
  };

  const handleDragStart = (e: React.DragEvent, id: string) => {
    setDraggedId(id);
    e.dataTransfer.effectAllowed = "move";
  };

  const handleDragOver = (e: React.DragEvent, id: string) => {
    e.preventDefault();
    if (draggedId !== id) {
      setDragOverId(id);
    }
  };

  const handleDrop = (e: React.DragEvent, targetId: string) => {
    e.preventDefault();
    if (!draggedId || draggedId === targetId) return;

    const currentList = isVscTab ? vscSystemAthletes : athletes;
    const sourceIdx = currentList.findIndex(a => a.id === draggedId);
    const targetIdx = currentList.findIndex(a => a.id === targetId);

    if (sourceIdx !== -1 && targetIdx !== -1) {
      const newList = [...currentList];
      const [draggedItem] = newList.splice(sourceIdx, 1);
      newList.splice(targetIdx, 0, draggedItem);

      if (isVscTab) {
        updateVscSystemAthletesAndKeepSync(newList);
      } else {
        setAthletes(newList);
      }
    }

    setDraggedId(null);
    setDragOverId(null);
  };

  const handleDragEnd = () => {
    setDraggedId(null);
    setDragOverId(null);
  };

  const handleAddVscToTournament = (athlete: Athlete, selectedCategory?: string, selectedIsPrimary?: boolean) => {
    const exists = athletes.some(a => a.id === athlete.id);
    if (exists) {
      alert(language === "en" ? `Athlete "${athlete.name}" (ID: ${athlete.id}) is already in the tournament roster!` : `Vận động viên "${athlete.name}" (ID: ${athlete.id}) đã có sẵn trong danh sách VĐV của giải rồi!`);
    } else {
      const freshScores: Record<string, (boolean | null)[]> = {};
      distances.forEach((dist) => {
        const dShots = (dist.shotCount !== undefined && dist.shotCount !== null && dist.shotCount !== "")
          ? Number(dist.shotCount)
          : ((dist.teamShotCount !== undefined && dist.teamShotCount !== null && dist.teamShotCount !== "") ? Number(dist.teamShotCount) : shotsCount);
        freshScores[dist.id] = Array(dShots).fill(null);
      });

      const copiedAthlete: Athlete = {
        ...athlete,
        category: selectedCategory !== undefined ? selectedCategory : (athlete.category || "Nghiệp dư"),
        isPrimaryTeam: selectedIsPrimary !== undefined ? selectedIsPrimary : (athlete.isPrimaryTeam || false),
        scores: freshScores,
      };

      setAthletes(prev => {
        const alreadyInMaster = prev.some(a => a.id === athlete.id);
        if (alreadyInMaster) {
          return prev.map(a => a.id === athlete.id ? copiedAthlete : a);
        }
        return [...prev, copiedAthlete];
      });

      setNotification({
        type: "success",
        message: language === "en"
          ? `Added "${athlete.name}" to the Tournament Roster (Not yet called to scoring board).`
          : `Đã thêm thành công VĐV "${athlete.name}" vào Danh Sách VĐV Giải (Chưa gọi vào bảng Ghi Điểm).`
      });
      setTimeout(() => setNotification(null), 3500);

      // Send real-time notification to the added athlete
      if (athlete.email) {
        handleNotifyAthlete(athlete.email, "added");
      }
    }
  };

  const [clubToDelete, setClubToDelete] = useState<Club | null>(null);
  const [athleteToDelete, setAthleteToDelete] = useState<Athlete | null>(null);
  const [listToDelete, setListToDelete] = useState<any | null>(null);
  const [selectedAthlete, setSelectedAthlete] = useState<Athlete | null>(null);
  const selectedAthleteSystemProfile = useMemo(() => {
    if (!selectedAthlete) return null;
    return vscSystemAthletes.find(
      a => (a.id && selectedAthlete.id && a.id.trim().toLowerCase() === selectedAthlete.id.trim().toLowerCase()) ||
           (a.name && selectedAthlete.name && a.name.trim().toLowerCase() === selectedAthlete.name.trim().toLowerCase())
    );
  }, [selectedAthlete, vscSystemAthletes]);

  const detailAvatarUrl = useMemo(() => {
    if (!selectedAthlete) return AVATAR_MALE;
    return selectedAthleteSystemProfile?.avatarUrl || selectedAthlete.avatarUrl || AVATAR_MALE;
  }, [selectedAthlete, selectedAthleteSystemProfile]);
  const [isEditing, setIsEditing] = useState(false);
  const [isCreating, setIsCreating] = useState(false);

  // Form State
  const [formId, setFormId] = useState("");
  const [formName, setFormName] = useState("");
  const [formTeam, setFormTeam] = useState("");
  const [formGender, setFormGender] = useState("Nam");
  const [formIdCard, setFormIdCard] = useState("");
  const [formDob, setFormDob] = useState("");
  const [formHometown, setFormHometown] = useState("");
  const [formProvince, setFormProvince] = useState("");
  const [formCountry, setFormCountry] = useState("Việt Nam");
  const [formCountryCode, setFormCountryCode] = useState("VN");
  const [formAvatarUrl, setFormAvatarUrl] = useState("");
  const [formStatus, setFormStatus] = useState("Thi đấu");
  const [formIsPrimaryTeam, setFormIsPrimaryTeam] = useState(false);
  const [formEmail, setFormEmail] = useState("");
  const [formGearSlingName, setFormGearSlingName] = useState("");
  const [formGearForkWidth, setFormGearForkWidth] = useState("");
  const [formGearBandSpec, setFormGearBandSpec] = useState("");
  const [formGearAmmoSize, setFormGearAmmoSize] = useState("");
  const [formGearStance, setFormGearStance] = useState("");
  const [formCategory, setFormCategory] = useState("Nghiệp dư");
  
  const [validationError, setValidationError] = useState("");
  const [duplicateSysMatch, setDuplicateSysMatch] = useState<Athlete | null>(null);
  const [isConfirmingDelete, setIsConfirmingDelete] = useState(false);
  const [expandedListId, setExpandedListId] = useState<string | null>(null);
  const [customSaveName, setCustomSaveName] = useState("");
  const [listIdToConfirmDelete, setListIdToConfirmDelete] = useState<string | null>(null);
  const [listIdToConfirmApply, setListIdToConfirmApply] = useState<string | null>(null);
  const [applyConfirmStep, setApplyConfirmStep] = useState<0 | 1 | 2>(0);
  const [notification, setNotification] = useState<{ type: "success" | "error"; message: string } | null>(null);
  const [resetConfirmStep, setResetConfirmStep] = useState<0 | 1 | 2>(0);

  // Drag and drop states
  const [draggedId, setDraggedId] = useState<string | null>(null);
  const [dragOverId, setDragOverId] = useState<string | null>(null);

  // New Club state variables
  const [newClubName, setNewClubName] = useState("");
  const [newClubProvince, setNewClubProvince] = useState("");
  const [editingClubId, setEditingClubId] = useState<string | null>(null);
  const [editingClubName, setEditingClubName] = useState("");
  const [editingClubProvince, setEditingClubProvince] = useState("");
  const [editingClubAvatarUrl, setEditingClubAvatarUrl] = useState("");

  // Add system athletes modal states
  const [isAddSystemAthleteModalOpen, setIsAddSystemAthleteModalOpen] = useState(false);
  const [systemAthleteSearchTerm, setSystemAthleteSearchTerm] = useState("");
  const [sysAthCategories, setSysAthCategories] = useState<Record<string, string>>({});
  const [sysAthIsPrimary, setSysAthIsPrimary] = useState<Record<string, boolean>>({});

  const filteredAthletes = currentRoster.filter(a => {
    const q = searchTerm.toLowerCase();
    return (
      a.name.toLowerCase().includes(q) ||
      a.id.toLowerCase().includes(q) ||
      (a.team && a.team.toLowerCase().includes(q)) ||
      (a.province && a.province.toLowerCase().includes(q)) ||
      (a.idCard && a.idCard.includes(q))
    );
  });

  const handleSelectAthlete = (athlete: Athlete) => {
    setSelectedAthlete(athlete);
    setIsEditing(false);
    setIsCreating(false);
    setValidationError("");
    setDuplicateSysMatch(null);
    setIsConfirmingDelete(false);
  };

  const handleStartCreate = () => {
    setIsCreating(true);
    setIsEditing(false);
    setSelectedAthlete(null);
    setValidationError("");
    setDuplicateSysMatch(null);
    setIsConfirmingDelete(false);

    // Generate automatic unique ID string skipping any existing IDs
    let finalIdStr = "";
    const allExistingIds = new Set([
      ...currentRoster.map((a) => a.id.trim().toLowerCase()),
      ...vscSystemAthletes.map((a) => a.id.trim().toLowerCase()),
      ...(currentActiveAthletes || []).map((a) => a.id.trim().toLowerCase()),
    ]);

    if (isVscTab) {
      let nextIdNum = 1;
      while (
        allExistingIds.has(`vsc-${nextIdNum.toString().padStart(4, "0")}`) ||
        allExistingIds.has(nextIdNum.toString().padStart(4, "0"))
      ) {
        nextIdNum++;
      }
      finalIdStr = `VSC-${nextIdNum.toString().padStart(4, "0")}`;
    } else {
      // Create a random unique ID for non-system athletes to avoid duplicate with system athletes
      let generatedId = "";
      do {
        generatedId = `VSC-L${Math.floor(10000 + Math.random() * 90000)}`;
      } while (allExistingIds.has(generatedId.toLowerCase()));
      finalIdStr = generatedId;
    }

    setFormId(finalIdStr);
    setFormName("");
    setFormTeam("");
    setFormGender("Nam");
    setFormIdCard("");
    setFormDob("");
    setFormHometown("");
    setFormProvince("");
    setFormCountry("Việt Nam");
    setFormCountryCode("VN");
    setFormAvatarUrl(PRESET_AVATARS[0]);
    setFormStatus("Thi đấu");
    setFormIsPrimaryTeam(false);
    setFormEmail("");
    setFormGearSlingName("");
    setFormGearForkWidth("");
    setFormGearBandSpec("");
    setFormGearAmmoSize("");
    setFormGearStance("");
    setFormCategory("Nghiệp dư");
  };

  const handleStartEdit = (athlete: Athlete) => {
    setIsEditing(true);
    setIsCreating(false);
    setValidationError("");
    setDuplicateSysMatch(null);

    setFormId(athlete.id);
    setFormName(athlete.name);
    setFormTeam(athlete.team);
    setFormGender(athlete.gender || "Nam");
    setFormIdCard(athlete.idCard || "");
    setFormDob(athlete.dob || "");
    setFormHometown(athlete.hometown || "");
    setFormProvince(athlete.province || "");
    setFormCountry(athlete.country || "Việt Nam");
    setFormCountryCode(athlete.countryCode || "VN");
    setFormAvatarUrl(athlete.avatarUrl || PRESET_AVATARS[0]);
    setFormStatus(athlete.status || "Thi đấu");
    setFormIsPrimaryTeam(!!athlete.isPrimaryTeam);
    setFormEmail(athlete.email || "");
    setFormGearSlingName(athlete.gearSlingName || "");
    setFormGearForkWidth(athlete.gearForkWidth || "");
    setFormGearBandSpec(athlete.gearBandSpec || "");
    setFormGearAmmoSize(athlete.gearAmmoSize || "");
    setFormGearStance(athlete.gearStance || "");
    setFormCategory(athlete.category || "Nghiệp dư");
  };

  const handleCountryChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const code = e.target.value;
    setFormCountryCode(code);
    if (code === "OTHER") {
      setFormCountry("");
    } else {
      const countryObj = PRESET_COUNTRIES.find(c => c.code === code);
      if (countryObj) {
        setFormCountry(countryObj.name);
      }
    }
  };

  const handleLoadCloudProfile = async (emailStr: string) => {
    if (!emailStr || !emailStr.trim()) {
      alert(language === "en" ? "Please enter an Email before searching!" : "Vui lòng điền Email trước khi tra cứu!");
      return;
    }
    try {
      const profile = await getUserProfileByEmail(emailStr);
      if (profile) {
        if (profile.displayName) setFormName(profile.displayName);
        if (profile.cccd) setFormIdCard(profile.cccd);
        if (profile.birthDate) setFormDob(profile.birthDate);
        if (profile.address) setFormHometown(profile.address);
        if (profile.province) setFormProvince(profile.province);
        if (profile.club) setFormTeam(profile.club);
        if (profile.avatarUrl || profile.photoURL) {
          setFormAvatarUrl(profile.avatarUrl || profile.photoURL);
        }
        if (profile.gearSlingName) setFormGearSlingName(profile.gearSlingName);
        if (profile.gearForkWidth) setFormGearForkWidth(profile.gearForkWidth);
        if (profile.gearBandSpec) setFormGearBandSpec(profile.gearBandSpec);
        if (profile.gearAmmoSize) setFormGearAmmoSize(profile.gearAmmoSize);
        if (profile.gearStance) setFormGearStance(profile.gearStance);
        alert(language === "en" ? `Successfully found and auto-loaded profile of athlete "${profile.displayName || emailStr}" from Cloud!` : `Đã tìm thấy & tự động nạp thành công hồ sơ của vận động viên "${profile.displayName || emailStr}" từ đám mây Cloud!`);
      } else {
        alert(language === "en" ? `No profile found associated with email "${emailStr.trim()}" on Cloud.` : `Không tìm thấy hồ sơ cá nhân nào liên kết với email "${emailStr.trim()}" trên Cloud.`);
      }
    } catch (e) {
      console.error(e);
      alert(language === "en" ? "Could not connect to search database. Please check your network connection!" : "Không thể kết nối cơ sở dữ liệu tra cứu. Vui lòng kiểm tra lại mạng!");
    }
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    setValidationError("");
    setDuplicateSysMatch(null);

    if (!formName.trim()) {
      setValidationError("Vui lòng điền họ tên vận động viên.");
      return;
    }

    if (!formId.trim()) {
      setValidationError("Vui lòng nhập Mã số VĐV (ID).");
      return;
    }

    const trimmedId = formId.trim();

    // Check against VSC System Athletes database
    const matchedSys = vscSystemAthletes.find(
      (a) => a.id.trim().toLowerCase() === trimmedId.toLowerCase() && (!selectedAthlete || selectedAthlete.id.trim().toLowerCase() !== a.id.trim().toLowerCase())
    );

    // Check against Current Roster & Active Tournament Athletes
    const matchedRoster = currentRoster.find(
      (a) => a.id.trim().toLowerCase() === trimmedId.toLowerCase() && (!selectedAthlete || selectedAthlete.id.trim().toLowerCase() !== a.id.trim().toLowerCase())
    );

    const matchedActive = (currentActiveAthletes || []).find(
      (a) => a.id.trim().toLowerCase() === trimmedId.toLowerCase() && (!selectedAthlete || selectedAthlete.id.trim().toLowerCase() !== a.id.trim().toLowerCase())
    );

    if (isCreating) {
      if (matchedSys) {
        if (!isVscTab) {
          setDuplicateSysMatch(matchedSys);
          setValidationError(
            `⚠️ TRÙNG MÃ VĐV HỆ THỐNG: Mã số VĐV (ID) "${trimmedId}" đã thuộc về VĐV "${matchedSys.name}" (${matchedSys.team || "Chưa có CLB"}) trên Hệ thống VSC. Bạn không cần tạo mới VĐV này! Vui lòng chọn "Thêm ngay VĐV này vào giải" bên dưới, hoặc đổi Mã số VĐV (ID) khác để tiếp tục đăng ký.`
          );
          return;
        } else {
          setValidationError(
            `⚠️ TRÙNG MÃ VĐV HỆ THỐNG: Mã số VĐV (ID) "${trimmedId}" đã được đăng ký cho VĐV "${matchedSys.name}" (${matchedSys.team || "Tự do"}) trên Hệ thống VSC. Vui lòng thay đổi sang Mã số VĐV (ID) khác để tạo VĐV mới.`
          );
          return;
        }
      }

      if (matchedRoster || matchedActive) {
        const existingName = (matchedRoster || matchedActive)?.name;
        const existingTeam = (matchedRoster || matchedActive)?.team || "Tự do";
        setValidationError(
          `⚠️ TRÙNG MÃ VĐV GIẢI ĐẤU: Mã số VĐV (ID) "${trimmedId}" đã tồn tại trong danh sách giải đấu này (VĐV: "${existingName}" - ${existingTeam}). Vui lòng kiểm tra lại hoặc đổi Mã số VĐV khác.`
        );
        return;
      }
    } else if (isEditing && selectedAthlete && selectedAthlete.id.trim().toLowerCase() !== trimmedId.toLowerCase()) {
      if (matchedSys || matchedRoster || matchedActive) {
        const existingName = (matchedSys || matchedRoster || matchedActive)?.name;
        setValidationError(
          `⚠️ TRÙNG MÃ VĐV: Mã số VĐV (ID) "${trimmedId}" đã được đăng ký cho VĐV "${existingName}". Vui lòng chọn Mã số VĐV khác.`
        );
        return;
      }
    }

    if (isCreating) {
      // Build fresh scores matching configured distances
      const freshScores: Record<string, (boolean | null)[]> = {};
      distances.forEach((dist) => {
        const dShots = (dist.shotCount !== undefined && dist.shotCount !== null && dist.shotCount !== "")
          ? Number(dist.shotCount)
          : ((dist.teamShotCount !== undefined && dist.teamShotCount !== null && dist.teamShotCount !== "") ? Number(dist.teamShotCount) : shotsCount);
        freshScores[dist.id] = Array(dShots).fill(null);
      });

      const isOwnProfile = currentUser?.email && formEmail && formEmail.trim().toLowerCase() === currentUser.email.trim().toLowerCase();
      const userGoogleAvatar = isOwnProfile ? (currentUser?.photoURL || (currentUser as any)?.avatarUrl || "") : "";
      let finalAvatar = formAvatarUrl;
      if ((!finalAvatar || PRESET_AVATARS.includes(finalAvatar) || finalAvatar === AVATAR_MALE || finalAvatar === AVATAR_FEMALE) && userGoogleAvatar) {
        finalAvatar = userGoogleAvatar;
      }

      const newAthlete: Athlete = {
        id: formId.trim(),
        name: formName.trim(),
        team: formTeam.trim(),
        gender: formGender,
        scores: freshScores,
        avatarUrl: finalAvatar,
        idCard: formIdCard.trim(),
        dob: formDob,
        hometown: formHometown.trim(),
        province: formProvince.trim(),
        country: formCountry,
        countryCode: formCountryCode,
        status: formStatus,
        isPrimaryTeam: formIsPrimaryTeam,
        email: formEmail.trim(),
        gearSlingName: formGearSlingName.trim(),
        gearForkWidth: formGearForkWidth.trim(),
        gearBandSpec: formGearBandSpec.trim(),
        gearAmmoSize: formGearAmmoSize.trim(),
        gearStance: formGearStance.trim(),
        category: formCategory,
      };

      if (isVscTab) {
        updateVscSystemAthletesAndKeepSync([...vscSystemAthletes, newAthlete]);
      } else {
        setAthletes(prev => [...prev, newAthlete]);
        if (newAthlete.email) {
          handleNotifyAthlete(newAthlete.email, "added");
        }
      }
      setSelectedAthlete(null);
      setIsCreating(false);
    } else if (isEditing && selectedAthlete) {
      if (isVscTab) {
        const updated = vscSystemAthletes.map(a => {
          if (a.id === selectedAthlete.id) {
            return {
              ...a,
              id: formId.trim(),
              name: formName.trim(),
              team: formTeam.trim(),
              gender: formGender,
              idCard: formIdCard.trim(),
              dob: formDob,
              hometown: formHometown.trim(),
              province: formProvince.trim(),
              country: formCountry,
              countryCode: formCountryCode,
              avatarUrl: formAvatarUrl,
              status: formStatus,
              isPrimaryTeam: formIsPrimaryTeam,
              email: formEmail.trim(),
              gearSlingName: formGearSlingName.trim(),
              gearForkWidth: formGearForkWidth.trim(),
              gearBandSpec: formGearBandSpec.trim(),
              gearAmmoSize: formGearAmmoSize.trim(),
              gearStance: formGearStance.trim(),
              category: formCategory,
            };
          }
          return a;
        });
        updateVscSystemAthletesAndKeepSync(updated);
      } else {
        setAthletes(prev => prev.map(a => {
          if (a.id === selectedAthlete.id) {
            return {
              ...a,
              id: formId.trim(),
              name: formName.trim(),
              team: formTeam.trim(),
              gender: formGender,
              idCard: formIdCard.trim(),
              dob: formDob,
              hometown: formHometown.trim(),
              province: formProvince.trim(),
              country: formCountry,
              countryCode: formCountryCode,
              avatarUrl: formAvatarUrl,
              status: formStatus,
              isPrimaryTeam: formIsPrimaryTeam,
              email: formEmail.trim(),
              gearSlingName: formGearSlingName.trim(),
              gearForkWidth: formGearForkWidth.trim(),
              gearBandSpec: formGearBandSpec.trim(),
              gearAmmoSize: formGearAmmoSize.trim(),
              gearStance: formGearStance.trim(),
              category: formCategory,
            };
          }
          return a;
        }));
      }

      setSelectedAthlete(null);
      setIsEditing(false);
    }

    // Auto-add new Club if name is manually entered (e.g. from Cloud Profile lookup) and doesn't exist yet
    const teamName = formTeam.trim();
    if (teamName) {
      const exists = clubs.some(c => c.name.toLowerCase() === teamName.toLowerCase());
      if (!exists) {
        const newClub: Club = {
          id: `club-${Date.now()}`,
          name: teamName,
          province: formProvince.trim() || "",
          avatarUrl: VSC_DEFAULT_LOGO,
          creatorId: currentUser?.uid || "",
          creatorEmail: currentUser?.email || ""
        };
        saveVscSystemClub(newClub).catch(err => console.error("Failed to save manually typed club globally:", err));
        setClubs(prev => [...prev, newClub]);
      }
    }
  };

  const handleDelete = (athlete: Athlete) => {
    setAthleteToDelete(athlete);
  };

  const handleAddClub = (e: React.FormEvent) => {
    e.preventDefault();
    const name = newClubName.trim();
    if (!name) {
      alert(language === "en" ? "Please enter a Club Name!" : "Vui lòng nhập tên danh nghĩa CLB!");
      return;
    }
    const dupe = clubs.some(c => c.name.toLowerCase() === name.toLowerCase());
    if (dupe) {
      alert(language === "en" ? "This Club name already exists!" : "Tên Câu lạc bộ này đã tồn tại!");
      return;
    }
    const newClub: Club = {
      id: `club-${Date.now()}`,
      name: name,
      province: newClubProvince.trim(),
      avatarUrl: VSC_DEFAULT_LOGO,
      creatorId: currentUser?.uid || "",
      creatorEmail: currentUser?.email || ""
    };
    saveVscSystemClub(newClub).catch(err => console.error("Failed to save global club:", err));
    setClubs(prev => [...prev, newClub]);
    setNewClubName("");
    setNewClubProvince("");
    setNotification({ type: "success", message: language === "en" ? `Successfully added Club "${name}"!` : `Đã thêm thành công CLB "${name}"!` });
    setTimeout(() => setNotification(null), 3000);
  };

  const handleStartEditClub = (club: Club) => {
    if (!canModifyClub(club)) {
      alert(language === "en" ? "You do not have permission to edit this club! Only the creator or Admin can." : "Bạn không có quyền chỉnh sửa câu lạc bộ này! Chỉ người tạo CLB hoặc Admin mới có quyền.");
      return;
    }
    setEditingClubId(club.id);
    setEditingClubName(club.name);
    setEditingClubProvince(club.province || "");
    setEditingClubAvatarUrl(club.avatarUrl || "");
  };

  const handleSaveEditClub = (clubId: string) => {
    const targetClub = clubs.find(c => c.id === clubId);
    if (targetClub && !canModifyClub(targetClub)) {
      alert(language === "en" ? "You do not have permission to edit this club! Only the creator or Admin can." : "Bạn không có quyền chỉnh sửa câu lạc bộ này! Chỉ người tạo CLB hoặc Admin mới có quyền.");
      return;
    }
    const name = editingClubName.trim();
    if (!name) {
      alert(language === "en" ? "Club name cannot be empty!" : "Tên CLB không được để trống!");
      return;
    }
    const updatedClub: Club = {
      ...targetClub!,
      name: name,
      province: editingClubProvince.trim(),
      avatarUrl: editingClubAvatarUrl || VSC_DEFAULT_LOGO,
    };
    saveVscSystemClub(updatedClub).catch(err => console.error("Failed to update global club:", err));
    setClubs(prev => prev.map(c => c.id === clubId ? updatedClub : c));
    setEditingClubId(null);
    setNotification({ type: "success", message: language === "en" ? "Club updated successfully!" : "Đã cập nhật thông tin CLB thành công!" });
    setTimeout(() => setNotification(null), 3000);
  };

  const handleDeleteClub = (club: Club) => {
    if (!canModifyClub(club)) {
      alert(language === "en" ? "You do not have permission to delete this club! Only the creator or Admin can." : "Bạn không có quyền xóa câu lạc bộ này! Chỉ người tạo CLB hoặc Admin mới có quyền.");
      return;
    }
    setClubToDelete(club);
  };

  // Generate fallback avatar containing initials
  const renderInitialsAvatar = (name: string) => {
    const parts = name.trim().split(" ");
    const initials = parts.length > 1 
      ? (parts[0][0] + parts[parts.length - 1][0]).toUpperCase()
      : parts[0] ? parts[0].substring(0, 2).toUpperCase() : "VDV";

    return (
      <div className="w-16 h-16 rounded-full bg-gradient-to-br from-indigo-500 to-blue-600 text-white flex items-center justify-center font-bold text-lg border-2 border-white shadow-sm">
        {initials}
      </div>
    );
  };

  const getCountryEmoji = (code?: string) => {
    if (!code) return "🇻🇳";
    const match = PRESET_COUNTRIES.find(c => c.code === code);
    return match ? match.emoji : "🇻🇳";
  };

  // Excel and JSON Import/Export Logic
  const getValueByKeys = (row: any, keys: string[]): string => {
    for (const k of keys) {
      if (row[k] !== undefined) return String(row[k]);
      for (const rowKey of Object.keys(row)) {
        if (rowKey.toLowerCase().trim() === k.toLowerCase().trim()) {
          return String(row[rowKey]);
        }
      }
    }
    return "";
  };

  const exportToExcel = async () => {
    const XLSX = await import("xlsx");
    try {
      const data = currentRoster.map(ath => ({
        "ID": ath.id,
        "Họ Tên": ath.name,
        "Câu Lạc Bộ": ath.team || "",
        "Giới Tính": ath.gender || "Nam",
        "Số CCCD / Thẻ": ath.idCard || "",
        "Ngày Sinh": ath.dob || "",
        "Quê Quán": ath.hometown || "",
        "Tỉnh Thành": ath.province || "",
        "Quốc Gia": ath.country || "Việt Nam",
        "Mã Quốc Gia": ath.countryCode || "VN",
        "Đường Dẫn Avatar": ath.avatarUrl || ""
      }));
      
      const worksheet = XLSX.utils.json_to_sheet(data);
      const workbook = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(workbook, worksheet, "Danh Sách VĐV");
      XLSX.writeFile(workbook, isVscTab ? "Danh_Sach_Van_Dong_Vien_He_Thong_VSC.xlsx" : "Danh_Sach_Van_Dong_Vien_Giai.xlsx");
    } catch (err) {
      console.error(err);
      alert(language === "en" ? "An error occurred while exporting Excel file!" : "Có lỗi xảy ra khi xuất file Excel!");
    }
  };

  const handleExcelImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const fileReader = new FileReader();
    fileReader.onload = async (evt) => {
      const XLSX = await import("xlsx");
      try {
        const data = new Uint8Array(evt.target?.result as ArrayBuffer);
        const workbook = XLSX.read(data, { type: "array" });
        const sheetName = workbook.SheetNames[0];
        const worksheet = workbook.Sheets[sheetName];
        const jsonData = XLSX.utils.sheet_to_json(worksheet) as any[];

        const idKeys = ["ID", "Mã VĐV", "Mã", "id", "Ma", "Mã số"];
        const nameKeys = ["Họ Tên", "Họ và Tên", "Tên", "name", "Ho Ten", "Tên VĐV", "Họ tên VĐV"];
        const teamKeys = ["Câu Lạc Bộ", "Đội", "CLB", "Don Vi", "Đơn Vị", "team", "Đoàn"];
        const genderKeys = ["Giới Tính", "Gioi Tinh", "gender", "Nam/Nữ", "Nam / Nữ"];
        const idCardKeys = ["Số CCCD / Thẻ", "Số CCCD", "CCCD", "CMND", "Số Thẻ", "idCard", "Căn cước"];
        const dobKeys = ["Ngày Sinh", "Ngay Sinh", "dob", "birth", "Năm sinh"];
        const hometownKeys = ["Quê Quán", "Que Quan", "hometown", "Nguyên quán"];
        const provinceKeys = ["Tỉnh Thành", "Tỉnh", "Tinh Thanh", "province", "Đơn vị chủ quản"];
        const countryKeys = ["Quốc Gia", "Quoc Gia", "country"];
        const countryCodeKeys = ["Mã Quốc Gia", "countryCode", "mã nước"];
        const avatarKeys = ["Đường Dẫn Avatar", "Avatar", "avatarUrl", "Ảnh", "Đường dẫn ảnh", "Link ảnh"];

        const importedAthletes: Athlete[] = jsonData.map((row: any) => {
          const freshScores: Record<string, (boolean | null)[]> = {};
          distances.forEach((dist) => {
            const dShots = (dist.shotCount !== undefined && dist.shotCount !== null && dist.shotCount !== "")
              ? Number(dist.shotCount)
              : ((dist.teamShotCount !== undefined && dist.teamShotCount !== null && dist.teamShotCount !== "") ? Number(dist.teamShotCount) : shotsCount);
            freshScores[dist.id] = Array(dShots).fill(null);
          });

          return {
            id: getValueByKeys(row, idKeys).trim(),
            name: getValueByKeys(row, nameKeys).trim(),
            team: getValueByKeys(row, teamKeys).trim(),
            gender: getValueByKeys(row, genderKeys).trim() || "Nam",
            idCard: getValueByKeys(row, idCardKeys).trim(),
            dob: getValueByKeys(row, dobKeys).trim(),
            hometown: getValueByKeys(row, hometownKeys).trim(),
            province: getValueByKeys(row, provinceKeys).trim(),
            country: getValueByKeys(row, countryKeys).trim() || "Việt Nam",
            countryCode: getValueByKeys(row, countryCodeKeys).trim() || "VN",
            avatarUrl: getValueByKeys(row, avatarKeys).trim(),
            scores: freshScores
          };
        }).filter(ath => ath.id && ath.name);

        if (importedAthletes.length === 0) {
          alert(language === "en" ? "No valid athlete data found in the Excel file! Required at least ID and Full Name columns." : "Không tìm thấy dữ liệu vận động viên hợp lệ trong file Excel! Yêu cầu ít nhất cột ID và Họ Tên.");
          return;
        }

        if (window.confirm(language === "en" ? `Found ${importedAthletes.length} athletes in the Excel file. Do you want to merge/overwrite them into the current roster? (Existing IDs will be updated)` : `Tìm thấy ${importedAthletes.length} VĐV trong file Excel. Bạn có muốn ghi đè / nhập thêm vào danh sách hiện tại không? (Các VĐV trùng mã số ID sẽ được cập nhật thông tin)`)) {
          // Auto-add any imported clubs that don't exist yet
          const importedClubNames = Array.from(new Set(importedAthletes.map(a => a.team?.trim()).filter(Boolean)));
          if (importedClubNames.length > 0) {
            setClubs(prevClubs => {
              const updatedClubs = [...prevClubs];
              importedClubNames.forEach((cName, idx) => {
                const exists = updatedClubs.some(c => c.name.toLowerCase() === cName.toLowerCase());
                if (!exists) {
                  const newClub: Club = {
                    id: `club-${Date.now()}-${idx}-${Math.random().toString(36).substring(2, 7)}`,
                    name: cName,
                    province: "",
                    avatarUrl: VSC_DEFAULT_LOGO,
                    creatorId: currentUser?.uid || "",
                    creatorEmail: currentUser?.email || ""
                  };
                  saveVscSystemClub(newClub).catch(err => console.error("Failed to save imported club globally:", err));
                  updatedClubs.push(newClub);
                }
              });
              return updatedClubs;
            });
          }

          if (isVscTab) {
            const merged = [...vscSystemAthletes];
            importedAthletes.forEach(imp => {
              const idx = merged.findIndex(v => v.id === imp.id);
              if (idx >= 0) {
                merged[idx] = { 
                  ...merged[idx], 
                  ...imp 
                };
              } else {
                merged.push(imp);
              }
            });
            updateVscSystemAthletesAndKeepSync(merged);
          } else {
            setAthletes(prev => {
              const merged = [...prev];
              importedAthletes.forEach(imp => {
                const idx = merged.findIndex(v => v.id === imp.id);
                if (idx >= 0) {
                  merged[idx] = { 
                    ...merged[idx], 
                    ...imp, 
                    scores: merged[idx].scores || imp.scores 
                  };
                } else {
                  merged.push(imp);
                }
              });
              return merged;
            });
          }
          alert(language === "en" ? `Successfully imported ${importedAthletes.length} athletes!` : `Đã nhập thành công ${importedAthletes.length} vận động viên!`);
        }
      } catch (err) {
        console.error(err);
        alert(language === "en" ? "An error occurred while reading the Excel file. Please check the file structure!" : "Có lỗi xảy ra khi đọc file Excel. Vui lòng kiểm tra lại cấu trúc file!");
      }
    };
    fileReader.readAsArrayBuffer(file);
    e.target.value = "";
  };

  const exportToJson = () => {
    try {
      // Strip score fields for clean bio/personal data export
      const cleaned = currentRoster.map(({ scores, ...rest }) => rest);
      const blob = new Blob([JSON.stringify(cleaned, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = isVscTab ? "Danh_Sach_Van_Dong_Vien_He_Thong_VSC.json" : "Danh_Sach_Van_Dong_Vien_Giai.json";
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } catch (err) {
      console.error(err);
      alert(language === "en" ? "An error occurred while exporting JSON file!" : "Có lỗi xảy ra khi xuất file JSON!");
    }
  };

  const handleJsonImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const fileReader = new FileReader();
    fileReader.onload = (evt) => {
      try {
        const parsed = JSON.parse(evt.target?.result as string);
        if (!Array.isArray(parsed)) {
          alert(language === "en" ? "Invalid JSON file! Data must be an array of athletes." : "File JSON không hợp lệ! Dữ liệu phải là một mảng danh sách vận động viên.");
          return;
        }

        const validated: Athlete[] = parsed.filter(ath => ath && typeof ath === 'object' && ath.id && ath.name);

        if (validated.length === 0) {
          alert(language === "en" ? "No valid athlete data found in JSON! Make sure each object has 'id' and 'name' properties." : "Không tìm thấy dữ liệu vận động viên hợp lệ trong file JSON! Vui lòng đảm bảo các đối tượng có thuộc tính 'id' và 'name'.");
          return;
        }

        if (window.confirm(language === "en" ? `Found ${validated.length} athletes in JSON file (including details and avatar paths). Do you want to merge/overwrite them into the current list?` : `Tìm thấy ${validated.length} VĐV trong file JSON (bao gồm đầy đủ thông tin và đường dẫn ảnh). Bạn có muốn gộp/ghi đè vào danh sách hiện tại không?`)) {
          if (isVscTab) {
            const merged = [...vscSystemAthletes];
            validated.forEach(imp => {
              const idx = merged.findIndex(v => v.id === imp.id);
              if (idx >= 0) {
                merged[idx] = imp;
              } else {
                merged.push(imp);
              }
            });
            updateVscSystemAthletesAndKeepSync(merged);
          } else {
            setAthletes(prev => {
              const merged = [...prev];
              validated.forEach(imp => {
                if (!imp.scores) {
                  const freshScores: Record<string, (boolean | null)[]> = {};
                  distances.forEach((dist) => {
                    const dShots = (dist.shotCount !== undefined && dist.shotCount !== null && dist.shotCount !== "")
                      ? Number(dist.shotCount)
                      : ((dist.teamShotCount !== undefined && dist.teamShotCount !== null && dist.teamShotCount !== "") ? Number(dist.teamShotCount) : shotsCount);
                    freshScores[dist.id] = Array(dShots).fill(null);
                  });
                  imp.scores = freshScores;
                }
                const idx = merged.findIndex(v => v.id === imp.id);
                if (idx >= 0) {
                  merged[idx] = imp;
                } else {
                  merged.push(imp);
                }
              });
              return merged;
            });
          }
          alert(language === "en" ? `Successfully imported ${validated.length} athletes from JSON file!` : `Đã nhập thành công ${validated.length} vận động viên từ file JSON!`);
        }
      } catch (err) {
        console.error(err);
        alert(language === "en" ? "An error occurred while reading the JSON file. Make sure it is in valid JSON format!" : "Có lỗi xảy ra khi đọc file JSON. Hãy đảm bảo file đúng định dạng JSON!");
      }
    };
    fileReader.readAsText(file);
    e.target.value = "";
  };

  return (
    <div className="flex flex-col lg:flex-row gap-6 w-full" id="athlete-management-container">
      
      {/* COLUMN 1: Profiles List */}
      <AmAthleteListPanel athletes={athletes} canModifyClub={canModifyClub} clubs={clubs} currentRoster={currentRoster} editingClubAvatarUrl={editingClubAvatarUrl} editingClubId={editingClubId} editingClubName={editingClubName} editingClubProvince={editingClubProvince} filteredAthletes={filteredAthletes} getCountryEmoji={getCountryEmoji} handleAddClub={handleAddClub} handleAddVscToTournament={handleAddVscToTournament} handleDelete={handleDelete} handleDeleteClub={handleDeleteClub} handleSaveEditClub={handleSaveEditClub} handleStartCreate={handleStartCreate} handleStartEdit={handleStartEdit} handleStartEditClub={handleStartEditClub} hideVscSystemTab={hideVscSystemTab} isVscTab={isVscTab} language={language} leftTab={leftTab} moveAthleteDown={moveAthleteDown} moveAthleteUp={moveAthleteUp} newClubName={newClubName} newClubProvince={newClubProvince} resetConfirmStep={resetConfirmStep} searchTerm={searchTerm} selectedAthlete={selectedAthlete} setAthletes={setAthletes} setEditingClubAvatarUrl={setEditingClubAvatarUrl} setEditingClubId={setEditingClubId} setEditingClubName={setEditingClubName} setEditingClubProvince={setEditingClubProvince} setIsAddSystemAthleteModalOpen={setIsAddSystemAthleteModalOpen} setLeftTab={setLeftTab} setNewClubName={setNewClubName} setNewClubProvince={setNewClubProvince} setNotification={setNotification} setResetConfirmStep={setResetConfirmStep} setSearchTerm={setSearchTerm} setSelectedAthlete={setSelectedAthlete} updateVscSystemAthletesAndKeepSync={updateVscSystemAthletesAndKeepSync} vscSystemAthletes={vscSystemAthletes} />

      {/* COLUMN 2 & 3: Persistent Athlete Roster Panel & Quick Guidelines */}
      <AmRosterPanel applyConfirmStep={applyConfirmStep} athletes={athletes} customSaveName={customSaveName} distances={distances} expandedListId={expandedListId} listIdToConfirmApply={listIdToConfirmApply} listIdToConfirmDelete={listIdToConfirmDelete} matchName={matchName} setApplyConfirmStep={setApplyConfirmStep} setAthletes={setAthletes} setCustomSaveName={setCustomSaveName} setExpandedListId={setExpandedListId} setListIdToConfirmApply={setListIdToConfirmApply} setListIdToConfirmDelete={setListIdToConfirmDelete} setListToDelete={setListToDelete} setNotification={setNotification} setStoredAthleteLists={setStoredAthleteLists} shotsCount={shotsCount} storedAthleteLists={storedAthleteLists} />
      
      {/* Club Deletion Confirmation Modal */}
      {clubToDelete && typeof document !== "undefined" && createPortal(
        <div 
          className="fixed inset-0 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-fadeIn"
          onClick={() => setClubToDelete(null)}
        >
          <div 
            className="bg-white dark:bg-slate-900 rounded-2xl shadow-xl max-w-md w-full border border-slate-200 dark:border-slate-800 animate-scaleUp p-6 flex flex-col gap-4 text-slate-800 dark:text-slate-200"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-3 text-rose-600">
              <div className="p-2 bg-rose-50 dark:bg-rose-950/30 rounded-full">
                <Trash2 className="w-6 h-6" />
              </div>
              <h3 className="text-sm sm:text-base font-extrabold text-slate-900 dark:text-slate-101 uppercase tracking-wide">Xác nhận xóa Câu lạc bộ?</h3>
            </div>
            
            <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed font-sans">
              Bạn có chắc chắn muốn xóa câu lạc bộ <strong>{clubToDelete.name}</strong> không? Các vận động viên thuộc câu lạc bộ này sẽ tạm thời không bị ảnh hưởng nhưng tên của đội vẫn sẽ giữ nguyên.
            </p>

            <div className="flex gap-2.5 justify-end font-sans mt-2">
              <button
                type="button"
                onClick={() => setClubToDelete(null)}
                className="px-3 py-1.5 border border-slate-205 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 rounded-lg text-xs font-bold transition-all cursor-pointer"
              >
                Hủy bỏ
              </button>
              <button
                type="button"
                onClick={() => {
                  deleteVscSystemClub(clubToDelete.id).catch(err => console.error("Failed to delete global club:", err));
                  setClubs((prev) => prev.filter((c) => c.id !== clubToDelete.id));
                  setClubToDelete(null);
                  setNotification({ type: "success", message: `Đã xóa câu lạc bộ thành công!` });
                  setTimeout(() => setNotification(null), 3000);
                }}
                className="px-4 py-1.5 bg-rose-600 hover:bg-rose-700 text-white rounded-lg text-xs font-bold transition-all cursor-pointer shadow-xs active:scale-95"
              >
                Đồng ý xóa
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}

      {/* Athlete Deletion Confirmation Modal */}
      <AmDeleteAthleteConfirm activeHistoryId={activeHistoryId} athleteToDelete={athleteToDelete} currentTournamentDoc={currentTournamentDoc} handleNotifyAthlete={handleNotifyAthlete} selectedAthlete={selectedAthlete} setActiveIndividualAthletes={setActiveIndividualAthletes} setAthleteToDelete={setAthleteToDelete} setAthletes={setAthletes} setCurrentActiveAthletes={setCurrentActiveAthletes} setInputAthletes={setInputAthletes} setIsCreating={setIsCreating} setIsEditing={setIsEditing} setNotification={setNotification} setSelectedAthlete={setSelectedAthlete} setTeamAthletes={setTeamAthletes} setTeamInputAthletes={setTeamInputAthletes} updateOnlineTournament={updateOnlineTournament} />

      {/* Roster List Deletion Confirmation Modal */}
      {listToDelete && typeof document !== "undefined" && createPortal(
        <div 
          className="fixed inset-0 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-fadeIn"
          onClick={() => setListToDelete(null)}
        >
          <div 
            className="bg-white dark:bg-slate-900 rounded-2xl shadow-xl max-w-md w-full border border-slate-200 dark:border-slate-800 animate-scaleUp p-6 flex flex-col gap-4 text-slate-800 dark:text-slate-200"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-3 text-rose-600">
              <div className="p-2 bg-rose-50 dark:bg-rose-950/30 rounded-full">
                <Trash2 className="w-6 h-6" />
              </div>
              <h3 className="text-sm sm:text-base font-extrabold text-slate-900 dark:text-slate-101 uppercase tracking-wide">Xóa danh sách lưu trữ?</h3>
            </div>
            
            <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed font-sans">
              Bạn có chắc chắn muốn xóa danh sách lưu trữ <strong>{listToDelete.name}</strong> không? Các VĐV hiện hữu đang tham gia giải đấu sẽ không bị ảnh hưởng.
            </p>

            <div className="flex gap-2.5 justify-end font-sans mt-2">
              <button
                type="button"
                onClick={() => setListToDelete(null)}
                className="px-3 py-1.5 border border-slate-205 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 rounded-lg text-xs font-bold transition-all cursor-pointer"
              >
                Hủy bỏ
              </button>
              <button
                type="button"
                onClick={() => {
                  setStoredAthleteLists(prev => prev.filter(l => l.id !== listToDelete.id));
                  setListToDelete(null);
                  setNotification({
                    type: "success",
                    message: `Đã xóa danh sách lưu trữ "${listToDelete.name}" thành công!`
                  });
                  setTimeout(() => setNotification(null), 3000);
                }}
                className="px-4 py-1.5 bg-rose-600 hover:bg-rose-700 text-white rounded-lg text-xs font-bold transition-all cursor-pointer shadow-xs active:scale-95"
              >
                Đồng ý xóa
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}

      {/* POPUP MODAL OVERLAY WRAPPER FOR CREATION, EDITING AND VIEWING DETAILED FILES */}
      <AmAthleteFormModal clubs={clubs} currentActiveAthletes={currentActiveAthletes} currentRoster={currentRoster} currentUser={currentUser} detailAvatarUrl={detailAvatarUrl} duplicateSysMatch={duplicateSysMatch} formAvatarUrl={formAvatarUrl} formCategory={formCategory} formCountry={formCountry} formCountryCode={formCountryCode} formDob={formDob} formEmail={formEmail} formGender={formGender} formHometown={formHometown} formId={formId} formIdCard={formIdCard} formIsPrimaryTeam={formIsPrimaryTeam} formName={formName} formProvince={formProvince} formStatus={formStatus} formTeam={formTeam} getCountryEmoji={getCountryEmoji} handleAddVscToTournament={handleAddVscToTournament} handleCountryChange={handleCountryChange} handleLoadCloudProfile={handleLoadCloudProfile} handleNotifyAthlete={handleNotifyAthlete} handleSave={handleSave} handleStartEdit={handleStartEdit} isConfirmingDelete={isConfirmingDelete} isCreating={isCreating} isEditing={isEditing} isVscTab={isVscTab} language={language} selectedAthlete={selectedAthlete} selectedAthleteSystemProfile={selectedAthleteSystemProfile} setAthletes={setAthletes} setCurrentActiveAthletes={setCurrentActiveAthletes} setDuplicateSysMatch={setDuplicateSysMatch} setFormAvatarUrl={setFormAvatarUrl} setFormCategory={setFormCategory} setFormCountry={setFormCountry} setFormDob={setFormDob} setFormEmail={setFormEmail} setFormGender={setFormGender} setFormHometown={setFormHometown} setFormId={setFormId} setFormIdCard={setFormIdCard} setFormIsPrimaryTeam={setFormIsPrimaryTeam} setFormName={setFormName} setFormProvince={setFormProvince} setFormStatus={setFormStatus} setFormTeam={setFormTeam} setIsConfirmingDelete={setIsConfirmingDelete} setIsCreating={setIsCreating} setIsEditing={setIsEditing} setLeftTab={setLeftTab} setSelectedAthlete={setSelectedAthlete} setValidationError={setValidationError} validationError={validationError} vscSystemAthletes={vscSystemAthletes} />

      {/* Hidden legacy visual block */}
      

      {/* Add System Athlete Modal */}
      <AmAddSystemAthleteModal athletes={athletes} currentActiveAthletes={currentActiveAthletes} handleAddVscToTournament={handleAddVscToTournament} isAddSystemAthleteModalOpen={isAddSystemAthleteModalOpen} language={language} setIsAddSystemAthleteModalOpen={setIsAddSystemAthleteModalOpen} setSysAthCategories={setSysAthCategories} setSysAthIsPrimary={setSysAthIsPrimary} setSystemAthleteSearchTerm={setSystemAthleteSearchTerm} sysAthCategories={sysAthCategories} sysAthIsPrimary={sysAthIsPrimary} systemAthleteSearchTerm={systemAthleteSearchTerm} vscSystemAthletes={vscSystemAthletes} />

      {/* Toast Notification for premium interactive feedback */}
      {notification && (
        <div className={`fixed bottom-6 right-6 z-50 p-4 rounded-xl shadow-xl flex items-center gap-3 animate-slideIn border ${
          notification.type === "success" 
            ? "bg-emerald-600 dark:bg-emerald-700 text-white border-emerald-500" 
            : "bg-rose-600 dark:bg-rose-700 text-white border-rose-500"
        } max-w-sm`}>
          <div className="w-2 h-2 rounded-full bg-white animate-ping shrink-0" />
          <span className="text-xs font-bold leading-normal">{notification.message}</span>
          <button onClick={() => setNotification(null)} className="text-white hover:text-gray-200 ml-auto font-black cursor-pointer text-xs">✕</button>
        </div>
      )}

    </div>
  );
};

// Simple visual SVG avatar mockup icon
const UserCirclePlaceholder = () => (
  <div className="w-16 h-16 rounded-full bg-slate-50 border border-slate-200 text-slate-350 flex items-center justify-center">
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-10 h-10 text-gray-300">
      <path strokeLinecap="round" strokeLinejoin="round" d="M17.982 18.725A7.488 7.488 0 0 0 12 15.75a7.488 7.488 0 0 0-5.982 2.975m11.963 0a9 9 0 1 0-11.963 0m11.963 0A8.966 8.966 0 0 1 12 21a8.966 8.966 0 0 1-5.982-2.275M15 9.75a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z" />
    </svg>
  </div>
);
