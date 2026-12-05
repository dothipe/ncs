export interface DistanceConfig {
  id: string;
  distance: string; // e.g. "10 Met"
  multiplier: number; // e.g. 10
  shotCount?: number; // Optional round-specific individual shot count
  teamShotCount?: number; // Optional round-specific team shot count
  soloShotCount?: number; // Optional solo shootout custom shot count
  isCumulative?: boolean;
  isElimination?: boolean;
  isMaxRoundScore?: boolean;
  eliminationType?: "percent" | "count" | "fixed";
  eliminationValue?: number;
  isSolo?: boolean; // Solo shootout option if ties occur at elimination boundary
}

export interface Athlete {
  id: string; // e.g. "0001"
  name: string; // e.g. "Nguyễn Văn A"
  team: string; // e.g. "Team 1"
  isPrimaryTeam?: boolean;
  isPrimary?: boolean;
  /**
   * Object mapping distanceId -> array of boolean representing hits (true) or misses (false).
   * Array length equals shot count (shotsCount).
   */
  scores: Record<string, boolean[]>;
  soloHits?: Record<string, number>; // Record of distanceId -> solo shoutout successful hits
  soloRounds?: Record<string, number[]>; // Record of distanceId -> solo shootout successful hits in multiple rounds
  // Additional info for athlete management
  avatarUrl?: string;
  gender?: string; // "Nam" | "Nữ"
  idCard?: string;
  dob?: string;
  hometown?: string;
  province?: string;
  country?: string;
  countryCode?: string;
  status?: string; // "Thi đấu" | "Bỏ thi"
  email?: string; // Cloud Account email
  calledBy?: string; // Email of referee who called / is scoring this athlete
  nameEditCount?: number; // Number of times the name has been edited in system
  gearSlingName?: string; // Tên loại ná (Vô cực, Vip, Hổ, CNC, ...)
  gearForkWidth?: string; // Độ rộng chạc (7, 7.5, 8, ...)
  gearBandSpec?: string;  // Khổ thun sử dụng (10-20-150 dày 0.55mm, ...)
  gearAmmoSize?: string;  // Bi sử dụng (7mm, 8mm, ...)
  gearStance?: string;    // Tư thế bắn (Tới má, Semi, Full, ...)
  category?: string;      // "Nghiệp dư" | "Chuyên nghiệp" | "Lão tướng" | "Trẻ em"
  vscPoints?: number;     // Số điểm đặc quyền VSC của VĐV
}

export interface MatchHistoryItem {
  id: string;
  date: string;
  matchName: string;
  shotCount: number;
  distances: DistanceConfig[];
  athletes: Athlete[];
  masterCount?: number;
  masterAthletes?: Athlete[];
  teamDistances?: DistanceConfig[];
  teamShotCount?: number;
  teamAthletes?: Athlete[];
  directMaxShots?: number;
  teamDirectMaxShots?: number;
  startDate?: string;
  endDate?: string;
  location?: string;
  isAutoBackup?: boolean;
  clubs?: Club[];
  forcedRefMode?: "individual" | "team" | "free" | "locked";
  isDrawingOpen?: boolean;
  drawnNumbers?: Record<string, number>;
  teamDrawnNumbers?: Record<string, number>;
  drawMethods?: Record<string, "self" | "btc">;
  teamDrawMethods?: Record<string, "self" | "btc">;
  teamLaneLayoutType?: "sequential" | "parallel";
  roundShootingOrders?: Record<string, string[]>;
  roundShootingOrderCriteria?: Record<string, string>;
  isNational?: boolean;
  activeMonitorRoundIdx?: number;
  activeMonitorSquad?: number;
  activeMonitorEnv?: "individual" | "team";
}

export interface StoredAthleteList {
  id: string;
  name: string;
  createdAt: string;
  athletes: Athlete[];
}

export interface Club {
  id: string; // unique clb ID/code
  name: string; // clb/team name
  avatarUrl?: string; // clb avatar (default empty base64 or URL)
  province?: string; // province of clb (default empty)
  creatorId?: string; // ID of the user who created this club
  creatorEmail?: string; // Email of the user who created this club
}

export interface SystemClub {
  id: string;             // Mã số CLB (vd: club-17234567)
  name: string;           // Tên câu lạc bộ (vd: 36 Slingshot Club)
  logoUrl: string;        // Ảnh đại diện / Logo câu lạc bộ
  bannerUrl?: string;     // Ảnh bìa / Banner câu lạc bộ
  province: string;       // Tỉnh thành hoạt động chính (lấy từ Dropdown 64 tỉnh thành)
  leaderId: string;       // UID tài khoản của Trưởng CLB
  leaderName: string;     // Tên của Trưởng CLB
  leaderEmail: string;    // Email liên hệ của Trưởng CLB
  description?: string;   // Giới thiệu, tôn chỉ hoạt động
  createdAt: any;
  
