import { stripPrivateList, extractPrivateEntries, saveTournamentPrivateEntries } from "../lib/athletePrivacy";
import React, { useState, useEffect, useMemo } from "react";
import { createPortal } from "react-dom";
import { 
  Trophy, 
  Users, 
  ChevronRight, 
  ChevronLeft,
  Plus, 
  Trash2, 
  Check, 
  AlertCircle, 
  Sword, 
  Play, 
  Star, 
  ListFilter, 
  Lock, 
  Award,
  ChevronDown,
  UserPlus,
  FileSpreadsheet,
  Upload,
  Search,
  X,
  PlusCircle,
  RefreshCw,
  UserCheck,
  Camera,
  Edit3,
  Calendar,
  User,
  Image as ImageIcon,
  MessageSquare
} from "lucide-react";
import { ChatWidget } from "./ChatWidget";
import { 
  collection, 
  doc, 
  setDoc, 
  getDocs, 
  query, 
  where, 
  onSnapshot, 
  updateDoc, 
  deleteDoc, 
  serverTimestamp 
} from "firebase/firestore";
import { db, auth } from "../firebase";
import { subscribeToVscSystemAthletes, subscribeToVscSystemClubs, getUserProfileByEmail, findLinkedEmailAndAvatarForAthlete } from "../lib/firebaseService";
import { VIETNAM_PROVINCES } from "../utils/provinces";
import { compressImage } from "../utils/imageCompress";

export interface Athlete {
  id: string;
  name: string;
  team: string;
  avatarUrl?: string;
  gender?: "male" | "female";
  isPrimaryTeam?: boolean;
  email?: string;
  idCard?: string;
  dob?: string;
  hometown?: string;
  province?: string;
  category?: string;
  status?: string;
  vscPoints?: number;
  country?: string;
  countryCode?: string;
}

export interface Club {
  id: string;
  name: string;
  avatarUrl?: string;
  province?: string;
  creatorId?: string;
  creatorEmail?: string;
}

export { AVATAR_MALE, AVATAR_FEMALE } from "../utils/avatars";
import { AVATAR_MALE, AVATAR_FEMALE, PRESET_AVATARS } from "../utils/avatars";
import { PRESET_COUNTRIES } from "../utils/countries";
import { VsCreateCupPanel, VsCupList, VsGroupStage, VsKnockout, VsScoreMatchModal, VsAddManualModal, VsAddSystemAthleteModal } from "./VersusTournamentParts";

import { getCountryEmoji } from "../utils/countries";


interface VersusTournamentHubProps {
  activeHistoryId: string | null;
  athletes: Athlete[];
  isExecutor: boolean;
  userRole: string;
  language: string;
  onSelectTournament?: (id: string, tournament?: any) => void;
  initialCreateMode?: boolean;
}

export interface VersusMatch {
  id: string;
  stage: "group" | "knockout";
  groupName?: string; // "Bảng A", "Bảng B", etc.
  koRound?: "round_32" | "round_16" | "quarter" | "semi" | "final"; // knockout round
  matchIndex: number; // index inside that round/group
  nextMatchId?: string; // match ID where winner goes
  nextMatchPlayerSlot?: "playerA" | "playerB"; // which slot winner takes
  playerA: { id: string; name: string; team: string; score: number | null };
  playerB: { id: string; name: string; team: string; score: number | null };
  winnerId?: string;
  isDraw?: boolean;
  status: "pending" | "playing" | "completed";
  completedAt?: any;
}

export interface VersusTournament {
  id: string;
  tournamentId: string; // references parent activeHistoryId
  name: string;
  creatorId?: string;
  creatorEmail?: string;
  numGroups: number; // 2 to 32
  qualifiersPerGroup: number; // 1 to 4
  status: "setup" | "group_stage" | "knockout" | "completed";
  athletes: Athlete[];
  groups: Record<string, string[]>; // e.g. {"Bảng A": ["ath-1", "ath-2"], "Bảng B": [...]}
  createdAt?: any;
  groupStageFormat?: "round_robin" | "score_shootout" | "mini_pk";
  knockoutFormat?: "points" | "shots" | "sudden_death";
  groupShotsCount?: number;
  knockoutShotsCount?: number;
  athleteScores?: Record<string, number>;
  groupFinalOption?: "play_final" | "by_score";
  semiDrawOption?: "fixed" | "redraw";
  semiDrawCompleted?: boolean;
  startDate?: string;
  endDate?: string;
  location?: string;
  rules?: string;
  avatarUrl?: string;
  bannerUrl?: string;
}

// Helper to generate a mini knockout bracket inside a group
export const generateGroupKnockoutMatches = (
  groupName: string, 
  athIds: string[], 
  selectedAthletes: Athlete[], 
  startMatchIdx: number,
  groupFinalOption?: "play_final" | "by_score"
) => {
  const N = athIds.length;
  if (N <= 1) return { matches: [], nextIdx: startMatchIdx };

  // If groupFinalOption is "by_score", we ONLY generate direct matches without a final match of the mini bracket
  if (groupFinalOption === "by_score") {
    const matches: any[] = [];
    let currentIdx = startMatchIdx;
    const numMatches = Math.ceil(N / 2);

    for (let i = 0; i < numMatches; i++) {
      const pAId = athIds[2 * i];
      const pBId = athIds[2 * i + 1];

      const docRef = doc(collection(db, "versus_matches"));
      const match: any = {
        id: docRef.id,
        stage: "group" as const,
        groupName,
        matchIndex: currentIdx++,
        playerA: { id: "", name: "BYE", team: "", score: null },
        playerB: { id: "", name: "BYE", team: "", score: null },
        status: "pending" as const,
        koLevel: 1
      };

      if (pAId) {
        const athA = selectedAthletes.find(a => a.id === pAId)!;
        match.playerA = { id: athA.id, name: athA.name, team: athA.team, score: null };
      }
      if (pBId) {
        const athB = selectedAthletes.find(a => a.id === pBId)!;
        match.playerB = { id: athB.id, name: athB.name, team: athB.team, score: null };
      }

      // Auto BYE
      if (pAId && !pBId) {
        match.winnerId = pAId;
        match.status = "completed" as const;
        match.playerA.score = 1;
        match.playerB.score = 0;
      } else if (!pAId && pBId) {
        match.winnerId = pBId;
        match.status = "completed" as const;
        match.playerA.score = 0;
        match.playerB.score = 1;
      }

      matches.push(match);
    }

    return { matches, nextIdx: currentIdx };
  }

  let size = 2;
  while (size < N) size *= 2; // 2, 4, 8, 16...

  let currentIdx = startMatchIdx;
  let roundsCount = Math.log2(size);
  const roundsMatches: any[][] = [];

  // Final round
  const finalDocRef = doc(collection(db, "versus_matches"));
  const finalMatch = {
    id: finalDocRef.id,
    stage: "group" as const,
    groupName,
    matchIndex: currentIdx++,
    playerA: { id: "", name: "Thắng Bán Kết 1", team: "", score: null },
    playerB: { id: "", name: "Thắng Bán Kết 2", team: "", score: null },
    status: "pending" as const,
    koLevel: roundsCount
  };
  roundsMatches.push([finalMatch]);

  // Sibling rounds (Semi-finals, Quarter-finals, etc.)
  for (let r = 1; r < roundsCount; r++) {
    const parentRound = roundsMatches[r - 1];
    const currentRoundMatches: any[] = [];
    const numMatches = parentRound.length * 2;

    for (let i = 0; i < numMatches; i++) {
      const parentMatch = parentRound[Math.floor(i / 2)];
      const docRef = doc(collection(db, "versus_matches"));
      const rName = r === 1 ? "Bán Kết" : r === 2 ? "Tứ Kết" : "Vòng Loại";
      
      currentRoundMatches.push({
        id: docRef.id,
        stage: "group" as const,
        groupName,
        matchIndex: currentIdx++,
        nextMatchId: parentMatch.id,
        nextMatchPlayerSlot: i % 2 === 0 ? "playerA" : "playerB",
        playerA: { id: "", name: `Winner ${rName} ${2*i+1}`, team: "", score: null },
        playerB: { id: "", name: `Winner ${rName} ${2*i+2}`, team: "", score: null },
        status: "pending" as const,
        koLevel: roundsCount - r
      });
    }
    roundsMatches.push(currentRoundMatches);
  }

  // Seeding: fill first round matches with actual athletes
  const firstRound = roundsMatches[roundsMatches.length - 1];
  for (let i = 0; i < firstRound.length; i++) {
    const pAId = athIds[2 * i];
    const pBId = athIds[2 * i + 1];

    if (pAId) {
      const athA = selectedAthletes.find(a => a.id === pAId)!;
      firstRound[i].playerA = { id: athA.id, name: athA.name, team: athA.team, score: null };
    } else {
      firstRound[i].playerA = { id: "", name: "BYE", team: "", score: null };
    }

    if (pBId) {
      const athB = selectedAthletes.find(a => a.id === pBId)!;
      firstRound[i].playerB = { id: athB.id, name: athB.name, team: athB.team, score: null };
    } else {
      firstRound[i].playerB = { id: "", name: "BYE", team: "", score: null };
    }

    // Auto BYE
    if (pAId && !pBId) {
      firstRound[i].winnerId = pAId;
      firstRound[i].status = "completed" as const;
      firstRound[i].playerA.score = 1;
      firstRound[i].playerB.score = 0;
    } else if (!pAId && pBId) {
      firstRound[i].winnerId = pBId;
      firstRound[i].status = "completed" as const;
      firstRound[i].playerA.score = 0;
      firstRound[i].playerB.score = 1;
    }
  }

  // Sweep forwards to propagate BYE wins
  for (let rIdx = roundsMatches.length - 1; rIdx > 0; rIdx--) {
    const rMatches = roundsMatches[rIdx];
    const parentRound = roundsMatches[rIdx - 1];

    rMatches.forEach((match) => {
      if (match.status === "completed" && match.winnerId && match.nextMatchId && match.nextMatchPlayerSlot) {
        const parentMatch = parentRound.find((pm: any) => pm.id === match.nextMatchId);
        if (parentMatch) {
          const winnerObj = match.winnerId === match.playerA.id ? match.playerA : match.playerB;
          if (match.nextMatchPlayerSlot === "playerA") {
            parentMatch.playerA = { id: winnerObj.id, name: winnerObj.name, team: winnerObj.team, score: null };
          } else {
            parentMatch.playerB = { id: winnerObj.id, name: winnerObj.name, team: winnerObj.team, score: null };
          }
        }
      }
    });
  }

  const allMatches = roundsMatches.flat();
  return { matches: allMatches, nextIdx: currentIdx };
};

const renderAthleteAvatarGlobal = (athId: string, name: string, selectedTournament: VersusTournament | null) => {
  const sysAvatar = (window as any).getVscSystemAthleteAvatar ? (window as any).getVscSystemAthleteAvatar(athId || name) : "";
  const localAth = selectedTournament?.athletes?.find(a => a.id === athId);
  const avatarUrl = sysAvatar || localAth?.avatarUrl || "";

  const initials = name ? name.trim().split(" ").pop()?.substring(0, 2).toUpperCase() : "?";

  if (avatarUrl) {
    return (
      <img
        src={avatarUrl}
        alt={name}
        className="w-7 h-7 rounded-full object-cover shrink-0 border border-slate-200 dark:border-slate-800 cursor-pointer hover:scale-105 transition-transform"
        onClick={() => {
          if ((window as any).triggerViewAthleteProfile) {
            (window as any).triggerViewAthleteProfile(athId || name);
          }
        }}
        referrerPolicy="no-referrer"
      />
    );
  }

  return (
    <div
      className="w-7 h-7 rounded-full bg-rose-100 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400 flex items-center justify-center text-[10px] font-black font-mono shrink-0 border border-rose-200 dark:border-rose-900/30 cursor-pointer hover:scale-105 transition-transform"
      onClick={() => {
        if ((window as any).triggerViewAthleteProfile) {
          (window as any).triggerViewAthleteProfile(athId || name);
        }
      }}
    >
      {initials}
    </div>
  );
};

