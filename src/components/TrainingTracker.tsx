import React, { useState, useEffect, useMemo } from "react";
import { createPortal } from "react-dom";
import { 
  Target, 
  TrendingUp, 
  Calendar, 
  Trash2, 
  Plus, 
  RotateCcw, 
  CheckCircle2, 
  XCircle, 
  Search, 
  Award, 
  Activity, 
  FileText, 
  ChevronRight, 
  ChevronLeft,
  Undo, 
  BarChart2, 
  MapPin, 
  Clock, 
  BookOpen, 
  AlertCircle,
  Sparkles,
  ThumbsUp,
  Flame,
  X
} from "lucide-react";
import { db, collection, addDoc, deleteDoc, doc, query, where, orderBy, onSnapshot } from "../firebase";
import { TrainingSession } from "../types";
import { useLanguage } from "../context/LanguageContext";
import { SmartGuideTrigger } from "./GuidesView";
import { TtSessionForm, TtStatsColumn, TtAllHistoryModal } from "./TrainingTrackerParts";

interface TrainingTrackerProps {
  currentUser: any;
}

export default function TrainingTracker({ currentUser }: TrainingTrackerProps) {
  const { language } = useLanguage();
  const isEng = language === "en";

  // Helper to format date and time (Hours:Minutes) from ISO string or fallback date
  const formatDateTime = (createdAt: string, fallbackDate: string) => {
    try {
      const dateObj = new Date(createdAt || fallbackDate);
      if (isNaN(dateObj.getTime())) return fallbackDate;
      const d = String(dateObj.getDate()).padStart(2, '0');
      const m = String(dateObj.getMonth() + 1).padStart(2, '0');
      const y = dateObj.getFullYear();
      const h = String(dateObj.getHours()).padStart(2, '0');
      const min = String(dateObj.getMinutes()).padStart(2, '0');
      return `${d}/${m}/${y} ${h}:${min}`;
    } catch (e) {
      return fallbackDate;
    }
  };

  // State lists
  const [sessions, setSessions] = useState<TrainingSession[]>([]);
  const [loading, setLoading] = useState(true);

  // Form states for adding session
  const [targetType, setTargetType] = useState<"bia_muc_tieu" | "bia_giay">("bia_muc_tieu");
  const [distance, setDistance] = useState<number>(10);
  const [targetShots, setTargetShots] = useState<number>(10);
  const [customDistanceInput, setCustomDistanceInput] = useState("");
  const [showCustomDistance, setShowCustomDistance] = useState(false);
  const [customShotsInput, setCustomShotsInput] = useState("");
  const [showCustomShots, setShowCustomShots] = useState(false);
  const [analyticsTab, setAnalyticsTab] = useState<"trend" | "distance">("trend");
  
  // Computed target shots based on custom or quick selection
  const resolvedTargetShots = useMemo(() => {
    if (showCustomShots) {
      const parsed = parseInt(customShotsInput, 10);
      return isNaN(parsed) || parsed <= 0 ? 10 : parsed;
    }
    return targetShots;
  }, [showCustomShots, customShotsInput, targetShots]);

  // Interactive Hit/Miss states (for bia_muc_tieu)
  const [shots, setShots] = useState<boolean[]>([]);
  
  // Paper target states (for bia_giay)
  const [score, setScore] = useState<string>("");
  
  // General details
  const [notes, setNotes] = useState("");
  const [selectedDate, setSelectedDate] = useState<string>(
    new Date().toISOString().split("T")[0]
  );
  
  // Filter and display states
  const [distanceFilter, setDistanceFilter] = useState<string>("all");
  const [targetTypeFilter, setTargetTypeFilter] = useState<string>("all");
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [successMsg, setSuccessMsg] = useState("");
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);

  // Active hover tooltip state for trend graph
  const [hoveredPointIdx, setHoveredPointIdx] = useState<number | null>(null);

  // Pagination State
  const [currentPage, setCurrentPage] = useState(1);
  const [isAllHistoryModalOpen, setIsAllHistoryModalOpen] = useState(false);
  const [modalCurrentPage, setModalCurrentPage] = useState(1);

  // Reset pagination when filters or data length change
  useEffect(() => {
    setCurrentPage(1);
    setModalCurrentPage(1);
  }, [distanceFilter, targetTypeFilter]);

  // Pre-selected option arrays
  const quickDistances = [7, 10, 12, 15, 20, 25, 30];
  const quickShots = [5, 10, 15, 20, 30];

  // Subscribe to user's training sessions
  useEffect(() => {
    if (!currentUser?.uid) {
      setLoading(false);
      return;
    }

    setLoading(true);
    const q = query(
      collection(db, "users", currentUser.uid, "training_sessions"),
      orderBy("createdAt", "desc")
    );

    const unsub = onSnapshot(q, (snapshot) => {
      const list: TrainingSession[] = [];
      snapshot.forEach((docSnap) => {
        list.push({ id: docSnap.id, ...docSnap.data() } as TrainingSession);
      });
      setSessions(list);
      setLoading(false);
    }, (error) => {
      console.error("Error subscribing to training sessions:", error);
      setLoading(false);
    });

    return () => unsub();
  }, [currentUser?.uid]);

  // Handle adding Hit/Miss (true for hit, false for miss)
  const handleAddShot = (isHit: boolean) => {
    if (shots.length >= resolvedTargetShots) {
      alert(isEng ? "You have reached the shot limit for this set!" : "Bạn đã bắn đủ số viên giới hạn cho lượt này!");
      return;
    }
    setShots([...shots, isHit]);
  };

  // Undo last shot
  const handleUndoShot = () => {
    if (shots.length > 0) {
      setShots(shots.slice(0, -1));
    }
  };

  // Reset current builder input
  const handleResetBuilder = () => {
    setShots([]);
    setScore("");
    setNotes("");
    setErrorMsg("");
    setSuccessMsg("");
  };

  // Computed values for current interactive builder
  const currentHits = shots.filter(s => s).length;
  const currentMisses = shots.filter(s => !s).length;
  const currentAccuracy = useMemo(() => {
    if (targetType === "bia_muc_tieu") {
      if (shots.length === 0) return 0;
      return Math.round((currentHits / shots.length) * 100);
    } else {
      const numScore = parseFloat(score) || 0;
      const maxScore = resolvedTargetShots * 10;
      if (maxScore === 0) return 0;
      return Math.round((numScore / maxScore) * 100);
    }
  }, [targetType, shots, score, resolvedTargetShots, currentHits]);

  // Save session to Firestore
  const handleSaveSession = async () => {
    if (!currentUser?.uid) {
      setErrorMsg(isEng ? "Please sign in to log training progress." : "Vui lòng đăng nhập để ghi nhận tiến trình tập luyện.");
      return;
    }

    setErrorMsg("");
    setSuccessMsg("");

    let resolvedDistance = distance;
    if (showCustomDistance) {
      const parsed = parseInt(customDistanceInput, 10);
      if (isNaN(parsed) || parsed <= 0) {
        setErrorMsg(isEng ? "Please enter a valid positive distance." : "Vui lòng nhập một cự ly hợp lệ.");
        return;
      }
      resolvedDistance = parsed;
    }

    let finalAccuracy = 0;
    let finalHits = 0;
    let finalMisses = 0;
    let finalScore = 0;
    let finalMaxScore = 0;

    if (targetType === "bia_muc_tieu") {
      if (shots.length === 0) {
        setErrorMsg(isEng ? "Please record at least one shot!" : "Vui lòng bắn và tích ít nhất một viên!");
        return;
      }
      finalHits = currentHits;
      finalMisses = currentMisses;
      finalAccuracy = Math.round((finalHits / shots.length) * 100);
    } else {
      const numScore = parseInt(score, 10);
      if (isNaN(numScore) || numScore < 0) {
        setErrorMsg(isEng ? "Please enter a valid numeric score." : "Vui lòng nhập một điểm số hợp lệ.");
        return;
      }
      finalMaxScore = resolvedTargetShots * 10;
      if (numScore > finalMaxScore) {
        setErrorMsg(
          isEng 
            ? `Score cannot exceed the maximum possible of ${finalMaxScore} (${resolvedTargetShots} shots x 10).` 
            : `Điểm số không được vượt quá tối đa ${finalMaxScore} điểm (${resolvedTargetShots} viên x 10).`
        );
        return;
      }
      finalScore = numScore;
      finalAccuracy = Math.round((finalScore / finalMaxScore) * 100);
    }

    setSaving(true);
    try {
      const sessionData = {
        userId: currentUser.uid,
        date: selectedDate,
        targetType,
        distance: resolvedDistance,
        targetShots: resolvedTargetShots,
        notes: notes.trim(),
        accuracy: finalAccuracy,
        createdAt: new Date().toISOString(), // Standard date sortable
      } as any;

      if (targetType === "bia_muc_tieu") {
        sessionData.shots = shots;
        sessionData.hitsCount = finalHits;
        sessionData.missesCount = finalMisses;
      } else {
        sessionData.score = finalScore;
        sessionData.maxScore = finalMaxScore;
      }

      await addDoc(collection(db, "users", currentUser.uid, "training_sessions"), sessionData);
      setSuccessMsg(isEng ? "Session saved successfully!" : "Ghi nhận lịch sử tập luyện thành công!");
      handleResetBuilder();
    } catch (err: any) {
      console.error("Error saving training session:", err);
      setErrorMsg(isEng ? `Failed to save: ${err.message}` : `Lỗi khi lưu dữ liệu: ${err.message}`);
    } finally {
      setSaving(false);
    }
  };

  // Delete session
  const handleDeleteSession = async (id: string) => {
    if (!currentUser?.uid) return;
    try {
      await deleteDoc(doc(db, "users", currentUser.uid, "training_sessions", id));
      setDeleteConfirmId(null);
    } catch (err: any) {
      alert(isEng ? `Error deleting: ${err.message}` : `Lỗi khi xóa: ${err.message}`);
    }
  };

  // Filter logs
  const filteredSessions = useMemo(() => {
    return sessions.filter(s => {
      const matchesDistance = distanceFilter === "all" || s.distance.toString() === distanceFilter;
      const matchesType = targetTypeFilter === "all" || s.targetType === targetTypeFilter;
      return matchesDistance && matchesType;
    });
  }, [sessions, distanceFilter, targetTypeFilter]);

  // Paginate filtered sessions
  const ITEMS_PER_PAGE = 100;
  const totalPages = Math.ceil(filteredSessions.length / ITEMS_PER_PAGE);
  const paginatedSessions = useMemo(() => {
    const startIndex = (currentPage - 1) * ITEMS_PER_PAGE;
    return filteredSessions.slice(startIndex, startIndex + ITEMS_PER_PAGE);
  }, [filteredSessions, currentPage]);

  const modalTotalPages = Math.ceil(filteredSessions.length / ITEMS_PER_PAGE);
  const modalPaginatedSessions = useMemo(() => {
    const startIndex = (modalCurrentPage - 1) * ITEMS_PER_PAGE;
    return filteredSessions.slice(startIndex, startIndex + ITEMS_PER_PAGE);
  }, [filteredSessions, modalCurrentPage]);

  // Aggregate stats
  const stats = useMemo(() => {
    if (sessions.length === 0) {
      return { totalSessions: 0, totalShots: 0, avgAccuracy: 0, bestDistance: "N/A" };
    }

    let totalShots = 0;
    let totalHitsOrScoreRatio = 0;
    let sumAccuracy = 0;
    const distanceAccuracies: Record<number, { sum: number; count: number }> = {};

    sessions.forEach(s => {
      totalShots += s.targetShots;
      sumAccuracy += s.accuracy;

      // Group for best distance
      if (!distanceAccuracies[s.distance]) {
        distanceAccuracies[s.distance] = { sum: 0, count: 0 };
      }
      distanceAccuracies[s.distance].sum += s.accuracy;
      distanceAccuracies[s.distance].count += 1;
    });

    const averageAccuracy = Math.round(sumAccuracy / sessions.length);

    // Find best distance
    let bestDist = "N/A";
    let maxAvg = -1;
    Object.keys(distanceAccuracies).forEach(distStr => {
      const distNum = parseInt(distStr, 10);
      const group = distanceAccuracies[distNum];
      const avg = group.sum / group.count;
      if (avg > maxAvg) {
        maxAvg = avg;
        bestDist = `${distNum}m (${Math.round(avg)}%)`;
      }
    });

    return {
      totalSessions: sessions.length,
      totalShots,
      avgAccuracy: averageAccuracy,
      bestDistance: bestDist
    };
  }, [sessions]);

  // AI Coach Insights memo block
  const coachInsights = useMemo(() => {
    if (sessions.length === 0) return null;

    // 1. Calculate accuracy consistency streak (consecutive sessions >= 70% from latest descending)
    let consistencyStreak = 0;
    for (let i = 0; i < sessions.length; i++) {
      if (sessions[i].accuracy >= 70) {
        consistencyStreak++;
      } else {
        break;
      }
    }

    // 2. Trend direction (Comparing last 3 sessions against overall average)
    let trend = "stable"; // "improving" | "stable" | "declining"
    if (sessions.length >= 3) {
      const last3Sum = sessions[0].accuracy + sessions[1].accuracy + sessions[2].accuracy;
      const last3Avg = last3Sum / 3;
      const overallAvg = stats.avgAccuracy;
      if (last3Avg > overallAvg + 4) {
        trend = "improving";
      } else if (last3Avg < overallAvg - 4) {
        trend = "declining";
      }
    }

    // 3. Motivational dynamic message from Coach
    let messageVi = "";
    let messageEn = "";

    if (stats.avgAccuracy >= 80) {
      messageVi = `Tuyệt đỉnh thiện xạ! Bạn đang sở hữu độ chính xác ấn tượng (${stats.avgAccuracy}%). Kỹ thuật kéo thun và ngắm bắn của bạn vô cùng chuẩn xác. Hãy thử sức ở các cự ly xa hơn (15m-20m) hoặc tham gia ngay Thách Đấu PK để khẳng định đẳng cấp nhé!`;
      messageEn = `Superb marksman! You maintain an outstanding average accuracy of ${stats.avgAccuracy}%. Your slinging form and release are highly locked in. Push your limits at 15m-20m ranges or start a PK challenge to showcase your skills!`;
    } else if (stats.avgAccuracy >= 65) {
      if (trend === "improving") {
        messageVi = `Phong độ đang lên như diều gặp gió! Các loạt bắn gần đây có sự tiến bộ vượt bậc so với trung bình của bạn. Hãy giữ nguyên tư thế vững chãi này và tập trung nín thở nhẹ khi nhả da nhé!`;
        messageEn = `Your form is rising fast! Your recent sets show impressive improvement over your average. Keep this solid stance and apply a gentle exhale pause as you release the pocket!`;
      } else {
        messageVi = `Phong độ luyện tập rất tốt và ổn định. Bạn đã có cảm giác thun và góc ngắm vững vàng. Hãy chú ý giữ điểm đặt má (anchor point) thật đồng nhất giữa các lượt bắn để gom đường đạn hẹp hơn nữa.`;
        messageEn = `Very solid and consistent performance. Your band feel and aiming alignment are firm. Ensure your anchor point is perfectly uniform between shots to group your hits even tighter.`;
      }
    } else {
      if (sessions.length < 3) {
        messageVi = `Khởi đầu rất tốt! Hãy tiếp tục duy trì thói quen tập luyện đều đặn hằng ngày và ghi thêm ít nhất 2-3 loạt bắn nữa. AI Coach sẽ có đủ dữ liệu để phân tích chi tiết phong độ cho bạn nhé!`;
        messageEn = `Excellent start! Continue your daily practice and log at least 2-3 more sets. AI Coach will unlock deeper performance feedback once enough data is compiled!`;
      } else if (trend === "declining") {
        messageVi = `Có vẻ bạn đang gặp chút dao động phong độ trong vài lượt bắn gần đây. Đừng nản lòng, đây là một phần tự nhiên trong quá trình luyện tập! Hãy thử giảm cự ly xuống chút ít, tập trung vào tư thế đứng thả lỏng và lực kéo thun thật đều.`;
        messageEn = `It seems your recent sets have fluctuated slightly. Don't be discouraged, it's a natural part of training! Try shortening the distance temporarily, focus on a relaxed stance, and pull the bands uniformly.`;
      } else {
        messageVi = `Hãy kiên trì luyện tập mỗi ngày! Để nâng cao tỉ lệ trúng, bạn nên kiểm tra lại độ vuông góc của thun, giữ tay cầm ná thật tĩnh sau khi buông da bắn (follow-through) ít nhất 1 giây. Sự kiên nhẫn sẽ đưa bạn đến đích!`;
        messageEn = `Stay persistent with your daily training! To boost accuracy, verify your band alignment and practice a clean 'follow-through' by holding your aiming arm steady for at least 1 second after release.`;
      }
    }

    // 4. Badges unlocked dynamically
    const badges = [];
    
    const hasPaperKing = sessions.some(s => s.targetType === "bia_giay" && s.accuracy >= 85);
    const hasMetalKing = sessions.some(s => s.targetType === "bia_muc_tieu" && s.accuracy >= 85);
    const hasLongRange = sessions.some(s => s.distance >= 15 && s.accuracy >= 75);
    const hasPersistence = sessions.length >= 8;

    if (hasPaperKing) {
      badges.push({
        id: "paper_king",
        titleVi: "Bách Phát Bách Trúng (Bia Giấy)",
        titleEn: "Paper Target Specialist",
        descVi: "Ghi điểm số xuất sắc >= 85% trên bia giấy chuyên nghiệp.",
        descEn: "Scored a high accurate set >= 85% on standard paper targets.",
        icon: "🎯",
        color: "from-blue-500 to-indigo-500"
      });
    }

    if (hasMetalKing) {
      badges.push({
        id: "metal_king",
        titleVi: "Thiện Xạ Bia Sắt",
        titleEn: "Metal Target Sniper",
        descVi: "Độ chính xác vượt bậc >= 85% trên bia mục tiêu.",
        descEn: "Hit an outstanding accuracy rate >= 85% on metal targets.",
        icon: "⚡",
        color: "from-amber-500 to-rose-500"
      });
    }

    if (hasLongRange) {
      badges.push({
        id: "long_range",
        titleVi: "Cao Thủ Cự Ly Xa",
        titleEn: "Long-Range Marksman",
        descVi: "Hoàn thành loạt bắn ở cự ly >= 15m với tỉ lệ trúng >= 75%.",
        descEn: "Completed a set at 15m or deeper with >= 75% accuracy.",
        icon: "🏹",
        color: "from-emerald-500 to-teal-500"
      });
    }

    if (hasPersistence) {
      badges.push({
        id: "persistence",
        titleVi: "Kỷ Luật Thép",
        titleEn: "Steel Discipline",
        descVi: "Kiên trì rèn luyện và ghi nhận từ 8 lượt tập luyện trở lên.",
        descEn: "Consistently practiced and logged 8 or more training sessions.",
        icon: "🔥",
        color: "from-purple-500 to-pink-500"
      });
    }

    return {
      consistencyStreak,
      trend,
      messageVi,
      messageEn,
      badges
    };
  }, [sessions, stats]);

  // Custom Chart Data: chronological sort
  const chartData = useMemo(() => {
    return [...sessions]
      .sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime())
      .slice(-15); // limit to last 15 sessions for readable trend
  }, [sessions]);

  // Custom Bar Chart Data: sorted by distance
  const distanceBarData = useMemo(() => {
    const map: Record<number, { sum: number; count: number }> = {};
    sessions.forEach(s => {
      if (!map[s.distance]) {
        map[s.distance] = { sum: 0, count: 0 };
      }
      map[s.distance].sum += s.accuracy;
      map[s.distance].count += 1;
    });

    return Object.keys(map)
      .map(distStr => {
        const dist = parseInt(distStr, 10);
        return {
          distance: dist,
          accuracy: Math.round(map[dist].sum / map[dist].count)
        };
      })
      .sort((a, b) => a.distance - b.distance);
  }, [sessions]);

  return (
    <div className="flex flex-col gap-6 text-slate-800 dark:text-slate-100">
      
      {/* HEADER SECTION */}
      <div className="flex flex-col gap-1.5 bg-gradient-to-r from-emerald-500/10 via-teal-500/5 to-transparent p-5 rounded-3xl border border-emerald-100/40 dark:border-emerald-950/25">
        <div className="flex items-center gap-2">
          <div className="p-2 rounded-2xl bg-emerald-500 text-white shadow-sm">
            <Target className="w-6 h-6 animate-pulse" />
          </div>
          <div>
            <h2 className="text-lg font-black uppercase tracking-wide flex items-center gap-2 flex-wrap">
              <span>{isEng ? "🎯 PRACTICE TRAINING PROGRESS" : "🎯 TIẾN TRÌNH TẬP LUYỆN CÁ NHÂN"}</span>
              <SmartGuideTrigger guideId="training_tracker" className="normal-case text-[9px] px-1.5 py-0.5 ml-1" />
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {isEng 
                ? "Self-discipline builds precision. Create logs, tap hits/misses or paper target points, and master consistency." 
                : "Kỷ luật tạo nên sự chính xác. Thiết lập buổi bắn, tích điểm trúng trượt hoặc điểm số bia giấy hàng ngày."}
            </p>
          </div>
        </div>
      </div>

      {/* QUICK OVERVIEW STATS */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800/80 p-4 rounded-2xl flex items-center gap-3 shadow-xs">
          <div className="p-3 bg-indigo-50 dark:bg-indigo-950/40 text-indigo-600 rounded-xl">
            <Activity className="w-5 h-5" />
          </div>
          <div>
            <span className="text-[10px] text-slate-400 font-bold uppercase block tracking-wider">{isEng ? "Total Sets" : "Tổng Số Lượt"}</span>
            <span className="text-lg font-black">{stats.totalSessions}</span>
          </div>
        </div>
        
        <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800/80 p-4 rounded-2xl flex items-center gap-3 shadow-xs">
          <div className="p-3 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 rounded-xl">
            <Target className="w-5 h-5" />
          </div>
          <div>
            <span className="text-[10px] text-slate-400 font-bold uppercase block tracking-wider">{isEng ? "Total Shots" : "Tổng Số Viên"}</span>
            <span className="text-lg font-black">{stats.totalShots}</span>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800/80 p-4 rounded-2xl flex items-center gap-3 shadow-xs">
          <div className="p-3 bg-amber-50 dark:bg-amber-950/40 text-amber-600 rounded-xl">
            <TrendingUp className="w-5 h-5" />
          </div>
          <div>
            <span className="text-[10px] text-slate-400 font-bold uppercase block tracking-wider">{isEng ? "Avg Accuracy" : "Độ Chính Xác TB"}</span>
            <span className="text-lg font-black text-emerald-600">{stats.avgAccuracy}%</span>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800/80 p-4 rounded-2xl flex items-center gap-3 shadow-xs">
          <div className="p-3 bg-pink-50 dark:bg-pink-950/40 text-pink-600 rounded-xl">
            <Award className="w-5 h-5" />
          </div>
          <div>
            <span className="text-[10px] text-slate-400 font-bold uppercase block tracking-wider">{isEng ? "Best Range" : "Cự Ly Tốt Nhất"}</span>
            <span className="text-sm font-black truncate max-w-[120px] block">{stats.bestDistance}</span>
          </div>
        </div>
      </div>

      {/* TWO COLUMN CONTENT: LEFT FORM CREATOR, RIGHT CHARTS */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* LEFT COLUMN: INTERACTIVE LOGGER (LG:5) */}
        <TtSessionForm currentAccuracy={currentAccuracy} currentHits={currentHits} currentMisses={currentMisses} customDistanceInput={customDistanceInput} customShotsInput={customShotsInput} distance={distance} errorMsg={errorMsg} handleAddShot={handleAddShot} handleResetBuilder={handleResetBuilder} handleSaveSession={handleSaveSession} handleUndoShot={handleUndoShot} isEng={isEng} notes={notes} quickDistances={quickDistances} quickShots={quickShots} resolvedTargetShots={resolvedTargetShots} saving={saving} score={score} selectedDate={selectedDate} setCustomDistanceInput={setCustomDistanceInput} setCustomShotsInput={setCustomShotsInput} setDistance={setDistance} setNotes={setNotes} setScore={setScore} setSelectedDate={setSelectedDate} setShots={setShots} setShowCustomDistance={setShowCustomDistance} setShowCustomShots={setShowCustomShots} setTargetShots={setTargetShots} setTargetType={setTargetType} shots={shots} showCustomDistance={showCustomDistance} showCustomShots={showCustomShots} successMsg={successMsg} targetShots={targetShots} targetType={targetType} />

        {/* RIGHT COLUMN: GRAPHS & LOGS (LG:7) */}
        <TtStatsColumn ITEMS_PER_PAGE={ITEMS_PER_PAGE} analyticsTab={analyticsTab} chartData={chartData} coachInsights={coachInsights} currentPage={currentPage} deleteConfirmId={deleteConfirmId} distanceBarData={distanceBarData} distanceFilter={distanceFilter} filteredSessions={filteredSessions} formatDateTime={formatDateTime} handleDeleteSession={handleDeleteSession} hoveredPointIdx={hoveredPointIdx} isEng={isEng} loading={loading} paginatedSessions={paginatedSessions} sessions={sessions} setAnalyticsTab={setAnalyticsTab} setCurrentPage={setCurrentPage} setDeleteConfirmId={setDeleteConfirmId} setDistanceFilter={setDistanceFilter} setHoveredPointIdx={setHoveredPointIdx} setIsAllHistoryModalOpen={setIsAllHistoryModalOpen} setModalCurrentPage={setModalCurrentPage} setTargetTypeFilter={setTargetTypeFilter} stats={stats} targetTypeFilter={targetTypeFilter} totalPages={totalPages} />

      </div>

      {/* PORTAL MODAL - COMPLETE PRACTICE HISTORY */}
      <TtAllHistoryModal ITEMS_PER_PAGE={ITEMS_PER_PAGE} deleteConfirmId={deleteConfirmId} distanceFilter={distanceFilter} filteredSessions={filteredSessions} formatDateTime={formatDateTime} handleDeleteSession={handleDeleteSession} isAllHistoryModalOpen={isAllHistoryModalOpen} isEng={isEng} modalCurrentPage={modalCurrentPage} modalPaginatedSessions={modalPaginatedSessions} modalTotalPages={modalTotalPages} setDeleteConfirmId={setDeleteConfirmId} setIsAllHistoryModalOpen={setIsAllHistoryModalOpen} setModalCurrentPage={setModalCurrentPage} targetTypeFilter={targetTypeFilter} />

    </div>
  );
}
