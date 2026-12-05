import { useEffect } from "react";

export interface UrlSyncState {
  activeHistoryId: any;
  activeTab: any;
  rankingSubTab: any;
  athleteForceTab: any;
  settingsSubTab: any;
  controlPanelSubTab: any;
  activePkSubTab: any;
  activePkChallengeId: any;
  language: any;
  matchName: any;
  competitionMode: any;
  homeFilter: any;
}

/**
 * Đồng bộ trạng thái màn hình lên thanh địa chỉ (?tour=&tab=...), tiêu đề trang và mô tả SEO.
 * Tách ra từ App.tsx, giữ nguyên hành vi.
 */
export function useUrlSync({ activeHistoryId, activeTab, rankingSubTab, athleteForceTab, settingsSubTab, controlPanelSubTab, activePkSubTab, activePkChallengeId, language, matchName, competitionMode, homeFilter }: UrlSyncState) {
  useEffect(() => {
    if (typeof window === "undefined") return;

    // 1. Build Query Parameters
    const params = new URLSearchParams();
    if (activeHistoryId) {
      params.set("tour", activeHistoryId);
    }
    params.set("tab", activeTab);

    // Sub-tab query parameter depending on active tab
    if (activeTab === "home") {
      params.set("subtab", homeFilter);
    } else if (activeTab === "leaderboard") {
      params.set("subtab", rankingSubTab);
      params.set("mode", competitionMode);
    } else if (activeTab === "athletes") {
      params.set("subtab", athleteForceTab);
    } else if (activeTab === "settings") {
      params.set("subtab", settingsSubTab);
    } else if (activeTab === "control_panel") {
      params.set("subtab", controlPanelSubTab);
    } else if (activeTab === "pk_lobby") {
      params.set("subtab", activePkSubTab);
      if (activePkChallengeId) {
        params.set("challengeId", activePkChallengeId);
      }
    } else if (activeTab === "scoring" || activeTab === "input_scores") {
      params.set("mode", competitionMode);
    } else if (activeTab === "vsc_system_directory") {
      const currentParams = new URLSearchParams(window.location.search);
      if (currentParams.has("athleteId")) {
        params.set("athleteId", currentParams.get("athleteId")!);
      }
    } else if (activeTab === "vsc_clubs_directory") {
      const currentParams = new URLSearchParams(window.location.search);
      if (currentParams.has("clubId")) {
        params.set("clubId", currentParams.get("clubId")!);
      }
    }

    const newSearch = params.toString();
    const currentSearch = window.location.search.replace(/^\?/, "");

    if (newSearch !== currentSearch) {
      const newUrl = `${window.location.origin}${window.location.pathname}?${newSearch}`;
      window.history.pushState({
        tour: activeHistoryId,
        tab: activeTab,
        subtab: rankingSubTab || athleteForceTab || settingsSubTab || controlPanelSubTab,
        mode: competitionMode
      }, "", newUrl);
    }

    // 2. Generate and Set Dynamic Document Title and Meta Description
    let title = "VSC - Vietnam Slingshot Championship";
    let description = "Hệ thống quản lý giải đấu Ná cao su chuyên nghiệp Việt Nam (VSC). Bảng xếp hạng trực tuyến, ghi điểm trọng tài thời gian thực.";

    const isEng = language === "en";
    const tName = matchName || (isEng ? "New Tournament" : "Giải đấu mới");

    if (activeTab === "home") {
      title = isEng 
        ? "VSC - Vietnam Slingshot Championship | Home" 
        : "VSC - Vietnam Slingshot Championship | Trang Chủ";
      description = isEng
        ? "Home of the Vietnam Slingshot Championship (VSC). Track live slingshot events, manage scores, and follow national standings."
        : "Trang chủ hệ thống giải đấu Ná cao su Việt Nam (VSC). Xem giải đấu trực tuyến đang diễn ra và theo dõi các CLB ná cao su chuyên nghiệp.";
    } else if (activeTab === "dashboard") {
      title = isEng ? `VSC | Tournament: ${tName}` : `VSC | Giải đấu: ${tName}`;
      description = isEng
        ? `View the active match details, brackets, schedules, and real-time live scoreboard of the slingshot tournament: ${tName}.`
        : `Xem chi tiết sơ đồ thi đấu, danh sách và tiến độ cập nhật điểm số trực tiếp của giải đấu ná cao su: ${tName}.`;
    } else if (activeTab === "scoring" || activeTab === "input_scores") {
      const modeText = competitionMode === "team" ? (isEng ? "Team" : "Đồng Đội") : (isEng ? "Individual" : "Cá Nhân");
      title = isEng 
        ? `VSC | ${modeText} Score Console: ${tName}` 
        : `VSC | Ghi Điểm ${modeText}: ${tName}`;
      description = isEng
        ? `Official referee console for recording ${modeText} scores and hits dynamically for ${tName}.`
        : `Bảng điều khiển tác nghiệp dành cho Trọng tài và Ban tổ chức để nhập điểm và ghi nhận điểm số từng loạt bắn ${modeText} giải ${tName}.`;
    } else if (activeTab === "leaderboard") {
      if (competitionMode === "team") {
        if (rankingSubTab === "team") {
          title = isEng ? `VSC | Team Standings TEAM: ${tName}` : `VSC | BXH Đồng Đội TEAM: ${tName}`;
          description = isEng
            ? `Live club and team collective rankings leaderboard for ${tName} in Team category.`
            : `Bảng xếp hạng tổng điểm đồng đội TEAM, câu lạc bộ trực tiếp của giải đấu ná cao su ${tName} thuộc môi trường đồng đội.`;
        } else {
          title = isEng ? `VSC | Individual Standings TEAM: ${tName}` : `VSC | BXH Cá Nhân TEAM: ${tName}`;
          description = isEng
            ? `Live individual competitor scoreboard in Team Category for ${tName}.`
            : `Bảng xếp hạng cá nhân thi đấu trong môi trường đồng đội của giải đấu ná cao su ${tName}.`;
        }
      } else {
        if (rankingSubTab === "team") {
          title = isEng ? `VSC | Team Standings: ${tName}` : `VSC | BXH Đồng Đội: ${tName}`;
          description = isEng
            ? `Live club and team collective rankings leaderboard for ${tName} in Individual Category.`
            : `Bảng xếp hạng tổng điểm đồng đội, câu lạc bộ trực tiếp của giải đấu ná cao su ${tName} thuộc môi trường cá nhân.`;
        } else {
          title = isEng ? `VSC | Individual Standings: ${tName}` : `VSC | BXH Cá Nhân: ${tName}`;
          description = isEng
            ? `Live individual competitor scoreboard for ${tName}.`
            : `Bảng xếp hạng tổng điểm cá nhân trực tiếp của giải đấu ná cao su ${tName} thuộc môi trường cá nhân.`;
        }
      }
    } else if (activeTab === "teams") {
      title = isEng ? `VSC | Registered Teams: ${tName}` : `VSC | Danh Sách Đội: ${tName}`;
      description = isEng
        ? `List of registered clubs and team formations competing in ${tName}.`
        : `Danh sách các câu lạc bộ, đơn vị và lực lượng vận động viên đại diện tham dự giải ${tName}.`;
    } else if (activeTab === "athletes") {
      if (athleteForceTab === "clubs") {
        title = isEng ? "VSC | National Slingshot Clubs Directory" : "VSC | Thư Mục Câu Lạc Bộ Toàn Quốc";
        description = isEng
          ? "Directory of certified Slingshot clubs, teams, and training associations nationwide under VSC."
          : "Cơ sở dữ liệu các câu lạc bộ, hội nhóm Ná cao su chính thức thuộc hệ thống VSC Việt Nam.";
      } else if (athleteForceTab === "vsc_system") {
        title = isEng ? "VSC | National Slingshot Federation Database" : "VSC | Cơ Sở Dữ Liệu VSC Quốc Gia";
        description = isEng
          ? "Official ranking indices, performance standards, and nationwide record keeping for Slingshot activities."
          : "Hệ thống lưu trữ chỉ số chuyên môn, định mức phân cấp và hồ sơ thành tích hoạt động của VSC Việt Nam.";
      } else {
        title = isEng ? "VSC | Master Athletes Profiles Directory" : "VSC | Danh Sách Vận Động Viên Toàn Quốc";
        description = isEng
          ? "Comprehensive profiles directory of all registered professional slingshot athletes under the Vietnam Slingshot Championship."
          : "Hồ sơ cá nhân và lịch sử thi đấu của toàn bộ các vận động viên Ná cao su chuyên nghiệp đã đăng ký thuộc hệ thống VSC.";
      }
    } else if (activeTab === "settings") {
      title = isEng ? `VSC | Tournament Settings: ${tName}` : `VSC | Cài Đặt Giải Đấu: ${tName}`;
      description = isEng
        ? `Configure match criteria, target distances, maximum points, allowed attempts, and referee authorities for ${tName}.`
        : `Thiết lập quy chế thi đấu, cự ly, số loạt bắn, cách tính điểm và phân quyền trọng tài phụ trách của giải ${tName}.`;
    } else if (activeTab === "history") {
      title = isEng ? "VSC | Archive & History Logs" : "VSC | Lưu Trữ & Lịch Sử Giải Đấu";
      description = isEng
        ? "Access local history backups, historical scorecards, and timeline logs of previous slingshot championships."
        : "Nơi truy xuất, sao lưu phục hồi dữ liệu lịch sử các giải đấu, bảng điểm cũ và nhật ký tác nghiệp ngoại tuyến.";
    } else if (activeTab === "control_panel") {
      title = isEng ? "VSC | Organizer Control Panel" : "VSC | Bảng Điều Khiển Ban Tổ Chức";
      description = isEng
        ? "Manage your credentials, host new online championships, authorize sub-admins, and oversee referee activities."
        : "Trang cá nhân của Ban tổ chức. Tạo giải đấu online mới, phân quyền trợ lý, giám sát trọng tài và chỉnh sửa thông tin.";
    } else if (activeTab === "vsc_system_directory") {
      title = isEng ? "VSC | National Athletes Database Directory" : "VSC | Danh Sách VĐV Hệ Thống Quốc Gia";
      description = isEng
        ? "Official verified database of professional slingshot competitors with long-term profiles and match histories."
        : "Cơ sở dữ liệu chính thức lưu giữ chỉ số chuyên môn, định mức phân cấp và hồ sơ thành tích thi đấu của toàn bộ các vận động viên Ná cao su chuyên nghiệp VSC Việt Nam.";
    } else if (activeTab === "vsc_clubs_directory") {
      title = isEng ? "VSC | National Slingshot Clubs Directory" : "VSC | Danh Sách CLB Hệ Thống Quốc Gia";
      description = isEng
        ? "Official verified database of professional slingshot clubs with long-term rosters and combined performance statistics."
        : "Cơ sở dữ liệu chính thức lưu trữ danh sách, chỉ số chuyên môn và cơ cấu thành viên của các Câu lạc bộ Ná cao su trên toàn quốc.";
    } else if (activeTab === "pk_lobby") {
      title = isEng ? "VSC | PK Arena & Matchmaking" : "VSC | Khán Đài PK & Thách Đấu";
      description = isEng
        ? "Host or accept 1v1 and team slingshot battles, log live scorecards, and compete for ELO standings."
        : "Nơi đăng kèo, thách đấu 1v1, thi đấu đồng đội CLB và cập nhật điểm số trực tuyến tính điểm xếp hạng ELO quốc gia.";
    }

    // Set Document Title
    document.title = title;

    // Set Meta Description
    let metaDesc = document.querySelector('meta[name="description"]');
    if (!metaDesc) {
      metaDesc = document.createElement('meta');
      metaDesc.setAttribute('name', 'description');
      document.head.appendChild(metaDesc);
    }
    metaDesc.setAttribute('content', description);

  }, [activeHistoryId, activeTab, rankingSubTab, athleteForceTab, settingsSubTab, controlPanelSubTab, activePkSubTab, activePkChallengeId, language, matchName, competitionMode, homeFilter]);
}