export const VersusTournamentHub: React.FC<VersusTournamentHubProps> = ({
  activeHistoryId,
  athletes,
  isExecutor,
  userRole,
  language,
  onSelectTournament,
  initialCreateMode,
}) => {
  const isAdmin = userRole === "admin" || isExecutor;
  // Trọng tài của giải được ghi nhận kết quả trận (không được sinh nhánh / xoá giải)
  const canScoreCup = isAdmin || userRole === "referee";

  const renderAthleteAvatar = (athId: string, name: string) => {
    return renderAthleteAvatarGlobal(athId, name, selectedTournament);
  };

  const [tournaments, setTournaments] = useState<VersusTournament[]>([]);
  const [selectedTournament, setSelectedTournament] = useState<VersusTournament | null>(null);
  const [matches, setMatches] = useState<VersusMatch[]>([]);
  const [coordinateMode, setCoordinateMode] = useState<boolean>(false);
  const [isCreatingNewCup, setIsCreatingNewCup] = useState<boolean>(!!initialCreateMode);
  
  const [confirmModal, setConfirmModal] = useState<{
    isOpen: boolean;
    title: string;
    message: string;
    onConfirm: () => void;
    confirmText?: string;
    cancelText?: string;
    isDanger?: boolean;
  } | null>(null);

  const triggerGenerateKnockoutConfirm = () => {
    setConfirmModal({
      isOpen: true,
      title: language === "en" ? "Generate Knockout Bracket?" : "Xác Nhận Sinh Nhánh Knockout 🏆",
      message: language === "en"
        ? "Are you sure you want to generate the knockout bracket now? This will automatically compute group standings and advance qualified players. Make sure all group scores are entered!"
        : "Bạn có chắc chắn muốn khởi tạo nhánh đấu Knockout ngay bây giờ? Hệ thống sẽ tự động tính toán bảng xếp hạng vòng bảng và phân phối các đấu thủ đi tiếp vào sơ đồ loại trực tiếp. Vui lòng đảm bảo toàn bộ điểm số vòng bảng đã được ghi nhận đầy đủ!",
      confirmText: language === "en" ? "Generate Bracket" : "Sinh Nhánh Ngay",
      cancelText: language === "en" ? "Cancel" : "Hủy Bỏ",
      isDanger: false,
      onConfirm: () => {
        handleGenerateKnockout();
        setConfirmModal(null);
      }
    });
  };

  const triggerDeleteTournamentConfirm = (tournId: string) => {
    setConfirmModal({
      isOpen: true,
      title: language === "en" ? "Delete Cup Tournament?" : "Xác Nhận Xóa Giải Đấu Cúp ⚠️",
      message: language === "en"
        ? "Are you sure you want to permanently delete this Cup Tournament, along with all of its groups, standings, and matches? This action cannot be undone!"
        : "Bạn có chắc chắn muốn XÓA VĨNH VIỄN giải đấu Cúp này cùng toàn bộ thông tin bảng đấu, điểm số xếp hạng và lịch sử các trận đấu liên quan không? Hành động này không thể hoàn tác!",
      confirmText: language === "en" ? "Delete permanently" : "Xóa Vĩnh Viễn",
      cancelText: language === "en" ? "Cancel" : "Hủy Bỏ",
      isDanger: true,
      onConfirm: () => {
        handleDeleteTournament(tournId);
        setConfirmModal(null);
      }
    });
  };

  // Sync initialCreateMode prop with local state
  useEffect(() => {
    if (initialCreateMode) {
      setIsCreatingNewCup(true);
    }
  }, [initialCreateMode]);

  // Initialize coordinateMode based on selectedTournament status
  useEffect(() => {
    if (selectedTournament) {
      if (selectedTournament.status === "setup" && isExecutor) {
        setCoordinateMode(true);
      } else {
        setCoordinateMode(false);
      }
    }
  }, [selectedTournament?.id, isExecutor]);
  
  // Loading & Action states
  const [loading, setLoading] = useState<boolean>(true);
  const [actionLoading, setActionLoading] = useState<boolean>(false);
  const [activeSubTab, setActiveSubTab] = useState<"group_stage" | "knockout" | "setup">("group_stage");
  const [selectedGroupFilter, setSelectedGroupFilter] = useState<string>("all");

  // Selection states for creation
  const [newTournName, setNewTournName] = useState<string>("");
  const [newNumGroups, setNewNumGroups] = useState<number>(4);
  const [newQualifiers, setNewQualifiers] = useState<number>(2);
  const [athletesPerGroup, setAthletesPerGroup] = useState<number>(4);
  const [groupStageFormat, setGroupStageFormat] = useState<"round_robin" | "score_shootout" | "mini_pk">("round_robin");
  const [newStartDate, setNewStartDate] = useState<string>(new Date().toISOString().split('T')[0]);
  const [newEndDate, setNewEndDate] = useState<string>(new Date().toISOString().split('T')[0]);
  const [newLocation, setNewLocation] = useState<string>("");
  const [newRules, setNewRules] = useState<string>("");
  const [newAvatarUrl, setNewAvatarUrl] = useState<string>("");
  const [newBannerUrl, setNewBannerUrl] = useState<string>("");
  const [isCompressingLogo, setIsCompressingLogo] = useState<boolean>(false);
  const [isCompressingBanner, setIsCompressingBanner] = useState<boolean>(false);
  const [groupFinalOption, setGroupFinalOption] = useState<"play_final" | "by_score">("play_final");
  const [semiDrawOption, setSemiDrawOption] = useState<"fixed" | "redraw">("fixed");
  const [knockoutFormat, setKnockoutFormat] = useState<"points" | "shots" | "sudden_death">("shots");
  const [groupShotsCount, setGroupShotsCount] = useState<number>(10);
  const [knockoutShotsCount, setKnockoutShotsCount] = useState<number>(15);
  
  // Roster management for Cup creation
  const [cupAthletes, setCupAthletes] = useState<Athlete[]>([]);
  const [athleteSearchQuery, setAthleteSearchQuery] = useState<string>("");

  // System Athletes state and subscription
  const [vscSystemAthletes, setVscSystemAthletes] = useState<Athlete[]>([]);
  const [clubs, setClubs] = useState<Club[]>([]);
  
  // Modal states for "Thêm Mới VĐV Cúp" (Manual Profile Modal)
  const [isAddManualModalOpen, setIsAddManualModalOpen] = useState(false);
  const [manualFormId, setManualFormId] = useState("");
  const [manualFormName, setManualFormName] = useState("");
  const [manualFormTeam, setManualFormTeam] = useState("");
  const [manualFormGender, setManualFormGender] = useState("Nam");
  const [manualFormEmail, setManualFormEmail] = useState("");
  const [manualFormIdCard, setManualFormIdCard] = useState("");
  const [manualFormDob, setManualFormDob] = useState("");
  const [manualFormHometown, setManualFormHometown] = useState("");
  const [manualFormProvince, setManualFormProvince] = useState("");
  const [manualFormCountry, setManualFormCountry] = useState("Việt Nam");
  const [manualFormCountryCode, setManualFormCountryCode] = useState("VN");
  const [manualFormCategory, setManualFormCategory] = useState("Nghiệp dư");
  const [manualFormStatus, setManualFormStatus] = useState("Thi đấu");
  const [manualFormIsPrimary, setManualFormIsPrimary] = useState(false);
  const [manualFormAvatarUrl, setManualFormAvatarUrl] = useState("");
  const [manualFormValidationErr, setManualFormValidationErr] = useState("");
  const [manualFormDuplicateSysMatch, setManualFormDuplicateSysMatch] = useState<Athlete | null>(null);

  // Modal states for "Thêm VĐV Hệ Thống Vào Cúp" (System Athlete Modal)
  const [isAddSystemAthleteModalOpen, setIsAddSystemAthleteModalOpen] = useState(false);
  const [systemAthleteSearchTerm, setSystemAthleteSearchTerm] = useState("");
  const [sysAthCategories, setSysAthCategories] = useState<Record<string, string>>({});
  const [sysAthIsPrimary, setSysAthIsPrimary] = useState<Record<string, boolean>>({});

  useEffect(() => {
    let unsubscribeAthletes: (() => void) | undefined;
    let unsubscribeClubs: (() => void) | undefined;
    try {
      unsubscribeAthletes = subscribeToVscSystemAthletes((remoteAthletes) => {
        if (remoteAthletes) {
          setVscSystemAthletes(remoteAthletes);
        }
      });
    } catch (err) {
      console.warn("Could not subscribe VSC system athletes inside Versus Hub:", err);
    }
    try {
      unsubscribeClubs = subscribeToVscSystemClubs((remoteClubs) => {
        if (remoteClubs) {
          setClubs(remoteClubs);
        }
      });
    } catch (err) {
      console.warn("Could not subscribe VSC system clubs inside Versus Hub:", err);
    }
    return () => {
      if (unsubscribeAthletes) unsubscribeAthletes();
      if (unsubscribeClubs) unsubscribeClubs();
    };
  }, []);

  // Scoring Modal state
  const [scoringMatch, setScoringMatch] = useState<VersusMatch | null>(null);
  const [scoreA, setScoreA] = useState<string>("");
  const [scoreB, setScoreB] = useState<string>("");
  const [suddenDeathWinner, setSuddenDeathWinner] = useState<string>("");

  // Real-time listener for versus tournaments
  useEffect(() => {
    const effectiveHistoryId = activeHistoryId || "global_versus";
    if (!selectedTournament || selectedTournament.id !== effectiveHistoryId) {
      setLoading(true);
    }

    const qByParent = query(
      collection(db, "versus_tournaments"),
      where("tournamentId", "==", effectiveHistoryId)
    );

    let unsubParent = () => {};
    let unsubSelf = () => {};
    let listParent: VersusTournament[] = [];
    let listSelf: VersusTournament[] = [];

    const handleUpdate = () => {
      const mergedMap = new Map<string, VersusTournament>();
      listParent.forEach(t => mergedMap.set(t.id, t));
      listSelf.forEach(t => mergedMap.set(t.id, t));
      const list = Array.from(mergedMap.values());

      list.sort((a, b) => {
        const timeA = a.createdAt?.toMillis ? a.createdAt.toMillis() : (a.createdAt instanceof Date ? a.createdAt.getTime() : (typeof a.createdAt === 'number' ? a.createdAt : 0));
        const timeB = b.createdAt?.toMillis ? b.createdAt.toMillis() : (b.createdAt instanceof Date ? b.createdAt.getTime() : (typeof b.createdAt === 'number' ? b.createdAt : 0));
        return timeB - timeA;
      });

      setTournaments(list);

      if (effectiveHistoryId !== "global_versus") {
        const found = list.find(t => t.id === effectiveHistoryId);
        setSelectedTournament(found || null);
      } else {
        // Keep currently selected tournament in lobby if it still exists, otherwise keep as null to let user choose
        setSelectedTournament(prev => {
          if (!prev) return null;
          const found = list.find(t => t.id === prev.id);
          return found || null;
        });
      }
      setLoading(false);
    };

    unsubParent = onSnapshot(qByParent, (snapshot) => {
      listParent = [];
      snapshot.forEach((docSnap) => {
        listParent.push({ id: docSnap.id, ...docSnap.data() } as VersusTournament);
      });
      handleUpdate();
    }, (error) => {
      console.error("Error loading versus tournaments by parent:", error);
      setLoading(false);
    });

    if (effectiveHistoryId !== "global_versus") {
      const selfDocRef = doc(db, "versus_tournaments", effectiveHistoryId);
      unsubSelf = onSnapshot(selfDocRef, (docSnap) => {
        listSelf = [];
        if (docSnap.exists()) {
          listSelf.push({ id: docSnap.id, ...docSnap.data() } as VersusTournament);
        }
        handleUpdate();
      }, (error) => {
        console.error("Error loading versus tournament by self ID:", error);
      });
    }

    return () => {
      unsubParent();
      unsubSelf();
    };
  }, [activeHistoryId]);

  // Real-time listener for matches of selected tournament
  useEffect(() => {
    if (!selectedTournament?.id) {
      setMatches([]);
      return;
    }

    const q = query(
      collection(db, "versus_matches"),
      where("versusTournamentId", "==", selectedTournament.id)
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const list: VersusMatch[] = [];
      snapshot.forEach((docSnap) => {
        list.push({ id: docSnap.id, ...docSnap.data() } as VersusMatch);
      });
      // Sort matches by index to keep ordering consistent
      list.sort((a, b) => a.matchIndex - b.matchIndex);
      setMatches(list);
    }, (err) => {
      console.error("Error loading versus matches:", err);
    });

    return () => unsubscribe();
  }, [selectedTournament?.id]);

  // Set default tournament name when athletes or tournament changes
  useEffect(() => {
    if (athletes.length > 0) {
      setNewTournName(language === "en" ? "Match Play Cup" : "Cúp Đối Kháng");
    }
  }, [athletes, language]);

  // Reset tab based on selected tournament status
  useEffect(() => {
    if (selectedTournament) {
      if (selectedTournament.status === "setup") {
        // Fallback to group_stage so that spectators can see the initial drawn group tables instead of a blank screen
        setActiveSubTab("group_stage");
      } else if (selectedTournament.status === "knockout") {
        setActiveSubTab("knockout");
      } else {
        setActiveSubTab("group_stage");
      }
    }
  }, [selectedTournament?.id]);

  // Excel Import Handler
  const handleImportExcel = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = async (evt) => {
      try {
        const XLSX = await import("xlsx");
        const bstr = evt.target?.result;
        const workbook = XLSX.read(bstr, { type: "binary" });
        const wsname = workbook.SheetNames[0];
        const ws = workbook.Sheets[wsname];
        const data = XLSX.utils.sheet_to_json(ws, { header: 1 }) as any[][];

        if (data.length <= 1) {
          alert(language === "en" ? "Empty Excel file or invalid format." : "File Excel rỗng hoặc không đúng định dạng.");
          return;
        }

        // Find headers
        const headers = data[0].map((h: any) => String(h || "").trim().toLowerCase());
        const nameIdx = headers.findIndex((h) => h.includes("tên") || h.includes("name") || h.includes("họ tên"));
        const teamIdx = headers.findIndex((h) => h.includes("clb") || h.includes("đoàn") || h.includes("team") || h.includes("câu lạc bộ") || h.includes("đơn vị"));
        const genderIdx = headers.findIndex((h) => h.includes("tính") || h.includes("gender") || h.includes("nam"));

        const newAthletes: Athlete[] = [];
        for (let i = 1; i < data.length; i++) {
          const row = data[i];
          if (!row || row.length === 0) continue;

          const name = nameIdx !== -1 ? String(row[nameIdx] || "").trim() : String(row[0] || "").trim();
          if (!name) continue;

          const team = teamIdx !== -1 ? String(row[teamIdx] || "").trim() : (row[1] ? String(row[1] || "").trim() : "Tự do");
          const genderRaw = genderIdx !== -1 ? String(row[genderIdx] || "").trim().toLowerCase() : "nam";
          const gender = (genderRaw.includes("nữ") || genderRaw.includes("female") || genderRaw === "nữ" || genderRaw.startsWith("n")) ? "female" : "male";

          newAthletes.push({
            id: `CUP-L${Math.floor(10000 + Math.random() * 90000)}`,
            name,
            team,
            gender
          });
        }

        if (newAthletes.length > 0) {
          setCupAthletes((prev) => [...prev, ...newAthletes]);
          alert(language === "en" ? `Successfully imported ${newAthletes.length} athletes!` : `Đã nhập thành công ${newAthletes.length} vận động viên từ Excel!`);
        } else {
          alert(language === "en" ? "No valid athletes found in the file." : "Không tìm thấy vận động viên hợp lệ trong file Excel.");
        }
      } catch (err) {
        console.error("Error reading excel:", err);
        alert(language === "en" ? "Error parsing Excel file." : "Đã xảy ra lỗi khi đọc file Excel. Vui lòng đảm bảo file đúng định dạng.");
      }
    };
    reader.readAsBinaryString(file);
    e.target.value = ""; // Reset
  };

  // Add individual athlete manually via modal form save action
  const handleSaveManualProfile = (e: React.FormEvent) => {
    e.preventDefault();
    setManualFormValidationErr("");
    setManualFormDuplicateSysMatch(null);

    if (!manualFormName.trim()) {
      setManualFormValidationErr(language === "en" ? "Please enter athlete name." : "Vui lòng điền họ tên vận động viên.");
      return;
    }

    if (!manualFormId.trim()) {
      setManualFormValidationErr(language === "en" ? "Please enter athlete ID." : "Vui lòng nhập Mã số VĐV (ID).");
      return;
    }

    const trimmedId = manualFormId.trim();

    // Check against VSC System Athletes database
    const matchedSys = vscSystemAthletes.find(
      (a) => a.id.trim().toLowerCase() === trimmedId.toLowerCase()
    );

    // Check against Cup roster
    const matchedRoster = cupAthletes.find(
      (a) => a.id.trim().toLowerCase() === trimmedId.toLowerCase()
    );

    if (matchedSys) {
      setManualFormDuplicateSysMatch(matchedSys);
      setManualFormValidationErr(
        language === "en"
          ? `DUPLICATE SYSTEM ID: Athlete ID "${trimmedId}" belongs to system athlete "${matchedSys.name}".`
          : `⚠️ TRÙNG MÃ VĐV HỆ THỐNG: Mã số VĐV (ID) "${trimmedId}" đã thuộc về VĐV "${matchedSys.name}" (${matchedSys.team || "Chưa có CLB"}) trên Hệ thống VSC. Bạn không cần tạo mới VĐV này! Vui lòng chọn "Thêm ngay VĐV này vào cúp" bên dưới, hoặc đổi Mã số VĐV (ID) khác để tiếp tục đăng ký.`
      );
      return;
    }

    if (matchedRoster) {
      setManualFormValidationErr(
        language === "en"
          ? `DUPLICATE CUP ID: Athlete ID "${trimmedId}" already exists in this cup (Athlete: "${matchedRoster.name}").`
          : `⚠️ TRÙNG MÃ VĐV TRONG CÚP: Mã số VĐV (ID) "${trimmedId}" đã tồn tại trong danh sách cúp này (VĐV: "${matchedRoster.name}"). Vui lòng kiểm tra lại hoặc đổi Mã số VĐV khác.`
      );
      return;
    }

    const newAth: Athlete = {
      id: manualFormId.trim(),
      name: manualFormName.trim(),
      team: manualFormTeam.trim() || (language === "en" ? "Free Agent" : "Tự do"),
      gender: manualFormGender === "Nữ" ? "female" : "male",
      email: manualFormEmail.trim(),
      idCard: manualFormIdCard.trim(),
      dob: manualFormDob,
      hometown: manualFormHometown.trim(),
      province: manualFormProvince,
      category: manualFormCategory,
      status: manualFormStatus,
      isPrimaryTeam: manualFormIsPrimary,
      country: manualFormCountry,
      countryCode: manualFormCountryCode,
      avatarUrl: manualFormAvatarUrl || (manualFormGender === "Nữ" ? AVATAR_FEMALE : AVATAR_MALE)
    };

    setCupAthletes((prev) => [...prev, newAth]);
    setIsAddManualModalOpen(false);

    // Reset fields
    setManualFormId("");
    setManualFormName("");
    setManualFormTeam("");
    setManualFormGender("Nam");
    setManualFormEmail("");
    setManualFormIdCard("");
    setManualFormDob("");
    setManualFormHometown("");
    setManualFormProvince("");
    setManualFormCountry("Việt Nam");
    setManualFormCountryCode("VN");
    setManualFormCategory("Nghiệp dư");
    setManualFormStatus("Thi đấu");
    setManualFormIsPrimary(false);
    setManualFormAvatarUrl("");
    setManualFormValidationErr("");
    setManualFormDuplicateSysMatch(null);
  };

  const handleLoadCloudProfile = async (emailStr: string) => {
    if (!emailStr || !emailStr.trim()) {
      alert(language === "en" ? "Please enter an Email before searching!" : "Vui lòng điền Email trước khi tra cứu!");
      return;
    }
    try {
      const profile = await getUserProfileByEmail(emailStr);
      if (profile) {
        if (profile.displayName) setManualFormName(profile.displayName);
        if (profile.cccd) setManualFormIdCard(profile.cccd);
        if (profile.birthDate) setManualFormDob(profile.birthDate);
        if (profile.address) setManualFormHometown(profile.address);
        if (profile.province) setManualFormProvince(profile.province);
        if (profile.club) setManualFormTeam(profile.club);
        if (profile.avatarUrl || profile.photoURL) {
          setManualFormAvatarUrl(profile.avatarUrl || profile.photoURL);
        }
        alert(language === "en" ? `Successfully found and auto-loaded profile of athlete "${profile.displayName || emailStr}" from Cloud!` : `Đã tìm thấy & tự động nạp thành công hồ sơ của vận động viên "${profile.displayName || emailStr}" từ đám mây Cloud!`);
      } else {
        alert(language === "en" ? `No profile found associated with email "${emailStr.trim()}" on Cloud.` : `Không tìm thấy hồ sơ cá nhân nào liên kết với email "${emailStr.trim()}" trên Cloud.`);
      }
    } catch (e) {
      console.error(e);
      alert(language === "en" ? "Could not connect to search database. Please check your network connection!" : "Không thể kết nối cơ sở dữ liệu tra cứu. Vui lòng kiểm tra lại mạng!");
    }
  };

  const handleAddVscToCup = (ath: Athlete, selectedCategory?: string, selectedIsPrimary?: boolean) => {
    const exists = cupAthletes.some(a => a.id.trim().toLowerCase() === ath.id.trim().toLowerCase());
    if (exists) {
      alert(language === "en" ? `Athlete "${ath.name}" is already in the roster!` : `Vận động viên "${ath.name}" đã có sẵn trong danh sách của cúp rồi!`);
    } else {
      const copied: Athlete = {
        ...ath,
        category: selectedCategory || "Nghiệp dư",
        isPrimaryTeam: selectedIsPrimary || false,
      };
      setCupAthletes(prev => [...prev, copied]);
    }
  };

  // Recalculate group tables based on completed group matches, mini-pk bracket progression, or direct scores
  const groupStandings = useMemo(() => {
    if (!selectedTournament) return {};

    const standings: Record<string, Array<{
      athleteId: string;
      name: string;
      team: string;
      played: number;
      won: number;
      drawn: number;
      lost: number;
      scoreDiff: number; // total successful hits / shots
      pts: number;
    }>> = {};

    const isScoreShootout = selectedTournament.groupStageFormat === "score_shootout";
    const isMiniPk = selectedTournament.groupStageFormat === "mini_pk";
    const scores = selectedTournament.athleteScores || {};

    // 1. Initial configuration for all groups
    Object.entries(selectedTournament.groups).forEach(([groupName, athIds]) => {
      standings[groupName] = (athIds as string[]).map(athId => {
        const ath = selectedTournament.athletes.find(a => a.id === athId) || { name: "Ẩn danh", team: "Tự Do" };
        return {
          athleteId: athId,
          name: ath.name,
          team: ath.team,
          played: isScoreShootout ? 1 : 0,
          won: 0,
          drawn: 0,
          lost: 0,
          scoreDiff: isScoreShootout ? (scores[athId] || 0) : 0,
          pts: isScoreShootout ? (scores[athId] || 0) : 0
        };
      });
    });

    if (isMiniPk) {
      // 2. Compute rankings based on bracket progression inside each group
      Object.entries(selectedTournament.groups).forEach(([groupName, athIds]) => {
        const groupMatches = matches.filter(m => m.stage === "group" && m.groupName === groupName);
        const finalMatch = selectedTournament.groupFinalOption === "by_score"
          ? undefined
          : groupMatches.find(m => !m.nextMatchId);
        const semiMatches = groupMatches.filter(m => finalMatch && m.nextMatchId === finalMatch.id);

        standings[groupName] = (athIds as string[]).map(athId => {
          const ath = selectedTournament.athletes.find(a => a.id === athId) || { name: "Ẩn danh", team: "Tự Do" };
          let pts = 0;
          let wonCount = 0;
          let playedCount = 0;
          let totalScore = 0;

          const athMatches = groupMatches.filter(m => m.playerA.id === athId || m.playerB.id === athId);
          // Only count actual completed or playing matches (avoid pre-filled slots count)
          const playedMatches = athMatches.filter(m => m.status === "completed" || m.status === "playing");
          playedCount = playedMatches.length;

          athMatches.forEach(m => {
            const isPlayerA = m.playerA.id === athId;
            const score = isPlayerA ? (m.playerA.score || 0) : (m.playerB.score || 0);
            totalScore += score;

            if (m.status === "completed") {
              if (m.winnerId === athId) {
                wonCount += 1;
              }
            }
          });

          // Determine bracket depth (rank pts)
          if (playedCount === 0) {
            pts = 0; // Has not played yet
          } else if (finalMatch) {
            if (finalMatch.status === "completed" && finalMatch.winnerId === athId) {
              pts = 1000; // Champion of group
            } else if ((finalMatch.playerA.id === athId || finalMatch.playerB.id === athId) && athId) {
              pts = finalMatch.status === "completed" ? 500 : 400; // Runner-up or currently in Final
            } else {
              const playedSemi = semiMatches.find(m => (m.playerA.id === athId || m.playerB.id === athId) && athId);
              if (playedSemi) {
                pts = (playedSemi.status === "completed" && playedSemi.winnerId !== athId) ? 200 : 150; // Semi-finalist
              } else {
                pts = 100; // Round 1
              }
            }
          } else {
            pts = wonCount * 10;
          }

          return {
            athleteId: athId,
            name: ath.name,
            team: ath.team,
            played: playedCount,
            won: wonCount,
            drawn: 0,
            lost: playedCount - wonCount,
            scoreDiff: totalScore,
            pts: pts
          };
        });
      });
    } else if (!isScoreShootout) {
      // 3. Populate standard round robin stats
      matches.forEach((m) => {
        if (m.stage !== "group" || m.status !== "completed" || !m.groupName) return;

        const groupArray = standings[m.groupName];
        if (!groupArray) return;

        const playerAStats = groupArray.find(p => p.athleteId === m.playerA.id);
        const playerBStats = groupArray.find(p => p.athleteId === m.playerB.id);

        if (playerAStats && playerBStats) {
          playerAStats.played += 1;
          playerBStats.played += 1;

          const sA = m.playerA.score || 0;
          const sB = m.playerB.score || 0;

          playerAStats.scoreDiff += sA;
          playerBStats.scoreDiff += sB;

          if (sA > sB) {
            playerAStats.won += 1;
            playerAStats.pts += 3;
            playerBStats.lost += 1;
          } else if (sB > sA) {
            playerBStats.won += 1;
            playerBStats.pts += 3;
            playerAStats.lost += 1;
          } else {
            // Drawn
            playerAStats.drawn += 1;
            playerAStats.pts += 1;
            playerBStats.drawn += 1;
            playerBStats.pts += 1;
          }
        }
      });
    }

    // Sort standings of each group
    Object.keys(standings).forEach((gName) => {
      standings[gName].sort((a, b) => {
        if (b.pts !== a.pts) return b.pts - a.pts;
        if (b.scoreDiff !== a.scoreDiff) return b.scoreDiff - a.scoreDiff;
        return a.name.localeCompare(b.name, "vi");
      });
    });

    return standings;
  }, [selectedTournament, matches]);

  // Check if all group stage matches are finished
  const isGroupStageFinished = useMemo(() => {
    if (selectedTournament?.groupStageFormat === "score_shootout") {
      return true; // direct score entry is always considered ready to advance
    }
    const groupMatches = matches.filter(m => m.stage === "group");
    if (groupMatches.length === 0) return false;
    return groupMatches.every(m => m.status === "completed");
  }, [matches, selectedTournament]);

  // Determine if all 4 Semifinalists are determined and ready to draw
  const semiPlayers = useMemo(() => {
    if (!selectedTournament) return null;
    const qfMatches = matches.filter(m => m.stage === "knockout" && m.koRound === "quarter");
    if (qfMatches.length > 0) {
      const finishedAll = qfMatches.every(m => m.status === "completed");
      if (!finishedAll) return null;

      const players: any[] = [];
      qfMatches.forEach(m => {
        const winnerObj = m.winnerId === m.playerA.id ? m.playerA : m.playerB;
        if (winnerObj && winnerObj.id) {
          players.push(winnerObj);
        }
      });
      return players.length === 4 ? players : null;
    } else {
      // If no Quarterfinals, they are group qualifiers
      const sfMatches = matches.filter(m => m.stage === "knockout" && m.koRound === "semi");
      const players: any[] = [];
      sfMatches.forEach(m => {
        if (m.playerA?.id) players.push(m.playerA);
        if (m.playerB?.id) players.push(m.playerB);
      });
      return players.length === 4 ? players : null;
    }
  }, [matches, selectedTournament]);

  // Draw Semifinals pairing randomly (Mini PK bốc thăm)
  const handleDrawSemifinals = async () => {
    if (!selectedTournament || !semiPlayers || semiPlayers.length !== 4) return;
    
    setActionLoading(true);
    try {
      const shuffled = [...semiPlayers].sort(() => Math.random() - 0.5);
      const sfMatches = matches.filter(m => m.stage === "knockout" && m.koRound === "semi");
      if (sfMatches.length !== 2) {
        alert("Không tìm thấy đủ 2 trận đấu Bán Kết.");
        return;
      }

      // Update Semifinal 1 match
      const sf1Ref = doc(db, "versus_matches", sfMatches[0].id);
      await updateDoc(sf1Ref, {
        playerA: { id: shuffled[0].id, name: shuffled[0].name, team: shuffled[0].team, score: null },
        playerB: { id: shuffled[1].id, name: shuffled[1].name, team: shuffled[1].team, score: null },
        status: "pending",
        winnerId: null
      });

      // Update Semifinal 2 match
      const sf2Ref = doc(db, "versus_matches", sfMatches[1].id);
      await updateDoc(sf2Ref, {
        playerA: { id: shuffled[2].id, name: shuffled[2].name, team: shuffled[2].team, score: null },
        playerB: { id: shuffled[3].id, name: shuffled[3].name, team: shuffled[3].team, score: null },
        status: "pending",
        winnerId: null
      });

      // Update the tournament's semiDrawCompleted flag
      const tourRef = doc(db, "versus_tournaments", selectedTournament.id);
      await updateDoc(tourRef, {
        semiDrawCompleted: true
      });

      alert(language === "en" ? "Semifinal pairings successfully drawn randomly!" : "Bốc thăm chia cặp Bán Kết (Mini PK) thành công!");
    } catch (err) {
      console.error("Error drawing semifinals:", err);
      alert("Đã xảy ra lỗi khi bốc thăm bán kết.");
    } finally {
      setActionLoading(false);
    }
  };

  // Create a new Versus / Cup Tournament
  const handleCreateTournament = async () => {
    if (!newTournName.trim()) return;
    if (cupAthletes.length < newNumGroups * 2) {
      alert(language === "en" 
        ? "Please add more athletes. Each group needs at least 2 athletes."
        : "Vui lòng thêm vận động viên. Mỗi bảng đấu cần tối thiểu 2 tuyển thủ.");
      return;
    }

    setActionLoading(true);
    try {
      // 1. Distribute randomly into groups
      const shuffled = [...cupAthletes].sort(() => Math.random() - 0.5);
      const groups: Record<string, string[]> = {};
      
      for (let i = 0; i < newNumGroups; i++) {
        const groupLetter = String.fromCharCode(65 + i); // A, B, C, D...
        groups[`Bảng ${groupLetter}`] = [];
      }

      shuffled.forEach((ath, idx) => {
        const groupIndex = idx % newNumGroups;
        const groupLetter = String.fromCharCode(65 + groupIndex);
        groups[`Bảng ${groupLetter}`].push(ath.id);
      });

      // Create main document with ID starting with tour- to match useTournamentDatabase criteria
      const tournId = "tour-versus-" + Date.now();
      const docRef = doc(db, "versus_tournaments", tournId);
      const tournamentData: VersusTournament = {
        id: tournId,
        tournamentId: activeHistoryId || "global_versus",
        name: newTournName,
        creatorId: auth.currentUser?.uid || "system",
        creatorEmail: auth.currentUser?.email || "system@vsc.vn",
        numGroups: newNumGroups,
        qualifiersPerGroup: newQualifiers,
        status: "group_stage", 
        athletes: stripPrivateList(cupAthletes),
        groups,
        createdAt: serverTimestamp(),
        groupStageFormat,
        knockoutFormat,
        groupShotsCount,
        knockoutShotsCount,
        athleteScores: {},
        groupFinalOption: groupStageFormat === "mini_pk" ? groupFinalOption : "play_final",
        semiDrawOption,
        semiDrawCompleted: false,
        startDate: newStartDate,
        endDate: newEndDate,
        location: newLocation,
        rules: newRules,
        avatarUrl: newAvatarUrl,
        bannerUrl: newBannerUrl
      };

      await setDoc(docRef, tournamentData);

      // ALSO create a corresponding document in the "tournaments" collection so it appears on the homepage as a normal tournament
      const mainTourRef = doc(db, "tournaments", tournId);
      const mainTourData = {
        id: docRef.id,
        matchName: newTournName,
        creatorId: auth.currentUser?.uid || "system",
        creatorEmail: auth.currentUser?.email || "system@vsc.vn",
        competitionMode: "individual",
        tournamentType: "versus", // Mark it as a versus/cup tournament type!
        status: "group_stage",
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
        startDate: newStartDate,
        endDate: newEndDate,
        location: newLocation,
        rules: newRules,
        avatarUrl: newAvatarUrl,
        bannerUrl: newBannerUrl,
        referees: [],
        subAdmins: [],
        isPublic: true,
        athletes: stripPrivateList(cupAthletes),
        teamAthletes: [],
        inputAthletes: [],
        teamInputAthletes: [],
        masterAthletes: stripPrivateList(cupAthletes),
        teamMasterAthletes: [],
        clubs: []
      };

      await setDoc(mainTourRef, mainTourData);

      // Save heavy sub-arrays in parallel independent root-level collections for homepage list subscription compatibility
      await Promise.all([
        setDoc(doc(db, "vsc_tournament_athletes", tournId), { list: stripPrivateList(cupAthletes) }),
        setDoc(doc(db, "vsc_tournament_team_athletes", tournId), { list: [] }),
        setDoc(doc(db, "vsc_tournament_input_athletes", tournId), { list: stripPrivateList(cupAthletes) }),
        setDoc(doc(db, "vsc_tournament_team_input_athletes", tournId), { list: [] }),
        setDoc(doc(db, "vsc_tournament_master_athletes", tournId), { list: stripPrivateList(cupAthletes) }),
        setDoc(doc(db, "vsc_tournament_team_master_athletes", tournId), { list: [] }),
        setDoc(doc(db, "vsc_tournament_clubs", tournId), { list: [] }),
      ]);
      await saveTournamentPrivateEntries(tournId, extractPrivateEntries(cupAthletes));

      // 2. Generate group matches
      if (groupStageFormat === "round_robin") {
        let matchIdx = 0;
        const batchPromises: Promise<any>[] = [];

        Object.entries(groups).forEach(([groupName, athIds]) => {
          for (let i = 0; i < athIds.length; i++) {
            for (let j = i + 1; j < athIds.length; j++) {
              const pA = cupAthletes.find(a => a.id === athIds[i])!;
              const pB = cupAthletes.find(a => a.id === athIds[j])!;

              const matchDocRef = doc(collection(db, "versus_matches"));
              const matchData: VersusMatch & { versusTournamentId: string } = {
                id: matchDocRef.id,
                versusTournamentId: tournId,
                stage: "group",
                groupName,
                matchIndex: matchIdx++,
                playerA: { id: pA.id, name: pA.name, team: pA.team, score: null },
                playerB: { id: pB.id, name: pB.name, team: pB.team, score: null },
                status: "pending"
              };

              batchPromises.push(setDoc(matchDocRef, matchData));
            }
          }
        });

        await Promise.all(batchPromises);
      } else if (groupStageFormat === "mini_pk") {
        let matchIdx = 0;
        const batchPromises: Promise<any>[] = [];

        Object.entries(groups).forEach(([groupName, athIds]) => {
          const { matches: groupMatches, nextIdx } = generateGroupKnockoutMatches(groupName, athIds, cupAthletes, matchIdx, groupStageFormat === "mini_pk" ? groupFinalOption : "play_final");
          matchIdx = nextIdx;

          groupMatches.forEach((match) => {
            const matchDocRef = doc(db, "versus_matches", match.id);
            const matchData = {
              ...match,
              versusTournamentId: tournId
            };
            batchPromises.push(setDoc(matchDocRef, matchData));
          });
        });

        await Promise.all(batchPromises);
      }

      // Auto-select the newly created tournament immediately
      setSelectedTournament(tournamentData);
      setAthleteSearchQuery("");
      setActiveSubTab("group_stage");
      if (onSelectTournament) {
        onSelectTournament(tournId, tournamentData);
      }

    } catch (err) {
      console.error("Error creating cup tournament:", err);
      alert("Đã xảy ra lỗi khi tạo giải đấu đối kháng.");
    } finally {
      setActionLoading(false);
    }
  };

  // Generate Knockout Bracket (World Cup Bracket - Dynamic & Bulletproof Tree)
  const handleGenerateKnockout = async () => {
    if (!selectedTournament) return;
    if (!isGroupStageFinished) {
      alert(language === "en" 
        ? "All group stage matches must be completed first!" 
        : "Vui lòng hoàn thành tất cả trận đấu vòng bảng trước!");
      return;
    }

    setActionLoading(true);
    try {
      // 1. Gather all group qualifiers logically seeded
      const allQualifiers: { id: string, name: string, team: string }[] = [];
      const sortedGroupNames = Object.keys(selectedTournament.groups).sort();
      const numGroups = sortedGroupNames.length;
      const maxQual = selectedTournament.qualifiersPerGroup || 2;

      // Fetch group standings and cache winners
      const groupWinners: Record<string, { first?: any, second?: any, third?: any, fourth?: any }> = {};
      sortedGroupNames.forEach((groupName) => {
        const rows = groupStandings[groupName] || [];
        groupWinners[groupName] = {
          first: rows[0] ? selectedTournament.athletes.find(a => a.id === rows[0].athleteId) : undefined,
          second: rows[1] ? selectedTournament.athletes.find(a => a.id === rows[1].athleteId) : undefined,
          third: rows[2] ? selectedTournament.athletes.find(a => a.id === rows[2].athleteId) : undefined,
          fourth: rows[3] ? selectedTournament.athletes.find(a => a.id === rows[3].athleteId) : undefined,
        };
      });

      // Standard World Cup pairing:
      // If we take top 2 (maxQual === 2) and have at least 2 groups:
      // We pair Group i (even) 1st with Group i+1 (odd) 2nd, and vice-versa!
      // Match A: 1st of Group i vs 2nd of Group i+1
      // Match B: 1st of Group i+1 vs 2nd of Group i
      if (maxQual === 2 && numGroups >= 2) {
        // Use the perfect circular crossover pairing (Nhất Group j vs Nhì Group j+1)
        for (let j = 0; j < numGroups; j++) {
          if (j % 2 === 0) {
            const nextGroupIdx = (j + 1) % numGroups;
            const gEven = sortedGroupNames[j];
            const gOdd = sortedGroupNames[nextGroupIdx];

            const firstEven = groupWinners[gEven]?.first;
            const secondEven = groupWinners[gEven]?.second;
            const firstOdd = groupWinners[gOdd]?.first;
            const secondOdd = groupWinners[gOdd]?.second;

            // Pair 1: Nhất Even vs Nhì Odd
            if (firstEven) allQualifiers.push({ id: firstEven.id, name: firstEven.name, team: firstEven.team });
            else allQualifiers.push(null as any);
            if (secondOdd) allQualifiers.push({ id: secondOdd.id, name: secondOdd.name, team: secondOdd.team });
            else allQualifiers.push(null as any);

            // Pair 2: Nhất Odd vs Nhì Even
            if (firstOdd) allQualifiers.push({ id: firstOdd.id, name: firstOdd.name, team: firstOdd.team });
            else allQualifiers.push(null as any);
            if (secondEven) allQualifiers.push({ id: secondEven.id, name: secondEven.name, team: secondEven.team });
            else allQualifiers.push(null as any);
          }
        }
      } else if (maxQual === 4 && numGroups >= 2) {
        // Circular crossover for top 4:
        for (let j = 0; j < numGroups; j++) {
          if (j % 2 === 0) {
            const nextGroupIdx = (j + 1) % numGroups;
            const gEven = sortedGroupNames[j];
            const gOdd = sortedGroupNames[nextGroupIdx];

            const ev1 = groupWinners[gEven]?.first;
            const ev2 = groupWinners[gEven]?.second;
            const ev3 = groupWinners[gEven]?.third;
            const ev4 = groupWinners[gEven]?.fourth;

            const od1 = groupWinners[gOdd]?.first;
            const od2 = groupWinners[gOdd]?.second;
            const od3 = groupWinners[gOdd]?.third;
            const od4 = groupWinners[gOdd]?.fourth;

            // Pair 1: 1st Even vs 4th Odd
            if (ev1) allQualifiers.push({ id: ev1.id, name: ev1.name, team: ev1.team }); else allQualifiers.push(null as any);
            if (od4) allQualifiers.push({ id: od4.id, name: od4.name, team: od4.team }); else allQualifiers.push(null as any);

            // Pair 2: 2nd Even vs 3rd Odd
            if (ev2) allQualifiers.push({ id: ev2.id, name: ev2.name, team: ev2.team }); else allQualifiers.push(null as any);
            if (od3) allQualifiers.push({ id: od3.id, name: od3.name, team: od3.team }); else allQualifiers.push(null as any);

            // Pair 3: 3rd Even vs 2nd Odd
            if (ev3) allQualifiers.push({ id: ev3.id, name: ev3.name, team: ev3.team }); else allQualifiers.push(null as any);
            if (od2) allQualifiers.push({ id: od2.id, name: od2.name, team: od2.team }); else allQualifiers.push(null as any);

            // Pair 4: 4th Even vs 1st Odd
            if (ev4) allQualifiers.push({ id: ev4.id, name: ev4.name, team: ev4.team }); else allQualifiers.push(null as any);
            if (od1) allQualifiers.push({ id: od1.id, name: od1.name, team: od1.team }); else allQualifiers.push(null as any);
          }
        }
      } else {
        // Fallback for custom qualifiers count or single group
        const winners: any[] = [];
        const runners: any[] = [];
        sortedGroupNames.forEach((groupName) => {
          const w = groupWinners[groupName]?.first;
          const r = groupWinners[groupName]?.second;
          const t = groupWinners[groupName]?.third;
          const f = groupWinners[groupName]?.fourth;
          if (w) winners.push(w);
          if (r) runners.push(r);
          if (t) runners.push(t);
          if (f) runners.push(f);
        });

        // Pair Winners with Runners circularly
        for (let i = 0; i < winners.length; i++) {
          const w = winners[i];
          const r = runners[(i + 1) % runners.length] || runners[0];
          if (w) allQualifiers.push({ id: w.id, name: w.name, team: w.team });
          else allQualifiers.push(null as any);
          if (r) allQualifiers.push({ id: r.id, name: r.name, team: r.team });
          else allQualifiers.push(null as any);
        }
      }

      const totalQualifiers = allQualifiers.length;
      if (totalQualifiers < 2) {
        alert(language === "en" 
          ? "At least 2 qualified athletes are needed to start the Knockout Stage." 
          : "Cần ít nhất 2 vận động viên đi tiếp để bắt đầu vòng loại trực tiếp.");
        setActionLoading(false);
        return;
      }

      // 2. Determine ideal bracket size (closest power of 2)
      let bracketSize = 2;
      if (totalQualifiers > 16) {
        bracketSize = 32;
      } else if (totalQualifiers > 8) {
        bracketSize = 16;
      } else if (totalQualifiers > 4) {
        bracketSize = 8;
      } else if (totalQualifiers > 2) {
        bracketSize = 4;
      }

      // Determine rounds needed in reverse order
      let roundsNeeded: ("round_32" | "round_16" | "quarter" | "semi" | "final")[] = [];
      if (bracketSize === 32) {
        roundsNeeded = ["round_32", "round_16", "quarter", "semi", "final"];
      } else if (bracketSize === 16) {
        roundsNeeded = ["round_16", "quarter", "semi", "final"];
      } else if (bracketSize === 8) {
        roundsNeeded = ["quarter", "semi", "final"];
      } else if (bracketSize === 4) {
        roundsNeeded = ["semi", "final"];
      } else {
        roundsNeeded = ["final"];
      }

      const matchesByRound: Record<string, any[]> = {};
      const parentTournId = selectedTournament.id;
      const batchPromises: Promise<any>[] = [];

      // 3. Generate matches pre-linked from Finals down to first round
      // Finals
      const finalDocRef = doc(collection(db, "versus_matches"));
      matchesByRound["final"] = [{
        id: finalDocRef.id,
        stage: "knockout",
        koRound: "final",
        matchIndex: 0,
        playerA: { id: "", name: "Winner SF 1", team: "", score: null },
        playerB: { id: "", name: "Winner SF 2", team: "", score: null },
        status: "pending"
      }];

      if (roundsNeeded.includes("semi")) {
        const sf1Doc = doc(collection(db, "versus_matches"));
        const sf2Doc = doc(collection(db, "versus_matches"));
        matchesByRound["semi"] = [
          {
            id: sf1Doc.id,
            stage: "knockout",
            koRound: "semi",
            matchIndex: 0,
            nextMatchId: finalDocRef.id,
            nextMatchPlayerSlot: "playerA",
            playerA: { id: "", name: "Winner QF 1", team: "", score: null },
            playerB: { id: "", name: "Winner QF 2", team: "", score: null },
            status: "pending"
          },
          {
            id: sf2Doc.id,
            stage: "knockout",
            koRound: "semi",
            matchIndex: 1,
            nextMatchId: finalDocRef.id,
            nextMatchPlayerSlot: "playerB",
            playerA: { id: "", name: "Winner QF 3", team: "", score: null },
            playerB: { id: "", name: "Winner QF 4", team: "", score: null },
            status: "pending"
          }
        ];
      }

      if (roundsNeeded.includes("quarter")) {
        matchesByRound["quarter"] = [];
        for (let i = 0; i < 4; i++) {
          const qfDoc = doc(collection(db, "versus_matches"));
          const nextMatch = matchesByRound["semi"][Math.floor(i / 2)];
          matchesByRound["quarter"].push({
            id: qfDoc.id,
            stage: "knockout",
            koRound: "quarter",
            matchIndex: i,
            nextMatchId: nextMatch.id,
            nextMatchPlayerSlot: i % 2 === 0 ? "playerA" : "playerB",
            playerA: { id: "", name: "Winner R16 " + (2*i + 1), team: "", score: null },
            playerB: { id: "", name: "Winner R16 " + (2*i + 2), team: "", score: null },
            status: "pending"
          });
        }
      }

      if (roundsNeeded.includes("round_16")) {
        matchesByRound["round_16"] = [];
        for (let i = 0; i < 8; i++) {
          const r16Doc = doc(collection(db, "versus_matches"));
          const nextMatch = matchesByRound["quarter"][Math.floor(i / 2)];
          matchesByRound["round_16"].push({
            id: r16Doc.id,
            stage: "knockout",
            koRound: "round_16",
            matchIndex: i,
            nextMatchId: nextMatch.id,
            nextMatchPlayerSlot: i % 2 === 0 ? "playerA" : "playerB",
            playerA: { id: "", name: "Winner R32 " + (2*i + 1), team: "", score: null },
            playerB: { id: "", name: "Winner R32 " + (2*i + 2), team: "", score: null },
            status: "pending"
          });
        }
      }

      if (roundsNeeded.includes("round_32")) {
        matchesByRound["round_32"] = [];
        for (let i = 0; i < 16; i++) {
          const r32Doc = doc(collection(db, "versus_matches"));
          const nextMatch = matchesByRound["round_16"][Math.floor(i / 2)];
          matchesByRound["round_32"].push({
            id: r32Doc.id,
            stage: "knockout",
            koRound: "round_32",
            matchIndex: i,
            nextMatchId: nextMatch.id,
            nextMatchPlayerSlot: i % 2 === 0 ? "playerA" : "playerB",
            playerA: { id: "", name: "TBD", team: "", score: null },
            playerB: { id: "", name: "TBD", team: "", score: null },
            status: "pending"
          });
        }
      }

      // 4. Seeding: fill first round matches with actual qualified athletes
      const firstRoundName = roundsNeeded[0];
      const firstRoundMatches = matchesByRound[firstRoundName];

      for (let i = 0; i < firstRoundMatches.length; i++) {
        const pA = allQualifiers[2 * i];
        const pB = allQualifiers[2 * i + 1];

        if (pA) {
          firstRoundMatches[i].playerA = { id: pA.id, name: pA.name, team: pA.team, score: null };
        } else {
          firstRoundMatches[i].playerA = { id: "", name: "BYE", team: "", score: null };
        }

        if (pB) {
          firstRoundMatches[i].playerB = { id: pB.id, name: pB.name, team: pB.team, score: null };
        } else {
          firstRoundMatches[i].playerB = { id: "", name: "BYE", team: "", score: null };
        }

        // Apply BYE automatically
        if (pA && !pB) {
          firstRoundMatches[i].winnerId = pA.id;
          firstRoundMatches[i].status = "completed";
          firstRoundMatches[i].playerA.score = 1;
          firstRoundMatches[i].playerB.score = 0;
        } else if (!pA && pB) {
          firstRoundMatches[i].winnerId = pB.id;
          firstRoundMatches[i].status = "completed";
          firstRoundMatches[i].playerA.score = 0;
          firstRoundMatches[i].playerB.score = 1;
        }
      }

      // 5. Sweep forwards to propagate any automated BYE wins
      roundsNeeded.forEach((rName, rIdx) => {
        const rMatches = matchesByRound[rName];
        rMatches.forEach((match) => {
          if (match.status === "completed" && match.winnerId && match.nextMatchId && match.nextMatchPlayerSlot) {
            const nextRoundName = roundsNeeded[rIdx + 1];
            if (nextRoundName) {
              const nextRoundMatches = matchesByRound[nextRoundName];
              const nextMatch = nextRoundMatches.find((nm: any) => nm.id === match.nextMatchId);
              if (nextMatch) {
                const winnerObj = match.winnerId === match.playerA.id ? match.playerA : match.playerB;
                if (match.nextMatchPlayerSlot === "playerA") {
                  nextMatch.playerA = { id: winnerObj.id, name: winnerObj.name, team: winnerObj.team, score: null };
                } else {
                  nextMatch.playerB = { id: winnerObj.id, name: winnerObj.name, team: winnerObj.team, score: null };
                }
              }
            }
          }
        });
      });

      // 6. Write all generated matches to Firestore in batch
      Object.values(matchesByRound).flat().forEach((match) => {
        const matchData = {
          ...match,
          versusTournamentId: parentTournId
        };
        batchPromises.push(setDoc(doc(db, "versus_matches", match.id), matchData));
      });

      await Promise.all(batchPromises);

      // Update tournament status to knockout stage
      await updateDoc(doc(db, "versus_tournaments", parentTournId), {
        status: "knockout"
      });

      setActiveSubTab("knockout");
    } catch (err) {
      console.error("Error generating knockout:", err);
      alert("Đã xảy ra lỗi khi tạo vòng loại trực tiếp.");
    } finally {
      setActionLoading(false);
    }
  };

  // Submit Match Scores
  const handleSaveMatchScore = async () => {
    if (!scoringMatch || !selectedTournament) return;

    // Trận chưa đủ 2 đấu thủ (chờ người thắng trận trước, hoặc trận miễn đấu) thì không ghi kết quả
    if (!scoringMatch.playerA?.id || !scoringMatch.playerB?.id) {
      alert(language === "en"
        ? "This match does not have both players yet."
        : "Trận này chưa đủ 2 đấu thủ, chưa thể ghi kết quả.");
      return;
    }

    const sA = scoreA !== "" ? parseInt(scoreA) : null;
    const sB = scoreB !== "" ? parseInt(scoreB) : null;

    if ((sA !== null && (isNaN(sA) || sA < 0)) || (sB !== null && (isNaN(sB) || sB < 0))) {
      alert(language === "en" ? "Please enter valid scores" : "Vui lòng nhập điểm số hợp lệ");
      return;
    }

    setActionLoading(true);
    try {
      const matchRef = doc(db, "versus_matches", scoringMatch.id);
      const isPreviouslyCompleted = scoringMatch.status === "completed";

      if (sA === null && sB === null) {
        // Both scores are deleted/cleared, reset match to pending
        await updateDoc(matchRef, {
          "playerA.score": null,
          "playerB.score": null,
          winnerId: null,
          isDraw: false,
          status: "pending",
          completedAt: null
        });

        // If previously completed, we must clear the winner from the next round slot
        if (isPreviouslyCompleted && scoringMatch.nextMatchId && scoringMatch.nextMatchPlayerSlot) {
          const nextMatchRef = doc(db, "versus_matches", scoringMatch.nextMatchId);
          if (scoringMatch.nextMatchPlayerSlot === "playerA") {
            await updateDoc(nextMatchRef, {
              "playerA.id": "",
              "playerA.name": language === "en" ? "Waiting..." : "Chờ xác định",
              "playerA.team": "",
              "playerA.score": null
            });
          } else {
            await updateDoc(nextMatchRef, {
              "playerB.id": "",
              "playerB.name": language === "en" ? "Waiting..." : "Chờ xác định",
              "playerB.team": "",
              "playerB.score": null
            });
          }
        }
      } else if (sA !== null && sB !== null) {
        // Both players have scores, match is completed!
        let winnerId = "";
        let isDraw = false;

        if (sA > sB) {
          winnerId = scoringMatch.playerA.id;
        } else if (sB > sA) {
          winnerId = scoringMatch.playerB.id;
        } else {
          isDraw = true;
          // If it's standard round robin group stage, draws are allowed
          // If it's knockout OR mini_pk bracket inside groups, we must select a sudden-death decider winner
          const isMiniPk = selectedTournament.groupStageFormat === "mini_pk";
          if (scoringMatch.stage === "knockout" || isMiniPk) {
            if (!suddenDeathWinner) {
              alert(language === "en" 
                ? "This round cannot end in a draw. Please select a decider winner!" 
                : "Lượt đấu này không thể kết thúc hòa. Vui lòng chọn người thắng quyết định!");
              setActionLoading(false);
              return;
            }
            winnerId = suddenDeathWinner;
          }
        }

        await updateDoc(matchRef, {
          "playerA.score": sA,
          "playerB.score": sB,
          winnerId: winnerId || null,
          isDraw,
          status: "completed",
          completedAt: serverTimestamp()
        });

        // Automatically advance the winner to the next stage (works for both group Mini-PK and knockout bracket!)
        if (scoringMatch.nextMatchId && scoringMatch.nextMatchPlayerSlot && winnerId) {
          const winnerObj = winnerId === scoringMatch.playerA.id ? scoringMatch.playerA : scoringMatch.playerB;
          const nextMatchRef = doc(db, "versus_matches", scoringMatch.nextMatchId);

          if (scoringMatch.nextMatchPlayerSlot === "playerA") {
            await updateDoc(nextMatchRef, {
              "playerA.id": winnerObj.id,
              "playerA.name": winnerObj.name,
              "playerA.team": winnerObj.team,
              "playerA.score": null
            });
          } else {
            await updateDoc(nextMatchRef, {
              "playerB.id": winnerObj.id,
              "playerB.name": winnerObj.name,
              "playerB.team": winnerObj.team,
              "playerB.score": null
            });
          }
        }

        // If it's the final match of the tournament, mark the cup as completed
        if (scoringMatch.stage === "knockout" && scoringMatch.koRound === "final") {
          await updateDoc(doc(db, "versus_tournaments", selectedTournament.id), {
            status: "completed"
          });
        }
      } else {
        // Only one player has scored, match is in progress ("playing")
        await updateDoc(matchRef, {
          "playerA.score": sA,
          "playerB.score": sB,
          winnerId: null,
          isDraw: false,
          status: "playing",
          completedAt: null
        });

        // If previously completed, we must clear the winner from the next round slot
        if (isPreviouslyCompleted && scoringMatch.nextMatchId && scoringMatch.nextMatchPlayerSlot) {
          const nextMatchRef = doc(db, "versus_matches", scoringMatch.nextMatchId);
          if (scoringMatch.nextMatchPlayerSlot === "playerA") {
            await updateDoc(nextMatchRef, {
              "playerA.id": "",
              "playerA.name": language === "en" ? "Waiting..." : "Chờ xác định",
              "playerA.team": "",
              "playerA.score": null
            });
          } else {
            await updateDoc(nextMatchRef, {
              "playerB.id": "",
              "playerB.name": language === "en" ? "Waiting..." : "Chờ xác định",
              "playerB.team": "",
              "playerB.score": null
            });
          }
        }
      }

      // Close modal
      setScoringMatch(null);
      setScoreA("");
      setScoreB("");
      setSuddenDeathWinner("");

    } catch (err) {
      console.error("Error saving score:", err);
      alert("Đã xảy ra lỗi khi lưu kết quả.");
    } finally {
      setActionLoading(false);
    }
  };

  // Submit direct group stage athlete score (for Direct Score Shootout mode)
  const handleSaveGroupScore = async (athleteId: string, score: number) => {
    if (!selectedTournament) return;
    try {
      const scores = selectedTournament.athleteScores || {};
      const updatedScores = { ...scores, [athleteId]: score };
      await updateDoc(doc(db, "versus_tournaments", selectedTournament.id), {
        athleteScores: updatedScores
      });
    } catch (err) {
      console.error("Error saving group score:", err);
      alert("Lỗi khi lưu điểm.");
    }
  };

  // Delete Cup Tournament
  const handleDeleteTournament = async (tournId: string) => {
    if (!confirm(language === "en" 
      ? "Are you sure you want to delete this Match Play Cup? This will clear all group standings and match history." 
      : "Bạn có chắc chắn muốn xóa Cúp Đối Kháng này? Thao tác này sẽ xóa sạch toàn bộ lịch sử đấu và bảng điểm.")) {
      return;
    }

    setActionLoading(true);
    try {
      const q = query(collection(db, "versus_matches"), where("versusTournamentId", "==", tournId));
      const matchSnaps = await getDocs(q);
      const deletePromises: Promise<any>[] = [];
      matchSnaps.forEach((m) => {
        deletePromises.push(deleteDoc(doc(db, "versus_matches", m.id)));
      });

      deletePromises.push(deleteDoc(doc(db, "versus_tournaments", tournId)));
      deletePromises.push(deleteDoc(doc(db, "tournaments", tournId)));
      deletePromises.push(deleteDoc(doc(db, "vsc_tournament_athletes", tournId)));
      deletePromises.push(deleteDoc(doc(db, "vsc_tournament_team_athletes", tournId)));
      deletePromises.push(deleteDoc(doc(db, "vsc_tournament_input_athletes", tournId)));
      deletePromises.push(deleteDoc(doc(db, "vsc_tournament_team_input_athletes", tournId)));
      deletePromises.push(deleteDoc(doc(db, "vsc_tournament_master_athletes", tournId)));
      deletePromises.push(deleteDoc(doc(db, "vsc_tournament_team_master_athletes", tournId)));
      deletePromises.push(deleteDoc(doc(db, "vsc_tournament_clubs", tournId)));

      await Promise.all(deletePromises);

      setSelectedTournament(null);
    } catch (err) {
      console.error("Error deleting tournament:", err);
      alert("Đã xảy ra lỗi khi xóa giải đấu.");
    } finally {
      setActionLoading(false);
    }
  };

  // Filtered list of athletes in creation panel
  const filteredAthletesForSelection = useMemo(() => {
    return cupAthletes.filter((ath) => {
      const matchSearch = ath.name.toLowerCase().includes(athleteSearchQuery.toLowerCase()) || 
                          ath.team.toLowerCase().includes(athleteSearchQuery.toLowerCase());
      return matchSearch;
    });
  }, [cupAthletes, athleteSearchQuery]);

  // Reusable component to render match card in visual tree
  const renderMatchCard = (match: VersusMatch) => {
    const isCompleted = match.status === "completed";
    const pAWon = isCompleted && match.winnerId === match.playerA.id;
    const pBWon = isCompleted && match.winnerId === match.playerB.id;

    return (
      <div key={match.id} className="p-3 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-xs w-full text-left flex flex-col gap-1.5">
        {/* Player A */}
        <div className="flex justify-between items-center py-1">
          <div className="flex items-center gap-2 truncate">
            {match.playerA.id ? renderAthleteAvatar(match.playerA.id, match.playerA.name) : (
              <div className="w-5 h-5 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-[9px] font-bold text-slate-400 shrink-0 border border-slate-200 dark:border-slate-800">?</div>
            )}
            <div className="min-w-0">
              <span 
                className={`text-xs truncate max-w-[100px] font-bold cursor-pointer hover:text-rose-500 transition-all flex items-center gap-1 ${
                  pAWon ? "text-emerald-500 font-extrabold" : "text-slate-700 dark:text-slate-300"
                }`}
                onClick={() => {
                  if (match.playerA.id && (window as any).triggerViewAthleteProfile) {
                    (window as any).triggerViewAthleteProfile(match.playerA.id);
                  }
                }}
              >
                <span>{match.playerA.name || "TBD"}</span>
                {match.playerA.id && (
                  <span className="text-[8px] font-mono text-slate-450 dark:text-slate-500 shrink-0">
                    ({match.playerA.id.replace("CUP-", "")})
                  </span>
                )}
              </span>
            </div>
          </div>
          <span className="font-mono text-[11px] font-black shrink-0 ml-1">
            {match.playerA.score !== null ? `${match.playerA.score}đ` : "---"}
          </span>
        </div>
        <div className="h-px bg-slate-100 dark:bg-slate-800/50"></div>
        {/* Player B */}
        <div className="flex justify-between items-center py-1">
          <div className="flex items-center gap-2 truncate">
            {match.playerB.id ? renderAthleteAvatar(match.playerB.id, match.playerB.name) : (
              <div className="w-5 h-5 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-[9px] font-bold text-slate-400 shrink-0 border border-slate-200 dark:border-slate-800">?</div>
            )}
            <div className="min-w-0">
              <span 
                className={`text-xs truncate max-w-[100px] font-bold cursor-pointer hover:text-rose-500 transition-all flex items-center gap-1 ${
                  pBWon ? "text-emerald-500 font-extrabold" : "text-slate-700 dark:text-slate-300"
                }`}
                onClick={() => {
                  if (match.playerB.id && (window as any).triggerViewAthleteProfile) {
                    (window as any).triggerViewAthleteProfile(match.playerB.id);
                  }
                }}
              >
                <span>{match.playerB.name || "TBD"}</span>
                {match.playerB.id && (
                  <span className="text-[8px] font-mono text-slate-450 dark:text-slate-500 shrink-0">
                    ({match.playerB.id.replace("CUP-", "")})
                  </span>
                )}
              </span>
            </div>
          </div>
          <span className="font-mono text-[11px] font-black shrink-0 ml-1">
            {match.playerB.score !== null ? `${match.playerB.score}đ` : "---"}
          </span>
        </div>

        {canScoreCup && coordinateMode && !!match.playerA?.id && !!match.playerB?.id && (
          <button
            type="button"
            onClick={() => {
              setScoringMatch(match);
              setScoreA(match.playerA.score !== null ? String(match.playerA.score) : "");
              setScoreB(match.playerB.score !== null ? String(match.playerB.score) : "");
            }}
            className="w-full mt-2 py-1 text-[9px] font-black text-indigo-600 bg-indigo-50 hover:bg-indigo-100/80 rounded-lg cursor-pointer border-none animate-pulse"
          >
            {isCompleted ? "Sửa" : "Nhập điểm"}
          </button>
        )}
      </div>
    );
  };

  return (
    <div className="flex flex-col gap-6 animate-fadeIn pb-12">
      {loading ? (
        <div className="flex flex-col items-center justify-center py-20 gap-3 text-slate-400 animate-pulse">
          <div className="w-10 h-10 border-4 border-rose-500/20 border-t-rose-500 rounded-full animate-spin"></div>
          <span className="text-xs font-bold font-mono tracking-wider uppercase">Loading database...</span>
        </div>
      ) : !selectedTournament ? (
        isCreatingNewCup ? (
          /* Create Cup Panel (If selectedTournament is null & isCreatingNewCup is true) */
          <VsCreateCupPanel actionLoading={actionLoading} athleteSearchQuery={athleteSearchQuery} athletes={athletes} athletesPerGroup={athletesPerGroup} cupAthletes={cupAthletes} filteredAthletesForSelection={filteredAthletesForSelection} groupFinalOption={groupFinalOption} groupShotsCount={groupShotsCount} groupStageFormat={groupStageFormat} handleCreateTournament={handleCreateTournament} isAdmin={isAdmin} isCompressingBanner={isCompressingBanner} isCompressingLogo={isCompressingLogo} knockoutFormat={knockoutFormat} knockoutShotsCount={knockoutShotsCount} language={language} matches={matches} newAvatarUrl={newAvatarUrl} newBannerUrl={newBannerUrl} newEndDate={newEndDate} newLocation={newLocation} newNumGroups={newNumGroups} newQualifiers={newQualifiers} newRules={newRules} newStartDate={newStartDate} newTournName={newTournName} semiDrawOption={semiDrawOption} setAthleteSearchQuery={setAthleteSearchQuery} setAthletesPerGroup={setAthletesPerGroup} setCupAthletes={setCupAthletes} setGroupFinalOption={setGroupFinalOption} setGroupShotsCount={setGroupShotsCount} setGroupStageFormat={setGroupStageFormat} setIsAddManualModalOpen={setIsAddManualModalOpen} setIsAddSystemAthleteModalOpen={setIsAddSystemAthleteModalOpen} setIsCompressingBanner={setIsCompressingBanner} setIsCompressingLogo={setIsCompressingLogo} setIsCreatingNewCup={setIsCreatingNewCup} setKnockoutFormat={setKnockoutFormat} setKnockoutShotsCount={setKnockoutShotsCount} setManualFormAvatarUrl={setManualFormAvatarUrl} setManualFormCategory={setManualFormCategory} setManualFormCountry={setManualFormCountry} setManualFormCountryCode={setManualFormCountryCode} setManualFormDob={setManualFormDob} setManualFormDuplicateSysMatch={setManualFormDuplicateSysMatch} setManualFormEmail={setManualFormEmail} setManualFormGender={setManualFormGender} setManualFormHometown={setManualFormHometown} setManualFormId={setManualFormId} setManualFormIdCard={setManualFormIdCard} setManualFormIsPrimary={setManualFormIsPrimary} setManualFormName={setManualFormName} setManualFormProvince={setManualFormProvince} setManualFormStatus={setManualFormStatus} setManualFormTeam={setManualFormTeam} setManualFormValidationErr={setManualFormValidationErr} setNewAvatarUrl={setNewAvatarUrl} setNewBannerUrl={setNewBannerUrl} setNewEndDate={setNewEndDate} setNewLocation={setNewLocation} setNewNumGroups={setNewNumGroups} setNewQualifiers={setNewQualifiers} setNewRules={setNewRules} setNewStartDate={setNewStartDate} setNewTournName={setNewTournName} setSemiDrawOption={setSemiDrawOption} />
        ) : (
          /* Render Lobby / List of Cup Tournaments */
          <VsCupList isAdmin={isAdmin} language={language} onSelectTournament={onSelectTournament} setCupAthletes={setCupAthletes} setIsCreatingNewCup={setIsCreatingNewCup} setNewTournName={setNewTournName} setSelectedTournament={setSelectedTournament} tournaments={tournaments} triggerDeleteTournamentConfirm={triggerDeleteTournamentConfirm} />
        )
      ) : (
        /* Cup Match Center & Dashboard (when selectedTournament is NOT null) */
        <div className="flex flex-col gap-6">
          {/* Top Header Selector Panel */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-5 shadow-sm">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
              <div className="flex flex-col gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    setSelectedTournament(null);
                    if (onSelectTournament) {
                      onSelectTournament("");
                    }
                  }}
                  className="w-fit px-3 py-1.5 bg-slate-100 hover:bg-slate-200 dark:bg-slate-850 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 text-[10px] font-black rounded-lg border-none flex items-center gap-1 cursor-pointer transition-colors"
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                  {language === "en" ? "Back to Opponent Hall" : "Quay lại Sảnh Đối Kháng"}
                </button>
                <h1 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white flex items-center gap-2 uppercase tracking-tight">
                  <Trophy className="w-7 h-7 text-rose-500 animate-pulse shrink-0" />
                  {selectedTournament.name}
                </h1>
                <p className="text-xs text-gray-400 dark:text-gray-500">
                  {language === "en" 
                    ? "Tournament Dashboard & Bracket for match play cup" 
                    : "Bảng điều phối và sơ đồ thi đấu đối kháng cho giải đấu: " + selectedTournament.name}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-3 w-full sm:w-auto">
                {canScoreCup && (
                  <button
                    type="button"
                    onClick={() => setCoordinateMode(!coordinateMode)}
                    className={`px-4 py-2 text-xs font-black shadow-sm rounded-xl flex items-center gap-1.5 cursor-pointer shrink-0 border-none transition-all active:scale-95 ${
                      coordinateMode 
                        ? "bg-amber-500 hover:bg-amber-600 text-white" 
                        : "bg-indigo-600 hover:bg-indigo-700 text-white animate-pulse"
                    }`}
                  >
                    {coordinateMode ? (
                      <>
                        <Check className="w-3.5 h-3.5" />
                        <span>👁️ {language === "en" ? "Spectator Mode" : "Chế độ người xem"}</span>
                      </>
                    ) : (
                      <>
                        <Edit3 className="w-3.5 h-3.5" />
                        <span>⚙️ {language === "en" ? "Coordinate" : "Điều phối Đối Kháng"}</span>
                      </>
                    )}
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Tournament Live Chat & Announcements - Always Visible under Name & Coordinate */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-5 shadow-sm text-left">
            <ChatWidget
              roomId={`versus-${selectedTournament.id}`}
              roomType="tournament_live"
              title={language === "en" ? "Cup Official Live Chat" : "Trò chuyện & Bản tin Cúp đối kháng"}
              subtitle={selectedTournament.name}
              currentUser={auth.currentUser}
              language={language as "en" | "vi"}
              isBtcOrAdmin={isAdmin}
              defaultExpanded={true}
              maxHeight="280px"
              systemAthletes={vscSystemAthletes}
              systemClubs={clubs}
              onViewAthleteProfile={(name) => {
                if ((window as any).triggerViewAthleteProfile) {
                  (window as any).triggerViewAthleteProfile(name);
                }
              }}
            />
          </div>

          {/* Tabs header & Action Buttons */}
          <div className="flex flex-col md:flex-row justify-between items-stretch md:items-center gap-3 bg-slate-100 dark:bg-slate-950 p-1.5 rounded-2xl border border-slate-200 dark:border-slate-800">
            <div className="flex gap-2 flex-1 md:flex-none">
              <button
                type="button"
                onClick={() => setActiveSubTab("group_stage")}
                className={`flex-1 md:flex-none px-4 py-2.5 text-xs font-black rounded-xl transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                  activeSubTab === "group_stage"
                    ? "bg-white dark:bg-slate-800 text-rose-600 dark:text-rose-400 shadow-sm"
                    : "text-slate-600 dark:text-slate-400 hover:text-slate-900"
                }`}
              >
                <Users className="w-4 h-4" />
                {selectedTournament.groupStageFormat === "score_shootout" ? (language === "en" ? "Group Stage Scores" : "Bảng Điểm Vòng Bảng") : (language === "en" ? "Group Stage Standings" : "Bảng Xếp Hạng Vòng Bảng")}
              </button>

              <button
                type="button"
                onClick={() => setActiveSubTab("knockout")}
                className={`flex-1 md:flex-none px-4 py-2.5 text-xs font-black rounded-xl transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                  activeSubTab === "knockout"
                    ? "bg-white dark:bg-slate-800 text-rose-600 dark:text-rose-400 shadow-sm"
                    : "text-slate-600 dark:text-slate-400 hover:text-slate-900"
                }`}
              >
                <Sword className="w-4 h-4" />
                {language === "en" ? "Knockout Bracket" : "Nhánh Đấu Loại Trực Tiếp"}
              </button>
            </div>

            <div className="flex items-center gap-2 justify-end">
              {/* Generate Knockout bracket trigger */}
              {isAdmin && coordinateMode && selectedTournament.status === "group_stage" && (
                <button
                  type="button"
                  onClick={triggerGenerateKnockoutConfirm}
                  disabled={actionLoading}
                  className="px-4 py-2.5 text-xs font-black text-white bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 shadow-md rounded-xl flex items-center gap-1.5 cursor-pointer border-none transition-all"
                >
                  {actionLoading ? (
                    <div className="w-4 h-4 border-2 border-white/20 border-t-white rounded-full animate-spin"></div>
                  ) : (
                    <Award className="w-4 h-4 text-yellow-350 fill-yellow-350/10" />
                  )}
                  {language === "en" ? "Advance to Knockout" : "Sinh Nhánh Knockout"}
                </button>
              )}

              {isAdmin && coordinateMode && (
                <button
                  type="button"
                  onClick={() => triggerDeleteTournamentConfirm(selectedTournament.id)}
                  disabled={actionLoading}
                  className="px-3.5 py-2.5 text-xs font-black text-rose-600 bg-rose-50 hover:bg-rose-100 rounded-xl cursor-pointer border-none flex items-center gap-1"
                  title={language === "en" ? "Delete Cup" : "Xóa giải đấu Cúp này"}
                >
                  <Trash2 className="w-4 h-4 text-rose-500" />
                  {language === "en" ? "Delete" : "Xóa"}
                </button>
              )}
            </div>
          </div>

          {/* Sub-tab 1: Group Stage (Bảng Đấu Soccer Table Style) */}
          {activeSubTab === "group_stage" && (
            <VsGroupStage coordinateMode={coordinateMode} groupStandings={groupStandings} handleSaveGroupScore={handleSaveGroupScore} isAdmin={canScoreCup} language={language} matches={matches} renderAthleteAvatar={renderAthleteAvatar} selectedGroupFilter={selectedGroupFilter} selectedTournament={selectedTournament} setScoreA={setScoreA} setScoreB={setScoreB} setScoringMatch={setScoringMatch} setSelectedGroupFilter={setSelectedGroupFilter} />
          )}

          {/* Sub-tab 2: Knockout Bracket Tree view */}
          {activeSubTab === "knockout" && (
            <VsKnockout actionLoading={actionLoading} coordinateMode={coordinateMode} handleDrawSemifinals={handleDrawSemifinals} isAdmin={canScoreCup} language={language} matches={matches} renderAthleteAvatar={renderAthleteAvatar} renderMatchCard={renderMatchCard} selectedTournament={selectedTournament} semiPlayers={semiPlayers} setScoreA={setScoreA} setScoreB={setScoreB} setScoringMatch={setScoringMatch} />
          )}
        </div>
      )}

      {/* Match Result Scoring Modal Popup overlay */}
      <VsScoreMatchModal actionLoading={actionLoading} handleSaveMatchScore={handleSaveMatchScore} language={language} scoreA={scoreA} scoreB={scoreB} scoringMatch={scoringMatch} selectedTournament={selectedTournament} setScoreA={setScoreA} setScoreB={setScoreB} setScoringMatch={setScoringMatch} setSuddenDeathWinner={setSuddenDeathWinner} suddenDeathWinner={suddenDeathWinner} />

      {/* 1. Modal Thêm Hồ Sơ Vận Động Viên Mới */}
      <VsAddManualModal clubs={clubs} cupAthletes={cupAthletes} handleAddVscToCup={handleAddVscToCup} handleLoadCloudProfile={handleLoadCloudProfile} handleSaveManualProfile={handleSaveManualProfile} isAddManualModalOpen={isAddManualModalOpen} language={language} manualFormAvatarUrl={manualFormAvatarUrl} manualFormCategory={manualFormCategory} manualFormCountry={manualFormCountry} manualFormCountryCode={manualFormCountryCode} manualFormDob={manualFormDob} manualFormDuplicateSysMatch={manualFormDuplicateSysMatch} manualFormEmail={manualFormEmail} manualFormGender={manualFormGender} manualFormHometown={manualFormHometown} manualFormId={manualFormId} manualFormIdCard={manualFormIdCard} manualFormIsPrimary={manualFormIsPrimary} manualFormName={manualFormName} manualFormProvince={manualFormProvince} manualFormStatus={manualFormStatus} manualFormTeam={manualFormTeam} manualFormValidationErr={manualFormValidationErr} setIsAddManualModalOpen={setIsAddManualModalOpen} setManualFormAvatarUrl={setManualFormAvatarUrl} setManualFormCategory={setManualFormCategory} setManualFormCountry={setManualFormCountry} setManualFormCountryCode={setManualFormCountryCode} setManualFormDob={setManualFormDob} setManualFormDuplicateSysMatch={setManualFormDuplicateSysMatch} setManualFormEmail={setManualFormEmail} setManualFormGender={setManualFormGender} setManualFormHometown={setManualFormHometown} setManualFormId={setManualFormId} setManualFormIdCard={setManualFormIdCard} setManualFormIsPrimary={setManualFormIsPrimary} setManualFormName={setManualFormName} setManualFormProvince={setManualFormProvince} setManualFormStatus={setManualFormStatus} setManualFormTeam={setManualFormTeam} setManualFormValidationErr={setManualFormValidationErr} vscSystemAthletes={vscSystemAthletes} />

      {/* 2. Modal Thêm VĐV Hệ Thống */}
      <VsAddSystemAthleteModal athletes={athletes} cupAthletes={cupAthletes} handleAddVscToCup={handleAddVscToCup} isAddSystemAthleteModalOpen={isAddSystemAthleteModalOpen} language={language} setIsAddSystemAthleteModalOpen={setIsAddSystemAthleteModalOpen} setSysAthCategories={setSysAthCategories} setSysAthIsPrimary={setSysAthIsPrimary} setSystemAthleteSearchTerm={setSystemAthleteSearchTerm} sysAthCategories={sysAthCategories} sysAthIsPrimary={sysAthIsPrimary} systemAthleteSearchTerm={systemAthleteSearchTerm} vscSystemAthletes={vscSystemAthletes} />

      {/* Reusable Viewport Center Confirmation Modal Portal */}
      {confirmModal && typeof document !== "undefined" && createPortal(
        <div 
          className="fixed inset-0 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 z-[10000] animate-fadeIn text-slate-800 dark:text-slate-100"
          onClick={() => setConfirmModal(null)}
        >
          <div 
            className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl max-w-sm w-full p-6 shadow-2xl flex flex-col gap-4 animate-scaleUp text-left"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start gap-3">
              <div className={`p-2.5 rounded-xl shrink-0 ${confirmModal.isDanger ? 'bg-red-50 dark:bg-red-950/30 text-red-600' : 'bg-amber-50 dark:bg-amber-950/30 text-amber-600'}`}>
                {confirmModal.isDanger ? <Trash2 className="w-5 h-5" /> : <Award className="w-5 h-5" />}
              </div>
              <div className="flex-1 min-w-0">
                <h3 className="text-sm font-black text-slate-900 dark:text-white uppercase tracking-tight">
                  {confirmModal.title}
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1.5 leading-relaxed font-semibold">
                  {confirmModal.message}
                </p>
              </div>
            </div>

            <div className="flex gap-2.5 justify-end mt-2 pt-3 border-t border-slate-100 dark:border-slate-800">
              <button
                type="button"
                onClick={() => setConfirmModal(null)}
                className="px-4 py-2 text-xs font-bold text-slate-500 hover:text-slate-700 bg-transparent rounded-lg cursor-pointer border-none"
              >
                {confirmModal.cancelText || (language === "en" ? "Cancel" : "Hủy")}
              </button>
              <button
                type="button"
                onClick={confirmModal.onConfirm}
                className={`px-4.5 py-2 text-xs font-black text-white rounded-lg cursor-pointer border-none shadow-sm transition-transform active:scale-95 ${
                  confirmModal.isDanger 
                    ? "bg-red-600 hover:bg-red-700" 
                    : "bg-emerald-600 hover:bg-emerald-700"
                }`}
              >
                {confirmModal.confirmText || (language === "en" ? "Confirm" : "Xác nhận")}
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}
    </div>
  );
};
