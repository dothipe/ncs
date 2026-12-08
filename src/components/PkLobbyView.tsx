import React, { useState, useEffect, useMemo, useRef, useCallback } from "react";
import { createPortal } from "react-dom";
import { motion, AnimatePresence } from "motion/react";
import { 
  Trophy, 
  Sword, 
  Plus, 
  MapPin, 
  Calendar, 
  Clock, 
  Award, 
  Shield, 
  User, 
  Users, 
  Check, 
  X, 
  Play, 
  ChevronRight, 
  Search, 
  Flame, 
  ChevronUp, 
  CheckCircle,
  HelpCircle,
  TrendingUp,
  AlertCircle,
  AlertTriangle,
  Target,
  Trash2,
  Eye,
  Lock,
  Key,
  UserCheck,
  Tv,
  ExternalLink,
  Video,
  VideoOff,
  Share2
} from "lucide-react";
import { useLanguage } from "../context/LanguageContext";
import { showToast } from "../utils/toast";
import { PKChallenge, Athlete, SystemClub } from "../types";
import { PkDashboardHome } from "./PkDashboardHome";
import { lazyNamed, useOpenedOnce } from "../utils/lazyComponent";
// Hộp thoại hồ sơ VĐV / CLB chỉ tải code khi được mở
const AthleteProfileModal = lazyNamed<typeof import("./AthleteProfileModal").AthleteProfileModal>(() => import("./AthleteProfileModal"), "AthleteProfileModal", null);
const VscSystemClubsDirectory = lazyNamed<typeof import("./VscSystemClubsDirectory").VscSystemClubsDirectory>(() => import("./VscSystemClubsDirectory"), "VscSystemClubsDirectory", null);
import { ChatWidget } from "./ChatWidget";
import { SmartGuideTrigger } from "./GuidesView";
import { db } from "../firebase";
import { 
  collection, 
  addDoc, 
  updateDoc, 
  doc, 
  onSnapshot, 
  query, 
  orderBy, 
  getDoc,
  deleteDoc,
  arrayUnion,
  arrayRemove
} from "firebase/firestore";
import { subscribeToVscSystemAthletes, subscribeToVscSystemClubs, subscribeToTournamentsList } from "../lib/firebaseService";
import { sendNotification } from "../lib/notificationService";
import { getLatestAvatar } from "../utils/avatarHelpers";
import { getVscTitleAndBadge, getChallengeTargetLabel } from "../lib/vscPointsHelper";
import { settlePkWager } from "../lib/pkSettlement";

import { cleanFacebookUrlForEmbed } from "../utils/facebook";
import { PkCreateChallengeModal, PkEditChallengeModal, PkDeleteChallengeConfirm, PkCancelRequestConfirm, PkDeleteSetConfirm, PkChallengeDetailModal, PkUpdateVideoModal, PkTouchAnnouncement, PkSignConfirmModal, PkAcceptChallengeModal, PkNewApplicantNotice, PkRejectionNotice, PkApprovedNotice } from "./PkLobbyModals";

// Component to display warning when user inputs a redirecting Facebook share URL
import { FacebookUrlWarning } from "./FacebookUrlWarning";
import { PkArenaView, PkLobbyList, PkEloLeaderboard, PkHistoryList } from "./PkLobbySections";

interface PkLobbyViewProps {
  currentUser: any;
  onOpenAuthModal: () => void;
  activeChallengeId?: string | null;
  onClearActiveChallengeId?: () => void;
  activeSubTab?: "dashboard" | "lobby" | "leaderboard" | "history" | null;
  onSubTabChange?: (subTab: "dashboard" | "lobby" | "leaderboard" | "history") => void;
  editChallengeId?: string | null;
  onClearEditChallengeId?: () => void;
  onViewClubHub?: (club: any) => void;
  autoOpenCreateModal?: boolean;
  onClearAutoOpenCreateModal?: () => void;
}

