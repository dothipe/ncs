import React, { useState, useEffect, useMemo, useRef } from "react";
import { createPortal } from "react-dom";
import { useLanguage } from "../context/LanguageContext";
import { SmartGuideTrigger } from "./GuidesView";
import { showToast } from "../utils/toast";
import { Share2 } from "lucide-react";
import { SystemClub, MatchHistoryItem, Athlete } from "../types";
import { db } from "../firebase";
import { collection, query, orderBy, onSnapshot } from "firebase/firestore";
import { 
  subscribeToVscSystemClubs, 
  subscribeToVscSystemAthletes,
  createSystemClub,
  requestToJoinClub,
  cancelJoinRequest,
  handleClubJoinRequest,
  leaveClub,
  kickClubMember,
  addClubMemberDirectly,
  transferClubLeadership,
  updateClubProfile,
  deleteVscSystemClub,
  getFriendlyErrorMessage
} from "../lib/firebaseService";

import { compressImage, getDetailedClubStats, getPkPerformanceStats } from "../utils/clubDirectoryStats";
import { VIETNAM_PROVINCES } from "../utils/provinces";
import { AthleteProfileModal } from "./AthleteProfileModal";
import { getHitCount } from "../utils/qualification";
import { 
  Search, 
  Plus, 
  Edit2, 
  Trash2, 
  User, 
  Users, 
  MapPin, 
  Calendar, 
  Building, 
  Award, 
  Activity, 
  TrendingUp, 
  X, 
  UserCheck, 
  FileText, 
  Lock,
  ChevronRight,
  Filter,
  RefreshCw,
  Sparkles,
  Info,
  Trophy,
  SlidersHorizontal,
  CheckCircle,
  Clock,
  LogOut,
  Sliders,
  Inbox,
  Save,
  PlusCircle,
  Shield,
  ArrowUpDown,
  AlertCircle,
  AlertTriangle
} from "lucide-react";
import { ClubsListSection, ClubsCreateModal, ClubDetailDrawer } from "./VscSystemClubsParts";

interface VscSystemClubsDirectoryProps {
  currentUser: any;
  userRole: string;
  history: MatchHistoryItem[];
  onlineTournaments?: any[];
  onOpenAuthModal: () => void;
  externalSelectedClub?: SystemClub | null;
  onCloseExternalSelectedClub?: () => void;
  hideDirectoryList?: boolean;
}