  // Danh sách thành viên chính thức
  members: {
    userId: string;       // UID tài khoản thành viên
    athleteId: string;    // Mã số VĐV Hệ Thống (vd: VSC-0001)
    name: string;         // Tên thành viên
    email: string;
    role: "leader" | "member"; // Vai trò
    joinedAt: string;
  }[];

  // Danh sách yêu cầu đang chờ duyệt
  pendingRequests: {
    userId: string;
    athleteId: string;
    name: string;
    email: string;
    requestedAt: string;
  }[];
}

export interface DeviceBackupItem {
  id: string; // "latest" or "timeline-<timestamp>"
  timestamp: number;
  matchName: string;
  isTimeline: boolean;
  data: string; // Stringified JSON backup containing full active state
}

export const VSC_DEFAULT_LOGO = "https://lh3.googleusercontent.com/d/1CAz9xUSO8XIvtEy9TYqil228Cz-jYcIM";

export interface PKChallenge {
  id: string;
  type: "solo_1v1" | "team_vs_team";
  teamSize?: number;
  title: string;
  rules: string;
  dateTime: string;
  location: string;
  description?: string;
  status: "open" | "accepted" | "ongoing" | "completed";
  challengerUid: string;
  challengerName: string;
  challengerAvatar?: string;
  challengerMembers?: { athleteId: string; name: string }[];
  opponentUid?: string;
  opponentName?: string;
  opponentAvatar?: string;
  opponentMembers?: { athleteId: string; name: string }[];
  distance?: string;
  shotsPerSet?: number;
  setsCount?: number;
  winMechanism?: "by_sets" | "by_total_points" | "by_target_shots";
  targetType?: "bia_muc_tieu" | "bia_giay_tinh_diem";
  targetDetail?: string; // Tên/quy cách mục tiêu thi đấu, mặc định: "Bia đường kính 4cm"
  targetName?: string;
  targetTouchShots?: number;
  scores?: {
    challengerScores?: number[];
    opponentScores?: number[];
    challengerShots?: (boolean | null)[][] | string;
    opponentShots?: (boolean | null)[][] | string;
    winnerUid?: string;
    challengerConfirm?: boolean;
    opponentConfirm?: boolean;
  };
  refereeEmail?: string;
  createdAt: string;
  completedAt?: string;
  pin?: string;
  opponentAthleteId?: string;
  challengerAthleteId?: string;
  joinRequestUids?: string[]; // uid những người đã xin tham gia (để rules kiểm tra khi chủ kèo duyệt)
  challengerLiveUrl?: string;
  opponentLiveUrl?: string;
  vscWager?: number;      // Số điểm VSC đặt cược cho trận PK này
  joinRequests?: {
    uid: string;
    name: string;
    avatar?: string;
    athleteId?: string;
    requestedAt: string;
  }[];
}

export interface TrainingSession {
  id: string;
  userId: string;
  date: string; // YYYY-MM-DD
  targetType: "bia_muc_tieu" | "bia_giay"; // Bia mục tiêu (Hit/Miss) or Bia giấy (Score)
  distance: number; // in meters
  targetShots: number; // e.g. 5, 10, 15, 20, 30
  shots?: boolean[]; // For bia_muc_tieu (true = hit, false = miss)
  hitsCount?: number; // For bia_muc_tieu
  missesCount?: number; // For bia_muc_tieu
  score?: number; // For bia_giay (scored points)
  maxScore?: number; // For bia_giay (targetShots * 10)
  accuracy: number; // accuracy percentage (0 to 100)
  notes?: string;
  createdAt: any;
}

export interface ChatMessage {
  id: string;
  roomId: string; // e.g. "pk_lobby" | `pk_match_${challengeId}` | `tournament_${tournamentId}`
  senderUid: string;
  senderName: string;
  senderEmail?: string;
  senderAvatar?: string;
  senderRole?: "admin" | "btc" | "referee" | "athlete" | "user";
  senderBadge?: string;
  senderClub?: string;
  content: string;
  createdAt: any;
  isPinned?: boolean;
  pinnedBy?: string;
  reactions?: Record<string, string[]>;
  replyTo?: {
    id: string;
    senderName: string;
    content: string;
    senderUid?: string;
  };
}