export const PkLobbyView: React.FC<PkLobbyViewProps> = ({ 
  currentUser, 
  onOpenAuthModal,
  activeChallengeId,
  onClearActiveChallengeId,
  activeSubTab: controlledActiveSubTab,
  onSubTabChange,
  editChallengeId,
  onClearEditChallengeId,
  onViewClubHub,
  autoOpenCreateModal,
  onClearAutoOpenCreateModal
}) => {
  const { language } = useLanguage();
  const [internalSubTab, setInternalSubTab] = useState<"dashboard" | "lobby" | "leaderboard" | "history">("dashboard");
  const [leaderboardSubTab, setLeaderboardSubTab] = useState<"personal" | "club" | "vsc">("personal");
  const activeSubTab = controlledActiveSubTab || internalSubTab;

  const setActiveSubTab = useCallback((tab: "dashboard" | "lobby" | "leaderboard" | "history") => {
    setInternalSubTab(tab);
    onSubTabChange?.(tab);
  }, [onSubTabChange]);
  const [challenges, setChallenges] = useState<PKChallenge[]>([]);
  const [systemAthletes, setSystemAthletes] = useState<Athlete[]>([]);
  const [systemClubs, setSystemClubs] = useState<SystemClub[]>([]);
  const [loading, setLoading] = useState(true);

  const [selectedProfileAthlete, setSelectedProfileAthlete] = useState<Athlete | null>(null);
  const profileModalMounted = useOpenedOnce(selectedProfileAthlete !== null);
  const [onlineTournaments, setOnlineTournaments] = useState<any[]>([]);

  // Accept PK Challenge Flow state (PIN / Password input modal or Confirmation modal)
  const [activeAcceptChallenge, setActiveAcceptChallenge] = useState<PKChallenge | null>(null);
  const [acceptPinInput, setAcceptPinInput] = useState("");
  const [acceptError, setAcceptError] = useState("");

  // Live "Modal nổ" popup notifications when someone joins the current user's challenge
  const isFirstLoadRef = useRef(true);
  const prevActiveRequestsRef = useRef<Record<string, string[]>>({});
  const [newApplicantNotification, setNewApplicantNotification] = useState<{ challenge: PKChallenge; applicants: any[] } | null>(null);

  // Live "Modal nổ" rejection and approval notifications
  const [rejectionNotification, setRejectionNotification] = useState<{ items: { challengeTitle: string; challengerName: string }[] } | null>(null);
  const [approvedNotification, setApprovedNotification] = useState<{ items: { challengeTitle: string; challengerName: string; challengeId: string }[] } | null>(null);
  const appliedChallengesRef = useRef<Record<string, { title: string; challengerName: string }>>({});

  // Keep track of challenges that the user voluntarily cancelled joining, to suppress the "Kèo đấu bị từ chối" modal
  const selfCancelledChallengeIdsRef = useRef<Set<string>>(new Set());
  const [cancelRequestTarget, setCancelRequestTarget] = useState<PKChallenge | null>(null);

  // Club Hub modal state
  const [selectedClubHub, setSelectedClubHub] = useState<SystemClub | null>(null);

  // Subscribe to system tournaments list to calculate athlete achievements (no need to fetch heavy decoupled payloads)
  useEffect(() => {
    const unsub = subscribeToTournamentsList((list) => {
      setOnlineTournaments(list);
    }, false);
    return () => unsub();
  }, []);

  const handleViewAthleteProfile = (name: string, email?: string, athleteId?: string) => {
    let found: Athlete | undefined = undefined;
    
    // 1. If athleteId matches
    if (athleteId) {
      const cleanId = athleteId.trim().toLowerCase();
      found = systemAthletes.find(a => a.id && a.id.trim().toLowerCase() === cleanId);
    }
    
    // 2. If email matches
    if (!found && email) {
      const cleanEmail = email.trim().toLowerCase();
      found = systemAthletes.find(a => a.email && a.email.trim().toLowerCase() === cleanEmail);
    }
    
    // 3. If name matches (case-insensitive)
    if (!found && name) {
      const cleanName = name.trim().toLowerCase();
      found = systemAthletes.find(a => a.name && a.name.trim().toLowerCase() === cleanName);
    }
    
    if (found) {
      setSelectedProfileAthlete(found);
    } else {
      // Create a temporary profile so unlinked PK users can still be viewed elegantly!
      setSelectedProfileAthlete({
        id: athleteId || "TỰ DO",
        name: name,
        team: "Tự do",
        email: email || "",
        scores: {}
      });
    }
  };

  const handleProfileOrClubClick = (name: string, email?: string, athleteIdOrUid?: string) => {
    const cleanUid = athleteIdOrUid?.trim().toLowerCase();
    const cleanClubUid = cleanUid?.startsWith("club-") ? cleanUid.substring(5) : cleanUid;
    const cleanName = name?.trim().toLowerCase();
    const matchingClub = systemClubs.find(c => 
      (c.id && c.id.trim().toLowerCase() === cleanUid) ||
      (c.id && c.id.trim().toLowerCase() === cleanClubUid) ||
      (c.name && c.name.trim().toLowerCase() === cleanName)
    );
    if (matchingClub) {
      if (onViewClubHub) {
        onViewClubHub(matchingClub);
      } else {
        setSelectedClubHub(matchingClub);
      }
    } else {
      handleViewAthleteProfile(name, email, athleteIdOrUid);
    }
  };

  const getPlayerClubName = (name: string) => {
    const directClub = systemClubs.find(c => c.name?.trim().toLowerCase() === name.trim().toLowerCase());
    if (directClub) return directClub.name;

    const ath = systemAthletes.find(a => a.name?.trim().toLowerCase() === name.trim().toLowerCase());
    if (ath && ath.clubName) return ath.clubName;

    return null;
  };

  const handleClubClick = (clubName: string) => {
    const cleanName = clubName.trim().toLowerCase();
    const matchingClub = systemClubs.find(c => c.name?.trim().toLowerCase() === cleanName || c.id?.trim().toLowerCase() === cleanName);
    if (matchingClub) {
      if (onViewClubHub) {
        onViewClubHub(matchingClub);
      } else {
        setSelectedClubHub(matchingClub);
      }
    }
  };

  // Filter state
  const [searchQuery, setSearchQuery] = useState("");
  const [filterType, setFilterType] = useState<"all" | "solo_1v1" | "team_vs_team">("all");
  const [filterStatus, setFilterStatus] = useState<"all" | "open" | "accepted" | "ongoing">("all");

  // Create Challenge Modal state
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);

  useEffect(() => {
    if (autoOpenCreateModal) {
      setIsCreateModalOpen(true);
      onClearAutoOpenCreateModal?.();
    }
  }, [autoOpenCreateModal, onClearAutoOpenCreateModal]);
  const [formTitle, setFormTitle] = useState("");
  const [formType, setFormType] = useState<"solo_1v1" | "team_vs_team">("solo_1v1");
  const [formTeamSize, setFormTeamSize] = useState<number>(3);
  const [formRules, setFormRules] = useState("Tính theo Hiệp đấu (So sánh số hiệp thắng)");
  const [formDateTime, setFormDateTime] = useState("");
  const [formLocation, setFormLocation] = useState("VSC ONLINE");
  const [formDescription, setFormDescription] = useState("");
  const [formRefereeEmail, setFormRefereeEmail] = useState("");
  const [selectedAthleteId, setSelectedAthleteId] = useState("");
  const [selectedClubId, setSelectedClubId] = useState("");

  // Create Challenge Pin & Opponent designation states
  const [formPin, setFormPin] = useState("");
  const [formDesignateOpponent, setFormDesignateOpponent] = useState(false);
  const [formDesignatedOpponentAthleteId, setFormDesignatedOpponentAthleteId] = useState("");
  const [formDesignatedOpponentClubId, setFormDesignatedOpponentClubId] = useState("");

  // New challenge settings fields
  const [formDistance, setFormDistance] = useState("10m");
  const [formShotsPerSet, setFormShotsPerSet] = useState<number>(10);
  const [formSetsCountOption, setFormSetsCountOption] = useState<string>("3");
  const [formSetsCountCustom, setFormSetsCountCustom] = useState<string>("3");
  const [formWinMechanism, setFormWinMechanism] = useState<"by_sets" | "by_total_points" | "by_target_shots">("by_sets");
  const [formTargetType, setFormTargetType] = useState<"bia_muc_tieu" | "bia_giay_tinh_diem">("bia_muc_tieu");
  const [formTargetDetail, setFormTargetDetail] = useState<string>("Bia đường kính 4cm");
  const [formTargetTouchShots, setFormTargetTouchShots] = useState<number>(5);
  const [formVscWager, setFormVscWager] = useState<number>(0);

  // Edit Challenge Modal state
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [editingChallenge, setEditingChallenge] = useState<PKChallenge | null>(null);
  const [editTitle, setEditTitle] = useState("");
  const [editRules, setEditRules] = useState("");
  const [editLocation, setEditLocation] = useState("");
  const [editDateTime, setEditDateTime] = useState("");
  const [editDescription, setEditDescription] = useState("");
  const [editRefereeEmail, setEditRefereeEmail] = useState("");
  const [editDistance, setEditDistance] = useState("10m");
  const [editShotsPerSet, setEditShotsPerSet] = useState<number>(10);
  const [editSetsCountOption, setEditSetsCountOption] = useState("3");
  const [editSetsCountCustom, setEditSetsCountCustom] = useState("3");
  const [editWinMechanism, setEditWinMechanism] = useState<"by_sets" | "by_total_points" | "by_target_shots">("by_sets");
  const [editTargetType, setEditTargetType] = useState<"bia_muc_tieu" | "bia_giay_tinh_diem">("bia_muc_tieu");
  const [editTargetDetail, setEditTargetDetail] = useState<string>("Bia đường kính 4cm");
  const [editTargetTouchShots, setEditTargetTouchShots] = useState<number>(5);
  const [editType, setEditType] = useState<"solo_1v1" | "team_vs_team" | "">("solo_1v1");
  const [editTeamSize, setEditTeamSize] = useState<number>(3);
  const [editSelectedAthleteId, setEditSelectedAthleteId] = useState("");
  const [editSelectedClubId, setEditSelectedClubId] = useState("");
  const [editDesignateOpponent, setEditDesignateOpponent] = useState(false);
  const [editDesignatedOpponentAthleteId, setEditDesignatedOpponentAthleteId] = useState("");
  const [editDesignatedOpponentClubId, setEditDesignatedOpponentClubId] = useState("");
  const [editPin, setEditPin] = useState("");
  const [editVscWager, setEditVscWager] = useState<number>(0);

  // Live URL inputs and states
  const [formChallengerLiveUrl, setFormChallengerLiveUrl] = useState("");
  const [editChallengerLiveUrl, setEditChallengerLiveUrl] = useState("");
  const [editOpponentLiveUrl, setEditOpponentLiveUrl] = useState("");
  const [challengerUrlInput, setChallengerUrlInput] = useState("");
  const [opponentUrlInput, setOpponentUrlInput] = useState("");

  // Aspect ratio selectors for active Arena
  const [challengerRatio, setChallengerRatio] = useState<"9:16" | "16:9">("9:16");
  const [opponentRatio, setOpponentRatio] = useState<"9:16" | "16:9">("9:16");

  // Aspect ratio selectors for details modal
  const [detailChallengerRatio, setDetailChallengerRatio] = useState<"9:16" | "16:9">("9:16");
  const [detailOpponentRatio, setDetailOpponentRatio] = useState<"9:16" | "16:9">("9:16");

  // State variables for direct video link update popup in HISTORY tab
  const [updatingVideoChallenge, setUpdatingVideoChallenge] = useState<PKChallenge | null>(null);
  const [tempChallengerUrl, setTempChallengerUrl] = useState("");
  const [tempOpponentUrl, setTempOpponentUrl] = useState("");

  // Control collapse state for videos older than 15 days in details modal
  const [showDetailedVideos, setShowDetailedVideos] = useState(false);

  // Control collapse state for active Arena livestream/videos (default collapsed)
  const [showArenaVideos, setShowArenaVideos] = useState(false);

  // Opponent/Referee search & suggestion states
  const [formOpponentSearch, setFormOpponentSearch] = useState("");
  const [showFormOpponentSuggestions, setShowFormOpponentSuggestions] = useState(false);
  const [editOpponentSearch, setEditOpponentSearch] = useState("");
  const [showEditOpponentSuggestions, setShowEditOpponentSuggestions] = useState(false);

  const [formRefereeSearch, setFormRefereeSearch] = useState("");
  const [showFormRefereeSuggestions, setShowFormRefereeSuggestions] = useState(false);
  const [editRefereeSearch, setEditRefereeSearch] = useState("");
  const [showEditRefereeSuggestions, setShowEditRefereeSuggestions] = useState(false);

  // Filtered lists for suggestions
  const filteredFormAthletes = useMemo(() => {
    if (!formOpponentSearch) return [];
    const queryStr = formOpponentSearch.trim().toLowerCase();
    
    const selectedAth = systemAthletes.find(a => a.id === formDesignatedOpponentAthleteId);
    if (selectedAth && `${selectedAth.name} (vsc-${selectedAth.id})`.toLowerCase() === queryStr) {
      return [];
    }

    return systemAthletes
      .filter(a => a.id !== selectedAthleteId)
      .filter((a) => {
        const idStr = String(a.id || "").toLowerCase();
        const nameStr = String(a.name || "").toLowerCase();
        return idStr.includes(queryStr) || nameStr.includes(queryStr);
      })
      .slice(0, 8);
  }, [formOpponentSearch, systemAthletes, selectedAthleteId, formDesignatedOpponentAthleteId]);

  const filteredEditAthletes = useMemo(() => {
    if (!editOpponentSearch) return [];
    const queryStr = editOpponentSearch.trim().toLowerCase();

    const selectedAth = systemAthletes.find(a => a.id === editDesignatedOpponentAthleteId);
    if (selectedAth && `${selectedAth.name} (vsc-${selectedAth.id})`.toLowerCase() === queryStr) {
      return [];
    }

    return systemAthletes
      .filter(a => a.id !== editSelectedAthleteId)
      .filter((a) => {
        const idStr = String(a.id || "").toLowerCase();
        const nameStr = String(a.name || "").toLowerCase();
        return idStr.includes(queryStr) || nameStr.includes(queryStr);
      })
      .slice(0, 8);
  }, [editOpponentSearch, systemAthletes, editSelectedAthleteId, editDesignatedOpponentAthleteId]);

  const filteredFormReferees = useMemo(() => {
    if (!formRefereeSearch) return [];
    const queryStr = formRefereeSearch.trim().toLowerCase();

    const selectedRef = systemAthletes.find(a => a.email?.toLowerCase().trim() === formRefereeEmail.toLowerCase().trim());
    if (selectedRef && `${selectedRef.name} (${selectedRef.email || selectedRef.id})`.toLowerCase() === queryStr) {
      return [];
    }

    return systemAthletes
      .filter((a) => {
        const idStr = String(a.id || "").toLowerCase();
        const nameStr = String(a.name || "").toLowerCase();
        const emailStr = String(a.email || "").toLowerCase();
        return idStr.includes(queryStr) || nameStr.includes(queryStr) || emailStr.includes(queryStr);
      })
      .slice(0, 8);
  }, [formRefereeSearch, systemAthletes, formRefereeEmail]);

  const filteredEditReferees = useMemo(() => {
    if (!editRefereeSearch) return [];
    const queryStr = editRefereeSearch.trim().toLowerCase();

    const selectedRef = systemAthletes.find(a => a.email?.toLowerCase().trim() === editRefereeEmail.toLowerCase().trim());
    if (selectedRef && `${selectedRef.name} (${selectedRef.email || selectedRef.id})`.toLowerCase() === queryStr) {
      return [];
    }

    return systemAthletes
      .filter((a) => {
        const idStr = String(a.id || "").toLowerCase();
        const nameStr = String(a.name || "").toLowerCase();
        const emailStr = String(a.email || "").toLowerCase();
        return idStr.includes(queryStr) || nameStr.includes(queryStr) || emailStr.includes(queryStr);
      })
      .slice(0, 8);
  }, [editRefereeSearch, systemAthletes, editRefereeEmail]);

  const handleWinMechanismChange = (val: "by_sets" | "by_total_points" | "by_target_shots", currentTouchShots = 5) => {
    setFormWinMechanism(val);
    if (val === "by_target_shots") {
      setFormSetsCountOption("1");
      setFormSetsCountCustom("1");
      setFormTargetTouchShots(5);
      setFormShotsPerSet(20);
      setFormRules(language === "en" ? `Target Shots (First to reach 5 hits wins)` : `Bắn chạm 5 viên`);
    } else {
      // Revert to default 10 shots, 3 sets
      setFormSetsCountOption("3");
      setFormSetsCountCustom("3");
      setFormShotsPerSet(10);
      if (val === "by_sets") {
        setFormRules(language === "en" ? "Set-by-Set (Compare won rounds)" : "Tính theo Hiệp đấu (So sánh số hiệp thắng)");
      } else if (val === "by_total_points") {
        setFormRules(language === "en" ? "Cumulative Points (Sum of all sets)" : "Cộng tổng điểm (Cộng dồn tất cả các hiệp)");
      }
    }
  };

  const handleEditWinMechanismChange = (val: "by_sets" | "by_total_points" | "by_target_shots", currentTouchShots = 5) => {
    setEditWinMechanism(val);
    if (val === "by_target_shots") {
      setEditSetsCountOption("1");
      setEditSetsCountCustom("1");
      setEditTargetTouchShots(5);
      setEditShotsPerSet(20);
      setEditRules(language === "en" ? `Target Shots (First to reach 5 hits wins)` : `Bắn chạm 5 viên`);
    } else {
      // Revert to default 10 shots, 3 sets
      setEditSetsCountOption("3");
      setEditSetsCountCustom("3");
      setEditShotsPerSet(10);
      if (val === "by_sets") {
        setEditRules(language === "en" ? "Set-by-Set (Compare won rounds)" : "Tính theo Hiệp đấu (So sánh số hiệp thắng)");
      } else if (val === "by_total_points") {
        setEditRules(language === "en" ? "Cumulative Points (Sum of all sets)" : "Cộng tổng điểm (Cộng dồn tất cả các hiệp)");
      }
    }
  };

  const handleFormTargetTouchShotsChange = (val: number) => {
    setFormTargetTouchShots(val);
    if (formWinMechanism === "by_target_shots") {
      setFormRules(language === "en" ? `Target Shots (First to reach ${val} hits wins)` : `Bắn chạm ${val} viên`);
    }
  };

  const handleEditTargetTouchShotsChange = (val: number) => {
    setEditTargetTouchShots(val);
    if (editWinMechanism === "by_target_shots") {
      setEditRules(language === "en" ? `Target Shots (First to reach ${val} hits wins)` : `Bắn chạm ${val} viên`);
    }
  };

  // Selected completed challenge for detail pop-up modal
  const [selectedDetailChallenge, setSelectedDetailChallenge] = useState<PKChallenge | null>(null);

  // Delete challenge confirmation state (Two-Step validation)
  const [deleteChallengeId, setDeleteChallengeId] = useState<string | null>(null);
  const [deleteConfirmStep, setDeleteConfirmStep] = useState<number>(0); // 0 = closed, 1 = first check, 2 = final check

  // Delete individual set confirmation state
  const [deleteSetConfirmStep, setDeleteSetConfirmStep] = useState<number>(0); // 0 = closed, 1 = first warning, 2 = final warning
  const [deletingSetIndex, setDeletingSetIndex] = useState<number | null>(null);

  // Refs for tracking active challenge to prevent snapshot overwrite loop
  const activeArenaChallengeRef = React.useRef<PKChallenge | null>(null);

  // Arena state (active match detail view)
  const [activeArenaChallenge, setActiveArenaChallenge] = useState<PKChallenge | null>(null);

  // Tự quyết toán lại điểm cược nếu lần trước bị lỗi mạng (an toàn: mỗi trận chỉ quyết toán 1 lần)
  useEffect(() => {
    const c = activeArenaChallenge;
    if (!c || !currentUser) return;
    if (c.status !== "completed" || c.type !== "solo_1v1" || !((c.vscWager || 0) > 0)) return;
    const isParty = c.challengerUid === currentUser.uid || c.opponentUid === currentUser.uid ||
      (!!c.refereeEmail && c.refereeEmail.toLowerCase() === (currentUser.email || "").toLowerCase());
    if (!isParty) return;
    settlePkWager(c.id).catch((err) => console.warn("Quyết toán lại điểm cược VSC thất bại:", err));
  }, [activeArenaChallenge?.id, activeArenaChallenge?.status, currentUser?.uid]);

  // Score editing inside Arena
  const [challengerScoresInput, setChallengerScoresInput] = useState<number[]>([0, 0, 0]);
  const [opponentScoresInput, setOpponentScoresInput] = useState<number[]>([0, 0, 0]);

  // Shot tracking (true for hit, false for miss, null for unshot)
  const [challengerShotsInput, setChallengerShotsInput] = useState<(boolean | null)[][]>([]);
  const [opponentShotsInput, setOpponentShotsInput] = useState<(boolean | null)[][]>([]);

  // State for Touch Shots viewport-centered announcement modal
  const [touchAnnouncement, setTouchAnnouncement] = useState<{ name: string; target: number } | null>(null);
  const [hasShownTouchAnnouncement, setHasShownTouchAnnouncement] = useState(false);

  // Reset announcement tracking when active match changes
  useEffect(() => {
    setHasShownTouchAnnouncement(false);
    setTouchAnnouncement(null);
  }, [activeArenaChallenge?.id]);

  useEffect(() => {
    if (!activeArenaChallenge || activeArenaChallenge.winMechanism !== "by_target_shots" || hasShownTouchAnnouncement) {
      return;
    }
    // Only show live alerts during ongoing play, not for completed matches
    if (activeArenaChallenge.status === "completed") {
      return;
    }

    const target = Number(activeArenaChallenge.targetTouchShots);
    if (!target || target <= 0) return;

    // Check first round score
    const chScore = Number(challengerScoresInput[0]) || 0;
    const opScore = Number(opponentScoresInput[0]) || 0;

    // Do not alert if scores are still empty / untouched
    if (chScore === 0 && opScore === 0) {
      return;
    }

    if (chScore >= target) {
      setTouchAnnouncement({
        name: activeArenaChallenge.challengerName,
        target: target
      });
      setHasShownTouchAnnouncement(true);
    } else if (opScore >= target) {
      setTouchAnnouncement({
        name: activeArenaChallenge.opponentName || (language === "en" ? "Opponent" : "Đối thủ"),
        target: target
      });
      setHasShownTouchAnnouncement(true);
    }
  }, [challengerScoresInput, opponentScoresInput, activeArenaChallenge, hasShownTouchAnnouncement, language]);

  // Sync ref with state
  useEffect(() => {
    activeArenaChallengeRef.current = activeArenaChallenge;
  }, [activeArenaChallenge]);

  // Loading indicator / Toast message
  const [actionLoading, setActionLoading] = useState(false);
  const [isSignConfirmModalOpen, setIsSignConfirmModalOpen] = useState(false);

  // Lock scroll when any modal is open
  useEffect(() => {
    const isAnyModalOpen = isCreateModalOpen || isEditModalOpen || (deleteConfirmStep > 0) || (deleteSetConfirmStep > 0) || (selectedDetailChallenge !== null) || (touchAnnouncement !== null) || isSignConfirmModalOpen;
    if (isAnyModalOpen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [isCreateModalOpen, isEditModalOpen, deleteConfirmStep, deleteSetConfirmStep, selectedDetailChallenge, touchAnnouncement, isSignConfirmModalOpen]);

  // Subscribe to PK Challenges (Real-time updates)
  useEffect(() => {
    const q = query(collection(db, "vsc_pk_challenges"), orderBy("createdAt", "desc"));
    const unsubscribe = onSnapshot(q, (snap) => {
      const list: PKChallenge[] = [];
      snap.forEach((docSnap) => {
        list.push({ id: docSnap.id, ...docSnap.data() } as PKChallenge);
      });
      setChallenges(list);
      setLoading(false);

      // Check for new join requests to trigger "Modal nổ" for Challenger
      if (currentUser) {
        const currentRequestsMap: Record<string, string[]> = {};
        list.forEach((challenge) => {
          if (
            challenge.challengerUid === currentUser.uid &&
            challenge.status === "open" &&
            challenge.joinRequests &&
            challenge.joinRequests.length > 0
          ) {
            currentRequestsMap[challenge.id] = challenge.joinRequests.map(r => r.uid);
          }
        });

        if (!isFirstLoadRef.current) {
          list.forEach((challenge) => {
            if (
              challenge.challengerUid === currentUser.uid &&
              challenge.status === "open" &&
              challenge.joinRequests &&
              challenge.joinRequests.length > 0
            ) {
              const prevUids = prevActiveRequestsRef.current[challenge.id] || [];
              const currentUids = currentRequestsMap[challenge.id] || [];
              
              // Did anyone NEW request? OR is any uid present now that wasn't in prevUids?
              const hasNewRequest = currentUids.some(uid => !prevUids.includes(uid));
              if (hasNewRequest) {
                // Trigger modal with ALL current joinRequests for this challenge
                setNewApplicantNotification({
                  challenge,
                  applicants: challenge.joinRequests
                });
              }
            }
          });
        }
        prevActiveRequestsRef.current = currentRequestsMap;

        // Real-time application rejection checking
        const prevApplied = { ...appliedChallengesRef.current };
        const currentlyApplied: Record<string, { title: string; challengerName: string }> = {};

        list.forEach((challenge) => {
          const userApplied = challenge.joinRequests?.some(r => r.uid === currentUser.uid);
          if (userApplied && challenge.status === "open") {
            currentlyApplied[challenge.id] = {
              title: challenge.title || "Kèo đấu PK",
              challengerName: challenge.challengerName || "Chủ kèo"
            };
          }
        });

        if (isFirstLoadRef.current) {
          appliedChallengesRef.current = currentlyApplied;
        } else {
          const rejectionsThisTime: { challengeTitle: string; challengerName: string }[] = [];
          const approvalsThisTime: { challengeTitle: string; challengerName: string; challengeId: string }[] = [];

          Object.entries(prevApplied).forEach(([challengeId, infoVal]) => {
            const info = infoVal as { title: string; challengerName: string };
            if (!currentlyApplied[challengeId]) {
              // Skip if voluntarily cancelled by the user themselves
              if (selfCancelledChallengeIdsRef.current.has(challengeId)) {
                selfCancelledChallengeIdsRef.current.delete(challengeId);
                return;
              }
              const updatedChallenge = list.find(c => c.id === challengeId);

              if (!updatedChallenge) {
                // Challenge deleted or cancelled
                rejectionsThisTime.push({
                  challengeTitle: info.title,
                  challengerName: info.challengerName
                });
              } else if (updatedChallenge.status === "accepted") {
                // If it transitioned to accepted, check if currentUser was chosen
                if (updatedChallenge.opponentUid === currentUser.uid) {
                  approvalsThisTime.push({
                    challengeTitle: info.title,
                    challengerName: info.challengerName,
                    challengeId: updatedChallenge.id
                  });
                } else {
                  // Challenger chose someone else!
                  rejectionsThisTime.push({
                    challengeTitle: info.title,
                    challengerName: info.challengerName
                  });
                }
              } else {
                // Challenge still open but currentUser removed from requests (decline)
                rejectionsThisTime.push({
                  challengeTitle: info.title,
                  challengerName: info.challengerName
                });
              }
            }
          });

          if (rejectionsThisTime.length > 0) {
            setRejectionNotification(prev => ({
              items: [...(prev?.items || []), ...rejectionsThisTime]
            }));
          }

          if (approvalsThisTime.length > 0) {
            setApprovedNotification(prev => ({
              items: [...(prev?.items || []), ...approvalsThisTime]
            }));
          }

          appliedChallengesRef.current = currentlyApplied;
        }
      }
      isFirstLoadRef.current = false;

      // If user is currently in the arena, keep their arena challenge updated in real-time
      const activeChallenge = activeArenaChallengeRef.current;
      if (activeChallenge) {
        const updated = list.find((c) => c.id === activeChallenge.id);
        if (updated) {
          // Only update active challenge state if database contents actually differ
          if (JSON.stringify(updated) !== JSON.stringify(activeChallenge)) {
            setActiveArenaChallenge(updated);
          }
        }
      }
    }, (error) => {
      console.error("Error listening to challenges:", error);
      setLoading(false);
    });

    return () => unsubscribe();
  }, [currentUser?.uid, currentUser?.email]);

  // Auto cleanup expired/stale challenges based on criteria:
  // - Deletes "open" challenges 24h after the scheduled match time if not accepted.
  // - Deletes "accepted" or "ongoing" challenges 48h after the scheduled match time if not completed.
  useEffect(() => {
    if (challenges.length === 0) return;
    const now = Date.now();
    const toDelete: string[] = [];

    challenges.forEach((challenge) => {
      if (!challenge.id) return;
      const matchTime = challenge.dateTime ? new Date(challenge.dateTime).getTime() : null;
      if (!matchTime || isNaN(matchTime)) return;

      if (challenge.status === "open") {
        if (now - matchTime > 24 * 60 * 60 * 1000) {
          toDelete.push(challenge.id);
        }
      } else if (challenge.status === "accepted" || challenge.status === "ongoing") {
        if (now - matchTime > 48 * 60 * 60 * 1000) {
          toDelete.push(challenge.id);
        }
      }
    });

    if (toDelete.length > 0) {
      toDelete.forEach(async (id) => {
        try {
          await deleteDoc(doc(db, "vsc_pk_challenges", id));
          console.log(`Auto deleted expired/stale challenge: ${id}`);
        } catch (err) {
          console.error(`Error auto-deleting challenge ${id}:`, err);
        }
      });
    }
  }, [challenges]);

  // Subscribe to System Athletes to link profiles
  useEffect(() => {
    const unsubscribe = subscribeToVscSystemAthletes((athletesList) => {
      setSystemAthletes(athletesList);
    });
    return () => unsubscribe();
  }, []);

  // Subscribe to System Clubs to link profiles
  useEffect(() => {
    const unsubscribe = subscribeToVscSystemClubs((clubsList: any[]) => {
      setSystemClubs(clubsList);
    });
    return () => unsubscribe();
  }, []);

  // Find linked system athlete for current logged-in user
  const loggedInAthlete = useMemo(() => {
    if (!currentUser?.email) return null;
    return systemAthletes.find(
      (a) => a.email && a.email.trim().toLowerCase() === currentUser.email.toLowerCase()
    ) || null;
  }, [currentUser, systemAthletes]);

  // Find currently selected athlete in the creation form
  const selectedAthleteProfile = useMemo(() => {
    if (!selectedAthleteId) return loggedInAthlete;
    return systemAthletes.find(a => a.id === selectedAthleteId) || null;
  }, [selectedAthleteId, systemAthletes, loggedInAthlete]);

  const selectedAthleteVscPoints = useMemo(() => {
    if (!selectedAthleteProfile) return 0;
    return selectedAthleteProfile.vscPoints !== undefined ? selectedAthleteProfile.vscPoints : 0;
  }, [selectedAthleteProfile]);

  // Find currently selected athlete in the edit form
  const editSelectedAthleteProfile = useMemo(() => {
    if (!editSelectedAthleteId) return loggedInAthlete;
    return systemAthletes.find(a => a.id === editSelectedAthleteId) || null;
  }, [editSelectedAthleteId, systemAthletes, loggedInAthlete]);

  const editSelectedAthleteVscPoints = useMemo(() => {
    if (!editSelectedAthleteProfile) return 0;
    return editSelectedAthleteProfile.vscPoints !== undefined ? editSelectedAthleteProfile.vscPoints : 0;
  }, [editSelectedAthleteProfile]);

  // Find linked club for current logged-in user (either creator or member)
  const loggedInClubs = useMemo(() => {
    if (!currentUser?.uid) return [];
    return systemClubs.filter(
      (c) => c.leaderId === currentUser.uid || c.members?.some((m) => m.userId === currentUser.uid)
    );
  }, [currentUser, systemClubs]);

  // Initialize form defaults on open
  useEffect(() => {
    if (isCreateModalOpen) {
      if (loggedInAthlete) {
        setSelectedAthleteId(loggedInAthlete.id);
      } else if (systemAthletes.length > 0) {
        setSelectedAthleteId(systemAthletes[0].id);
      }
      if (loggedInClubs.length > 0) {
        setSelectedClubId(loggedInClubs[0].id);
      }
      
      // Default dates/times
      const tomorrow = new Date();
      tomorrow.setDate(tomorrow.getDate() + 1);
      tomorrow.setHours(19, 0, 0, 0);
      const tzoffset = tomorrow.getTimezoneOffset() * 60000;
      const localISOTime = (new Date(tomorrow.getTime() - tzoffset)).toISOString().slice(0, 16);
      setFormDateTime(localISOTime);
    }
  }, [isCreateModalOpen, loggedInAthlete, systemAthletes, loggedInClubs]);

  // Reset inputs when changing active arena matches
  useEffect(() => {
    setChallengerScoresInput([]);
    setOpponentScoresInput([]);
    setChallengerShotsInput([]);
    setOpponentShotsInput([]);
    setChallengerUrlInput(activeArenaChallenge?.challengerLiveUrl || "");
    setOpponentUrlInput(activeArenaChallenge?.opponentLiveUrl || "");
  }, [activeArenaChallenge?.id]);

  // Sync arena input score states with the active arena data in real-time
  useEffect(() => {
    if (!activeArenaChallenge) return;

    // Sync live URLs
    setChallengerUrlInput(activeArenaChallenge.challengerLiveUrl || "");
    setOpponentUrlInput(activeArenaChallenge.opponentLiveUrl || "");

    const scores = activeArenaChallenge.scores;
    const finalSetsCount = scores?.challengerScores?.length || activeArenaChallenge.setsCount || 3;
    const finalShotsPerSet = activeArenaChallenge.shotsPerSet || 5;

    // 1. Get database scores
    const dbChScores = scores?.challengerScores || Array(finalSetsCount).fill(0);
    const dbOpScores = scores?.opponentScores || Array(finalSetsCount).fill(0);

    // Parse database shots
    let dbChShots: boolean[][] = [];
    let dbOpShots: boolean[][] = [];

    if (typeof scores?.challengerShots === "string" && scores.challengerShots !== "") {
      try {
        dbChShots = JSON.parse(scores.challengerShots);
      } catch (e) {
        dbChShots = Array(finalSetsCount).fill(null).map(() => Array(finalShotsPerSet).fill(null));
      }
    } else if (Array.isArray(scores?.challengerShots)) {
      dbChShots = scores.challengerShots as boolean[][];
    } else {
      dbChShots = Array(finalSetsCount).fill(null).map(() => Array(finalShotsPerSet).fill(null));
    }

    if (dbChShots.length === 0) {
      dbChShots = Array(finalSetsCount).fill(null).map(() => Array(finalShotsPerSet).fill(null));
    }

    if (typeof scores?.opponentShots === "string" && scores.opponentShots !== "") {
      try {
        dbOpShots = JSON.parse(scores.opponentShots);
      } catch (e) {
        dbOpShots = Array(finalSetsCount).fill(null).map(() => Array(finalShotsPerSet).fill(null));
      }
    } else if (Array.isArray(scores?.opponentShots)) {
      dbOpShots = scores.opponentShots as boolean[][];
    } else {
      dbOpShots = Array(finalSetsCount).fill(null).map(() => Array(finalShotsPerSet).fill(null));
    }

    if (dbOpShots.length === 0) {
      dbOpShots = Array(finalSetsCount).fill(null).map(() => Array(finalShotsPerSet).fill(null));
    }

    // 2. Decide what to sync to local state based on user role and permissions to avoid race conditions
    const isChallenger = currentUser?.uid === activeArenaChallenge.challengerUid;
    const isOpponent = currentUser?.uid === activeArenaChallenge.opponentUid;
    const hasReferee = !!(activeArenaChallenge.refereeEmail && activeArenaChallenge.refereeEmail.trim() !== "");
    
    const admins = ["vscvietnamslingshot@gmail.com", "nahnatofficial@gmail.com"];
    const isReferee = !!((activeArenaChallenge.refereeEmail && currentUser?.email && activeArenaChallenge.refereeEmail.toLowerCase() === currentUser.email.toLowerCase()) || (currentUser?.email && admins.includes(currentUser.email.toLowerCase())));

    const canEditCh = activeArenaChallenge.status !== "completed" && (isReferee || (!hasReferee && (isChallenger || isOpponent)));
    const canEditOp = activeArenaChallenge.status !== "completed" && (isReferee || (!hasReferee && (isChallenger || isOpponent)));

    if (canEditCh) {
      setChallengerScoresInput((prev) => {
        if (JSON.stringify(prev) !== JSON.stringify(dbChScores)) {
          return dbChScores;
        }
        return prev;
      });
      setChallengerShotsInput((prev) => {
        if (JSON.stringify(prev) !== JSON.stringify(dbChShots)) {
          return dbChShots;
        }
        return prev;
      });
    } else {
      setChallengerScoresInput((prev) => {
        if (JSON.stringify(prev) !== JSON.stringify(dbChScores)) {
          return dbChScores;
        }
        return prev;
      });
      setChallengerShotsInput((prev) => {
        if (JSON.stringify(prev) !== JSON.stringify(dbChShots)) {
          return dbChShots;
        }
        return prev;
      });
    }

    if (canEditOp) {
      setOpponentScoresInput((prev) => {
        if (JSON.stringify(prev) !== JSON.stringify(dbOpScores)) {
          return dbOpScores;
        }
        return prev;
      });
      setOpponentShotsInput((prev) => {
        if (JSON.stringify(prev) !== JSON.stringify(dbOpShots)) {
          return dbOpShots;
        }
        return prev;
      });
    } else {
      setOpponentScoresInput((prev) => {
        if (JSON.stringify(prev) !== JSON.stringify(dbOpScores)) {
          return dbOpScores;
        }
        return prev;
      });
      setOpponentShotsInput((prev) => {
        if (JSON.stringify(prev) !== JSON.stringify(dbOpShots)) {
          return dbOpShots;
        }
        return prev;
      });
    }
  }, [activeArenaChallenge, currentUser?.uid]);

  // Calculate stats dynamically for PK Leaderboard
  const pkLeaderboard = useMemo(() => {
    const stats: Record<string, { 
      id: string;
      uid: string; 
      name: string; 
      avatarUrl: string; 
      wins: number; 
      losses: number; 
      draws: number; 
      elo: number; 
      streak: number; 
      isClub?: boolean;
    }> = {};

    challenges.forEach((challenge) => {
      if (challenge.status !== "completed" || !challenge.scores) return;

      let challengerKey = challenge.challengerUid;
      let opponentKey = challenge.opponentUid;
      let finalChallengerName = challenge.challengerName;
      let finalChallengerAvatar = challenge.challengerAvatar || "";
      let finalOpponentName = challenge.opponentName || "Đối thủ";
      let finalOpponentAvatar = challenge.opponentAvatar || "";

      if (challenge.type === "team_vs_team") {
        const cleanChName = challenge.challengerName?.trim().toLowerCase();
        const cleanOpName = challenge.opponentName?.trim().toLowerCase();

        const matchChClub = systemClubs.find(c => c.name?.trim().toLowerCase() === cleanChName);
        const matchOpClub = systemClubs.find(c => c.name?.trim().toLowerCase() === cleanOpName);

        challengerKey = matchChClub ? `club-${matchChClub.id}` : `club-${challenge.challengerUid}`;
        opponentKey = matchOpClub ? `club-${matchOpClub.id}` : `club-${challenge.opponentUid}`;

        if (matchChClub) {
          finalChallengerName = matchChClub.name;
          if (matchChClub.logoUrl) finalChallengerAvatar = matchChClub.logoUrl;
        }
        if (matchOpClub) {
          finalOpponentName = matchOpClub.name;
          if (matchOpClub.logoUrl) finalOpponentAvatar = matchOpClub.logoUrl;
        }
      } else {
        challengerKey = challenge.challengerUid;
        opponentKey = challenge.opponentUid;
      }

      if (!challengerKey || !opponentKey) return;

      // Initialize if not exists
      if (!stats[challengerKey]) {
        stats[challengerKey] = { 
          id: challengerKey,
          uid: challenge.challengerUid, 
          name: finalChallengerName, 
          avatarUrl: finalChallengerAvatar, 
          wins: 0, 
          losses: 0, 
          draws: 0, 
          elo: 1000, 
          streak: 0,
          isClub: challenge.type === "team_vs_team"
        };
      }
      if (!stats[opponentKey]) {
        stats[opponentKey] = { 
          id: opponentKey,
          uid: challenge.opponentUid!, 
          name: finalOpponentName, 
          avatarUrl: finalOpponentAvatar, 
          wins: 0, 
          losses: 0, 
          draws: 0, 
          elo: 1000, 
          streak: 0,
          isClub: challenge.type === "team_vs_team"
        };
      }

      const scores = challenge.scores;
      const chScores = scores.challengerScores || [];
      const opScores = scores.opponentScores || [];
      const winMechanism = challenge.winMechanism || "by_sets";

      const chSum = chScores.reduce((a, b) => Number(a) + Number(b), 0);
      const opSum = opScores.reduce((a, b) => Number(a) + Number(b), 0);

      let chSetsWon = 0;
      let opSetsWon = 0;
      const len = Math.max(chScores.length, opScores.length);
      for (let i = 0; i < len; i++) {
        const chS = Number(chScores[i]) || 0;
        const opS = Number(opScores[i]) || 0;
        if (chS > opS) chSetsWon++;
        else if (opS > chS) opSetsWon++;
      }

      const isBySets = winMechanism === "by_sets";
      const challengerWin = isBySets ? (chSetsWon > opSetsWon) : (chSum > opSum);
      const opponentWin = isBySets ? (opSetsWon > chSetsWon) : (opSum > chSum);
      const draw = isBySets ? (chSetsWon === opSetsWon) : (chSum === opSum);

      // Simple ELO computation helper
      const rCh = stats[challengerKey].elo;
      const rOp = stats[opponentKey].elo;
      const expectedCh = 1 / (1 + Math.pow(10, (rOp - rCh) / 400));
      const expectedOp = 1 / (1 + Math.pow(10, (rCh - rOp) / 400));
      const K = 32;

      if (challengerWin) {
        // Challenger wins
        stats[challengerKey].wins += 1;
        stats[challengerKey].streak += 1;
        stats[opponentKey].losses += 1;
        stats[opponentKey].streak = 0;

        stats[challengerKey].elo = Math.round(rCh + K * (1 - expectedCh));
        stats[opponentKey].elo = Math.round(rOp + K * (0 - expectedOp));
      } else if (opponentWin) {
        // Opponent wins
        stats[opponentKey].wins += 1;
        stats[opponentKey].streak += 1;
        stats[challengerKey].losses += 1;
        stats[challengerKey].streak = 0;

        stats[opponentKey].elo = Math.round(rOp + K * (1 - expectedOp));
        stats[challengerKey].elo = Math.round(rCh + K * (0 - expectedCh));
      } else {
        // Draw
        stats[challengerKey].draws += 1;
        stats[opponentKey].draws += 1;

        stats[challengerKey].elo = Math.round(rCh + K * (0.5 - expectedCh));
        stats[opponentKey].elo = Math.round(rOp + K * (0.5 - expectedOp));
      }
    });

    return Object.values(stats).sort((a, b) => b.elo - a.elo);
  }, [challenges]);

  const filteredLeaderboard = useMemo(() => {
    if (leaderboardSubTab === "club") {
      return pkLeaderboard.filter(p => p.isClub);
    } else if (leaderboardSubTab === "vsc") {
      return systemAthletes.map(ath => {
        const personalStats = pkLeaderboard.find(p => p.name === ath.name || p.athleteId === ath.id);
        const pts = Math.min(1000, Math.max(0, ath.vscPoints !== undefined ? ath.vscPoints : 0));
        const eloScore = personalStats ? personalStats.elo : 1000;
        const totalScore = eloScore + pts;
        return {
          id: ath.id,
          uid: ath.id,
          athleteId: ath.id,
          name: ath.name,
          avatarUrl: ath.avatarUrl || ath.avatar,
          email: ath.email,
          elo: eloScore,
          vscPoints: pts,
          totalScore: totalScore,
          wins: personalStats?.wins || 0,
          draws: personalStats?.draws || 0,
          losses: personalStats?.losses || 0,
          streak: personalStats?.streak || 0,
          isClub: false
        };
      }).sort((a, b) => (b.totalScore || 0) - (a.totalScore || 0));
    } else {
      return pkLeaderboard.filter(p => !p.isClub);
    }
  }, [pkLeaderboard, leaderboardSubTab, systemAthletes]);

  // Handle Challenge Creation
  const handleCreateChallenge = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser) {
      onOpenAuthModal();
      return;
    }

    if (!formTitle.trim() || !formLocation.trim()) {
      alert(language === "en" ? "Please fill in all required fields!" : "Vui lòng điền đầy đủ tiêu đề và địa điểm!");
      return;
    }

    setActionLoading(true);

    try {
      let creatorName = currentUser.displayName || "Cơ thủ";
      let creatorAvatar = currentUser.photoURL || "";
      let myVscPoints = 0;

      // Overwrite with linked system athlete profile info if solo
      if (formType === "solo_1v1" && selectedAthleteId) {
        const linkedAth = systemAthletes.find(a => a.id === selectedAthleteId);
        if (linkedAth) {
          creatorName = linkedAth.name;
          if (linkedAth.avatarUrl) creatorAvatar = linkedAth.avatarUrl;
          myVscPoints = linkedAth.vscPoints !== undefined ? linkedAth.vscPoints : 0;
        }
      }

      // VSC wager points safety check
      if (formType === "solo_1v1" && formVscWager > 0) {
        if (formVscWager > myVscPoints) {
          alert(language === "en"
            ? `You do not have enough VSC points to wager! Your current balance is ${myVscPoints} VSC points.`
            : `Bạn không đủ điểm VSC để đăng kèo thách đấu bằng mức điểm này! Số dư hiện tại của bạn: ${myVscPoints} điểm VSC.`
          );
          setActionLoading(false);
          return;
        }
      }

      // Overwrite with club info if team
      if (formType === "team_vs_team" && selectedClubId) {
        const linkedClub = systemClubs.find(c => c.id === selectedClubId);
        if (linkedClub) {
          creatorName = linkedClub.name;
          if (linkedClub.logoUrl) creatorAvatar = linkedClub.logoUrl;
        }
      }

      const finalSetsCount = formSetsCountOption === "custom" 
        ? (Number(formSetsCountCustom) || 3) 
        : (Number(formSetsCountOption) || 3);

      const challengeData: any = {
        type: formType,
        title: formTitle.trim(),
        rules: formRules.trim(),
        dateTime: formDateTime,
        location: formLocation.trim(),
        description: formDescription.trim(),
        status: "open",
        challengerUid: currentUser.uid,
        challengerName: creatorName,
        challengerAvatar: creatorAvatar,
        challengerAthleteId: formType === "solo_1v1" ? (selectedAthleteId || "") : "",
        vscWager: formType === "solo_1v1" ? (formVscWager || 0) : 0,
        createdAt: new Date().toISOString(),
        distance: formDistance.trim() || "10m",
        shotsPerSet: Number(formShotsPerSet) || 5,
        setsCount: finalSetsCount,
        winMechanism: formWinMechanism,
        targetType: formTargetType,
        targetDetail: formTargetDetail.trim() || "Bia đường kính 4cm",
        targetTouchShots: Number(formTargetTouchShots) || 30,
        challengerLiveUrl: formChallengerLiveUrl.trim() || "",
        opponentLiveUrl: ""
      };

      if (formPin.trim()) {
        challengeData.pin = formPin.trim();
      }

      // Handle Direct Opponent Designation
      if (formDesignateOpponent) {
        let opName = "";
        let opAvatar = "";
        let opAthleteId = "";

        if (formType === "solo_1v1" && formDesignatedOpponentAthleteId) {
          const linkedAth = systemAthletes.find(a => a.id === formDesignatedOpponentAthleteId);
          if (linkedAth) {
            opName = linkedAth.name;
            opAvatar = linkedAth.avatarUrl || "";
            opAthleteId = linkedAth.id;
          }
        } else if (formType === "team_vs_team" && formDesignatedOpponentClubId) {
          const linkedClub = systemClubs.find(c => c.id === formDesignatedOpponentClubId);
          if (linkedClub) {
            opName = linkedClub.name;
            opAvatar = linkedClub.logoUrl || "";
          }
        }

        if (opName) {
          challengeData.status = "accepted";
          challengeData.opponentName = opName;
          challengeData.opponentAvatar = opAvatar;
          if (opAthleteId) {
            challengeData.opponentAthleteId = opAthleteId;
          }
          challengeData.scores = {
            challengerScores: Array(finalSetsCount).fill(0),
            opponentScores: Array(finalSetsCount).fill(0),
            challengerShots: JSON.stringify(Array(finalSetsCount).fill(null).map(() => Array(Number(formShotsPerSet) || 5).fill(null))),
            opponentShots: JSON.stringify(Array(finalSetsCount).fill(null).map(() => Array(Number(formShotsPerSet) || 5).fill(null))),
            challengerConfirm: false,
            opponentConfirm: false
          };
        }
      }

      if (formType === "team_vs_team") {
        challengeData.teamSize = formTeamSize;
      }
      if (formRefereeEmail.trim()) {
        challengeData.refereeEmail = formRefereeEmail.trim().toLowerCase();
      }

      await addDoc(collection(db, "vsc_pk_challenges"), challengeData);

      // Reset Form and close modal
      setFormTitle("");
      setFormDescription("");
      setFormLocation("VSC ONLINE");
      setFormTargetDetail("Bia đường kính 4cm");
      setFormRefereeEmail("");
      setFormPin("");
      setFormDesignateOpponent(false);
      setFormDesignatedOpponentAthleteId("");
      setFormDesignatedOpponentClubId("");
      setFormChallengerLiveUrl("");
      setFormVscWager(0);
      setIsCreateModalOpen(false);

      alert(language === "en" 
        ? "Successfully created PK challenge looking for opponents!" 
        : "Đăng kèo tìm đối thủ thành công! Hãy đợi người chơi khác nhận thách đấu."
      );
    } catch (err) {
      console.error("Error creating challenge:", err);
      alert("Đã xảy ra lỗi khi tạo kèo: " + (err as Error).message);
    } finally {
      setActionLoading(false);
    }
  };

  // Handle Accepting a Challenge
  const handleAcceptChallenge = async (challenge: PKChallenge) => {
    if (!currentUser) {
      onOpenAuthModal();
      return;
    }

    if (challenge.challengerUid === currentUser.uid) {
      alert(language === "en" 
        ? "You cannot accept your own challenge!" 
        : "Bạn không thể tự nhận kèo thi đấu do chính bạn tạo ra!"
      );
      return;
    }

    // Check if user already requested
    const alreadyRequested = challenge.joinRequests?.some(r => r.uid === currentUser.uid);
    if (alreadyRequested) {
      alert(language === "en"
        ? "You have already requested to join this challenge! Please wait for the Challenger to approve."
        : "Bạn đã gửi yêu cầu ứng tuyển kèo này rồi! Vui lòng chờ Chủ kèo phê duyệt."
      );
      return;
    }

    // Open custom accept modal
    setAcceptPinInput("");
    setAcceptError("");
    setActiveAcceptChallenge(challenge);
  };

  const handleImmediateJoinWithPin = async (challenge: PKChallenge) => {
    if (!currentUser) return;
    if (acceptPinInput.trim() !== challenge.pin?.trim()) {
      setAcceptError(language === "en" ? "Incorrect PIN!" : "Mã PIN không chính xác!");
      return;
    }

    if (challenge.vscWager && challenge.vscWager > 0) {
      if (!loggedInAthlete) {
        alert(language === "en"
          ? "This challenge requires wagering VSC points. Please link/create your VSC Athlete profile first to participate."
          : "Kèo đấu này yêu cầu thách đấu bằng điểm VSC. Vui lòng liên kết hoặc tạo Hồ sơ VĐV của bạn để tham gia."
        );
        return;
      }
      const myVscPoints = loggedInAthlete.vscPoints !== undefined ? loggedInAthlete.vscPoints : 0;
      if (myVscPoints < challenge.vscWager) {
        alert(language === "en"
          ? `You do not have enough VSC points to accept this challenge! Required: ${challenge.vscWager} VSC, your balance: ${myVscPoints} VSC.`
          : `Bạn không đủ điểm VSC để nhận thách đấu này! Yêu cầu: ${challenge.vscWager} VSC, số dư của bạn: ${myVscPoints} VSC.`
        );
        return;
      }
    }

    setActionLoading(true);
    setAcceptError("");
    try {
      let opponentName = currentUser.displayName || "Đối thủ";
      let opponentAvatar = currentUser.photoURL || "";

      // Overwrite with linked system athlete profile info if solo
      if (challenge.type === "solo_1v1") {
        if (loggedInAthlete) {
          opponentName = loggedInAthlete.name;
          if (loggedInAthlete.avatarUrl) opponentAvatar = loggedInAthlete.avatarUrl;
        }
      } else {
        // Overwrite with first available club owned by user
        if (loggedInClubs.length > 0) {
          opponentName = loggedInClubs[0].name;
          if (loggedInClubs[0].logoUrl) opponentAvatar = loggedInClubs[0].logoUrl;
        }
      }

      const finalSetsCount = challenge.setsCount || 3;
      const finalShotsPerSet = challenge.shotsPerSet || 5;

      const challengeRef = doc(db, "vsc_pk_challenges", challenge.id);
      await updateDoc(challengeRef, {
        opponentUid: currentUser.uid,
        opponentName: opponentName,
        opponentAvatar: opponentAvatar,
        opponentAthleteId: (challenge.type === "solo_1v1" && loggedInAthlete) ? loggedInAthlete.id : "",
        status: "accepted",
        scores: {
          challengerScores: Array(finalSetsCount).fill(0),
          opponentScores: Array(finalSetsCount).fill(0),
          challengerShots: JSON.stringify(Array(finalSetsCount).fill(null).map(() => Array(finalShotsPerSet).fill(null))),
          opponentShots: JSON.stringify(Array(finalSetsCount).fill(null).map(() => Array(finalShotsPerSet).fill(null))),
          challengerConfirm: false,
          opponentConfirm: false
        },
        joinRequests: [] // Clear other requests
      });

      alert(language === "en"
        ? "Successfully joined the challenge! Match has started."
        : "Vào kèo thành công! Kèo đấu chính thức bắt đầu."
      );

      // Send persistent notification to the challenger
      if (challenge.challengerUid) {
        await sendNotification(
          challenge.challengerUid,
          "pk_approved",
          language === "en" ? "Challenge Joined with PIN" : "Kèo đấu PK được nhận bằng PIN",
          language === "en"
            ? `${opponentName} has joined your PK challenge "${challenge.title}" using PIN! The match has officially started.`
            : `${opponentName} đã vào kèo PK "${challenge.title}" của bạn bằng PIN! Kèo đấu chính thức bắt đầu.`,
          "tab=control_panel&subtab=pk_challenges",
          currentUser.uid,
          opponentName,
          opponentAvatar
        );
      }

      setActiveAcceptChallenge(null);
      setAcceptPinInput("");
    } catch (err: any) {
      console.error("Error joining with PIN:", err);
      setAcceptError("Lỗi: " + err.message);
    } finally {
      setActionLoading(false);
    }
  };

  const handleRequestJoinWithoutPin = async (challenge: PKChallenge) => {
    if (!currentUser) return;

    if (challenge.vscWager && challenge.vscWager > 0) {
      if (!loggedInAthlete) {
        alert(language === "en"
          ? "This challenge requires wagering VSC points. Please link/create your VSC Athlete profile first to participate."
          : "Kèo đấu này yêu cầu thách đấu bằng điểm VSC. Vui lòng liên kết hoặc tạo Hồ sơ VĐV của bạn để tham gia."
        );
        return;
      }
      const myVscPoints = loggedInAthlete.vscPoints !== undefined ? loggedInAthlete.vscPoints : 0;
      if (myVscPoints < challenge.vscWager) {
        alert(language === "en"
          ? `You do not have enough VSC points to request joining this challenge! Required: ${challenge.vscWager} VSC, your balance: ${myVscPoints} VSC.`
          : `Bạn không đủ điểm VSC để ứng tuyển thách đấu này! Yêu cầu: ${challenge.vscWager} VSC, số dư của bạn: ${myVscPoints} VSC.`
        );
        return;
      }
    }

    setActionLoading(true);
    try {
      let opponentName = currentUser.displayName || "Đối thủ";
      let opponentAvatar = currentUser.photoURL || "";

      if (challenge.type === "solo_1v1") {
        if (loggedInAthlete) {
          opponentName = loggedInAthlete.name;
          if (loggedInAthlete.avatarUrl) opponentAvatar = loggedInAthlete.avatarUrl;
        }
      } else {
        if (loggedInClubs.length > 0) {
          opponentName = loggedInClubs[0].name;
          if (loggedInClubs[0].logoUrl) opponentAvatar = loggedInClubs[0].logoUrl;
        }
      }

      const requestObj = {
        uid: currentUser.uid,
        name: opponentName,
        avatar: opponentAvatar,
        athleteId: (challenge.type === "solo_1v1" && loggedInAthlete) ? loggedInAthlete.id : "",
        requestedAt: new Date().toISOString()
      };

      const challengeRef = doc(db, "vsc_pk_challenges", challenge.id);
      await updateDoc(challengeRef, {
        joinRequests: arrayUnion(requestObj),
        joinRequestUids: arrayUnion(currentUser.uid)
      });

      alert(language === "en"
        ? "Successfully submitted join request! Please wait for the Challenger to approve you."
        : "Gửi yêu cầu ứng tuyển kèo thành công! Hãy đợi Chủ kèo duyệt."
      );

      // Send persistent notification to the challenger
      if (challenge.challengerUid) {
        await sendNotification(
          challenge.challengerUid,
          "pk_request",
          language === "en" ? "New PK Challenge Applicant" : "Yêu cầu thách đấu PK mới",
          language === "en"
            ? `${opponentName} requested to join your challenge "${challenge.title}".`
            : `${opponentName} đã gửi yêu cầu nhận kèo PK "${challenge.title}" của bạn.`,
          "tab=control_panel&subtab=pk_challenges",
          currentUser.uid,
          opponentName,
          opponentAvatar
        );
      }

      setActiveAcceptChallenge(null);
    } catch (err: any) {
      console.error("Error request join:", err);
      alert("Lỗi khi ứng tuyển: " + err.message);
    } finally {
      setActionLoading(false);
    }
  };

  // Approve Join Request
  const handleApproveJoinRequest = async (challenge: PKChallenge, request: any) => {
    if (!currentUser || currentUser.uid !== challenge.challengerUid) return;

    const confirmApprove = window.confirm(
      language === "en"
        ? `Are you sure you want to select "${request.name}" as your match opponent?`
        : `Bạn có chắc chắn muốn đồng ý chọn "${request.name}" làm đối thủ thi đấu không?`
    );
    if (!confirmApprove) return;

    setActionLoading(true);

    try {
      const finalSetsCount = challenge.setsCount || 3;
      const finalShotsPerSet = challenge.shotsPerSet || 5;

      const challengeRef = doc(db, "vsc_pk_challenges", challenge.id);
      await updateDoc(challengeRef, {
        opponentUid: request.uid,
        opponentName: request.name,
        opponentAvatar: request.avatar || "",
        opponentAthleteId: request.athleteId || "",
        status: "accepted",
        scores: {
          challengerScores: Array(finalSetsCount).fill(0),
          opponentScores: Array(finalSetsCount).fill(0),
          challengerShots: JSON.stringify(Array(finalSetsCount).fill(null).map(() => Array(finalShotsPerSet).fill(null))),
          opponentShots: JSON.stringify(Array(finalSetsCount).fill(null).map(() => Array(finalShotsPerSet).fill(null))),
          challengerConfirm: false,
          opponentConfirm: false
        },
        joinRequests: [] // Clear all pending requests upon match confirmation
      });

      alert(language === "en" 
        ? "Successfully matched with opponent! Match has started." 
        : "Ghép cặp thi đấu thành công! Kèo đấu chính thức bắt đầu."
      );

      // Notify the chosen opponent
      await sendNotification(
        request.uid,
        "pk_approved",
        language === "en" ? "PK Challenge Approved" : "Yêu cầu thách đấu PK được duyệt",
        language === "en"
          ? `Your request to join "${challenge.title}" has been approved! The match has started.`
          : `Yêu cầu thách đấu kèo "${challenge.title}" của bạn đã được chủ kèo phê duyệt! Trận đấu chính thức bắt đầu.`,
        "tab=control_panel&subtab=pk_challenges",
        currentUser.uid,
        challenge.challengerName || currentUser.displayName || "",
        challenge.challengerAvatar || currentUser.photoURL || ""
      );

      // Notify other applicants they were declined
      if (challenge.joinRequests) {
        for (const req of challenge.joinRequests) {
          if (req.uid !== request.uid) {
            await sendNotification(
              req.uid,
              "pk_declined",
              language === "en" ? "PK Challenge Declined" : "Yêu cầu thách đấu PK bị từ chối",
              language === "en"
                ? `The challenger has chosen another opponent for "${challenge.title}".`
                : `Chủ kèo đã lựa chọn đối thủ khác cho kèo đấu "${challenge.title}".`,
              "tab=control_panel&subtab=pk_challenges",
              currentUser.uid,
              challenge.challengerName || currentUser.displayName || "",
              challenge.challengerAvatar || currentUser.photoURL || ""
            );
          }
        }
      }
    } catch (err) {
      console.error("Error approving request:", err);
      alert("Lỗi khi phê duyệt đối thủ: " + (err as Error).message);
    } finally {
      setActionLoading(false);
    }
  };

  // Decline Join Request
  const handleDeclineJoinRequest = async (challenge: PKChallenge, request: any) => {
    if (!currentUser || currentUser.uid !== challenge.challengerUid) return;

    const confirmDecline = window.confirm(
      language === "en"
        ? `Are you sure you want to decline "${request.name}"'s request?`
        : `Bạn có chắc chắn muốn từ chối yêu cầu của "${request.name}" không?`
    );
    if (!confirmDecline) return;

    try {
      const challengeRef = doc(db, "vsc_pk_challenges", challenge.id);
      await updateDoc(challengeRef, {
        joinRequests: arrayRemove(request),
        joinRequestUids: arrayRemove(request.uid)
      });

      // Send persistent notification to the declined user
      await sendNotification(
        request.uid,
        "pk_declined",
        language === "en" ? "PK Challenge Declined" : "Yêu cầu thách đấu PK bị từ chối",
        language === "en"
          ? `Your request to join "${challenge.title}" has been declined by the challenger.`
          : `Yêu cầu nhận kèo "${challenge.title}" của bạn đã bị chủ kèo từ chối.`,
        "tab=control_panel&subtab=pk_challenges",
        currentUser.uid,
        challenge.challengerName || currentUser.displayName || "",
        challenge.challengerAvatar || currentUser.photoURL || ""
      );
    } catch (err) {
      console.error("Error declining request:", err);
      alert("Lỗi khi từ chối yêu cầu: " + (err as Error).message);
    }
  };

  // Cancel/Withdraw own Join Request (Triggers the beautiful custom confirmation modal)
  const handleCancelJoinRequest = (challenge: PKChallenge) => {
    if (!currentUser) return;
    const request = challenge.joinRequests?.find(r => r.uid === currentUser.uid);
    if (!request) return;
    setCancelRequestTarget(challenge);
  };

  // Confirm Cancel/Withdraw own Join Request from the custom modal
  const handleConfirmCancelJoinRequest = async (challenge: PKChallenge) => {
    if (!currentUser) return;
    
    const request = challenge.joinRequests?.find(r => r.uid === currentUser.uid);
    if (!request) {
      setCancelRequestTarget(null);
      return;
    }

    setActionLoading(true);
    try {
      // Register this challenge ID as voluntarily self-cancelled so the rejection modal is suppressed
      selfCancelledChallengeIdsRef.current.add(challenge.id);

      const challengeRef = doc(db, "vsc_pk_challenges", challenge.id);
      await updateDoc(challengeRef, {
        joinRequests: arrayRemove(request),
        joinRequestUids: arrayRemove(request.uid)
      });
      setCancelRequestTarget(null);
    } catch (err) {
      console.error("Error cancelling join request:", err);
      alert("Lỗi khi hủy yêu cầu nhận kèo: " + (err as Error).message);
    } finally {
      setActionLoading(false);
    }
  };

  // Open Edit settings modal with prepopulated values
  const openEditModal = (challenge: PKChallenge) => {
    setEditingChallenge(challenge);
    setEditTitle(challenge.title);
    setEditRules(challenge.rules);
    setEditLocation(challenge.location);
    setEditDateTime(challenge.dateTime);
    setEditDescription(challenge.description || "");
    setEditRefereeEmail(challenge.refereeEmail || "");
    setEditDistance(challenge.distance || "10m");
    setEditShotsPerSet(challenge.shotsPerSet || 10);
    setEditWinMechanism(challenge.winMechanism || "by_sets");
    setEditTargetType(challenge.targetType || "bia_muc_tieu");
    setEditTargetDetail(challenge.targetDetail || challenge.targetName || "Bia đường kính 4cm");
    setEditTargetTouchShots(challenge.targetTouchShots || 30);
    setEditChallengerLiveUrl(challenge.challengerLiveUrl || "");
    setEditOpponentLiveUrl(challenge.opponentLiveUrl || "");
    setEditVscWager(challenge.vscWager || 0);

    setEditType(challenge.type || "solo_1v1");
    setEditTeamSize(challenge.teamSize || 3);
    setEditPin(challenge.pin || "");
    setEditDesignateOpponent(!!challenge.opponentName);
    setEditDesignatedOpponentAthleteId(challenge.opponentAthleteId || "");
    
    const targetAth = systemAthletes.find(a => a.id === challenge.opponentAthleteId);
    if (targetAth) {
      setEditOpponentSearch(`${targetAth.name} (VSC-${targetAth.id})`);
    } else if (challenge.opponentName) {
      setEditOpponentSearch(challenge.opponentName);
    } else {
      setEditOpponentSearch("");
    }

    const targetRef = systemAthletes.find(a => a.email?.toLowerCase().trim() === challenge.refereeEmail?.toLowerCase().trim());
    if (targetRef) {
      setEditRefereeSearch(`${targetRef.name} (${targetRef.email || targetRef.id})`);
    } else {
      setEditRefereeSearch(challenge.refereeEmail || "");
    }
    
    const matchingClub = systemClubs.find(c => c.name === challenge.opponentName);
    setEditDesignatedOpponentClubId(matchingClub?.id || "");

    const matchingAthlete = systemAthletes.find(a => a.name === challenge.challengerName);
    setEditSelectedAthleteId(matchingAthlete?.id || loggedInAthlete?.id || (systemAthletes[0] ? systemAthletes[0].id : ""));
    const matchingChallengerClub = systemClubs.find(c => c.name === challenge.challengerName);
    setEditSelectedClubId(matchingChallengerClub?.id || (loggedInClubs[0] ? loggedInClubs[0].id : "") || (systemClubs[0] ? systemClubs[0].id : ""));

    const sets = challenge.setsCount || 3;
    if ([1, 2, 3, 4, 5, 6, 7, 8, 9, 10].includes(sets)) {
      setEditSetsCountOption(String(sets));
      setEditSetsCountCustom(String(sets));
    } else {
      setEditSetsCountOption("custom");
      setEditSetsCountCustom(String(sets));
    }

    setIsEditModalOpen(true);
  };

  useEffect(() => {
    if (activeChallengeId && challenges.length > 0) {
      const match = challenges.find((c) => c.id === activeChallengeId);
      if (match) {
        if (match.status === "completed") {
          setSelectedDetailChallenge(match);
        } else {
          setActiveArenaChallenge(match);
        }
        onClearActiveChallengeId?.();
      }
    }
  }, [activeChallengeId, challenges]);

  useEffect(() => {
    if (editChallengeId && challenges.length > 0) {
      const match = challenges.find((c) => c.id === editChallengeId);
      if (match) {
        openEditModal(match);
        onClearEditChallengeId?.();
      }
    }
  }, [editChallengeId, challenges]);

  // Submit challenge settings changes
  const handleUpdateChallengeSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser || !editingChallenge) return;

    setActionLoading(true);

    // VSC wager points safety check
    if (editType === "solo_1v1" && editVscWager > 0) {
      if (editVscWager > editSelectedAthleteVscPoints) {
        alert(language === "en"
          ? `You do not have enough VSC points to wager! Your current balance is ${editSelectedAthleteVscPoints} VSC points.`
          : `Bạn không đủ điểm VSC để đổi cấu hình mức điểm cược này! Số dư hiện tại của bạn: ${editSelectedAthleteVscPoints} điểm VSC.`
        );
        setActionLoading(false);
        return;
      }
    }

    try {
      const challengeRef = doc(db, "vsc_pk_challenges", editingChallenge.id);
      const finalSetsCount = editSetsCountOption === "custom" 
        ? (Number(editSetsCountCustom) || 3) 
        : (Number(editSetsCountOption) || 3);
      
      let creatorName = editingChallenge.challengerName;
      let creatorAvatar = editingChallenge.challengerAvatar;

      if (editType === "solo_1v1" && editSelectedAthleteId) {
        const linkedAth = systemAthletes.find(a => a.id === editSelectedAthleteId);
        if (linkedAth) {
          creatorName = linkedAth.name;
          if (linkedAth.avatarUrl) creatorAvatar = linkedAth.avatarUrl;
        }
      } else if (editType === "team_vs_team" && editSelectedClubId) {
        const linkedClub = systemClubs.find(c => c.id === editSelectedClubId);
        if (linkedClub) {
          creatorName = linkedClub.name;
          if (linkedClub.logoUrl) creatorAvatar = linkedClub.logoUrl;
        }
      }

      const updates: any = {
        title: editTitle.trim(),
        rules: editRules.trim(),
        location: editLocation.trim(),
        dateTime: editDateTime,
        description: editDescription.trim(),
        refereeEmail: editRefereeEmail.trim().toLowerCase() || "",
        distance: editDistance.trim() || "10m",
        shotsPerSet: Number(editShotsPerSet) || 10,
        setsCount: finalSetsCount,
        winMechanism: editWinMechanism,
        targetType: editTargetType,
        targetDetail: editTargetDetail.trim() || "Bia đường kính 4cm",
        targetTouchShots: Number(editTargetTouchShots) || 30,
        type: editType,
        challengerName: creatorName,
        challengerAvatar: creatorAvatar,
        pin: editPin.trim() || "",
        challengerLiveUrl: editChallengerLiveUrl.trim(),
        opponentLiveUrl: editOpponentLiveUrl.trim(),
        vscWager: editType === "solo_1v1" ? (Number(editVscWager) || 0) : 0
      };

      if (editType === "team_vs_team") {
        updates.teamSize = editTeamSize;
      }

      if (editDesignateOpponent) {
        let opName = "";
        let opAvatar = "";
        let opAthleteId = "";

        if (editType === "solo_1v1" && editDesignatedOpponentAthleteId) {
          const linkedAth = systemAthletes.find(a => a.id === editDesignatedOpponentAthleteId);
          if (linkedAth) {
            opName = linkedAth.name;
            opAvatar = linkedAth.avatarUrl || "";
            opAthleteId = linkedAth.id;
          }
        } else if (editType === "team_vs_team" && editDesignatedOpponentClubId) {
          const linkedClub = systemClubs.find(c => c.id === editDesignatedOpponentClubId);
          if (linkedClub) {
            opName = linkedClub.name;
            opAvatar = linkedClub.logoUrl || "";
          }
        }

        if (opName) {
          updates.status = "accepted";
          updates.opponentName = opName;
          updates.opponentAvatar = opAvatar;
          if (opAthleteId) {
            updates.opponentAthleteId = opAthleteId;
          } else {
            updates.opponentAthleteId = "";
          }
          if (!editingChallenge.scores) {
            updates.scores = {
              challengerScores: Array(finalSetsCount).fill(0),
              opponentScores: Array(finalSetsCount).fill(0),
              challengerShots: JSON.stringify(Array(finalSetsCount).fill(null).map(() => Array(Number(editShotsPerSet) || 5).fill(null))),
              opponentShots: JSON.stringify(Array(finalSetsCount).fill(null).map(() => Array(Number(editShotsPerSet) || 5).fill(null))),
              challengerConfirm: false,
              opponentConfirm: false
            };
          }
        }
      } else {
        if (editingChallenge.status === "open" || editingChallenge.status === "accepted") {
          updates.status = "open";
          updates.opponentName = "";
          updates.opponentAvatar = "";
          updates.opponentAthleteId = "";
        }
      }

      // Recalculate score matrix dimensions if scores already exist
      if (editingChallenge.scores) {
        const currentCh = editingChallenge.scores.challengerScores || [];
        const currentOp = editingChallenge.scores.opponentScores || [];
        
        let currentChShots: boolean[][] = [];
        let currentOpShots: boolean[][] = [];

        if (typeof editingChallenge.scores.challengerShots === "string") {
          try {
            currentChShots = JSON.parse(editingChallenge.scores.challengerShots);
          } catch (e) {
            currentChShots = [];
          }
        } else if (Array.isArray(editingChallenge.scores.challengerShots)) {
          currentChShots = editingChallenge.scores.challengerShots as boolean[][];
        }

        if (typeof editingChallenge.scores.opponentShots === "string") {
          try {
            currentOpShots = JSON.parse(editingChallenge.scores.opponentShots);
          } catch (e) {
            currentOpShots = [];
          }
        } else if (Array.isArray(editingChallenge.scores.opponentShots)) {
          currentOpShots = editingChallenge.scores.opponentShots as boolean[][];
        }

        let newCh = [...currentCh];
        let newOp = [...currentOp];
        let newChShots = [...currentChShots];
        let newOpShots = [...currentOpShots];

        if (newCh.length < finalSetsCount) {
          while (newCh.length < finalSetsCount) {
            newCh.push(0);
            newOp.push(0);
            newChShots.push(Array(updates.shotsPerSet).fill(null));
            newOpShots.push(Array(updates.shotsPerSet).fill(null));
          }
        } else if (newCh.length > finalSetsCount) {
          newCh = newCh.slice(0, finalSetsCount);
          newOp = newOp.slice(0, finalSetsCount);
          newChShots = newChShots.slice(0, finalSetsCount);
          newOpShots = newOpShots.slice(0, finalSetsCount);
        }

        updates.scores = {
          ...editingChallenge.scores,
          challengerScores: newCh,
          opponentScores: newOp,
          challengerShots: JSON.stringify(newChShots),
          opponentShots: JSON.stringify(newOpShots),
        };
      }

      await updateDoc(challengeRef, updates);
      setIsEditModalOpen(false);
      setEditingChallenge(null);
      alert(language === "en" ? "Challenge settings updated successfully!" : "Cập nhật cài đặt kèo đấu thành công!");
    } catch (err) {
      console.error("Error updating challenge settings:", err);
      alert("Lỗi khi cập nhật cài đặt: " + (err as Error).message);
    } finally {
      setActionLoading(false);
    }
  };

  // Update Livestream/Video link for an active match
  const handleUpdateLiveUrl = async (role: "challenger" | "opponent", url: string) => {
    if (!activeArenaChallenge) return;
    try {
      const challengeRef = doc(db, "vsc_pk_challenges", activeArenaChallenge.id);
      const updateData: any = {};
      if (role === "challenger") {
        updateData.challengerLiveUrl = url.trim();
      } else {
        updateData.opponentLiveUrl = url.trim();
      }
      await updateDoc(challengeRef, updateData);
      
      // Update local state so UI reacts immediately
      setActiveArenaChallenge(prev => prev ? { ...prev, ...updateData } : null);
      
      alert(language === "en" ? "Livestream link updated successfully!" : "Cập nhật link Livestream thành công!");
    } catch (err) {
      console.error("Error updating livestream link:", err);
      alert("Lỗi cập nhật link livestream: " + (err as Error).message);
    }
  };

  // Open direct video link update popup in HISTORY tab
  const openUpdateVideoModal = (challenge: PKChallenge) => {
    setUpdatingVideoChallenge(challenge);
    setTempChallengerUrl(challenge.challengerLiveUrl || "");
    setTempOpponentUrl(challenge.opponentLiveUrl || "");
  };

  // Save the updated video urls for a historical challenge match
  const handleSaveVideoUrls = async () => {
    if (!updatingVideoChallenge) return;
    setActionLoading(true);
    try {
      const challengeRef = doc(db, "vsc_pk_challenges", updatingVideoChallenge.id);
      await updateDoc(challengeRef, {
        challengerLiveUrl: tempChallengerUrl.trim(),
        opponentLiveUrl: tempOpponentUrl.trim()
      });
      alert(language === "en" ? "Match video links updated successfully!" : "Cập nhật link video minh chứng thành công!");
      setUpdatingVideoChallenge(null);
    } catch (err) {
      console.error("Error saving historical video urls:", err);
      alert("Lỗi khi cập nhật video: " + (err as Error).message);
    } finally {
      setActionLoading(false);
    }
  };

  // Open 2-Step delete confirmation modal
  const openDeleteConfirmation = (challengeId: string) => {
    setDeleteChallengeId(challengeId);
    setDeleteConfirmStep(1);
  };

  const handleConfirmDeleteStep1 = () => {
    setDeleteConfirmStep(2);
  };

  const handleConfirmDeleteFinal = async () => {
    if (!deleteChallengeId) return;
    setActionLoading(true);
    try {
      await deleteDoc(doc(db, "vsc_pk_challenges", deleteChallengeId));
      setDeleteChallengeId(null);
      setDeleteConfirmStep(0);
      alert(language === "en" ? "Challenge deleted permanently!" : "Xóa kèo đấu vĩnh viễn thành công!");
    } catch (err) {
      console.error("Error deleting challenge:", err);
      alert("Lỗi khi xóa kèo: " + (err as Error).message);
    } finally {
      setActionLoading(false);
    }
  };

  // Handle Deleting an open Challenge (fallback function maintained)
  const handleDeleteChallenge = async (challengeId: string) => {
    openDeleteConfirmation(challengeId);
  };

  // Check if current user is referee/admin for the arena match
  const isRefereeOfMatch = useMemo(() => {
    if (!currentUser || !activeArenaChallenge) return false;
    // Is designated referee by email
    if (activeArenaChallenge.refereeEmail && currentUser.email && activeArenaChallenge.refereeEmail.toLowerCase() === currentUser.email.toLowerCase()) {
      return true;
    }
    // Is global admin
    const admins = ["vscvietnamslingshot@gmail.com", "nahnatofficial@gmail.com"];
    if (currentUser.email && admins.includes(currentUser.email.toLowerCase())) {
      return true;
    }
    return false;
  }, [currentUser, activeArenaChallenge]);

  const isChallengerOfMatch = useMemo(() => {
    return !!(currentUser?.uid && activeArenaChallenge && currentUser.uid === activeArenaChallenge.challengerUid);
  }, [activeArenaChallenge, currentUser?.uid]);

  const isOpponentOfMatch = useMemo(() => {
    if (!currentUser?.uid || !activeArenaChallenge) return false;
    if (currentUser.uid === activeArenaChallenge.opponentUid) return true;
    if (activeArenaChallenge.opponentAthleteId && loggedInAthlete && loggedInAthlete.id === activeArenaChallenge.opponentAthleteId) return true;
    return false;
  }, [activeArenaChallenge, currentUser?.uid, loggedInAthlete]);
  
  const hasRefereeAssigned = useMemo(() => {
    return !!(activeArenaChallenge?.refereeEmail && activeArenaChallenge.refereeEmail.trim() !== "");
  }, [activeArenaChallenge?.refereeEmail]);

  const canEditChallenger = useMemo(() => {
    if (!activeArenaChallenge || activeArenaChallenge.status === "completed") return false;
    if (activeArenaChallenge.scores?.challengerConfirm) return false;
    if (hasRefereeAssigned) {
      return isRefereeOfMatch;
    }
    return isChallengerOfMatch || isOpponentOfMatch || isRefereeOfMatch;
  }, [activeArenaChallenge, hasRefereeAssigned, isRefereeOfMatch, isChallengerOfMatch, isOpponentOfMatch]);

  const canEditOpponent = useMemo(() => {
    if (!activeArenaChallenge || activeArenaChallenge.status === "completed") return false;
    if (activeArenaChallenge.scores?.opponentConfirm) return false;
    if (hasRefereeAssigned) {
      return isRefereeOfMatch;
    }
    return isChallengerOfMatch || isOpponentOfMatch || isRefereeOfMatch;
  }, [activeArenaChallenge, hasRefereeAssigned, isRefereeOfMatch, isChallengerOfMatch, isOpponentOfMatch]);

  // Dynamically add a new round (set) to the active arena challenge
  const handleAddRound = async () => {
    if (!currentUser || !activeArenaChallenge) return;

    if (!isChallengerOfMatch && !isRefereeOfMatch) {
      alert(language === "en" ? "Only Challenger or Referee can add a round!" : "Chỉ người mở kèo (Challenger) hoặc Trọng tài mới được quyền thêm hiệp đấu!");
      return;
    }

    const currentSetsCount = activeArenaChallenge.setsCount || 3;
    const newSetsCount = currentSetsCount + 1;
    const shotsPerSet = activeArenaChallenge.shotsPerSet || 5;

    try {
      setActionLoading(true);
      const challengeRef = doc(db, "vsc_pk_challenges", activeArenaChallenge.id);

      // Expand local state arrays
      const nextChScores = [...challengerScoresInput];
      const nextOpScores = [...opponentScoresInput];
      while (nextChScores.length < newSetsCount) {
        nextChScores.push(0);
      }
      while (nextOpScores.length < newSetsCount) {
        nextOpScores.push(0);
      }

      // Expand local shot matrices
      const nextChShots = [...challengerShotsInput];
      const nextOpShots = [...opponentShotsInput];
      while (nextChShots.length < newSetsCount) {
        nextChShots.push(Array(shotsPerSet).fill(null));
      }
      while (nextOpShots.length < newSetsCount) {
        nextOpShots.push(Array(shotsPerSet).fill(null));
      }

      // Update local state first to prevent flashing
      setChallengerScoresInput(nextChScores);
      setOpponentScoresInput(nextOpScores);
      setChallengerShotsInput(nextChShots);
      setOpponentShotsInput(nextOpShots);

      // Save to Firestore
      await updateDoc(challengeRef, {
        setsCount: newSetsCount,
        "scores.challengerScores": nextChScores,
        "scores.opponentScores": nextOpScores,
        "scores.challengerShots": JSON.stringify(nextChShots),
        "scores.opponentShots": JSON.stringify(nextOpShots),
      });

      // Update the active object in real time
      setActiveArenaChallenge((prev) => {
        if (!prev) return null;
        return {
          ...prev,
          setsCount: newSetsCount,
          scores: {
            ...prev.scores,
            challengerScores: nextChScores,
            opponentScores: nextOpScores,
            challengerShots: JSON.stringify(nextChShots),
            opponentShots: JSON.stringify(nextOpShots),
          }
        };
      });

      alert(language === "en" ? `Added Round ${newSetsCount}!` : `Đã thêm Hiệp ${newSetsCount}!`);
    } catch (err) {
      console.error("Error adding round:", err);
      alert("Lỗi thêm hiệp đấu: " + (err as Error).message);
    } finally {
      setActionLoading(false);
    }
  };

  // Open delete set confirmation modal
  const handleOpenDeleteSetConfirm = (setIdx: number) => {
    setDeletingSetIndex(setIdx);
    setDeleteSetConfirmStep(1);
  };

  // Confirm and delete individual set from match
  const handleConfirmDeleteSet = async () => {
    if (deletingSetIndex === null || !activeArenaChallenge) return;
    
    const isChallenger = currentUser?.uid === activeArenaChallenge.challengerUid;
    const admins = ["vscvietnamslingshot@gmail.com", "nahnatofficial@gmail.com"];
    const isReferee = (activeArenaChallenge.refereeEmail && currentUser?.email && activeArenaChallenge.refereeEmail.toLowerCase() === currentUser.email.toLowerCase()) || (currentUser?.email && admins.includes(currentUser.email.toLowerCase()));
    
    if (!isChallenger && !isReferee) {
      alert(language === "en" ? "Only the Challenger or Referee can delete rounds!" : "Chỉ người mở kèo (Challenger) hoặc Trọng tài mới có quyền xóa hiệp đấu!");
      setDeleteSetConfirmStep(0);
      setDeletingSetIndex(null);
      return;
    }

    try {
      setActionLoading(true);
      const setIdx = deletingSetIndex;
      const challengeRef = doc(db, "vsc_pk_challenges", activeArenaChallenge.id);

      const currentSetsCount = activeArenaChallenge.setsCount || 3;
      if (currentSetsCount <= 1) {
        alert(language === "en" ? "Cannot delete the last remaining round!" : "Không thể xóa hiệp đấu cuối cùng còn lại!");
        setDeleteSetConfirmStep(0);
        setDeletingSetIndex(null);
        return;
      }
      const newSetsCount = currentSetsCount - 1;

      // Filter out deleted set index from inputs
      const nextChScores = challengerScoresInput.filter((_, idx) => idx !== setIdx);
      const nextOpScores = opponentScoresInput.filter((_, idx) => idx !== setIdx);
      const nextChShots = challengerShotsInput.filter((_, idx) => idx !== setIdx);
      const nextOpShots = opponentShotsInput.filter((_, idx) => idx !== setIdx);

      // Update local states
      setChallengerScoresInput(nextChScores);
      setOpponentScoresInput(nextOpScores);
      setChallengerShotsInput(nextChShots);
      setOpponentShotsInput(nextOpShots);

      // Save to Firestore
      await updateDoc(challengeRef, {
        setsCount: newSetsCount,
        "scores.challengerScores": nextChScores,
        "scores.opponentScores": nextOpScores,
        "scores.challengerShots": JSON.stringify(nextChShots),
        "scores.opponentShots": JSON.stringify(nextOpShots),
      });

      // Update activeArenaChallenge state to trigger re-renders
      setActiveArenaChallenge((prev) => {
        if (!prev) return null;
        return {
          ...prev,
          setsCount: newSetsCount,
          scores: {
            ...prev.scores,
            challengerScores: nextChScores,
            opponentScores: nextOpScores,
            challengerShots: JSON.stringify(nextChShots),
            opponentShots: JSON.stringify(nextOpShots),
          }
        };
      });

      setDeleteSetConfirmStep(0);
      setDeletingSetIndex(null);
      alert(language === "en" ? "Round deleted successfully!" : "Đã xóa hiệp đấu thành công!");
    } catch (err) {
      console.error("Error deleting round:", err);
      alert("Lỗi khi xóa hiệp: " + (err as Error).message);
    } finally {
      setActionLoading(false);
    }
  };

  // Auto-save scores and shots to Firestore in real-time
  const saveScoresAndShotsToDb = async (
    chScores: number[],
    opScores: number[],
    chShots: (boolean | null)[][],
    opShots: (boolean | null)[][]
  ) => {
    if (!activeArenaChallenge) return;
    try {
      const challengeRef = doc(db, "vsc_pk_challenges", activeArenaChallenge.id);
      
      // Merge with latest confirmations to avoid wiping them
      const snap = await getDoc(challengeRef);
      if (snap.exists()) {
        const freshData = snap.data() as PKChallenge;
        const freshScores = freshData.scores || {};
        
        await updateDoc(challengeRef, {
          "scores.challengerScores": chScores,
          "scores.opponentScores": opScores,
          "scores.challengerShots": JSON.stringify(chShots),
          "scores.opponentShots": JSON.stringify(opShots),
          "scores.challengerConfirm": freshScores.challengerConfirm || false,
          "scores.opponentConfirm": freshScores.opponentConfirm || false,
        });
      }
    } catch (error) {
      console.error("Error auto-saving scoreboard:", error);
    }
  };

  // Submit/Update Scores in the Arena
  const handleUpdateScores = async (isConfirmStep = false) => {
    if (!currentUser || !activeArenaChallenge) return;

    try {
      const challengeRef = doc(db, "vsc_pk_challenges", activeArenaChallenge.id);
      
      // Fetch the latest fresh document from Firestore to avoid race conditions
      const freshSnap = await getDoc(challengeRef);
      if (!freshSnap.exists()) {
        throw new Error(language === "en" ? "Challenge no longer exists!" : "Kèo đấu không tồn tại!");
      }
      const freshData = freshSnap.data() as PKChallenge;
      const freshScores = freshData.scores || {};

      // Get database scores & shots
      const dbChScores = freshScores.challengerScores || [];
      const dbOpScores = freshScores.opponentScores || [];
      
      let dbChShots = [];
      if (typeof freshScores.challengerShots === "string" && freshScores.challengerShots !== "") {
        try { dbChShots = JSON.parse(freshScores.challengerShots); } catch(e) {}
      } else if (Array.isArray(freshScores.challengerShots)) {
        dbChShots = freshScores.challengerShots;
      }

      let dbOpShots = [];
      if (typeof freshScores.opponentShots === "string" && freshScores.opponentShots !== "") {
        try { dbOpShots = JSON.parse(freshScores.opponentShots); } catch(e) {}
      } else if (Array.isArray(freshScores.opponentShots)) {
        dbOpShots = freshScores.opponentShots;
      }

      const isChScoresEmpty = dbChScores.length === 0 || dbChScores.every((val: any) => Number(val) === 0);
      const isOpScoresEmpty = dbOpScores.length === 0 || dbOpScores.every((val: any) => Number(val) === 0);

      const isChallenger = currentUser.uid === activeArenaChallenge.challengerUid;
      const isOpponent = currentUser.uid === activeArenaChallenge.opponentUid;
      const isRefConfirm = isRefereeOfMatch && isConfirmStep;

      // Determine final scores & shots to save
      let finalChallengerScores = challengerScoresInput;
      let finalOpponentScores = opponentScoresInput;
      let finalChallengerShots = challengerShotsInput;
      let finalOpponentShots = opponentShotsInput;

      if (isChallenger) {
        // Source of truth for Challenger is local input, opponent comes from DB if not empty
        finalChallengerScores = challengerScoresInput;
        finalChallengerShots = challengerShotsInput;
        finalOpponentScores = isOpScoresEmpty ? opponentScoresInput : dbOpScores;
        finalOpponentShots = isOpScoresEmpty ? opponentShotsInput : dbOpShots;
      } else if (isOpponent) {
        // Source of truth for Opponent is local input, challenger comes from DB if not empty
        finalOpponentScores = opponentScoresInput;
        finalOpponentShots = opponentShotsInput;
        finalChallengerScores = isChScoresEmpty ? challengerScoresInput : dbChScores;
        finalChallengerShots = isChScoresEmpty ? challengerShotsInput : dbChShots;
      } else {
        // Referee or other: use whatever is in inputs (referee is absolute power)
        finalChallengerScores = challengerScoresInput;
        finalOpponentScores = opponentScoresInput;
        finalChallengerShots = challengerShotsInput;
        finalOpponentShots = opponentShotsInput;
      }

      const updatedScores = {
        challengerScores: finalChallengerScores,
        opponentScores: finalOpponentScores,
        challengerShots: JSON.stringify(finalChallengerShots),
        opponentShots: JSON.stringify(finalOpponentShots),
        challengerConfirm: (isConfirmStep && isChallenger) || isRefConfirm
          ? true 
          : (freshScores.challengerConfirm || false),
        opponentConfirm: (isConfirmStep && isOpponent) || isRefConfirm
          ? true 
          : (freshScores.opponentConfirm || false),
      };

      // If both sides confirmed or referee submitted, complete the match
      const bothConfirmed = updatedScores.challengerConfirm && updatedScores.opponentConfirm;
      const newStatus = (bothConfirmed || isRefConfirm) ? "completed" : "ongoing";

      const updates: any = {
        status: newStatus,
        scores: updatedScores
      };
      if (newStatus === "completed") {
        updates.completedAt = new Date().toISOString();
      }

      await updateDoc(challengeRef, updates);

      // Quyết toán điểm cược VSC (nguyên tử, chỉ 1 lần, Firestore rules kiểm tra lại người thắng)
      if (newStatus === "completed" && activeArenaChallenge.type === "solo_1v1" && (activeArenaChallenge.vscWager || 0) > 0) {
        try {
          const result = await settlePkWager(activeArenaChallenge.id);
          if (result.status === "skipped" && result.reason !== "draw") {
            console.warn("Chưa quyết toán điểm cược VSC:", result.reason);
          }
        } catch (vscErr) {
          console.error("Error transferring VSC wager points:", vscErr);
        }
      }

      alert(language === "en" 
        ? "Scoreboard updated successfully!" 
        : "Cập nhật bảng điểm thành công!"
      );

      if (newStatus === "completed") {
        alert(language === "en" 
          ? "Match completed! ELO ratings have been recalculated." 
          : "Trận đấu đã kết thúc chính thức! Điểm xếp hạng ELO đã được cập nhật thành công."
        );
        setActiveArenaChallenge(null);
      }
    } catch (err) {
      console.error("Error updating scores:", err);
      alert("Lỗi cập nhật bảng điểm: " + (err as Error).message);
    }
  };

  // Filter Challenges list
  const filteredChallenges = useMemo(() => {
    return challenges.filter((c) => {
      // Filter tab
      if (activeSubTab === "lobby" && c.status === "completed") {
        if (c.completedAt) {
          const compTime = new Date(c.completedAt).getTime();
          const diffHours = (Date.now() - compTime) / (1000 * 60 * 60);
          if (diffHours >= 6) {
            return false;
          }
        } else {
          return false;
        }
      }
      if (activeSubTab === "history" && c.status !== "completed") return false;

      // Filter input search query
      if (searchQuery.trim() !== "") {
        const queryNorm = searchQuery.toLowerCase();
        const titleMatch = c.title.toLowerCase().includes(queryNorm);
        const challengerMatch = c.challengerName.toLowerCase().includes(queryNorm);
        const opponentMatch = c.opponentName?.toLowerCase().includes(queryNorm) || false;
        const locationMatch = c.location.toLowerCase().includes(queryNorm);
        if (!titleMatch && !challengerMatch && !opponentMatch && !locationMatch) return false;
      }

      // Filter challenge type
      if (filterType !== "all" && c.type !== filterType) return false;

      // Filter status
      if (activeSubTab === "lobby" && filterStatus !== "all" && c.status !== filterStatus) return false;

      return true;
    });
  }, [challenges, activeSubTab, searchQuery, filterType, filterStatus]);

  // Format date helper
  const formatDate = (isoString: string) => {
    if (!isoString) return "";
    try {
      const d = new Date(isoString);
      return d.toLocaleDateString("vi-VN", {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit"
      });
    } catch {
      return isoString;
    }
  };

  return (
    <div className="w-full max-w-7xl mx-auto px-4 py-8 animate-fade-in" id="vsc-pk-arena-root">
      
      {/* Title & Stats Ribbon */}
      <div className="mb-8 flex flex-col md:flex-row md:items-center md:justify-between gap-4 border-b border-gray-100 pb-6">
        <div>
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-rose-50 rounded-xl text-rose-500 shadow-sm">
              <Sword className="w-6 h-6 animate-pulse" />
            </div>
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-gray-900">
                {language === "en" ? "VSC PK Arena & Matchmaking" : "Khán Đài PK & Tìm Đối Thủ"}
              </h1>
              <p className="text-sm text-gray-500 mt-1">
                {language === "en" 
                  ? "Host customizable 1v1 and team battles, secure opponents, and compete for ELO ladder standings." 
                  : "Môi trường giao lưu PK tự do, thách đấu 1v1 hoặc CLB, tích điểm thăng hạng quân hàm ELO."}
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3 self-end md:self-center">
          <button
            onClick={() => {
              if (!currentUser) {
                onOpenAuthModal();
              } else if (!loggedInAthlete) {
                alert(language === "en"
                  ? "You must register a VSC System Athlete profile first to host a PK challenge!"
                  : "Bạn cần đăng ký Hồ sơ VĐV Hệ thống VSC trước khi đăng kèo đấu!"
                );
                if (typeof (window as any).triggerRegisterAthleteProfile === "function") {
                  (window as any).triggerRegisterAthleteProfile();
                }
              } else {
                setFormOpponentSearch("");
                setFormRefereeSearch("");
                setIsCreateModalOpen(true);
              }
            }}
            className="flex items-center gap-2 bg-rose-600 hover:bg-rose-700 text-white font-medium px-4 py-2.5 rounded-xl shadow-md cursor-pointer transition-colors"
          >
            <Plus className="w-4 h-4" />
            <span>{language === "en" ? "Host Challenge" : "Đăng Kèo PK"}</span>
          </button>
        </div>
      </div>

      {/* Main Tabs Navigation */}
      <div className="flex items-center border-b border-gray-200 mb-6 overflow-x-auto scrollbar-none">
        <button
          onClick={() => { setActiveSubTab("dashboard"); setActiveArenaChallenge(null); }}
          className={`px-5 py-3 font-semibold text-sm transition-all relative border-b-2 whitespace-nowrap flex items-center gap-2 ${
            activeSubTab === "dashboard" && !activeArenaChallenge
              ? "border-rose-600 text-rose-600 font-bold"
              : "border-transparent text-gray-500 hover:text-gray-800"
          }`}
        >
          <Flame className="w-4 h-4 text-rose-500 animate-pulse" />
          <span>{language === "en" ? "PK Dashboard" : "Trang Chủ Đấu Trường 🏟️"}</span>
        </button>

        <button
          onClick={() => { setActiveSubTab("lobby"); setActiveArenaChallenge(null); }}
          className={`px-5 py-3 font-semibold text-sm transition-all relative border-b-2 whitespace-nowrap flex items-center gap-2 ${
            activeSubTab === "lobby" && !activeArenaChallenge
              ? "border-rose-600 text-rose-600"
              : "border-transparent text-gray-500 hover:text-gray-800"
          }`}
        >
          <Sword className="w-4 h-4" />
          <span>{language === "en" ? "PK Matchmaking Lobby" : "Sảnh Kèo Đang Chờ"}</span>
          {challenges.filter(c => c.status === "open").length > 0 && (
            <span className="bg-rose-500 text-white text-xs px-2 py-0.5 rounded-full font-bold ml-1">
              {challenges.filter(c => c.status === "open").length}
            </span>
          )}
        </button>

        <button
          onClick={() => { setActiveSubTab("leaderboard"); setActiveArenaChallenge(null); }}
          className={`px-5 py-3 font-semibold text-sm transition-all relative border-b-2 whitespace-nowrap flex items-center gap-2 ${
            activeSubTab === "leaderboard"
              ? "border-rose-600 text-rose-600"
              : "border-transparent text-gray-500 hover:text-gray-800"
          }`}
        >
          <Trophy className="w-4 h-4" />
          <span>{language === "en" ? "PK ELO Standings" : "Bảng Anh Hùng PK"}</span>
        </button>

        <button
          onClick={() => { setActiveSubTab("history"); setActiveArenaChallenge(null); }}
          className={`px-5 py-3 font-semibold text-sm transition-all relative border-b-2 whitespace-nowrap flex items-center gap-2 ${
            activeSubTab === "history"
              ? "border-rose-600 text-rose-600"
              : "border-transparent text-gray-500 hover:text-gray-800"
          }`}
        >
          <Award className="w-4 h-4" />
          <span>{language === "en" ? "Match Results History" : "Lịch Sử Kết Quả"}</span>
        </button>
      </div>

      {/* Main Container */}
      <div className="min-h-[400px]">
        {loading ? (
          <div className="flex flex-col items-center justify-center py-20">
            <div className="w-8 h-8 border-4 border-rose-500 border-t-transparent rounded-full animate-spin"></div>
            <p className="text-gray-500 text-sm mt-4">
              {language === "en" ? "Loading arena status..." : "Đang tải dữ liệu sảnh đấu..."}
            </p>
          </div>
        ) : activeArenaChallenge ? (
          /* ========================================================= */
          /* 🏟️ DEDICATED REAL-TIME PK ARENA VIEW                      */
          /* ========================================================= */
          <PkArenaView activeArenaChallenge={activeArenaChallenge} canEditChallenger={canEditChallenger} canEditOpponent={canEditOpponent} challengerRatio={challengerRatio} challengerScoresInput={challengerScoresInput} challengerShotsInput={challengerShotsInput} challengerUrlInput={challengerUrlInput} currentUser={currentUser} formatDate={formatDate} handleAddRound={handleAddRound} handleOpenDeleteSetConfirm={handleOpenDeleteSetConfirm} handleUpdateLiveUrl={handleUpdateLiveUrl} handleUpdateScores={handleUpdateScores} handleViewAthleteProfile={handleViewAthleteProfile} hasRefereeAssigned={hasRefereeAssigned} isChallengerOfMatch={isChallengerOfMatch} isOpponentOfMatch={isOpponentOfMatch} isRefereeOfMatch={isRefereeOfMatch} language={language} onOpenAuthModal={onOpenAuthModal} opponentRatio={opponentRatio} opponentScoresInput={opponentScoresInput} opponentShotsInput={opponentShotsInput} opponentUrlInput={opponentUrlInput} saveScoresAndShotsToDb={saveScoresAndShotsToDb} setActiveArenaChallenge={setActiveArenaChallenge} setChallengerRatio={setChallengerRatio} setChallengerScoresInput={setChallengerScoresInput} setChallengerShotsInput={setChallengerShotsInput} setChallengerUrlInput={setChallengerUrlInput} setIsSignConfirmModalOpen={setIsSignConfirmModalOpen} setOpponentRatio={setOpponentRatio} setOpponentScoresInput={setOpponentScoresInput} setOpponentShotsInput={setOpponentShotsInput} setOpponentUrlInput={setOpponentUrlInput} setShowArenaVideos={setShowArenaVideos} showArenaVideos={showArenaVideos} systemAthletes={systemAthletes} systemClubs={systemClubs} />
        ) : activeSubTab === "dashboard" ? (
          /* ========================================================= */
          /* 🏟️ ARENA DASHBOARD HOME VIEW                             */
          /* ========================================================= */
          <PkDashboardHome 
            challenges={challenges}
            pkLeaderboard={pkLeaderboard}
            setActiveSubTab={setActiveSubTab}
            setActiveArenaChallenge={setActiveArenaChallenge}
            setSelectedDetailChallenge={setSelectedDetailChallenge}
            language={language}
            onViewAthleteProfile={handleViewAthleteProfile}
            currentUser={currentUser}
            onAcceptChallenge={handleAcceptChallenge}
            onOpenAuthModal={onOpenAuthModal}
            onApproveJoinRequest={handleApproveJoinRequest}
            onDeclineJoinRequest={handleDeclineJoinRequest}
            onCancelJoinRequest={handleCancelJoinRequest}
            onEditChallenge={openEditModal}
            onDeleteChallenge={handleDeleteChallenge}
            openUpdateVideoModal={openUpdateVideoModal}
            isAdmin={Boolean(currentUser?.email && ["vscvietnamslingshot@gmail.com", "nahnatofficial@gmail.com"].includes(currentUser.email.toLowerCase()))}
            systemClubs={systemClubs}
            systemAthletes={systemAthletes}
            onViewClubHub={onViewClubHub}
          />
        ) : activeSubTab === "lobby" ? (
          /* ========================================================= */
          /* 🏟️ CHALLEGING MATCHES LOBBY LIST VIEW                     */
          /* ========================================================= */
          <PkLobbyList currentUser={currentUser} filterStatus={filterStatus} filterType={filterType} filteredChallenges={filteredChallenges} formatDate={formatDate} getPlayerClubName={getPlayerClubName} handleAcceptChallenge={handleAcceptChallenge} handleApproveJoinRequest={handleApproveJoinRequest} handleCancelJoinRequest={handleCancelJoinRequest} handleClubClick={handleClubClick} handleDeclineJoinRequest={handleDeclineJoinRequest} handleProfileOrClubClick={handleProfileOrClubClick} language={language} openDeleteConfirmation={openDeleteConfirmation} openEditModal={openEditModal} searchQuery={searchQuery} setActiveArenaChallenge={setActiveArenaChallenge} setFilterStatus={setFilterStatus} setFilterType={setFilterType} setSearchQuery={setSearchQuery} />
        ) : activeSubTab === "leaderboard" ? (
          /* ========================================================= */
          /* 🏆 PK LEADERSHIP ELO RATING BOARD                        */
          /* ========================================================= */
          <PkEloLeaderboard filteredLeaderboard={filteredLeaderboard} handleProfileOrClubClick={handleProfileOrClubClick} language={language} leaderboardSubTab={leaderboardSubTab} setLeaderboardSubTab={setLeaderboardSubTab} />
        ) : (
          /* ========================================================= */
          /* 📜 COMPLETED PK MATCHES ARCHIVES LIST VIEW                 */
          /* ========================================================= */
          <PkHistoryList currentUser={currentUser} filteredChallenges={filteredChallenges} formatDate={formatDate} handleProfileOrClubClick={handleProfileOrClubClick} language={language} openDeleteConfirmation={openDeleteConfirmation} openUpdateVideoModal={openUpdateVideoModal} setSelectedDetailChallenge={setSelectedDetailChallenge} systemAthletes={systemAthletes} systemClubs={systemClubs} />
        )}
      </div>

      {/* ========================================================= */}
      {/* ➕ HOST CHALLENGE CREATION MODAL                             */}
      {/* ========================================================= */}
      <PkCreateChallengeModal actionLoading={actionLoading} filteredFormAthletes={filteredFormAthletes} filteredFormReferees={filteredFormReferees} formChallengerLiveUrl={formChallengerLiveUrl} formDateTime={formDateTime} formDescription={formDescription} formDesignateOpponent={formDesignateOpponent} formDesignatedOpponentClubId={formDesignatedOpponentClubId} formDistance={formDistance} formLocation={formLocation} formOpponentSearch={formOpponentSearch} formPin={formPin} formRefereeSearch={formRefereeSearch} formRules={formRules} formSetsCountCustom={formSetsCountCustom} formSetsCountOption={formSetsCountOption} formShotsPerSet={formShotsPerSet} formTargetDetail={formTargetDetail} formTargetTouchShots={formTargetTouchShots} formTargetType={formTargetType} formTeamSize={formTeamSize} formTitle={formTitle} formType={formType} formVscWager={formVscWager} formWinMechanism={formWinMechanism} handleCreateChallenge={handleCreateChallenge} handleFormTargetTouchShotsChange={handleFormTargetTouchShotsChange} handleWinMechanismChange={handleWinMechanismChange} isCreateModalOpen={isCreateModalOpen} language={language} loggedInAthlete={loggedInAthlete} loggedInClubs={loggedInClubs} selectedAthleteId={selectedAthleteId} selectedAthleteVscPoints={selectedAthleteVscPoints} selectedClubId={selectedClubId} setFormChallengerLiveUrl={setFormChallengerLiveUrl} setFormDateTime={setFormDateTime} setFormDescription={setFormDescription} setFormDesignateOpponent={setFormDesignateOpponent} setFormDesignatedOpponentAthleteId={setFormDesignatedOpponentAthleteId} setFormDesignatedOpponentClubId={setFormDesignatedOpponentClubId} setFormDistance={setFormDistance} setFormLocation={setFormLocation} setFormOpponentSearch={setFormOpponentSearch} setFormPin={setFormPin} setFormRefereeEmail={setFormRefereeEmail} setFormRefereeSearch={setFormRefereeSearch} setFormRules={setFormRules} setFormSetsCountCustom={setFormSetsCountCustom} setFormSetsCountOption={setFormSetsCountOption} setFormShotsPerSet={setFormShotsPerSet} setFormTargetDetail={setFormTargetDetail} setFormTargetType={setFormTargetType} setFormTeamSize={setFormTeamSize} setFormTitle={setFormTitle} setFormType={setFormType} setFormVscWager={setFormVscWager} setIsCreateModalOpen={setIsCreateModalOpen} setSelectedAthleteId={setSelectedAthleteId} setSelectedClubId={setSelectedClubId} setShowFormOpponentSuggestions={setShowFormOpponentSuggestions} setShowFormRefereeSuggestions={setShowFormRefereeSuggestions} showFormOpponentSuggestions={showFormOpponentSuggestions} showFormRefereeSuggestions={showFormRefereeSuggestions} systemAthletes={systemAthletes} systemClubs={systemClubs} />

      {/* ========================================================= */}
      {/* ⚙️ EDIT CHALLENGE SETTINGS MODAL                            */}
      {/* ========================================================= */}
      <PkEditChallengeModal actionLoading={actionLoading} editChallengerLiveUrl={editChallengerLiveUrl} editDateTime={editDateTime} editDescription={editDescription} editDesignateOpponent={editDesignateOpponent} editDesignatedOpponentClubId={editDesignatedOpponentClubId} editDistance={editDistance} editLocation={editLocation} editOpponentLiveUrl={editOpponentLiveUrl} editOpponentSearch={editOpponentSearch} editPin={editPin} editRefereeSearch={editRefereeSearch} editRules={editRules} editSelectedAthleteId={editSelectedAthleteId} editSelectedAthleteVscPoints={editSelectedAthleteVscPoints} editSelectedClubId={editSelectedClubId} editSetsCountCustom={editSetsCountCustom} editSetsCountOption={editSetsCountOption} editShotsPerSet={editShotsPerSet} editTargetDetail={editTargetDetail} editTargetTouchShots={editTargetTouchShots} editTargetType={editTargetType} editTeamSize={editTeamSize} editTitle={editTitle} editType={editType} editVscWager={editVscWager} editWinMechanism={editWinMechanism} editingChallenge={editingChallenge} filteredEditAthletes={filteredEditAthletes} filteredEditReferees={filteredEditReferees} handleEditTargetTouchShotsChange={handleEditTargetTouchShotsChange} handleEditWinMechanismChange={handleEditWinMechanismChange} handleUpdateChallengeSettings={handleUpdateChallengeSettings} isEditModalOpen={isEditModalOpen} language={language} loggedInAthlete={loggedInAthlete} loggedInClubs={loggedInClubs} setEditChallengerLiveUrl={setEditChallengerLiveUrl} setEditDateTime={setEditDateTime} setEditDescription={setEditDescription} setEditDesignateOpponent={setEditDesignateOpponent} setEditDesignatedOpponentAthleteId={setEditDesignatedOpponentAthleteId} setEditDesignatedOpponentClubId={setEditDesignatedOpponentClubId} setEditDistance={setEditDistance} setEditLocation={setEditLocation} setEditOpponentLiveUrl={setEditOpponentLiveUrl} setEditOpponentSearch={setEditOpponentSearch} setEditPin={setEditPin} setEditRefereeEmail={setEditRefereeEmail} setEditRefereeSearch={setEditRefereeSearch} setEditRules={setEditRules} setEditSelectedAthleteId={setEditSelectedAthleteId} setEditSelectedClubId={setEditSelectedClubId} setEditSetsCountCustom={setEditSetsCountCustom} setEditSetsCountOption={setEditSetsCountOption} setEditShotsPerSet={setEditShotsPerSet} setEditTargetDetail={setEditTargetDetail} setEditTargetType={setEditTargetType} setEditTeamSize={setEditTeamSize} setEditTitle={setEditTitle} setEditType={setEditType} setEditVscWager={setEditVscWager} setEditingChallenge={setEditingChallenge} setIsEditModalOpen={setIsEditModalOpen} setShowEditOpponentSuggestions={setShowEditOpponentSuggestions} setShowEditRefereeSuggestions={setShowEditRefereeSuggestions} showEditOpponentSuggestions={showEditOpponentSuggestions} showEditRefereeSuggestions={showEditRefereeSuggestions} systemAthletes={systemAthletes} systemClubs={systemClubs} />

      {/* ========================================================= */}
      {/* 🗑️ TWO-STEP PERMANENT DELETE CONFIRMATION MODAL             */}
      {/* ========================================================= */}
      <PkDeleteChallengeConfirm actionLoading={actionLoading} deleteChallengeId={deleteChallengeId} deleteConfirmStep={deleteConfirmStep} handleConfirmDeleteFinal={handleConfirmDeleteFinal} handleConfirmDeleteStep1={handleConfirmDeleteStep1} language={language} setDeleteChallengeId={setDeleteChallengeId} setDeleteConfirmStep={setDeleteConfirmStep} />

      {/* ========================================================= */}
      {/* 🛑 CANCEL JOIN REQUEST CONFIRMATION MODAL                   */}
      {/* ========================================================= */}
      <PkCancelRequestConfirm actionLoading={actionLoading} cancelRequestTarget={cancelRequestTarget} handleConfirmCancelJoinRequest={handleConfirmCancelJoinRequest} language={language} setCancelRequestTarget={setCancelRequestTarget} />

      {/* ========================================================= */}
      {/* 🗑️ TWO-STEP INDIVIDUAL SET DELETE CONFIRMATION MODAL        */}
      {/* ========================================================= */}
      <PkDeleteSetConfirm actionLoading={actionLoading} deleteSetConfirmStep={deleteSetConfirmStep} deletingSetIndex={deletingSetIndex} handleConfirmDeleteSet={handleConfirmDeleteSet} language={language} setDeleteSetConfirmStep={setDeleteSetConfirmStep} setDeletingSetIndex={setDeletingSetIndex} />

      {/* ========================================================= */}
      {/* 👁️ COMPLETED MATCH DETAILS POP-UP MODAL                   */}
      {/* ========================================================= */}
      <PkChallengeDetailModal currentUser={currentUser} detailChallengerRatio={detailChallengerRatio} detailOpponentRatio={detailOpponentRatio} formatDate={formatDate} handleViewAthleteProfile={handleViewAthleteProfile} language={language} onOpenAuthModal={onOpenAuthModal} selectedDetailChallenge={selectedDetailChallenge} setDetailChallengerRatio={setDetailChallengerRatio} setDetailOpponentRatio={setDetailOpponentRatio} setSelectedDetailChallenge={setSelectedDetailChallenge} setShowDetailedVideos={setShowDetailedVideos} showDetailedVideos={showDetailedVideos} systemAthletes={systemAthletes} systemClubs={systemClubs} />
      {/* ========================================================= */}
      {/* 📹 UPDATE HISTORICAL MATCH VIDEO LINKS MODAL              */}
      {/* ========================================================= */}
      <PkUpdateVideoModal actionLoading={actionLoading} handleSaveVideoUrls={handleSaveVideoUrls} language={language} setTempChallengerUrl={setTempChallengerUrl} setTempOpponentUrl={setTempOpponentUrl} setUpdatingVideoChallenge={setUpdatingVideoChallenge} tempChallengerUrl={tempChallengerUrl} tempOpponentUrl={tempOpponentUrl} updatingVideoChallenge={updatingVideoChallenge} />

      {/* ========================================================= */}
      {/* 🎯 VIEWPORT CENTER TARGET SHOTS REACHED ANNOUNCEMENT       */}
      {/* ========================================================= */}
      <PkTouchAnnouncement language={language} setTouchAnnouncement={setTouchAnnouncement} touchAnnouncement={touchAnnouncement} />

      {/* ========================================================= */}
      {/* ✍️ SIGNATURE / LOCK SCORE CONFIRMATION MODAL               */}
      {/* ========================================================= */}
      <PkSignConfirmModal activeArenaChallenge={activeArenaChallenge} challengerScoresInput={challengerScoresInput} handleUpdateScores={handleUpdateScores} isSignConfirmModalOpen={isSignConfirmModalOpen} language={language} opponentScoresInput={opponentScoresInput} setIsSignConfirmModalOpen={setIsSignConfirmModalOpen} />

      {/* Athlete System Profile Details Modal */}
      {profileModalMounted && (
      <AthleteProfileModal
        isOpen={selectedProfileAthlete !== null}
        onClose={() => setSelectedProfileAthlete(null)}
        athlete={selectedProfileAthlete}
        history={[]}
        onlineTournaments={onlineTournaments}
        currentUser={currentUser}
        isGlobalAdmin={false}
        language={language}
      />
      )}

      {/* Custom Accept Modal */}
      <PkAcceptChallengeModal acceptError={acceptError} acceptPinInput={acceptPinInput} actionLoading={actionLoading} activeAcceptChallenge={activeAcceptChallenge} handleImmediateJoinWithPin={handleImmediateJoinWithPin} handleRequestJoinWithoutPin={handleRequestJoinWithoutPin} language={language} loggedInAthlete={loggedInAthlete} setAcceptError={setAcceptError} setAcceptPinInput={setAcceptPinInput} setActiveAcceptChallenge={setActiveAcceptChallenge} />

      {/* Live Challenger "Modal nổ" Popup Notification */}
      <PkNewApplicantNotice language={language} newApplicantNotification={newApplicantNotification} setActiveSubTab={setActiveSubTab} setNewApplicantNotification={setNewApplicantNotification} systemAthletes={systemAthletes} systemClubs={systemClubs} />

      {/* Live Applicant "Modal nổ" Rejection Notification */}
      <PkRejectionNotice language={language} rejectionNotification={rejectionNotification} setRejectionNotification={setRejectionNotification} />

      {/* Live Applicant "Modal nổ" Approval Notification */}
      <PkApprovedNotice approvedNotification={approvedNotification} language={language} setApprovedNotification={setApprovedNotification} />

      {/* Reusable Club Hub Modal */}
      {selectedClubHub && (
        <VscSystemClubsDirectory
          currentUser={currentUser}
          userRole={currentUser?.uid === selectedClubHub.creatorUid ? "admin" : "user"}
          history={[]}
          onlineTournaments={onlineTournaments}
          onOpenAuthModal={onOpenAuthModal}
          externalSelectedClub={selectedClubHub}
          onCloseExternalSelectedClub={() => setSelectedClubHub(null)}
          hideDirectoryList={true}
        />
      )}

    </div>
  );
};
