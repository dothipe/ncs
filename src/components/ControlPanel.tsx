import React, { useState, useEffect, useMemo } from "react";
import { createPortal } from "react-dom";
import { 
  subscribeToTournamentsList, 
  deleteOnlineTournament,
  createOnlineTournament,
  getUserProfile,
  updateUserProfile,
  getVscSystemAthletes,
  saveVscSystemAthletes,
  TournamentData,
  createSystemClub,
  requestToJoinClub,
  cancelJoinRequest,
  handleClubJoinRequest,
  leaveClub,
  kickClubMember,
  addClubMemberDirectly,
  transferClubLeadership,
  updateClubProfile,
  getUserProfileByEmail
} from "../lib/firebaseService";
import { auth, db, collection, query, orderBy, onSnapshot, doc, deleteDoc, updateDoc, addDoc } from "../firebase";
import { sendNotification } from "../lib/notificationService";
import { motion } from "motion/react";
import { showToast } from "../utils/toast";
import { VIETNAM_PROVINCES } from "../utils/provinces";
import { 
  Activity,
  Flame,
  Trophy, 
  Users, 
  Calendar, 
  Search, 
  User, 
  Award, 
  Trash2, 
  ArrowRight,
  ShieldCheck,
  ShieldAlert,
  Sliders,
  LogIn,
  SlidersHorizontal,
  Inbox,
  AlertTriangle,
  UserCheck,
  CreditCard,
  MapPin,
  Building,
  Image as ImageIcon,
  Save,
  CheckCircle,
  HelpCircle,
  Clock,
  Copy,
  RefreshCw,
  Plus,
  LogOut,
  Sword,
  X,
  Key,
  Target,
  Tv,
  Video,
  ExternalLink,
  Share2
} from "lucide-react";
import { Athlete, DistanceConfig, SystemClub, PKChallenge, TrainingSession } from "../types";
import { getHitCount } from "../utils/qualification";
import { useLanguage } from "../context/LanguageContext";
import { Club } from "../types";
import { VscSystemClubsDirectory } from "./VscSystemClubsDirectory";
import TrainingTracker from "./TrainingTracker";
import { SmartGuideTrigger } from "./GuidesView";
import { ChatWidget } from "./ChatWidget";
import { getVscTitleAndBadge, getChallengeTargetLabel } from "../lib/vscPointsHelper";

interface ControlPanelProps {
  isGlobalAdmin?: boolean;
  onSelectTournament: (id: string, tournament: TournamentData) => void;
  activeHistoryId: string | null;
  onOpenAuthModal: () => void;
  forceSubTab?: "profile" | "club" | "created" | "referee" | "pk_challenges" | "training";
  systemClubs?: SystemClub[];
  vscSystemAthletes?: Athlete[];
  onlineTournaments?: TournamentData[];
  onChangeActiveTab?: (tab: "home" | "desktop" | "dashboard" | "scoring" | "input_scores" | "leaderboard" | "teams" | "athletes" | "settings" | "history" | "control_panel" | "qltv" | "vsc_system_directory" | "vsc_clubs_directory" | "pk_lobby") => void;
  onSelectPkChallenge?: (id: string, subTab?: "dashboard" | "lobby" | "leaderboard" | "history") => void;
  onEditPkChallenge?: (id: string) => void;
  onViewClubHub?: (club: SystemClub) => void;
  onSubTabChange?: (subTab: "profile" | "club" | "created" | "referee" | "pk_challenges" | "training") => void;
}

import { cleanFacebookUrlForEmbed } from "../utils/facebook";
import { CpDeleteConfirm, CpCopyTournamentModal, CpLeaveClubModal, CpKickMemberModal, CpEditChallengeModal, CpChallengeDetailModal, CpVideoModal } from "./ControlPanelModals";

export { resolveTournamentType, getTournamentModeLabel } from "../utils/tournamentMode";
import { resolveTournamentType, getTournamentModeLabel } from "../utils/tournamentMode";
import { CpProfileSection, CpClubSection, CpCreatedSection, CpRefereeSection, CpPkChallengesSection } from "./ControlPanelSections";

export { getClubStats } from "../utils/clubStats";
import { getClubStats } from "../utils/clubStats";