// Stats helper to compute club performance
export const VscSystemClubsDirectory: React.FC<VscSystemClubsDirectoryProps> = ({
  currentUser,
  userRole,
  history,
  onlineTournaments = [],
  onOpenAuthModal,
  externalSelectedClub,
  onCloseExternalSelectedClub,
  hideDirectoryList = false
}) => {
  const { language } = useLanguage();
  const [clubs, setClubs] = useState<SystemClub[]>([]);
  const [systemAthletes, setSystemAthletes] = useState<Athlete[]>([]);
  const [loading, setLoading] = useState(true);

  // Filter & Search states
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedProvince, setSelectedProvince] = useState("all");
  const [sortBy, setSortBy] = useState<"name" | "members" | "shots" | "hits" | "hitRate">("name");

  // Selected Club Details Modal state
  const [selectedClub, setSelectedClub] = useState<SystemClub | null>(externalSelectedClub || null);
  const [challenges, setChallenges] = useState<any[]>([]);

  // Real-time PK Challenges Subscription
  useEffect(() => {
    const q = query(collection(db, "vsc_pk_challenges"));
    const unsubscribe = onSnapshot(q, (snap) => {
      const list: any[] = [];
      snap.forEach((docSnap) => {
        list.push({ id: docSnap.id, ...docSnap.data() });
      });
      setChallenges(list);
    });
    return () => unsubscribe();
  }, []);

  // Sync externalSelectedClub to selectedClub if provided
  useEffect(() => {
    if (externalSelectedClub) {
      setSelectedClub(externalSelectedClub);
    }
  }, [externalSelectedClub]);

  const onCloseRef = useRef(onCloseExternalSelectedClub);
  useEffect(() => {
    onCloseRef.current = onCloseExternalSelectedClub;
  }, [onCloseExternalSelectedClub]);

  // Sync back close event to parent
  useEffect(() => {
    if (selectedClub === null && externalSelectedClub) {
      onCloseRef.current?.();
    }
  }, [selectedClub, externalSelectedClub]);

  // Deep link to selected club if clubId in URL
  const hasCheckedDeepLinkRef = useRef(false);
  useEffect(() => {
    if (!loading && !hasCheckedDeepLinkRef.current) {
      const params = new URLSearchParams(window.location.search);
      const clubId = params.get("clubId");
      if (clubId && clubs.length > 0) {
        const found = clubs.find(c => c.id === clubId);
        if (found) {
          setSelectedClub(found);
          setDrawerTab("overview");
        }
      }
      hasCheckedDeepLinkRef.current = true;
    }
  }, [clubs, loading]);

  // Sync selectedClub state back to the URL search parameter
  useEffect(() => {
    if (!hasCheckedDeepLinkRef.current) return;
    if (typeof window !== "undefined") {
      const url = new URL(window.location.href);
      const currentClubId = url.searchParams.get("clubId");
      if (selectedClub) {
        if (currentClubId !== selectedClub.id) {
          url.searchParams.set("clubId", selectedClub.id);
          window.history.pushState({}, "", url.toString());
        }
      } else {
        if (currentClubId) {
          url.searchParams.delete("clubId");
          window.history.pushState({}, "", url.toString());
        }
      }
    }
  }, [selectedClub]);

  // Selected Athlete Profile Modal state for looking up club members
  const [selectedAthleteProfile, setSelectedAthleteProfile] = useState<Athlete | null>(null);

  // Athlete profile statistics memo (matching system directory design)
  const athleteStats = useMemo(() => {
    if (!selectedAthleteProfile) return null;
    const athleteIdLower = selectedAthleteProfile.id.trim().toLowerCase();
    const athleteEmailLower = selectedAthleteProfile.email?.trim().toLowerCase() || "";

    // Gather all matching participations across online tournaments
    const participations: {
      matchName: string;
      date: string;
      totalShots: number;
      totalHits: number;
      hitRate: number;
      rank: number;
    }[] = [];

    let totalMatchShots = 0;
    let totalMatchHits = 0;
    let highestRank = 9999;

    const getTournamentDateString = (tour: any, lang: string) => {
      if (tour.date) return tour.date;
      if (tour.startDate) return tour.startDate;
      if (tour.createdAt) {
        try {
          const dateObj = typeof tour.createdAt.toDate === "function" 
            ? tour.createdAt.toDate() 
            : (tour.createdAt.seconds ? new Date(tour.createdAt.seconds * 1000) : new Date(tour.createdAt));
          return dateObj.toLocaleDateString(lang === "en" ? "en-US" : "vi-VN");
        } catch (e) {
          return "---";
        }
      }
      return "---";
    };

    const seenMatchKeys = new Set<string>();
    const allMatches = onlineTournaments || [];

    allMatches.forEach((match) => {
      if (!match) return;
      const matchDateStr = getTournamentDateString(match, language || "vi");
      const compositeKey = `${match.id || ""}-${match.matchName || ""}-${matchDateStr}`.trim().toLowerCase();
      if (seenMatchKeys.has(compositeKey)) return;
      seenMatchKeys.add(compositeKey);

      const soloList = match.athletes || [];
      const teamList = match.teamAthletes || [];
      const masterSoloList = match.masterAthletes || [];
      const masterTeamList = match.teamMasterAthletes || [];

      const findAthlete = (list: any[]) => {
        return list.find((a: any) => {
          const idMatch = a.id && a.id.trim().toLowerCase() === athleteIdLower;
          const emailMatch = athleteEmailLower && a.email && a.email.trim().toLowerCase() === athleteEmailLower;
          return idMatch || emailMatch;
        });
      };

      const foundSolo = findAthlete(soloList);
      const foundTeam = findAthlete(teamList);
      const foundMasterSolo = findAthlete(masterSoloList);
      const foundMasterTeam = findAthlete(masterTeamList);

      const targetAthleteData = foundSolo || foundTeam || foundMasterSolo || foundMasterTeam;

      if (targetAthleteData) {
        let matchShots = 0;
        let matchHits = 0;

        if (targetAthleteData.scores) {
          Object.values(targetAthleteData.scores).forEach((scoreArr) => {
            if (Array.isArray(scoreArr)) {
              matchShots += scoreArr.length;
              matchHits += scoreArr.filter((h) => h === true).length;
            }
          });
        }

        let rank = 1;
        let rankPool: any[] = [];
        if (foundSolo) rankPool = soloList;
        else if (foundTeam) rankPool = teamList;
        else if (foundMasterSolo) rankPool = masterSoloList;
        else if (foundMasterTeam) rankPool = masterTeamList;

        const sortedScores = rankPool
          .map((ath: any) => {
            let hits = 0;
            if (ath.scores) {
              Object.values(ath.scores).forEach((arr: any) => {
                if (Array.isArray(arr)) {
                  hits += arr.filter((h) => h === true).length;
                }
              });
            }
            return { id: ath.id, name: ath.name, hits };
          })
          .sort((a: any, b: any) => b.hits - a.hits);

        const matchRankIdx = sortedScores.findIndex(
          (x: any) => x.id.trim().toLowerCase() === targetAthleteData.id.trim().toLowerCase()
        );
        if (matchRankIdx !== -1) {
          rank = matchRankIdx + 1;
        }

        if (rank < highestRank) {
          highestRank = rank;
        }

        totalMatchShots += matchShots;
        totalMatchHits += matchHits;

        participations.push({
          matchName: match.matchName,
          date: matchDateStr,
          totalShots: matchShots,
          totalHits: matchHits,
          hitRate: matchShots > 0 ? Math.round((matchHits / matchShots) * 100) : 0,
          rank
        });
      }
    });

    const overallHitRate = totalMatchShots > 0 ? Math.round((totalMatchHits / totalMatchShots) * 100) : 0;

    return {
      participations: participations.sort((a, b) => b.date.localeCompare(a.date)),
      totalTournaments: participations.length,
      totalShots: totalMatchShots,
      totalHits: totalMatchHits,
      overallHitRate,
      highestRank: highestRank === 9999 ? null : highestRank
    };
  }, [selectedAthleteProfile, onlineTournaments, language]);

  // Subtab within Club details drawer: "overview" | "roster" | "admin"
  const [drawerTab, setDrawerTab] = useState<"overview" | "roster" | "admin">("overview");

  // Roster sorting state
  const [rosterSortBy, setRosterSortBy] = useState<"role" | "shots" | "hits" | "accuracy">("accuracy");

  // Form states for NEW Club creation
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [newClubName, setNewClubName] = useState("");
  const [newClubProvince, setNewClubProvince] = useState("");
  const [customNewClubProvince, setCustomNewClubProvince] = useState("");
  const [newClubLogoUrl, setNewClubLogoUrl] = useState("");
  const [newClubBannerUrl, setNewClubBannerUrl] = useState("");
  const [isCompressingLogo, setIsCompressingLogo] = useState(false);
  const [isCompressingBanner, setIsCompressingBanner] = useState(false);
  const [newClubDesc, setNewClubDesc] = useState("");
  const [isCreating, setIsCreating] = useState(false);
  const [formError, setFormError] = useState("");

  // Form states for EDITING club info (inside Admin panel)
  const [editName, setEditName] = useState("");
  const [editProvince, setEditProvince] = useState("");
  const [customEditProvince, setCustomEditProvince] = useState("");
  const [editLogoUrl, setEditLogoUrl] = useState("");
  const [editBannerUrl, setEditBannerUrl] = useState("");
  const [isEditCompressingLogo, setIsEditCompressingLogo] = useState(false);
  const [isEditCompressingBanner, setIsEditCompressingBanner] = useState(false);
  const [editDesc, setEditDesc] = useState("");
  const [isUpdating, setIsUpdating] = useState(false);

  // Administrative actions state
  const [directAthleteId, setDirectAthleteId] = useState("");
  const [isAddingDirect, setIsAddingDirect] = useState(false);
  const [showTransferModal, setShowTransferModal] = useState(false);
  const [showLeaveClubModalStep, setShowLeaveClubModalStep] = useState<number>(0);
  const [showDisbandClubModalStep, setShowDisbandClubModalStep] = useState<number>(0);
  const [showKickMemberModalStep, setShowKickMemberModalStep] = useState<number>(0);
  const [kickTargetUserId, setKickTargetUserId] = useState("");
  const [kickTargetName, setKickTargetName] = useState("");
  const [transferTargetUserId, setTransferTargetUserId] = useState("");
  const [isTransferring, setIsTransferring] = useState(false);

  // Active status of current logged-in user in relation to clubs
  const myClub = useMemo(() => {
    if (!currentUser) return null;
    return clubs.find(c => c.members?.some(m => m.userId === currentUser.uid)) || null;
  }, [clubs, currentUser]);

  const myPendingRequestClub = useMemo(() => {
    if (!currentUser) return null;
    return clubs.find(c => c.pendingRequests?.some(r => r.userId === currentUser.uid)) || null;
  }, [clubs, currentUser]);

  // Real-time matching list for recruiting direct athlete
  const matchedAthletes = useMemo(() => {
    const queryStr = directAthleteId.trim().toLowerCase();
    if (!queryStr) return [];
    return systemAthletes.filter(athlete => {
      const id = athlete.id ? athlete.id.toLowerCase() : "";
      const name = athlete.name ? athlete.name.toLowerCase() : "";
      const email = athlete.email ? athlete.email.toLowerCase() : "";
      return id.includes(queryStr) || 
             name.includes(queryStr) || 
             email.includes(queryStr) ||
             `vsc-${id}`.includes(queryStr);
    }).slice(0, 8); // Top 8 results
  }, [directAthleteId, systemAthletes]);

  // Subscribe to real-time clubs & athletes
  useEffect(() => {
    setLoading(true);
    const unsubClubs = subscribeToVscSystemClubs((remoteClubs) => {
      setClubs(remoteClubs);
      setLoading(false);
    });

    const unsubAthletes = subscribeToVscSystemAthletes((remoteAthletes) => {
      setSystemAthletes(remoteAthletes);
    });

    return () => {
      unsubClubs();
      unsubAthletes();
    };
  }, []);

  // Update Edit form fields when selected club changes or enters admin tab
  useEffect(() => {
    if (selectedClub) {
      setEditName(selectedClub.name || "");
      const prov = selectedClub.province || "";
      const isCustom = prov && prov !== "" && !VIETNAM_PROVINCES.includes(prov);
      if (isCustom) {
        setEditProvince("Khác");
        setCustomEditProvince(prov);
      } else {
        setEditProvince(prov);
        setCustomEditProvince("");
      }
      setEditLogoUrl(selectedClub.logoUrl || "");
      setEditBannerUrl(selectedClub.bannerUrl || "");
      setEditDesc(selectedClub.description || "");
    }
  }, [selectedClub]);

  // If selectedClub is updated in remote, sync selectedClub object reference
  useEffect(() => {
    if (selectedClub) {
      const updated = clubs.find(c => c.id === selectedClub.id);
      if (updated && JSON.stringify(updated) !== JSON.stringify(selectedClub)) {
        setSelectedClub(updated);
      }
    }
  }, [clubs, selectedClub]);

  // Combined tournament sources for comprehensive metrics
  const allTournamentSources = useMemo(() => {
    return [
      ...(onlineTournaments || []),
      ...(history || [])
    ];
  }, [onlineTournaments, history]);

  // Calculate detailed stats for each club
  const clubStatsMap = useMemo(() => {
    const map: Record<string, ReturnType<typeof getDetailedClubStats>> = {};
    clubs.forEach(c => {
      map[c.id] = getDetailedClubStats(c, allTournamentSources);
    });
    return map;
  }, [clubs, allTournamentSources]);

  // Handle clicking a member to view their complete Athlete Profile
  const handleMemberClick = (m: any) => {
    const profile = systemAthletes.find(a => 
      (m.athleteId && a.id?.toLowerCase().trim() === m.athleteId?.toLowerCase().trim()) ||
      (m.email && a.email?.toLowerCase().trim() === m.email?.toLowerCase().trim())
    );
    if (profile) {
      setSelectedAthleteProfile(profile);
    } else {
      // Create a temporary Athlete profile so the biography modal can still show it beautifully!
      setSelectedAthleteProfile({
        id: m.athleteId || "N/A",
        name: m.name,
        email: m.email || "",
        gender: "Nam",
        dob: "---",
        province: "---",
        hometown: "---",
        avatarUrl: "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150",
        team: selectedClub ? selectedClub.name : "VSC Club",
        idCard: "",
        scores: {}
      });
    }
  };

  // Handle Create Club Form Submit
  const handleCreateClubSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser) return;
    setIsCreating(true);
    setFormError("");

    // Each user can only create 1 club or join 1 club
    if (myClub && userRole !== "admin") {
      setFormError(
        language === "en"
          ? "You are already a member or leader of a club. You must leave that club first."
          : "Bạn đang là thành viên hoặc ban quản trị của một câu lạc bộ khác. Hãy rời câu lạc bộ đó trước."
      );
      setIsCreating(false);
      return;
    }
    if (myPendingRequestClub && userRole !== "admin") {
      setFormError(
        language === "en"
          ? "You have a pending request to join another club. Please cancel it first."
          : "Bạn đang có yêu cầu xin gia nhập câu lạc bộ khác chưa được duyệt. Vui lòng hủy yêu cầu đó trước."
      );
      setIsCreating(false);
      return;
    }

    try {
      // Find current user's profile inside systemAthletes
      const userAthleteProfile = systemAthletes.find(
        ath => ath.email?.toLowerCase().trim() === currentUser.email?.toLowerCase().trim()
      );

      const isAdmin = userRole === "admin";
      const leaderAthleteId = isAdmin ? "" : (userAthleteProfile?.id || "");
      const leaderName = isAdmin ? "" : (userAthleteProfile?.name || currentUser.displayName || "Xạ Thủ VSC");

      await createSystemClub(
        newClubName.trim(),
        newClubLogoUrl.trim(),
        newClubProvince === "Khác" ? customNewClubProvince.trim() : newClubProvince,
        isAdmin ? "" : currentUser.uid,
        leaderName,
        isAdmin ? "" : (currentUser.email || ""),
        newClubDesc.trim(),
        newClubBannerUrl.trim()
      );

      setIsCreateModalOpen(false);
      setNewClubName("");
      setNewClubProvince("");
      setNewClubLogoUrl("");
      setNewClubBannerUrl("");
      setNewClubDesc("");
    } catch (err: any) {
      console.error(err);
      setFormError(getFriendlyErrorMessage(err) || err.message);
    } finally {
      setIsCreating(false);
    }
  };

  // Handle Edit Club submit
  const handleUpdateClubSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedClub) return;
    setIsUpdating(true);
    try {
      await updateClubProfile(selectedClub.id, {
        name: editName.trim(),
        province: editProvince === "Khác" ? customEditProvince.trim() : editProvince,
        logoUrl: editLogoUrl.trim(),
        bannerUrl: editBannerUrl.trim(),
        description: editDesc.trim()
      });
      // Details update will automatically sync via useEffect
    } catch (err: any) {
      alert(getFriendlyErrorMessage(err) || err.message);
    } finally {
      setIsUpdating(false);
    }
  };

  // Handle Delete Club
  const handleDeleteClub = () => {
    handleDisbandClubClick();
  };

  // Join a Club Request
  const handleJoinRequest = async (clubId: string) => {
    if (!currentUser) {
      onOpenAuthModal();
      return;
    }
    try {
      const userAthleteProfile = systemAthletes.find(
        ath => ath.email?.toLowerCase().trim() === currentUser.email?.toLowerCase().trim()
      );

      await requestToJoinClub(
        clubId,
        currentUser.uid,
        userAthleteProfile?.id || "",
        userAthleteProfile?.name || currentUser.displayName || "Xạ Thủ",
        currentUser.email || ""
      );
    } catch (err: any) {
      alert(getFriendlyErrorMessage(err) || err.message);
    }
  };

  // Withdraw Join Request
  const handleWithdrawJoinRequest = async (clubId: string) => {
    if (!currentUser) return;
    try {
      await cancelJoinRequest(clubId, currentUser.uid);
    } catch (err: any) {
      alert(getFriendlyErrorMessage(err) || err.message);
    }
  };

  // Accept/Reject Join Request
  const handleRequestAction = async (clubId: string, userId: string, action: "approve" | "reject") => {
    try {
      await handleClubJoinRequest(clubId, userId, action);
    } catch (err: any) {
      alert(getFriendlyErrorMessage(err) || err.message);
    }
  };

  // Direct recruiting of athlete by system Athlete ID
  const handleAddDirectMemberSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedClub || !directAthleteId.trim()) return;
    setIsAddingDirect(true);
    try {
      const cleanId = directAthleteId.trim().toUpperCase();
      await addClubMemberDirectly(selectedClub.id, cleanId, systemAthletes);
      setDirectAthleteId("");
    } catch (err: any) {
      alert(getFriendlyErrorMessage(err) || err.message);
    } finally {
      setIsAddingDirect(false);
    }
  };

  // Kick/remove member trigger modal
  const handleKickMember = (userId: string, memberName: string) => {
    if (!selectedClub) return;
    setKickTargetUserId(userId);
    setKickTargetName(memberName);
    setShowKickMemberModalStep(1);
  };

  const handleConfirmKickMemberStep2 = async () => {
    if (!selectedClub || !kickTargetUserId) return;
    try {
      await kickClubMember(selectedClub.id, kickTargetUserId);
      setShowKickMemberModalStep(0);
      setKickTargetUserId("");
      setKickTargetName("");
    } catch (err: any) {
      setShowKickMemberModalStep(0);
      alert(getFriendlyErrorMessage(err) || err.message);
    }
  };

  // Leave club voluntarily
  const handleLeaveClub = () => {
    if (!selectedClub || !currentUser) return;
    if (selectedClub.leaderId === currentUser.uid) {
      alert(language === "en"
        ? "As the Club Leader, you must transfer leadership to another member before leaving!"
        : "Là Trưởng CLB, bạn phải chuyển nhượng quyền trưởng câu lạc bộ cho thành viên khác trước khi rời đi!");
      return;
    }
    setShowLeaveClubModalStep(1);
  };

  const handleConfirmLeaveClubStep2 = async () => {
    if (!selectedClub || !currentUser) return;
    try {
      await leaveClub(selectedClub.id, currentUser.uid);
      setShowLeaveClubModalStep(0);
      setSelectedClub(null);
    } catch (err: any) {
      setShowLeaveClubModalStep(0);
      if (err.message === "LEADER_MUST_TRANSFER" || err.message?.includes("LEADER_MUST_TRANSFER")) {
        alert(language === "en"
          ? "As the Club Leader, you must transfer leadership to another member before leaving!"
          : "Là Trưởng CLB, bạn phải chuyển nhượng quyền trưởng câu lạc bộ cho thành viên khác trước khi rời đi!");
      } else {
        alert(getFriendlyErrorMessage(err) || err.message);
      }
    }
  };

  const handleDisbandClubClick = () => {
    setShowDisbandClubModalStep(1);
  };

  const handleConfirmDisbandClubStep2 = async () => {
    if (!selectedClub || !currentUser) return;
    try {
      await deleteVscSystemClub(selectedClub.id);
      setShowDisbandClubModalStep(0);
      setSelectedClub(null);
      alert(language === "en" ? "Club disbanded successfully!" : "Đã giải tán câu lạc bộ thành công!");
    } catch (err: any) {
      setShowDisbandClubModalStep(0);
      alert(getFriendlyErrorMessage(err) || err.message);
    }
  };

  // Transfer Leadership Submit
  const handleTransferLeadership = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedClub || !transferTargetUserId) return;
    setIsTransferring(true);
    try {
      await transferClubLeadership(selectedClub.id, transferTargetUserId);
      setShowTransferModal(false);
      setTransferTargetUserId("");
      setDrawerTab("overview");
    } catch (err: any) {
      alert(getFriendlyErrorMessage(err) || err.message);
    } finally {
      setIsTransferring(false);
    }
  };

  // Process and Filter Clubs
  const filteredClubs = useMemo(() => {
    return clubs.filter(c => {
      const matchSearch = c.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                          c.province.toLowerCase().includes(searchTerm.toLowerCase()) ||
                          (c.leaderName && c.leaderName.toLowerCase().includes(searchTerm.toLowerCase()));
      const matchProvince = selectedProvince === "all" || c.province === selectedProvince;
      return matchSearch && matchProvince;
    }).sort((a, b) => {
      const statsA = clubStatsMap[a.id] || { totalShots: 0, totalHits: 0, hitRate: 0 };
      const statsB = clubStatsMap[b.id] || { totalShots: 0, totalHits: 0, hitRate: 0 };

      if (sortBy === "members") {
        return (b.members?.length || 0) - (a.members?.length || 0);
      }
      if (sortBy === "shots") {
        return statsB.totalShots - statsA.totalShots;
      }
      if (sortBy === "hits") {
        return statsB.totalHits - statsA.totalHits;
      }
      if (sortBy === "hitRate") {
        return statsB.hitRate - statsA.hitRate;
      }
      // Sort by name as default
      return a.name.localeCompare(b.name, "vi");
    });
  }, [clubs, searchTerm, selectedProvince, sortBy, clubStatsMap]);

  // Ranked Club Members
  const rankedMembers = useMemo(() => {
    if (!selectedClub) return [];
    const stats = clubStatsMap[selectedClub.id];
    const contributions = stats?.memberContributions || {};

    return [...(selectedClub.members || [])].map(m => {
      const contrib = (m.userId && contributions[m.userId]) ||
                      (m.athleteId && contributions[m.athleteId]) ||
                      (m.email && contributions[m.email.toLowerCase().trim()]) ||
                      (m.name && contributions[m.name.toLowerCase().trim()]) ||
                      { shots: 0, hits: 0, accuracy: 0 };
      return {
        ...m,
        shots: contrib.shots,
        hits: contrib.hits,
        accuracy: contrib.accuracy
      };
    }).sort((a, b) => {
      if (rosterSortBy === "shots") {
        return b.shots - a.shots;
      }
      if (rosterSortBy === "hits") {
        return b.hits - a.hits;
      }
      if (rosterSortBy === "accuracy") {
        return b.accuracy - a.accuracy;
      }
      // Default sort by role (Leader first)
      if (a.role === "leader" && b.role !== "leader") return -1;
      if (b.role === "leader" && a.role !== "leader") return 1;
      return a.name.localeCompare(b.name, "vi");
    });
  }, [selectedClub, rosterSortBy, clubStatsMap]);

  return (
    <div className={hideDirectoryList ? "" : "w-full min-h-screen bg-slate-50 dark:bg-slate-950 pb-20 text-slate-800 dark:text-slate-100 transition-colors"}>
      
      {!hideDirectoryList && (
        <>
          {/* HEADER PORTAL */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-6">
        <div className="bg-gradient-to-br from-[#9c0c13] to-[#80090e] text-white rounded-2xl p-6 shadow-lg border border-red-800 flex flex-col md:flex-row md:items-center justify-between gap-6 relative overflow-hidden">
          <div className="absolute right-0 top-0 opacity-10 shrink-0 select-none pointer-events-none transform translate-x-12 -translate-y-8">
            <Building className="w-96 h-96" />
          </div>
          <div className="space-y-2 relative z-10 text-left">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 bg-white/10 rounded-full text-[10px] uppercase font-black tracking-wider text-yellow-300 border border-white/15">
              <Sparkles className="w-3.5 h-3.5" />
              VSC Vietnam Clubs Database
            </div>
            <h2 className="text-xl md:text-2xl font-black italic tracking-tight uppercase flex items-center gap-2 flex-wrap">
              <span>{language === "en" ? "National Slingshot Clubs Directory" : "Danh Sách CLB Hệ Thống Quốc Gia"}</span>
              <SmartGuideTrigger guideId="create_athletes_clubs" className="normal-case tracking-normal not-italic bg-white/10 hover:bg-white/20 border-white/20 hover:border-white/40 text-yellow-300 font-black text-[9px] px-1.5 py-0.5" />
            </h2>
            <p className="text-xs md:text-sm text-red-100 max-w-2xl leading-relaxed">
              {language === "en"
                ? "Official registry database, structural rosters, combined target precision rates, and ranking charts for accredited Slingshot clubs nationwide."
                : "Hệ thống đăng ký, lưu trữ cơ cấu thành viên, tổng hợp chỉ số bắn chuẩn xác và bảng phong độ thi đấu của các Câu lạc bộ Ná cao su thể thao trên toàn quốc."}
            </p>
          </div>

          {/* Action controls */}
          <div className="shrink-0 flex flex-wrap gap-3 relative z-10 md:self-center">
            {/* Admin-only Button */}
            {userRole === "admin" && (
              <button
                onClick={() => setIsCreateModalOpen(true)}
                className="bg-yellow-400 hover:bg-yellow-450 text-slate-900 font-extrabold text-xs px-5 py-3 rounded-xl shadow-md hover:scale-105 active:scale-95 transition-all flex items-center gap-2 cursor-pointer border border-yellow-500 uppercase tracking-wider animate-pulse-slow"
              >
                <Plus className="w-4 h-4 stroke-[3]" />
                {language === "en" ? "Create New System Club" : "Tạo CLB Hệ Thống Mới"}
              </button>
            )}

            {/* Normal register button */}
            {!myClub && !myPendingRequestClub && (
              <button
                onClick={() => {
                  if (currentUser) {
                    setIsCreateModalOpen(true);
                  } else {
                    onOpenAuthModal();
                  }
                }}
                className="bg-yellow-400 hover:bg-yellow-450 text-slate-900 font-extrabold text-xs px-5 py-3 rounded-xl shadow-md hover:scale-105 active:scale-95 transition-all flex items-center gap-2 cursor-pointer border border-yellow-500 uppercase tracking-wider"
              >
                <Plus className="w-4 h-4 stroke-[3]" />
                {language === "en" ? "Register Club" : "Thành Lập CLB Mới"}
              </button>
            )}

            {/* My Club Space */}
            {myClub && (
              <button
                onClick={() => {
                  setSelectedClub(myClub);
                  setDrawerTab("overview");
                }}
                className="bg-emerald-600 hover:bg-emerald-500 text-white font-extrabold text-xs px-5 py-3 rounded-xl shadow-md hover:scale-105 active:scale-95 transition-all flex items-center gap-2 cursor-pointer border border-emerald-700 uppercase tracking-wider"
              >
                <Building className="w-4 h-4 text-white" />
                {language === "en" ? "My Club Space" : "Không Gian CLB Của Tôi"}
              </button>
            )}
          </div>
        </div>
      </div>

      {/* SYSTEM DIRECTORY FILTER BAR */}
      <ClubsListSection challenges={challenges} clubStatsMap={clubStatsMap} clubs={clubs} currentUser={currentUser} filteredClubs={filteredClubs} language={language} loading={loading} myPendingRequestClub={myPendingRequestClub} searchTerm={searchTerm} selectedProvince={selectedProvince} setDrawerTab={setDrawerTab} setSearchTerm={setSearchTerm} setSelectedClub={setSelectedClub} setSelectedProvince={setSelectedProvince} setSortBy={setSortBy} sortBy={sortBy} userRole={userRole} />

      {/* CREATE NEW CLUB MODAL */}
      <ClubsCreateModal customNewClubProvince={customNewClubProvince} formError={formError} handleCreateClubSubmit={handleCreateClubSubmit} isCompressingBanner={isCompressingBanner} isCompressingLogo={isCompressingLogo} isCreateModalOpen={isCreateModalOpen} isCreating={isCreating} language={language} newClubBannerUrl={newClubBannerUrl} newClubDesc={newClubDesc} newClubLogoUrl={newClubLogoUrl} newClubName={newClubName} newClubProvince={newClubProvince} setCustomNewClubProvince={setCustomNewClubProvince} setIsCompressingBanner={setIsCompressingBanner} setIsCompressingLogo={setIsCompressingLogo} setIsCreateModalOpen={setIsCreateModalOpen} setNewClubBannerUrl={setNewClubBannerUrl} setNewClubDesc={setNewClubDesc} setNewClubLogoUrl={setNewClubLogoUrl} setNewClubName={setNewClubName} setNewClubProvince={setNewClubProvince} />
        </>
      )}

      {/* SELECTED CLUB DETAILS DRAWER / SIDEBAR (PROFESSIONAL CONTROL DASHBOARD) */}
      <ClubDetailDrawer challenges={challenges} clubStatsMap={clubStatsMap} clubs={clubs} currentUser={currentUser} customEditProvince={customEditProvince} directAthleteId={directAthleteId} drawerTab={drawerTab} editBannerUrl={editBannerUrl} editDesc={editDesc} editLogoUrl={editLogoUrl} editName={editName} editProvince={editProvince} handleAddDirectMemberSubmit={handleAddDirectMemberSubmit} handleDeleteClub={handleDeleteClub} handleJoinRequest={handleJoinRequest} handleKickMember={handleKickMember} handleLeaveClub={handleLeaveClub} handleMemberClick={handleMemberClick} handleRequestAction={handleRequestAction} handleTransferLeadership={handleTransferLeadership} handleUpdateClubSubmit={handleUpdateClubSubmit} handleWithdrawJoinRequest={handleWithdrawJoinRequest} isAddingDirect={isAddingDirect} isEditCompressingBanner={isEditCompressingBanner} isEditCompressingLogo={isEditCompressingLogo} isTransferring={isTransferring} isUpdating={isUpdating} language={language} matchedAthletes={matchedAthletes} myClub={myClub} myPendingRequestClub={myPendingRequestClub} rankedMembers={rankedMembers} rosterSortBy={rosterSortBy} selectedClub={selectedClub} setCustomEditProvince={setCustomEditProvince} setDirectAthleteId={setDirectAthleteId} setDrawerTab={setDrawerTab} setEditBannerUrl={setEditBannerUrl} setEditDesc={setEditDesc} setEditLogoUrl={setEditLogoUrl} setEditName={setEditName} setEditProvince={setEditProvince} setIsAddingDirect={setIsAddingDirect} setIsEditCompressingBanner={setIsEditCompressingBanner} setIsEditCompressingLogo={setIsEditCompressingLogo} setRosterSortBy={setRosterSortBy} setSelectedClub={setSelectedClub} setShowTransferModal={setShowTransferModal} setTransferTargetUserId={setTransferTargetUserId} showTransferModal={showTransferModal} systemAthletes={systemAthletes} transferTargetUserId={transferTargetUserId} userRole={userRole} />

      {/* 5. Biography Modal Drawer / Full Details for Selected Athlete Profile */}
      <AthleteProfileModal
        athlete={selectedAthleteProfile}
        isOpen={!!selectedAthleteProfile}
        onClose={() => setSelectedAthleteProfile(null)}
        history={history}
        onlineTournaments={onlineTournaments}
        currentUser={currentUser}
        isGlobalAdmin={userRole === "admin"}
        language={language}
      />

      {/* 2-Step Leave Club Confirmation Modal */}
      {showLeaveClubModalStep > 0 && selectedClub && typeof document !== "undefined" && createPortal(
        <div className="fixed inset-0 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center z-[10010] p-4 animate-fadeIn text-slate-800 dark:text-slate-100">
          <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-6 max-w-sm w-full shadow-2xl flex flex-col items-center text-center gap-4">
            {showLeaveClubModalStep === 1 ? (
              <>
                <div className="p-3 bg-amber-50 dark:bg-amber-950/20 text-amber-500 rounded-full">
                  <AlertTriangle className="w-8 h-8 animate-bounce" />
                </div>
                <h3 className="text-base sm:text-lg font-black text-slate-900 dark:text-slate-100 uppercase tracking-tight">
                  {language === "en" ? "Leave Club Request" : "Yêu cầu rời Câu Lạc Bộ"}
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed font-sans">
                  {language === "en" 
                    ? `You are requesting to leave "${selectedClub.name}". Your historical scores and contributions will remain with the club, but you will no longer be an official member.`
                    : `Bạn đang gửi yêu cầu rời khỏi câu lạc bộ "${selectedClub.name}". Mọi kết quả thi đấu lịch sử của bạn vẫn nằm lại CLB, nhưng bạn sẽ không còn là thành viên chính thức.`}
                </p>
                <div className="flex gap-2 w-full mt-2">
                  <button
                    type="button"
                    onClick={() => setShowLeaveClubModalStep(0)}
                    className="flex-1 py-2.5 border border-slate-200 dark:border-slate-800 text-xs font-bold rounded-xl text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                  >
                    {language === "en" ? "Cancel" : "Hủy bỏ"}
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowLeaveClubModalStep(2)}
                    className="flex-1 py-2.5 bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold rounded-xl shadow-sm transition-all active:scale-95 cursor-pointer"
                  >
                    {language === "en" ? "Continue" : "Tiếp tục"}
                  </button>
                </div>
              </>
            ) : (
              <>
                <div className="p-3 bg-red-50 dark:bg-red-950/20 text-red-500 rounded-full">
                  <LogOut className="w-8 h-8 animate-pulse" />
                </div>
                <h3 className="text-base sm:text-lg font-black text-red-600 dark:text-red-400 uppercase tracking-tight">
                  {language === "en" ? "Final Confirmation" : "Xác nhận lần cuối"}
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed font-sans font-bold">
                  {language === "en"
                    ? "This action is irreversible! You will become a Free Agent immediately. To rejoin this club, you must apply and be approved again."
                    : "Hành động này KHÔNG THỂ HOÀN TÁC! Bạn sẽ ngay lập tức trở thành vận động viên tự do. Muốn tham gia lại câu lạc bộ này, bạn phải nộp đơn xét duyệt từ đầu."}
                </p>
                <div className="flex gap-2 w-full mt-2">
                  <button
                    type="button"
                    onClick={() => setShowLeaveClubModalStep(1)}
                    className="flex-1 py-2.5 border border-slate-200 dark:border-slate-800 text-xs font-bold rounded-xl text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                  >
                    {language === "en" ? "Back" : "Quay lại"}
                  </button>
                  <button
                    type="button"
                    onClick={handleConfirmLeaveClubStep2}
                    className="flex-1 py-2.5 bg-red-600 hover:bg-red-700 text-white text-xs font-bold rounded-xl shadow-sm transition-all active:scale-95 cursor-pointer"
                  >
                    {language === "en" ? "Confirm Leave" : "Xác nhận Rời"}
                  </button>
                </div>
              </>
            )}
          </div>
        </div>,
        document.body
      )}

      {/* 2-Step Disband Club Confirmation Modal */}
      {showDisbandClubModalStep > 0 && selectedClub && typeof document !== "undefined" && createPortal(
        <div className="fixed inset-0 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center z-[10010] p-4 animate-fadeIn text-slate-800 dark:text-slate-100">
          <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-6 max-w-sm w-full shadow-2xl flex flex-col items-center text-center gap-4">
            {showDisbandClubModalStep === 1 ? (
              <>
                <div className="p-3 bg-amber-50 dark:bg-amber-950/20 text-amber-500 rounded-full">
                  <AlertTriangle className="w-8 h-8 animate-bounce" />
                </div>
                <h3 className="text-base sm:text-lg font-black text-slate-900 dark:text-slate-100 uppercase tracking-tight">
                  {language === "en" ? "Disband Club Request" : "Yêu cầu giải tán Câu Lạc Bộ"}
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed font-sans">
                  {language === "en" 
                    ? `You are requesting to disband "${selectedClub.name}". Disbanding the club will delete it from the system entirely. Are you sure you want to proceed?`
                    : `Bạn đang gửi yêu cầu giải tán câu lạc bộ "${selectedClub.name}". Giải tán câu lạc bộ sẽ xóa hoàn toàn CLB khỏi hệ thống. Bạn có chắc chắn muốn tiếp tục?`}
                </p>
                <div className="flex gap-2 w-full mt-2">
                  <button
                    type="button"
                    onClick={() => setShowDisbandClubModalStep(0)}
                    className="flex-1 py-2.5 border border-slate-200 dark:border-slate-800 text-xs font-bold rounded-xl text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                  >
                    {language === "en" ? "Cancel" : "Hủy bỏ"}
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowDisbandClubModalStep(2)}
                    className="flex-1 py-2.5 bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold rounded-xl shadow-sm transition-all active:scale-95 cursor-pointer"
                  >
                    {language === "en" ? "Continue" : "Tiếp tục"}
                  </button>
                </div>
              </>
            ) : (
              <>
                <div className="p-3 bg-red-50 dark:bg-red-950/20 text-red-500 rounded-full">
                  <Trash2 className="w-8 h-8 animate-pulse" />
                </div>
                <h3 className="text-base sm:text-lg font-black text-red-600 dark:text-red-400 uppercase tracking-tight">
                  {language === "en" ? "Final Confirmation" : "Xác nhận lần cuối"}
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed font-sans font-bold">
                  {language === "en"
                    ? "This action is absolutely IRREVERSIBLE! The club will be deleted from the system and all association with it will be cleared. This cannot be undone!"
                    : "Hành động này HOÀN TOÀN KHÔNG THỂ HOÀN TÁC! Câu lạc bộ sẽ bị xóa vĩnh viễn khỏi hệ thống và tất cả liên kết sẽ bị xóa sạch."}
                </p>
                <div className="flex gap-2 w-full mt-2">
                  <button
                    type="button"
                    onClick={() => setShowDisbandClubModalStep(1)}
                    className="flex-1 py-2.5 border border-slate-200 dark:border-slate-800 text-xs font-bold rounded-xl text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                  >
                    {language === "en" ? "Back" : "Quay lại"}
                  </button>
                  <button
                    type="button"
                    onClick={handleConfirmDisbandClubStep2}
                    className="flex-1 py-2.5 bg-red-600 hover:bg-red-700 text-white text-xs font-bold rounded-xl shadow-sm transition-all active:scale-95 cursor-pointer"
                  >
                    {language === "en" ? "Disband Club" : "Giải Tán CLB"}
                  </button>
                </div>
              </>
            )}
          </div>
        </div>,
        document.body
      )}

      {/* 2-Step Kick Member Confirmation Modal */}
      {showKickMemberModalStep > 0 && selectedClub && typeof document !== "undefined" && createPortal(
        <div className="fixed inset-0 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center z-[10010] p-4 animate-fadeIn text-slate-800 dark:text-slate-100">
          <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-6 max-w-sm w-full shadow-2xl flex flex-col items-center text-center gap-4">
            {showKickMemberModalStep === 1 ? (
              <>
                <div className="p-3 bg-amber-50 dark:bg-amber-950/20 text-amber-500 rounded-full">
                  <AlertTriangle className="w-8 h-8 animate-bounce" />
                </div>
                <h3 className="text-base sm:text-lg font-black text-slate-900 dark:text-slate-100 uppercase tracking-tight">
                  {language === "en" ? "Remove Member Warning" : "Cảnh báo loại bỏ thành viên"}
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed font-sans">
                  {language === "en"
                    ? `You are requesting to remove "${kickTargetName}" from "${selectedClub.name}". Are you sure you want to proceed?`
                    : `Bạn đang yêu cầu loại bỏ vận động viên "${kickTargetName}" khỏi câu lạc bộ "${selectedClub.name}". Bạn có chắc chắn muốn tiếp tục?`}
                </p>
                <div className="flex gap-2 w-full mt-2">
                  <button
                    type="button"
                    onClick={() => {
                      setShowKickMemberModalStep(0);
                      setKickTargetUserId("");
                      setKickTargetName("");
                    }}
                    className="flex-1 py-2.5 border border-slate-200 dark:border-slate-800 text-xs font-bold rounded-xl text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                  >
                    {language === "en" ? "Cancel" : "Hủy bỏ"}
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowKickMemberModalStep(2)}
                    className="flex-1 py-2.5 bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold rounded-xl shadow-sm transition-all active:scale-95 cursor-pointer"
                  >
                    {language === "en" ? "Continue" : "Tiếp tục"}
                  </button>
                </div>
              </>
            ) : (
              <>
                <div className="p-3 bg-red-50 dark:bg-red-950/20 text-red-500 rounded-full">
                  <Trash2 className="w-8 h-8 animate-pulse" />
                </div>
                <h3 className="text-base sm:text-lg font-black text-red-600 dark:text-red-400 uppercase tracking-tight">
                  {language === "en" ? "Final Confirmation" : "Xác nhận lần cuối"}
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed font-sans font-bold">
                  {language === "en"
                    ? `This action cannot be undone! "${kickTargetName}" will be completely removed from the club's roster.`
                    : `Hành động này không thể hoàn tác! Vận động viên "${kickTargetName}" sẽ bị xóa hoàn toàn khỏi danh sách biên chế của câu lạc bộ.`}
                </p>
                <div className="flex gap-2 w-full mt-2">
                  <button
                    type="button"
                    onClick={() => setShowKickMemberModalStep(1)}
                    className="flex-1 py-2.5 border border-slate-200 dark:border-slate-800 text-xs font-bold rounded-xl text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                  >
                    {language === "en" ? "Back" : "Quay lại"}
                  </button>
                  <button
                    type="button"
                    onClick={handleConfirmKickMemberStep2}
                    className="flex-1 py-2.5 bg-red-600 hover:bg-red-700 text-white text-xs font-bold rounded-xl shadow-sm transition-all active:scale-95 cursor-pointer"
                  >
                    {language === "en" ? "Remove Member" : "Xác Nhận Xóa"}
                  </button>
                </div>
              </>
            )}
          </div>
        </div>,
        document.body
      )}

    </div>
  );
};