export const ControlPanel: React.FC<ControlPanelProps> = ({
  isGlobalAdmin,
  onSelectTournament,
  activeHistoryId,
  onOpenAuthModal,
  forceSubTab,
  systemClubs = [],
  vscSystemAthletes = [],
  onlineTournaments = [],
  onChangeActiveTab,
  onSelectPkChallenge,
  onEditPkChallenge,
  onViewClubHub,
  onSubTabChange
}) => {
  const { language } = useLanguage();
  const [tournaments, setTournaments] = useState<TournamentData[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [currentUser, setCurrentUser] = useState(auth.currentUser);
  const [showConfirmDeleteId, setShowConfirmDeleteId] = useState<string | null>(null);

  // PK Challenge Modals States
  const [selectedDetailChallenge, setSelectedDetailChallenge] = useState<PKChallenge | null>(null);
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
  const [editVscWager, setEditVscWager] = useState<number>(0);

  const [editType, setEditType] = useState<"solo_1v1" | "team_vs_team" | "">("solo_1v1");
  const [editTeamSize, setEditTeamSize] = useState<number>(3);
  const [editSelectedAthleteId, setEditSelectedAthleteId] = useState("");

  const [editSelectedClubId, setEditSelectedClubId] = useState("");
  const [editDesignateOpponent, setEditDesignateOpponent] = useState(false);
  const [editDesignatedOpponentAthleteId, setEditDesignatedOpponentAthleteId] = useState("");
  const [editDesignatedOpponentClubId, setEditDesignatedOpponentClubId] = useState("");
  const [editPin, setEditPin] = useState("");
  const [actionLoading, setActionLoading] = useState(false);

  // States for 2-step confirmation to cancel a challenge
  const [cancelChallengeId, setCancelChallengeId] = useState<string | null>(null);
  const [cancelStep, setCancelStep] = useState<number>(0); // 0 = closed, 1 = first confirm, 2 = second confirm

  // State for Club Hub Modal
  const [selectedClubHub, setSelectedClubHub] = useState<SystemClub | null>(null);

  // States for Video Links Update Modal
  const [isVideoModalOpen, setIsVideoModalOpen] = useState(false);
  const [videoTargetChallenge, setVideoTargetChallenge] = useState<PKChallenge | null>(null);
  const [videoChallengerUrl, setVideoChallengerUrl] = useState("");
  const [videoOpponentUrl, setVideoOpponentUrl] = useState("");
  const [videoSaving, setVideoSaving] = useState(false);

  // Aspect ratio and collapse state for details modal
  const [detailChallengerRatio, setDetailChallengerRatio] = useState<"9:16" | "16:9">("9:16");
  const [detailOpponentRatio, setDetailOpponentRatio] = useState<"9:16" | "16:9">("9:16");
  const [showDetailedVideos, setShowDetailedVideos] = useState(false);

  const openUpdateVideoModal = (challenge: PKChallenge) => {
    setVideoTargetChallenge(challenge);
    setVideoChallengerUrl(challenge.challengerLiveUrl || "");
    setVideoOpponentUrl(challenge.opponentLiveUrl || "");
    setIsVideoModalOpen(true);
  };

  const handleUpdateVideo = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!videoTargetChallenge) return;
    setVideoSaving(true);
    try {
      const challengeRef = doc(db, "pk_challenges", videoTargetChallenge.id);
      await updateDoc(challengeRef, {
        challengerLiveUrl: videoChallengerUrl.trim() || null,
        opponentLiveUrl: videoOpponentUrl.trim() || null
      });

      if (selectedDetailChallenge && selectedDetailChallenge.id === videoTargetChallenge.id) {
        setSelectedDetailChallenge({
          ...selectedDetailChallenge,
          challengerLiveUrl: videoChallengerUrl.trim() || null,
          opponentLiveUrl: videoOpponentUrl.trim() || null
        });
      }

      setIsVideoModalOpen(false);
      setVideoTargetChallenge(null);
    } catch (err) {
      console.error("Error updating video URLs:", err);
      alert(language === "en" ? "Failed to update video links. Please try again." : "Không thể cập nhật liên kết video. Vui lòng thử lại.");
    } finally {
      setVideoSaving(false);
    }
  };

  const loggedInAthlete = useMemo(() => {
    if (!currentUser || !vscSystemAthletes) return null;
    const myEmail = currentUser.email?.toLowerCase().trim();
    return vscSystemAthletes.find(a => a.email && a.email.toLowerCase().trim() === myEmail) || null;
  }, [currentUser, vscSystemAthletes]);

  // Find currently selected athlete in the edit form
  const editSelectedAthleteProfile = useMemo(() => {
    if (!editSelectedAthleteId) return loggedInAthlete;
    return vscSystemAthletes.find(a => a.id === editSelectedAthleteId) || null;
  }, [editSelectedAthleteId, vscSystemAthletes, loggedInAthlete]);

  const editSelectedAthleteVscPoints = useMemo(() => {
    if (!editSelectedAthleteProfile) return 0;
    return editSelectedAthleteProfile.vscPoints !== undefined ? editSelectedAthleteProfile.vscPoints : 0;
  }, [editSelectedAthleteProfile]);

  const loggedInClubs = useMemo(() => {
    if (!currentUser || !systemClubs) return [];
    return systemClubs.filter(club => {
      if (club.creatorUid === currentUser.uid) return true;
      const members = club.members || [];
      return members.some(m => m.uid === currentUser.uid);
    });
  }, [currentUser, systemClubs]);

  const getPlayerClubName = (name: string) => {
    const directClub = systemClubs.find(c => c.name?.trim().toLowerCase() === name.trim().toLowerCase());
    if (directClub) return directClub.name;

    const ath = vscSystemAthletes.find(a => a.name?.trim().toLowerCase() === name.trim().toLowerCase());
    if (ath && ath.clubName) return ath.clubName;

    return null;
  };

  const handleClubClick = (clubName: string) => {
    const matchingClub = systemClubs.find(c => c.name?.trim().toLowerCase() === clubName.trim().toLowerCase());
    if (matchingClub) {
      if (onViewClubHub) onViewClubHub(matchingClub);
      else setSelectedClubHub(matchingClub);
    }
  };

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

  const handleEditWinMechanismChange = (val: "by_sets" | "by_total_points" | "by_target_shots") => {
    setEditWinMechanism(val);
    if (val === "by_target_shots") {
      setEditSetsCountOption("1");
      setEditSetsCountCustom("1");
      setEditTargetTouchShots(5);
      setEditShotsPerSet(20);
      setEditRules(language === "en" ? `Target Shots (First to reach 5 hits wins)` : `Bắn chạm 5 viên`);
    } else {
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

  const handleEditTargetTouchShotsChange = (val: number) => {
    setEditTargetTouchShots(val);
    setEditRules(language === "en" ? `Target Shots (First to reach ${val} hits wins)` : `Bắn chạm ${val} viên`);
  };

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
    setEditVscWager(challenge.vscWager || 0);

    setEditType(challenge.type || "solo_1v1");
    setEditTeamSize(challenge.teamSize || 3);
    setEditPin(challenge.pin || "");
    setEditDesignateOpponent(!!challenge.opponentName);
    setEditDesignatedOpponentAthleteId(challenge.opponentAthleteId || "");
    
    const matchingClub = systemClubs.find(c => c.name === challenge.opponentName);
    setEditDesignatedOpponentClubId(matchingClub?.id || "");

    const matchingAthlete = vscSystemAthletes.find(a => a.name === challenge.challengerName);
    setEditSelectedAthleteId(matchingAthlete?.id || loggedInAthlete?.id || (vscSystemAthletes[0] ? vscSystemAthletes[0].id : ""));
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

  const handleUpdateChallengeSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser || !editingChallenge) return;

    if (editType === "solo_1v1" && editVscWager > 0) {
      if (editVscWager > editSelectedAthleteVscPoints) {
        alert(
          language === "en"
            ? `You do not have enough VSC points to wager! Your current balance is ${editSelectedAthleteVscPoints} VSC points.`
            : `Bạn không đủ điểm VSC để đổi cấu hình mức điểm cược này! Số dư hiện tại của bạn: ${editSelectedAthleteVscPoints} điểm VSC.`
        );
        return;
      }
    }

    setActionLoading(true);
    try {
      const challengeRef = doc(db, "vsc_pk_challenges", editingChallenge.id);
      const finalSetsCount = editSetsCountOption === "custom" 
        ? (Number(editSetsCountCustom) || 3) 
        : (Number(editSetsCountOption) || 3);
      
      let creatorName = editingChallenge.challengerName;
      let creatorAvatar = editingChallenge.challengerAvatar;

      if (editType === "solo_1v1" && editSelectedAthleteId) {
        const linkedAth = vscSystemAthletes.find(a => a.id === editSelectedAthleteId);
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
        vscWager: editType === "solo_1v1" ? (Number(editVscWager) || 0) : 0,
        type: editType,
        challengerName: creatorName,
        challengerAvatar: creatorAvatar,
        pin: editPin.trim() || ""
      };

      if (editType === "team_vs_team") {
        updates.teamSize = editTeamSize;
      }

      if (editDesignateOpponent) {
        let opName = "";
        let opAvatar = "";
        let opAthleteId = "";

        if (editType === "solo_1v1" && editDesignatedOpponentAthleteId) {
          const linkedAth = vscSystemAthletes.find(a => a.id === editDesignatedOpponentAthleteId);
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
  
  // State for Copy Tournament Modal
  const [copyModalTour, setCopyModalTour] = useState<TournamentData | null>(null);
  const [copyMatchName, setCopyMatchName] = useState("");
  const [isCopying, setIsCopying] = useState(false);

  const handleOpenCopyModal = (tour: TournamentData) => {
    setCopyModalTour(tour);
    setCopyMatchName(`${tour.matchName} (Bản sao)`);
  };

  const handleConfirmCopy = async () => {
    if (!copyModalTour || !currentUser) return;
    if (!copyMatchName.trim()) {
      alert(language === "en" ? "Please enter a new tournament name!" : "Vui lòng nhập tên giải đấu mới!");
      return;
    }
    setIsCopying(true);
    try {
      const cleanAthleteScores = (ath: Athlete): Athlete => ({
        ...ath,
        scores: {},
        soloHits: {},
        soloRounds: {},
        calledBy: "",
      });

      const mapCleanUniqueAthletes = (...lists: (Athlete[] | undefined)[]): Athlete[] => {
        const map = new Map<string, Athlete>();
        lists.forEach(list => {
          (list || []).forEach(ath => {
            if (ath && ath.id && !map.has(ath.id)) {
              map.set(ath.id, cleanAthleteScores(ath));
            }
          });
        });
        return Array.from(map.values());
      };

      const allMasterAthletes = mapCleanUniqueAthletes(
        copyModalTour.masterAthletes,
        copyModalTour.inputAthletes,
        copyModalTour.athletes,
        copyModalTour.teamInputAthletes,
        copyModalTour.teamAthletes
      );

      const newTourId = await createOnlineTournament(
        copyMatchName.trim(),
        currentUser.uid,
        currentUser.email || "",
        {
          competitionMode: copyModalTour.competitionMode || "individual",
          tournamentType: copyModalTour.tournamentType || "individual",
          shotsCount: copyModalTour.shotsCount || 10,
          teamShotsCount: copyModalTour.teamShotsCount || 10,
          laneCapacity: copyModalTour.laneCapacity,
          directMaxPoints: copyModalTour.directMaxPoints,
          teamDirectMaxPoints: copyModalTour.teamDirectMaxPoints,
          directMaxShots: copyModalTour.directMaxShots,
          teamDirectMaxShots: copyModalTour.teamDirectMaxShots,
          distances: copyModalTour.distances || [],
          teamDistances: copyModalTour.teamDistances || [],
          athletes: [], // Clean individual recorded scores
          teamAthletes: [], // Clean team recorded scores
          inputAthletes: [], // Empty draft scoring grid
          teamInputAthletes: [], // Empty draft team scoring grid
          masterAthletes: allMasterAthletes,
          clubs: copyModalTour.clubs || [],
          avatarUrl: copyModalTour.avatarUrl,
          bannerUrl: copyModalTour.bannerUrl,
          referees: copyModalTour.referees || [],
          subAdmins: copyModalTour.subAdmins || [],
          startDate: copyModalTour.startDate,
          endDate: copyModalTour.endDate,
        }
      );

      alert(language === "en" ? `Successfully copied new tournament "${copyMatchName.trim()}"! All previous scores have been cleared, while configuration and athlete roster are preserved.` : `Đã copy thành công giải đấu mới "${copyMatchName.trim()}"! Toàn bộ điểm số cũ đã được xóa sạch, giữ nguyên cấu hình và danh sách VĐV.`);
      setCopyModalTour(null);
      if (newTourId && onSelectTournament) {
        onSelectTournament(newTourId, { id: newTourId, matchName: copyMatchName.trim() });
      }
    } catch (err: any) {
      console.error("Failed to copy tournament:", err);
      alert(language === "en" ? `Error copying tournament: ${err.message || err}` : `Lỗi khi sao chép giải đấu: ${err.message || err}`);
    } finally {
      setIsCopying(false);
    }
  };
  
  const handleCancelPkChallenge = async (challengeId: string) => {
    try {
      await deleteDoc(doc(db, "vsc_pk_challenges", challengeId));
      alert(language === "en" ? "Challenge cancelled successfully!" : "Hủy và xóa kèo đấu thành công!");
    } catch (err: any) {
      console.error("Error deleting challenge:", err);
      alert(language === "en" ? `Error cancelling challenge: ${err.message}` : `Lỗi khi hủy kèo đấu: ${err.message}`);
    } finally {
      setCancelChallengeId(null);
      setCancelStep(0);
    }
  };

  const handleApproveJoinRequest = async (challenge: PKChallenge, request: any) => {
    const confirmApprove = window.confirm(
      language === "en"
        ? `Are you sure you want to select "${request.name}" as your match opponent?`
        : `Bạn có chắc chắn muốn đồng ý chọn "${request.name}" làm đối thủ thi đấu không?`
    );
    if (!confirmApprove) return;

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
      if (currentUser) {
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
      }
    } catch (err: any) {
      console.error("Error approving request:", err);
      alert("Lỗi khi phê duyệt đối thủ: " + err.message);
    }
  };

  const handleDeclineJoinRequest = async (challenge: PKChallenge, request: any) => {
    const confirmDecline = window.confirm(
      language === "en"
        ? `Are you sure you want to decline "${request.name}"'s request?`
        : `Bạn có chắc chắn muốn từ chối yêu cầu của "${request.name}" không?`
    );
    if (!confirmDecline) return;

    try {
      const challengeRef = doc(db, "vsc_pk_challenges", challenge.id);
      await updateDoc(challengeRef, {
        joinRequests: challenge.joinRequests?.filter(r => r.uid !== request.uid) || []
      });
      alert(language === "en" ? "Declined request." : "Đã từ chối yêu cầu ứng tuyển.");

      // Send persistent notification to the declined user
      if (currentUser) {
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
      }
    } catch (err: any) {
      console.error("Error declining request:", err);
      alert("Lỗi khi từ chối yêu cầu: " + err.message);
    }
  };

  // Tab can be profile (hồ sơ của tôi), club (câu lạc bộ), created (giải tôi tạo), referee (giải tôi trọng tài), pk_challenges (thách đấu PK), training (tiến trình tập luyện)
  const [subTab, setSubTab] = useState<"profile" | "club" | "created" | "referee" | "pk_challenges" | "training">(forceSubTab || "profile");

  // Sync subtab if forceSubTab changes
  useEffect(() => {
    if (forceSubTab && forceSubTab !== subTab) {
      setSubTab(forceSubTab);
    }
  }, [forceSubTab]);

  const handleSubTabChange = (newTab: "profile" | "club" | "created" | "referee" | "pk_challenges" | "training") => {
    setSubTab(newTab);
    onSubTabChange?.(newTab);
  };

  // Profile management state
  const [profile, setProfile] = useState<any>(null);
  const [profileLoading, setProfileLoading] = useState(false);
  const [savingProfile, setSavingProfile] = useState(false);

  // Club Management states
  const [newClubName, setNewClubName] = useState("");
  const [newClubProvince, setNewClubProvince] = useState("");
  const [newClubLogoUrl, setNewClubLogoUrl] = useState("");
  const [newClubDesc, setNewClubDesc] = useState("");
  const [isCreatingClub, setIsCreatingClub] = useState(false);

  const [editClubName, setEditClubName] = useState("");
  const [editClubProvince, setEditClubProvince] = useState("");
  const [editClubLogoUrl, setEditClubLogoUrl] = useState("");
  const [editClubDesc, setEditClubDesc] = useState("");
  const [isUpdatingClub, setIsUpdatingClub] = useState(false);
  const [isEditingClubProfile, setIsEditingClubProfile] = useState(false);

  const [clubSearchQuery, setClubSearchQuery] = useState("");
  const [isSubmittingJoinRequest, setIsSubmittingJoinRequest] = useState(false);
  const [directAthleteId, setDirectAthleteId] = useState("");
  const [isAddingDirectMember, setIsAddingDirectMember] = useState(false);
  const [transferTargetUserId, setTransferTargetUserId] = useState("");
  const [isTransferring, setIsTransferring] = useState(false);
  const [showTransferModal, setShowTransferModal] = useState(false);
  const [showLeaveClubModalStep, setShowLeaveClubModalStep] = useState<number>(0);
  const [showKickMemberModalStep, setShowKickMemberModalStep] = useState<number>(0);
  const [kickTargetUserId, setKickTargetUserId] = useState("");
  const [kickTargetName, setKickTargetName] = useState("");

  // Profile fields state
  const [dispName, setDispName] = useState("");
  const [idCard, setIdCard] = useState("");
  const [birthDate, setBirthDate] = useState("");
  const [address, setAddress] = useState("");
  const [province, setProvince] = useState("");
  const [clubName, setClubName] = useState("");
  const [avatarUrl, setAvatarUrl] = useState("");

  // Gear & Tech Profile fields state
  const [gearSlingName, setGearSlingName] = useState("");
  const [gearForkWidth, setGearForkWidth] = useState("");
  const [gearBandSpec, setGearBandSpec] = useState("");
  const [gearAmmoSize, setGearAmmoSize] = useState("");
  const [gearStance, setGearStance] = useState("");

  // Club Memos and Stats Engine
  const myClub = useMemo(() => {
    if (!currentUser) return null;
    return systemClubs.find((club) =>
      club.members?.some((m) => m.userId === currentUser.uid)
    ) || null;
  }, [systemClubs, currentUser]);

  const myPendingRequestClub = useMemo(() => {
    if (!currentUser) return null;
    return systemClubs.find((club) =>
      club.pendingRequests?.some((r) => r.userId === currentUser.uid)
    ) || null;
  }, [systemClubs, currentUser]);

  // Load club details for editing when myClub is available
  useEffect(() => {
    if (myClub) {
      setEditClubName(myClub.name || "");
      setEditClubProvince(myClub.province || "");
      setEditClubLogoUrl(myClub.logoUrl || "");
      setEditClubDesc(myClub.description || "");
      setClubName(myClub.name || "");
    }
  }, [myClub]);

  // Track Auth changes
  useEffect(() => {
    const unsubscribe = auth.onAuthStateChanged((user) => {
      setCurrentUser(user);
    });
    return () => unsubscribe();
  }, []);

  // Fetch /users/{uid} document on load or user shifts
  useEffect(() => {
    if (!currentUser) {
      setProfile(null);
      return;
    }
    const loadProfile = async () => {
      setProfileLoading(true);
      try {
        const fetched = await getUserProfile(currentUser.uid);
        if (fetched) {
          setProfile(fetched);
          setDispName(fetched.displayName || fetched.email?.split("@")[0] || "");
          setIdCard(fetched.cccd || "");
          setBirthDate(fetched.birthDate || "");
          setAddress(fetched.address || "");
          setProvince(fetched.province || "");
          setClubName(fetched.club || "");
          setAvatarUrl(fetched.avatarUrl || fetched.photoURL || "");
          setGearSlingName(fetched.gearSlingName || "");
          setGearForkWidth(fetched.gearForkWidth || "");
          setGearBandSpec(fetched.gearBandSpec || "");
          setGearAmmoSize(fetched.gearAmmoSize || "");
          setGearStance(fetched.gearStance || "");
        } else {
          // Fallback init profile
          const defName = currentUser.email ? currentUser.email.split("@")[0] : "Người dùng";
          setDispName(defName);
          setAvatarUrl(currentUser.photoURL || "");
          setGearSlingName("");
          setGearForkWidth("");
          setGearBandSpec("");
          setGearAmmoSize("");
          setGearStance("");
        }
      } catch (err) {
        console.error("Error loading profile:", err);
      } finally {
        setProfileLoading(false);
      }
    };
    loadProfile();
  }, [currentUser?.uid]);

  // Subscribe to tournaments live database (including decoupled payloads for full management and achievements)
  useEffect(() => {
    setLoading(true);
    const unsubscribe = subscribeToTournamentsList((list) => {
      setTournaments(list);
      setLoading(false);
    }, true);
    return () => unsubscribe();
  }, []);

  const [pkChallenges, setPkChallenges] = useState<PKChallenge[]>([]);

  // Subscribe to PK challenges to compute personal PK ELO
  useEffect(() => {
    const q = query(collection(db, "vsc_pk_challenges"), orderBy("createdAt", "desc"));
    const unsub = onSnapshot(q, (snapshot) => {
      const list: PKChallenge[] = [];
      snapshot.forEach((docSnap) => {
        list.push({ id: docSnap.id, ...docSnap.data() } as PKChallenge);
      });
      setPkChallenges(list);
    }, (error) => {
      console.warn("Error subscribing to PK challenges in ControlPanel:", error);
    });
    return () => unsub();
  }, []);

  // Compute my PK Stats dynamically based on my system athlete profile name
  const myPkStats = useMemo(() => {
    const myEmail = currentUser?.email?.toLowerCase().trim();
    const mySystemAthlete = vscSystemAthletes?.find(
      (a) => a.email && a.email.toLowerCase().trim() === myEmail
    );
    const myName = mySystemAthlete?.name || profile?.fullName || currentUser?.displayName || "";
    
    if (!myName || pkChallenges.length === 0) {
      return { elo: 1000, wins: 0, losses: 0, draws: 0, streak: 0, totalMatches: 0 };
    }

    const stats: Record<string, { 
      uid: string; 
      name: string; 
      wins: number; 
      losses: number; 
      draws: number; 
      elo: number; 
      streak: number; 
    }> = {};

    // Play through all completed matches chronologically to calculate ELO
    const sortedChallenges = [...pkChallenges]
      .filter(c => c.status === "completed" && c.scores)
      .sort((a, b) => (a.createdAt || "").localeCompare(b.createdAt || ""));

    sortedChallenges.forEach((challenge) => {
      const challengerKey = challenge.type === "solo_1v1" ? challenge.challengerUid : `club-${challenge.challengerUid}`;
      const opponentKey = challenge.type === "solo_1v1" ? challenge.opponentUid : `club-${challenge.opponentUid}`;

      if (!challengerKey || !opponentKey) return;

      if (!stats[challengerKey]) {
        stats[challengerKey] = { 
          uid: challenge.challengerUid, 
          name: challenge.challengerName, 
          wins: 0, 
          losses: 0, 
          draws: 0, 
          elo: 1000, 
          streak: 0,
        };
      }
      if (!stats[opponentKey]) {
        stats[opponentKey] = { 
          uid: challenge.opponentUid!, 
          name: challenge.opponentName || "Đối thủ", 
          wins: 0, 
          losses: 0, 
          draws: 0, 
          elo: 1000, 
          streak: 0,
        };
      }

      const scores = challenge.scores!;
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

      const rCh = stats[challengerKey].elo;
      const rOp = stats[opponentKey].elo;
      const expectedCh = 1 / (1 + Math.pow(10, (rOp - rCh) / 400));
      const expectedOp = 1 / (1 + Math.pow(10, (rCh - rOp) / 400));
      const K = 32;

      if (challengerWin) {
        stats[challengerKey].wins += 1;
        stats[challengerKey].streak += 1;
        stats[opponentKey].losses += 1;
        stats[opponentKey].streak = 0;

        stats[challengerKey].elo = Math.round(rCh + K * (1 - expectedCh));
        stats[opponentKey].elo = Math.round(rOp + K * (0 - expectedOp));
      } else if (opponentWin) {
        stats[opponentKey].wins += 1;
        stats[opponentKey].streak += 1;
        stats[challengerKey].losses += 1;
        stats[challengerKey].streak = 0;

        stats[challengerKey].elo = Math.round(rCh + K * (0 - expectedCh));
        stats[opponentKey].elo = Math.round(rOp + K * (1 - expectedOp));
      } else {
        stats[challengerKey].draws += 1;
        stats[opponentKey].draws += 1;

        stats[challengerKey].elo = Math.round(rCh + K * (0.5 - expectedCh));
        stats[opponentKey].elo = Math.round(rOp + K * (0.5 - expectedOp));
      }
    });

    const playerStats = Object.values(stats).find(s => {
      return s.name.trim().toLowerCase() === myName.trim().toLowerCase();
    });

    if (playerStats) {
      return {
        elo: playerStats.elo,
        wins: playerStats.wins,
        losses: playerStats.losses,
        draws: playerStats.draws,
        streak: playerStats.streak,
        totalMatches: playerStats.wins + playerStats.losses + playerStats.draws
      };
    }

    return { elo: 1000, wins: 0, losses: 0, draws: 0, streak: 0, totalMatches: 0 };
  }, [currentUser, vscSystemAthletes, profile, pkChallenges]);

  // Filter tournaments by search
  const filteredTournaments = useMemo(() => {
    const seen = new Set<string>();
    const unique = tournaments.filter(t => {
      if (!t.id || seen.has(t.id)) return false;
      seen.add(t.id);
      return true;
    });
    if (!search.trim()) return unique;
    const query = search.toLowerCase();
    return unique.filter(t => t.matchName.toLowerCase().includes(query));
  }, [tournaments, search]);

  // Created & co-administered tournaments
  const myCreatedTournaments = useMemo(() => {
    if (!currentUser) return [];
    const email = currentUser.email?.toLowerCase().trim() || "";
    return filteredTournaments.filter(
      t => t.creatorId === currentUser.uid || 
           (email && t.creatorEmail && t.creatorEmail.toLowerCase().trim() === email) ||
           (t.subAdmins && t.subAdmins.some(subEmail => subEmail.toLowerCase().trim() === email))
    );
  }, [filteredTournaments, currentUser]);

  // Referee tournaments
  const myRefereeTournaments = useMemo(() => {
    if (!currentUser || !currentUser.email) return [];
    const email = currentUser.email.toLowerCase().trim();
    return filteredTournaments.filter(
      t => t.referees && t.referees.some(refEmail => refEmail.toLowerCase().trim() === email)
    );
  }, [filteredTournaments, currentUser]);

  // User PK Challenges
  const userPkChallenges = useMemo(() => {
    if (!currentUser) return [];
    const myUid = currentUser.uid;
    const myEmail = currentUser.email?.toLowerCase().trim() || "";
    // Also try to find user's name from vscSystemAthletes or profile to match name
    const mySystemAthlete = vscSystemAthletes?.find(
      (a) => a.email && a.email.toLowerCase().trim() === myEmail
    );
    const myName = mySystemAthlete?.name?.toLowerCase().trim() || profile?.fullName?.toLowerCase().trim() || "";

    return pkChallenges.filter((challenge) => {
      const isChallenger = challenge.challengerUid === myUid || 
                           (myEmail && challenge.challengerEmail?.toLowerCase().trim() === myEmail) ||
                           (myName && challenge.challengerName?.toLowerCase().trim() === myName);
      const isOpponent = challenge.opponentUid === myUid || 
                         (myEmail && challenge.opponentEmail?.toLowerCase().trim() === myEmail) ||
                         (myName && challenge.opponentName?.toLowerCase().trim() === myName);
      const isCreator = challenge.createdBy === myUid;
      return isChallenger || isOpponent || isCreator;
    });
  }, [currentUser, pkChallenges, vscSystemAthletes, profile]);

  const { activeUserPk, completedUserPk } = useMemo(() => {
    const activeUserPk = userPkChallenges.filter(c => c.status !== "completed" && c.status !== "cancelled");
    const completedUserPk = userPkChallenges.filter(c => c.status === "completed");
    return { activeUserPk, completedUserPk };
  }, [userPkChallenges]);

  // Compute 30 days display name restriction countdown
  const nameCooldownInfo = useMemo(() => {
    if (!profile?.lastDisplayNameUpdate) {
      return { canChange: true, daysRemaining: 0 };
    }
    const lastUpdateDate = new Date(profile.lastDisplayNameUpdate);
    const now = new Date();
    const diffTime = now.getTime() - lastUpdateDate.getTime();
    const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));
    
    return {
      canChange: diffDays >= 30,
      daysRemaining: 30 - diffDays,
      lastDateStr: lastUpdateDate.toLocaleDateString("vi-VN")
    };
  }, [profile]);

  // Real scan tracking athlete achievements across all parsed Match lists
  const myAchievements = useMemo(() => {
    if (!currentUser || !currentUser.email) return [];
    const myEmail = currentUser.email.toLowerCase().trim();

    // Dynamically retrieve user's VSC system athlete ID if possible to match by ID too
    const mySystemAthlete = vscSystemAthletes?.find(
      (a) => a.email && a.email.toLowerCase().trim() === myEmail
    );
    const myAthleteId = mySystemAthlete?.id?.toLowerCase().trim();
    
    interface AchievementItem {
      tourId: string;
      matchName: string;
      mode: string;
      dateStr: string;
      rank: number;
      score: number;
      totalAthletes: number;
    }

    const resultsList: AchievementItem[] = [];

    // Filter cloud tournaments where this user email or ID is registered as vđv
    tournaments.forEach(tour => {
      const isTeam = tour.competitionMode === "team";
      const athletesList = (isTeam ? tour.teamAthletes : tour.athletes) || [];
      const distancesList = (isTeam ? tour.teamDistances : tour.distances) || [];

      const foundMe = athletesList.find(a => {
        const emailMatch = a.email && a.email.toLowerCase().trim() === myEmail;
        const idMatch = myAthleteId && a.id && a.id.toLowerCase().trim() === myAthleteId;
        return emailMatch || idMatch;
      });

      if (foundMe) {
        const activeAthletes = athletesList.filter(a => a.status !== "Bỏ thi");
        const playersWithScores = activeAthletes.map(p => {
          let totalScore = 0;
          distancesList.forEach(dist => {
            const hits = p.scores?.[dist.id] || [];
            const hitCount = getHitCount(hits);
            totalScore += hitCount * dist.multiplier;
          });
          return { id: p.id, name: p.name, email: p.email, score: totalScore };
        });

        playersWithScores.sort((a, b) => b.score - a.score);
        
        let rank = 1;
        const myIdx = playersWithScores.findIndex(p => {
          const emailMatch = p.email && p.email.toLowerCase().trim() === myEmail;
          const idMatch = myAthleteId && p.id && p.id.toLowerCase().trim() === myAthleteId;
          return emailMatch || idMatch;
        });

        if (myIdx !== -1) {
          rank = myIdx + 1;
        }

        const dateStr = tour.createdAt && typeof tour.createdAt.toDate === "function"
          ? tour.createdAt.toDate().toLocaleDateString("vi-VN")
          : "Gần đây";

        resultsList.push({
          tourId: tour.id,
          matchName: tour.matchName,
          mode: isTeam ? "Đồng Đội" : "Cá Nhân",
          dateStr,
          rank,
          score: playersWithScores[myIdx]?.score || 0,
          totalAthletes: activeAthletes.length
        });
      }
    });

    return resultsList;
  }, [tournaments, currentUser, vscSystemAthletes]);

  // Helper athlete count stats (total registered vs active shooting)
  const getTournamentAthleteStats = (tour: TournamentData) => {
    if (!tour) return { total: 0, active: 0 };

    const isTeam = tour.competitionMode === "team";
    const activeList = isTeam ? (tour.teamAthletes || []) : (tour.athletes || []);
    const activeCount = activeList.length;

    const uniqueIds = new Set<string>();
    const addList = (list?: Athlete[]) => {
      if (Array.isArray(list)) {
        list.forEach((a) => {
          if (a && (a.id || a.name)) {
            uniqueIds.add((a.id || a.name).toString().trim().toLowerCase());
          }
        });
      }
    };

    addList(tour.masterAthletes);
    addList(tour.teamMasterAthletes);
    addList(tour.athletes);
    addList(tour.teamAthletes);
    addList(tour.inputAthletes);
    addList(tour.teamInputAthletes);

    let totalCount = uniqueIds.size;
    if (totalCount === 0 && typeof tour.masterCount === "number" && tour.masterCount > 0) {
      totalCount = tour.masterCount;
    }
    if (totalCount < activeCount) {
      totalCount = activeCount;
    }

    return {
      total: totalCount,
      active: activeCount,
    };
  };

  // Helper score summaries
  const getTopAthletes = (athletesList: Athlete[], distancesList: DistanceConfig[]): { name: string; score: number }[] => {
    if (!athletesList || athletesList.length === 0) return [];
    const activeList = athletesList.filter(a => a.status !== "Bỏ thi");
    const computed = activeList.map(athlete => {
      let totalScore = 0;
      distancesList.forEach(dist => {
        const hits = athlete.scores?.[dist.id] || [];
        const hitCount = getHitCount(hits);
        totalScore += hitCount * dist.multiplier;
      });
      return { name: athlete.name, score: totalScore };
    });
    return computed.sort((a, b) => b.score - a.score).slice(0, 3);
  };

  const handleAvatarFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setAvatarUrl(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser) return;
    if (!dispName.trim()) {
      alert(language === "en" ? "Display name cannot be empty!" : "Họ và tên hiển thị không được để trống!");
      return;
    }

    setSavingProfile(true);
    try {
      const originalName = profile?.displayName || currentUser.email?.split("@")[0] || "";
      const isNameChanged = dispName.trim().toLowerCase() !== originalName.trim().toLowerCase();

      const payload: any = {
        cccd: idCard.trim(),
        birthDate,
        address: address.trim(),
        province: province.trim(),
        club: clubName.trim(),
        avatarUrl,
        gearSlingName: gearSlingName.trim(),
        gearForkWidth: gearForkWidth.trim(),
        gearBandSpec: gearBandSpec.trim(),
        gearAmmoSize: gearAmmoSize.trim(),
        gearStance: gearStance.trim(),
      };

      if (isNameChanged) {
        if (!nameCooldownInfo.canChange) {
          alert(language === "en" ? `You/Athlete recently updated name on ${nameCooldownInfo.lastDateStr}. Please wait ${nameCooldownInfo.daysRemaining} more days before updating again!` : `Bạn/VĐV đổi tên gần đây vào ngày ${nameCooldownInfo.lastDateStr}. Hãy đợi thêm ${nameCooldownInfo.daysRemaining} ngày để đổi tên tiếp theo nhé!`);
          setSavingProfile(false);
          return;
        }
        payload.displayName = dispName.trim();
        payload.lastDisplayNameUpdate = new Date().toISOString();
      }

      await updateUserProfile(currentUser.uid, payload);
      
      // Sync to VSC System Athletes list
      try {
        const athletes = await getVscSystemAthletes();
        const userEmailLower = currentUser.email?.trim().toLowerCase();
        if (userEmailLower) {
          const existingIndex = athletes.findIndex(
            (a) => a.email && a.email.trim().toLowerCase() === userEmailLower
          );

          if (existingIndex !== -1) {
            // Update existing profile
            const existingAthlete = athletes[existingIndex];
            const finalNameEditCount = (existingAthlete.nameEditCount || 0) + (isNameChanged ? 1 : 0);
            athletes[existingIndex] = {
              ...existingAthlete,
              name: dispName.trim(),
              idCard: idCard.trim(),
              dob: birthDate,
              hometown: address.trim(),
              province: province.trim(),
              team: clubName.trim() || existingAthlete.team || (language === "en" ? "Independent" : "Tự do"),
              avatarUrl: avatarUrl,
              nameEditCount: finalNameEditCount,
              gearSlingName: gearSlingName.trim(),
              gearForkWidth: gearForkWidth.trim(),
              gearBandSpec: gearBandSpec.trim(),
              gearAmmoSize: gearAmmoSize.trim(),
              gearStance: gearStance.trim(),
            };
            await saveVscSystemAthletes(athletes);
          }
        }
      } catch (syncErr) {
        console.error("Failed to sync profile to VSC system directory:", syncErr);
      }
      
      // Update local profile representation
      setProfile((prev: any) => ({
        ...prev,
        ...payload,
        email: currentUser.email
      }));

      alert(language === "en" ? "Athlete profile updated successfully!" : "Cập nhật thông tin profile Vận động viên thành công!");
    } catch (err) {
      console.error(err);
      alert(language === "en" ? "Database update error. Please reconnect!" : "Đã xảy ra lỗi cập nhật cơ sở dữ liệu. Vui lòng kết nối lại!");
    } finally {
      setSavingProfile(false);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      if (activeHistoryId === id && onSelectTournament) {
        onSelectTournament("", null);
      }
      const tournamentToDelete = onlineTournaments?.find((t) => t.id === id);
      await deleteOnlineTournament(id);

      // Clear the local rate limit upon deleting
      if (currentUser) {
        if (tournamentToDelete?.isCopied) {
          localStorage.removeItem(`vsc_last_copy_time_${currentUser.uid}`);
        } else {
          localStorage.removeItem(`vsc_last_create_time_${currentUser.uid}`);
        }
      }

      setShowConfirmDeleteId(null);
    } catch (err) {
      console.error(err);
      alert(language === "en" ? "Cannot delete this tournament. You are not the tournament owner or do not have permission!" : "Không thể xóa giải đấu này. Bạn không phải trưởng giải hoặc không có quyền!");
    }
  };

  // Club Operations Handlers
  const handleCreateClubSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser) return;
    if (!newClubName.trim()) {
      alert(language === "en" ? "Club name cannot be empty!" : "Tên câu lạc bộ không được để trống!");
      return;
    }
    if (!newClubProvince) {
      alert(language === "en" ? "Please select a province!" : "Vui lòng chọn tỉnh thành hoạt động chính!");
      return;
    }
    
    setIsCreatingClub(true);
    try {
      await createSystemClub(
        newClubName.trim(),
        newClubLogoUrl.trim(),
        newClubProvince,
        currentUser.uid,
        profile?.displayName || currentUser.email?.split("@")[0] || "Trưởng CLB",
        currentUser.email || "",
        newClubDesc.trim()
      );
      alert(language === "en" ? "Club created successfully!" : "Tạo câu lạc bộ mới thành công!");
      setNewClubName("");
      setNewClubProvince("");
      setNewClubLogoUrl("");
      setNewClubDesc("");
    } catch (err: any) {
      console.error(err);
      alert(language === "en" ? `Error creating club: ${err.message || err}` : `Lỗi khi tạo câu lạc bộ: ${err.message || err}`);
    } finally {
      setIsCreatingClub(false);
    }
  };

  const handleJoinRequestSubmit = async (clubId: string) => {
    if (!currentUser) return;
    setIsSubmittingJoinRequest(true);
    try {
      let athleteId = "";
      try {
        const athletes = await getVscSystemAthletes();
        const matched = athletes.find(a => a.email?.trim().toLowerCase() === currentUser.email?.trim().toLowerCase());
        if (matched) {
          athleteId = matched.id;
        }
      } catch (e) {
        console.warn("Could not retrieve system athlete ID for request:", e);
      }

      await requestToJoinClub(
        clubId,
        currentUser.uid,
        athleteId,
        profile?.displayName || currentUser.email?.split("@")[0] || "VĐV",
        currentUser.email || ""
      );
      alert(language === "en" ? "Join request sent successfully!" : "Gửi yêu cầu gia nhập câu lạc bộ thành công!");
    } catch (err: any) {
      console.error(err);
      let msg = err.message || String(err);
      if (msg === "ALREADY_IN_CLUB") {
        alert(language === "en" ? "You are already a member of a club!" : "Bạn hiện đã là thành viên của một câu lạc bộ khác!");
      } else if (msg === "ALREADY_REQUESTED") {
        alert(language === "en" ? "You have already sent a request to join a club!" : "Bạn đã có yêu cầu gia nhập đang chờ duyệt!");
      } else {
        alert(language === "en" ? `Error: ${msg}` : `Lỗi: ${msg}`);
      }
    } finally {
      setIsSubmittingJoinRequest(false);
    }
  };

  const handleCancelJoinRequest = async (clubId: string) => {
    if (!currentUser) return;
    try {
      await cancelJoinRequest(clubId, currentUser.uid);
      alert(language === "en" ? "Withdrew join request!" : "Đã rút lại yêu cầu gia nhập!");
    } catch (err: any) {
      console.error(err);
      alert(language === "en" ? `Error: ${err.message || err}` : `Lỗi: ${err.message || err}`);
    }
  };

  const handleUpdateClubSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!myClub) return;
    if (!editClubName.trim()) {
      alert(language === "en" ? "Club name cannot be empty!" : "Tên câu lạc bộ không được để trống!");
      return;
    }
    if (!editClubProvince) {
      alert(language === "en" ? "Please select a province!" : "Vui lòng chọn tỉnh thành!");
      return;
    }

    setIsUpdatingClub(true);
    try {
      await updateClubProfile(myClub.id, {
        name: editClubName.trim(),
        logoUrl: editClubLogoUrl.trim(),
        province: editClubProvince,
        description: editClubDesc.trim()
      });
      alert(language === "en" ? "Club profile updated successfully!" : "Cập nhật hồ sơ câu lạc bộ thành công!");
      setIsEditingClubProfile(false);
    } catch (err: any) {
      console.error(err);
      alert(language === "en" ? `Error: ${err.message || err}` : `Lỗi: ${err.message || err}`);
    } finally {
      setIsUpdatingClub(false);
    }
  };

  const handleLeaveClubClick = () => {
    if (!myClub || !currentUser) return;
    if (myClub.leaderId === currentUser.uid) {
      alert(language === "en"
        ? "As the Club Leader, you must transfer leadership to another member before leaving!"
        : "Là Trưởng CLB, bạn phải chuyển nhượng quyền trưởng câu lạc bộ cho thành viên khác trước khi rời đi!");
      return;
    }
    setShowLeaveClubModalStep(1);
  };

  const handleConfirmLeaveClubStep2 = async () => {
    if (!myClub || !currentUser) return;
    try {
      await leaveClub(myClub.id, currentUser.uid);
      setShowLeaveClubModalStep(0);
      alert(language === "en" ? "Left club successfully!" : "Đã rời khỏi câu lạc bộ thành công!");
    } catch (err: any) {
      console.error(err);
      setShowLeaveClubModalStep(0);
      if (err.message === "LEADER_MUST_TRANSFER") {
        alert(language === "en"
          ? "As the Club Leader, you must transfer leadership to another member before leaving!"
          : "Là Trưởng CLB, bạn phải chuyển nhượng quyền trưởng câu lạc bộ cho thành viên khác trước khi rời đi!");
      } else {
        alert(language === "en" ? `Error: ${err.message || err}` : `Lỗi: ${err.message || err}`);
      }
    }
  };

  const handleKickMemberClick = (userId: string, memberName: string) => {
    if (!myClub) return;
    setKickTargetUserId(userId);
    setKickTargetName(memberName);
    setShowKickMemberModalStep(1);
  };

  const handleConfirmKickMemberStep2 = async () => {
    if (!myClub || !kickTargetUserId) return;
    try {
      await kickClubMember(myClub.id, kickTargetUserId);
      setShowKickMemberModalStep(0);
      setKickTargetUserId("");
      setKickTargetName("");
      alert(language === "en" ? "Member removed successfully!" : "Đã loại thành viên thành công!");
    } catch (err: any) {
      setShowKickMemberModalStep(0);
      console.error(err);
      alert(language === "en" ? `Error: ${err.message || err}` : `Lỗi: ${err.message || err}`);
    }
  };

  const handleAddDirectMemberSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!myClub) return;
    if (!directAthleteId.trim()) {
      alert(language === "en" ? "Please enter an Athlete ID!" : "Vui lòng nhập Mã số VĐV Hệ Thống!");
      return;
    }

    setIsAddingDirectMember(true);
    try {
      await addClubMemberDirectly(myClub.id, directAthleteId.trim(), vscSystemAthletes);
      alert(language === "en" ? "Member added directly successfully!" : "Đã thêm thành viên trực tiếp thành công!");
      setDirectAthleteId("");
    } catch (err: any) {
      console.error(err);
      let msg = err.message || String(err);
      if (msg === "ATHLETE_NOT_FOUND") {
        alert(language === "en" ? "Athlete ID not found in system Roster!" : "Không tìm thấy Mã số VĐV này trong danh sách hệ thống!");
      } else if (msg === "ATHLETE_ALREADY_IN_CLUB") {
        alert(language === "en" ? "This athlete is already a member of another club!" : "Vận động viên này đã thuộc câu lạc bộ khác!");
      } else {
        alert(language === "en" ? `Error: ${msg}` : `Lỗi: ${msg}`);
      }
    } finally {
      setIsAddingDirectMember(false);
    }
  };

  const handleRequestAction = async (requestUserId: string, action: "approve" | "reject") => {
    if (!myClub) return;
    try {
      await handleClubJoinRequest(myClub.id, requestUserId, action);
      alert(action === "approve"
        ? (language === "en" ? "Request approved!" : "Đã duyệt yêu cầu gia nhập!")
        : (language === "en" ? "Request rejected!" : "Đã từ chối yêu cầu gia nhập!")
      );
    } catch (err: any) {
      console.error(err);
      alert(language === "en" ? `Error: ${err.message || err}` : `Lỗi: ${err.message || err}`);
    }
  };

  const handleTransferLeadershipSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!myClub || !transferTargetUserId) return;
    const targetMember = myClub.members?.find(m => m.userId === transferTargetUserId);
    if (!targetMember) return;

    const confirmText = language === "en"
      ? `Are you sure you want to transfer leadership to ${targetMember.name}? You will be demoted to a regular member.`
      : `Bạn có chắc chắn muốn chuyển nhượng quyền Trưởng CLB cho ${targetMember.name}? Bạn sẽ tự động hạ cấp xuống thành viên thường.`;
    if (!confirm(confirmText)) return;

    setIsTransferring(true);
    try {
      await transferClubLeadership(myClub.id, transferTargetUserId);
      alert(language === "en" ? "Leadership transferred successfully!" : "Đã chuyển nhượng quyền Trưởng CLB thành công!");
      setShowTransferModal(false);
      setTransferTargetUserId("");
    } catch (err: any) {
      console.error(err);
      alert(language === "en" ? `Error: ${err.message || err}` : `Lỗi: ${err.message || err}`);
    } finally {
      setIsTransferring(false);
    }
  };

  return (
    <div className="flex flex-col gap-6 p-2 text-slate-800 dark:text-slate-100 font-sans">
      
      {/* Title block */}
      <div className="flex flex-col md:flex-row gap-4 items-start md:items-center justify-between border-b border-slate-205 dark:border-slate-800/80 pb-5">
        <div>
          <h2 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-slate-100 tracking-tight flex items-center gap-2">
            <SlidersHorizontal className="w-6 h-6 text-indigo-650 dark:text-indigo-400" /> {language === "en" ? "MY CONTROL PANEL" : "BẢNG ĐIỀU KHIỂN CÁ NHÂN (CONTROL PANEL)"}
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed mt-1">
            {language === "en" ? "Centralized dashboard for tracking online tournaments you created or are assigned as referee." : "Nơi tập trung theo dõi các giải đấu trực tuyến do chính bạn kiến tạo, hoặc các giải đấu mà bạn làm Trọng tài phân công."}
          </p>
        </div>

        {currentUser && (
          <div className="flex items-center gap-2.5 bg-slate-100/60 dark:bg-slate-800/40 border border-slate-200/60 dark:border-slate-700/60 rounded-xl px-3 py-1.5 shrink-0 select-none">
            {currentUser.photoURL ? (
              <img src={currentUser.photoURL} alt="avatar" className="w-5 h-5 rounded-full pointer-events-none" referrerPolicy="no-referrer" />
            ) : (
              <div className="w-5 h-5 bg-indigo-600 rounded-full flex items-center justify-center text-[10px] text-white font-bold uppercase pointer-events-none">
                {currentUser.email ? currentUser.email[0] : "U"}
              </div>
            )}
            <span className="text-xs font-bold text-slate-700 dark:text-slate-350">{currentUser.email}</span>
          </div>
        )}
      </div>

      {!currentUser ? (
        /* Call to Action for Auth */
        <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200/80 dark:border-slate-800/90 p-8 text-center max-w-xl mx-auto flex flex-col items-center gap-5 my-8 shadow-sm">
          <div className="p-4 bg-indigo-50 dark:bg-indigo-950/30 rounded-2xl">
            <LogIn className="w-10 h-10 text-indigo-600 dark:text-indigo-400 animate-pulse" />
          </div>
          <div className="flex flex-col gap-1.5">
            <h3 className="text-base sm:text-lg font-extrabold text-slate-905 dark:text-white">
              {language === "en" ? "Cloud Account Login Required" : "Yêu cầu đăng nhập tài khoản Cloud"}
            </h3>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 leading-relaxed max-w-md">
              {language === "en" ? "Please connect with your Google account to use this Control Panel. The system will automatically scan and filter tournaments you created or are assigned to as cloud referee." : "Vui lòng kết nối với tài khoản Google để sử dụng Bảng Điều Khiển này. Hệ thống sẽ tự động quét và lọc ra toàn bộ giải đấu do bạn khởi tạo hoặc được phân bổ làm trọng tài đám mây."}
            </p>
          </div>
          <button
            onClick={onOpenAuthModal}
            className="w-full sm:w-auto px-6 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-2 shadow-md hover:shadow-lg transition-all active:scale-95 cursor-pointer mt-1"
          >
            {language === "en" ? "Sign in with Google Account" : "Đăng nhập bằng Google Account"}
          </button>
        </div>
      ) : (
        /* Connected user dashboard panel */
        <div className="flex flex-col gap-5">
          
          {/* Sub Navigation Tabs */}
          <div className="flex flex-col sm:flex-row justify-between items-center bg-slate-100/70 dark:bg-slate-950/40 p-1.5 rounded-2xl border border-slate-200/60 dark:border-slate-800/80 gap-3">
            <div className="flex gap-2 w-full sm:w-auto overflow-x-auto">
              <button
                onClick={() => handleSubTabChange("profile")}
                className={`flex-1 sm:flex-none flex items-center justify-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-extrabold transition-all cursor-pointer whitespace-nowrap ${
                  subTab === "profile"
                    ? "bg-white dark:bg-slate-800 shadow-xs text-indigo-700 dark:text-indigo-400 border border-slate-200/40 dark:border-slate-700/40"
                    : "text-slate-500 hover:text-slate-800 dark:hover:text-slate-300"
                }`}
              >
                <UserCheck className="w-4 h-4" />
                {language === "en" ? "My Athlete Profile" : "Hồ Sơ VĐV của Tôi"}
              </button>
              {/* Removed My Club tab button per request */}
              <button
                onClick={() => handleSubTabChange("training")}
                className={`flex-1 sm:flex-none flex items-center justify-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-extrabold transition-all cursor-pointer whitespace-nowrap ${
                  subTab === "training"
                    ? "bg-white dark:bg-slate-800 shadow-xs text-indigo-700 dark:text-indigo-400 border border-slate-200/40 dark:border-slate-700/40"
                    : "text-slate-500 hover:text-slate-800 dark:hover:text-slate-300"
                }`}
              >
                <Target className="w-4 h-4 text-emerald-500" />
                {language === "en" ? "Practice Progress" : "Tiến Trình Tập Luyện"}
              </button>
              <button
                onClick={() => handleSubTabChange("pk_challenges")}
                className={`flex-1 sm:flex-none flex items-center justify-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-extrabold transition-all cursor-pointer whitespace-nowrap ${
                  subTab === "pk_challenges"
                    ? "bg-white dark:bg-slate-800 shadow-xs text-rose-600 dark:text-rose-400 border border-slate-200/40 dark:border-slate-700/40"
                    : "text-slate-500 hover:text-slate-800 dark:hover:text-slate-300"
                }`}
              >
                <Sword className="w-4 h-4 text-rose-500" />
                {language === "en" ? `PK Challenges (${userPkChallenges.length})` : `Thách đấu PK (${userPkChallenges.length})`}
              </button>
              <button
                onClick={() => handleSubTabChange("created")}
                className={`flex-1 sm:flex-none flex items-center justify-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-extrabold transition-all cursor-pointer whitespace-nowrap ${
                  subTab === "created"
                    ? "bg-white dark:bg-slate-800 shadow-xs text-indigo-700 dark:text-indigo-400 border border-slate-200/40 dark:border-slate-700/40"
                    : "text-slate-500 hover:text-slate-800 dark:hover:text-slate-300"
                }`}
              >
                <ShieldCheck className="w-4 h-4" />
                {language === "en" ? `Created Tournaments (${myCreatedTournaments.length})` : `Giải tôi tạo (${myCreatedTournaments.length})`}
              </button>
              <button
                onClick={() => handleSubTabChange("referee")}
                className={`flex-1 sm:flex-none flex items-center justify-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-extrabold transition-all cursor-pointer whitespace-nowrap ${
                  subTab === "referee"
                    ? "bg-white dark:bg-slate-800 shadow-xs text-amber-750 dark:text-amber-400 border border-slate-200/40 dark:border-slate-700/40"
                    : "text-slate-500 hover:text-slate-800 dark:hover:text-slate-300"
                }`}
              >
                <Award className="w-4 h-4" />
                {language === "en" ? `Referee Tournaments (${myRefereeTournaments.length})` : `Giải tôi làm Trọng tài (${myRefereeTournaments.length})`}
              </button>
            </div>

            {/* Quick search (Only show when viewing tournament lists) */}
            {subTab !== "profile" && subTab !== "pk_challenges" && subTab !== "training" && (
              <div className="relative w-full sm:w-64">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder={language === "en" ? "Filter tournament name..." : "Lọc tên giải đấu..."}
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="pl-9 pr-3 py-1.5 w-full text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl focus:outline-none focus:border-indigo-500 transition-all text-slate-800 dark:text-slate-100"
                />
              </div>
            )}
          </div>

          {/* List display */}
          {loading ? (
            <div className="p-12 text-center flex flex-col justify-center items-center gap-2">
              <div className="w-8 h-8 rounded-full border-4 border-slate-200 border-t-indigo-500 animate-spin"></div>
              <span className="text-xs text-slate-500 dark:text-slate-400 font-medium">
                {language === "en" ? "Loading Cloud data..." : "Đang tải dữ liệu Cloud..."}
              </span>
            </div>
          ) : (
            <>
              {subTab === "profile" && (
                <CpProfileSection address={address} avatarUrl={avatarUrl} birthDate={birthDate} clubName={clubName} currentUser={currentUser} dispName={dispName} gearAmmoSize={gearAmmoSize} gearBandSpec={gearBandSpec} gearForkWidth={gearForkWidth} gearSlingName={gearSlingName} gearStance={gearStance} handleAvatarFile={handleAvatarFile} handleSaveProfile={handleSaveProfile} idCard={idCard} language={language} loggedInAthlete={loggedInAthlete} myAchievements={myAchievements} myClub={myClub} myPkStats={myPkStats} nameCooldownInfo={nameCooldownInfo} profileLoading={profileLoading} province={province} savingProfile={savingProfile} setAddress={setAddress} setAvatarUrl={setAvatarUrl} setBirthDate={setBirthDate} setClubName={setClubName} setDispName={setDispName} setGearAmmoSize={setGearAmmoSize} setGearBandSpec={setGearBandSpec} setGearForkWidth={setGearForkWidth} setGearSlingName={setGearSlingName} setGearStance={setGearStance} setIdCard={setIdCard} setProvince={setProvince} systemClubs={systemClubs} />
              )}

              {subTab === "club" && (
                <CpClubSection clubSearchQuery={clubSearchQuery} currentUser={currentUser} directAthleteId={directAthleteId} editClubDesc={editClubDesc} editClubLogoUrl={editClubLogoUrl} editClubName={editClubName} editClubProvince={editClubProvince} handleAddDirectMemberSubmit={handleAddDirectMemberSubmit} handleCancelJoinRequest={handleCancelJoinRequest} handleCreateClubSubmit={handleCreateClubSubmit} handleJoinRequestSubmit={handleJoinRequestSubmit} handleKickMemberClick={handleKickMemberClick} handleLeaveClubClick={handleLeaveClubClick} handleRequestAction={handleRequestAction} handleTransferLeadershipSubmit={handleTransferLeadershipSubmit} handleUpdateClubSubmit={handleUpdateClubSubmit} isAddingDirectMember={isAddingDirectMember} isCreatingClub={isCreatingClub} isEditingClubProfile={isEditingClubProfile} isSubmittingJoinRequest={isSubmittingJoinRequest} isTransferring={isTransferring} isUpdatingClub={isUpdatingClub} language={language} myClub={myClub} myPendingRequestClub={myPendingRequestClub} newClubDesc={newClubDesc} newClubLogoUrl={newClubLogoUrl} newClubName={newClubName} newClubProvince={newClubProvince} onChangeActiveTab={onChangeActiveTab} onOpenAuthModal={onOpenAuthModal} onlineTournaments={onlineTournaments} province={province} search={search} setClubSearchQuery={setClubSearchQuery} setDirectAthleteId={setDirectAthleteId} setEditClubDesc={setEditClubDesc} setEditClubLogoUrl={setEditClubLogoUrl} setEditClubName={setEditClubName} setEditClubProvince={setEditClubProvince} setIsEditingClubProfile={setIsEditingClubProfile} setNewClubDesc={setNewClubDesc} setNewClubLogoUrl={setNewClubLogoUrl} setNewClubName={setNewClubName} setNewClubProvince={setNewClubProvince} setShowTransferModal={setShowTransferModal} setTransferTargetUserId={setTransferTargetUserId} showTransferModal={showTransferModal} systemClubs={systemClubs} transferTargetUserId={transferTargetUserId} />
              )}

              {subTab === "created" && (
                <CpCreatedSection activeHistoryId={activeHistoryId} currentUser={currentUser} getTopAthletes={getTopAthletes} getTournamentAthleteStats={getTournamentAthleteStats} handleOpenCopyModal={handleOpenCopyModal} language={language} myCreatedTournaments={myCreatedTournaments} onSelectTournament={onSelectTournament} setShowConfirmDeleteId={setShowConfirmDeleteId} />
              )}

              {subTab === "referee" && (
                <CpRefereeSection activeHistoryId={activeHistoryId} currentUser={currentUser} getTournamentAthleteStats={getTournamentAthleteStats} language={language} myRefereeTournaments={myRefereeTournaments} onSelectTournament={onSelectTournament} />
              )}

              {subTab === "pk_challenges" && (
                <CpPkChallengesSection activeUserPk={activeUserPk} avatarUrl={avatarUrl} completedUserPk={completedUserPk} currentUser={currentUser} dispName={dispName} getPlayerClubName={getPlayerClubName} handleApproveJoinRequest={handleApproveJoinRequest} handleCancelPkChallenge={handleCancelPkChallenge} handleClubClick={handleClubClick} handleDeclineJoinRequest={handleDeclineJoinRequest} isGlobalAdmin={isGlobalAdmin} language={language} loggedInAthlete={loggedInAthlete} myPkStats={myPkStats} onChangeActiveTab={onChangeActiveTab} onSelectPkChallenge={onSelectPkChallenge} onViewClubHub={onViewClubHub} openEditModal={openEditModal} openUpdateVideoModal={openUpdateVideoModal} profile={profile} setCancelChallengeId={setCancelChallengeId} setCancelStep={setCancelStep} setSelectedClubHub={setSelectedClubHub} setSelectedDetailChallenge={setSelectedDetailChallenge} systemClubs={systemClubs} />
              )}

              {subTab === "training" && (
                <TrainingTracker currentUser={currentUser} />
              )}
            </>
          )}

        </div>
      )}

      <CpDeleteConfirm handleDelete={handleDelete} setShowConfirmDeleteId={setShowConfirmDeleteId} showConfirmDeleteId={showConfirmDeleteId} tournaments={tournaments} />

      <CpCopyTournamentModal copyMatchName={copyMatchName} copyModalTour={copyModalTour} getTournamentAthleteStats={getTournamentAthleteStats} handleConfirmCopy={handleConfirmCopy} isCopying={isCopying} language={language} setCopyMatchName={setCopyMatchName} setCopyModalTour={setCopyModalTour} />

      {/* 2-Step Leave Club Confirmation Modal */}
      <CpLeaveClubModal handleConfirmLeaveClubStep2={handleConfirmLeaveClubStep2} language={language} myClub={myClub} setShowLeaveClubModalStep={setShowLeaveClubModalStep} showLeaveClubModalStep={showLeaveClubModalStep} />

      {/* 2-Step Kick Member Confirmation Modal */}
      <CpKickMemberModal handleConfirmKickMemberStep2={handleConfirmKickMemberStep2} kickTargetName={kickTargetName} language={language} myClub={myClub} setKickTargetName={setKickTargetName} setKickTargetUserId={setKickTargetUserId} setShowKickMemberModalStep={setShowKickMemberModalStep} showKickMemberModalStep={showKickMemberModalStep} />

      {/* ========================================================= */}
      {/* ⚙️ EDIT CHALLENGE SETTINGS MODAL                            */}
      {/* ========================================================= */}
      <CpEditChallengeModal actionLoading={actionLoading} editDateTime={editDateTime} editDescription={editDescription} editDesignateOpponent={editDesignateOpponent} editDesignatedOpponentAthleteId={editDesignatedOpponentAthleteId} editDesignatedOpponentClubId={editDesignatedOpponentClubId} editDistance={editDistance} editLocation={editLocation} editPin={editPin} editRefereeEmail={editRefereeEmail} editRules={editRules} editSelectedAthleteId={editSelectedAthleteId} editSelectedAthleteVscPoints={editSelectedAthleteVscPoints} editSelectedClubId={editSelectedClubId} editSetsCountCustom={editSetsCountCustom} editSetsCountOption={editSetsCountOption} editShotsPerSet={editShotsPerSet} editTargetDetail={editTargetDetail} editTargetTouchShots={editTargetTouchShots} editTargetType={editTargetType} editTeamSize={editTeamSize} editTitle={editTitle} editType={editType} editVscWager={editVscWager} editWinMechanism={editWinMechanism} editingChallenge={editingChallenge} handleEditTargetTouchShotsChange={handleEditTargetTouchShotsChange} handleEditWinMechanismChange={handleEditWinMechanismChange} handleUpdateChallengeSettings={handleUpdateChallengeSettings} isEditModalOpen={isEditModalOpen} language={language} loggedInAthlete={loggedInAthlete} loggedInClubs={loggedInClubs} setEditDateTime={setEditDateTime} setEditDescription={setEditDescription} setEditDesignateOpponent={setEditDesignateOpponent} setEditDesignatedOpponentAthleteId={setEditDesignatedOpponentAthleteId} setEditDesignatedOpponentClubId={setEditDesignatedOpponentClubId} setEditDistance={setEditDistance} setEditLocation={setEditLocation} setEditPin={setEditPin} setEditRefereeEmail={setEditRefereeEmail} setEditRules={setEditRules} setEditSelectedAthleteId={setEditSelectedAthleteId} setEditSelectedClubId={setEditSelectedClubId} setEditSetsCountCustom={setEditSetsCountCustom} setEditSetsCountOption={setEditSetsCountOption} setEditShotsPerSet={setEditShotsPerSet} setEditTargetDetail={setEditTargetDetail} setEditTargetType={setEditTargetType} setEditTeamSize={setEditTeamSize} setEditTitle={setEditTitle} setEditType={setEditType} setEditVscWager={setEditVscWager} setEditingChallenge={setEditingChallenge} setIsEditModalOpen={setIsEditModalOpen} systemClubs={systemClubs} vscSystemAthletes={vscSystemAthletes} />

      {/* ========================================================= */}
      {/* 🏆 MATCH SCORECARD DETAILS MODAL                          */}
      {/* ========================================================= */}
      <CpChallengeDetailModal currentUser={currentUser} detailChallengerRatio={detailChallengerRatio} detailOpponentRatio={detailOpponentRatio} formatDate={formatDate} isGlobalAdmin={isGlobalAdmin} language={language} onOpenAuthModal={onOpenAuthModal} selectedDetailChallenge={selectedDetailChallenge} setDetailChallengerRatio={setDetailChallengerRatio} setDetailOpponentRatio={setDetailOpponentRatio} setSelectedDetailChallenge={setSelectedDetailChallenge} setShowDetailedVideos={setShowDetailedVideos} showDetailedVideos={showDetailedVideos} systemClubs={systemClubs} vscSystemAthletes={vscSystemAthletes} />

      {/* 2-Step Confirmation Modals for Challenge Cancellation */}
      {cancelStep === 1 && (
        <div className="fixed inset-0 z-[10020] flex items-center justify-center p-4 bg-slate-950/65 backdrop-blur-xs">
          <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 max-w-md w-full border border-slate-100 dark:border-slate-800 shadow-2xl text-slate-800 dark:text-slate-100">
            <h4 className="text-sm font-black uppercase text-amber-600 tracking-wider flex items-center gap-2 mb-3">
              <span>⚠️ XÁC NHẬN HỦY KÈO (BƯỚC 1/2)</span>
            </h4>
            <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed font-semibold">
              Bạn có chắc chắn muốn hủy và xóa hoàn toàn kèo đấu đang chờ này không?
              Một khi đã hủy, thông tin kèo đấu sẽ bị xóa khỏi sảnh PK và không thể phục hồi.
            </p>
            <div className="flex gap-3 justify-end mt-6">
              <button
                type="button"
                onClick={() => { setCancelStep(0); setCancelChallengeId(null); }}
                className="px-4 py-2 text-xs font-bold text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition-all cursor-pointer"
              >
                Quay lại
              </button>
              <button
                type="button"
                onClick={() => setCancelStep(2)}
                className="px-4 py-2 text-xs font-bold bg-amber-600 hover:bg-amber-700 text-white rounded-xl transition-all shadow-md cursor-pointer"
              >
                Tiếp tục hủy
              </button>
            </div>
          </div>
        </div>
      )}

      {cancelStep === 2 && (
        <div className="fixed inset-0 z-[10020] flex items-center justify-center p-4 bg-slate-950/65 backdrop-blur-xs">
          <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 max-w-md w-full border border-rose-100 dark:border-slate-850 shadow-2xl text-slate-800 dark:text-slate-101">
            <h4 className="text-sm font-black uppercase text-rose-600 tracking-wider flex items-center gap-2 mb-3">
              <span>🚨 XÁC NHẬN LẦN CUỐI (BƯỚC 2/2)</span>
            </h4>
            <p className="text-xs text-rose-700 dark:text-rose-300 leading-relaxed font-black bg-rose-50 dark:bg-rose-950/20 p-3 rounded-xl border border-rose-100 dark:border-rose-950/40">
              CẢNH BÁO: Tất cả yêu cầu ứng tuyển liên quan đến kèo đấu này cũng sẽ bị từ chối và xóa bỏ!
              Hành động này hoàn toàn không thể khôi phục lại. Bạn có chắc chắn muốn xác nhận xóa kèo vĩnh viễn?
            </p>
            <div className="flex gap-3 justify-end mt-6">
              <button
                type="button"
                onClick={() => setCancelStep(1)}
                className="px-4 py-2 text-xs font-bold text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition-all cursor-pointer"
              >
                Trở lại bước 1
              </button>
              <button
                type="button"
                onClick={() => cancelChallengeId && handleCancelPkChallenge(cancelChallengeId)}
                className="px-4 py-2 text-xs font-bold bg-rose-600 hover:bg-rose-700 text-white rounded-xl transition-all shadow-md cursor-pointer"
              >
                Đồng ý hủy vĩnh viễn
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Reusable Club Hub Modal */}
      {selectedClubHub && (
        <VscSystemClubsDirectory
          currentUser={currentUser}
          userRole={isGlobalAdmin ? "admin" : "user"}
          history={[]}
          onlineTournaments={onlineTournaments}
          onOpenAuthModal={onOpenAuthModal}
          externalSelectedClub={selectedClubHub}
          onCloseExternalSelectedClub={() => setSelectedClubHub(null)}
          hideDirectoryList={true}
        />
      )}

      {/* Modal: Update Video URLs */}
      <CpVideoModal handleUpdateVideo={handleUpdateVideo} isVideoModalOpen={isVideoModalOpen} language={language} setIsVideoModalOpen={setIsVideoModalOpen} setVideoChallengerUrl={setVideoChallengerUrl} setVideoOpponentUrl={setVideoOpponentUrl} setVideoTargetChallenge={setVideoTargetChallenge} videoChallengerUrl={videoChallengerUrl} videoOpponentUrl={videoOpponentUrl} videoSaving={videoSaving} videoTargetChallenge={videoTargetChallenge} />

    </div>
  );
};
