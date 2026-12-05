import { Athlete, Club } from "../types";
import { Activity, ArrowRight, Award, Building, Calendar, CheckCircle, Clock, Copy, Flame, Image as ImageIcon, Inbox, LogOut, Plus, RefreshCw, Save, Search, Share2, Sliders, SlidersHorizontal, Sword, Target, Trash2, Trophy, User, UserCheck, Users, Video } from "lucide-react";
import { getChallengeTargetLabel, getVscTitleAndBadge } from "../lib/vscPointsHelper";
import { showToast } from "../utils/toast";
import { getTournamentModeLabel } from "../utils/tournamentMode";
import { query } from "../firebase";
import { VIETNAM_PROVINCES } from "../utils/provinces";
import { SmartGuideTrigger } from "./GuidesView";
import { getUserProfileByEmail } from "../lib/firebaseService";
import { getClubStats } from "../utils/clubStats";

/** Tab Hồ sơ cá nhân */
export function CpProfileSection(props: Record<string, any>) {
  const { address, avatarUrl, birthDate, clubName, currentUser, dispName, gearAmmoSize, gearBandSpec, gearForkWidth, gearSlingName, gearStance, handleAvatarFile, handleSaveProfile, idCard, language, loggedInAthlete, myAchievements, myClub, myPkStats, nameCooldownInfo, profileLoading, province, savingProfile, setAddress, setAvatarUrl, setBirthDate, setClubName, setDispName, setGearAmmoSize, setGearBandSpec, setGearForkWidth, setGearSlingName, setGearStance, setIdCard, setProvince, systemClubs } = props;
  return (
    <>
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 animate-fade-in">
        {/* Left Column: Form Profile */}
        <form onSubmit={handleSaveProfile} className="lg:col-span-2 bg-white dark:bg-slate-900 rounded-3xl border border-slate-200/85 dark:border-slate-800 p-6 flex flex-col gap-5 shadow-xs">
          <div className="text-base sm:text-lg font-black tracking-tight text-slate-900 dark:text-white flex items-center justify-between border-b border-slate-100 dark:border-slate-850 pb-3 flex-wrap gap-2">
            <div className="flex items-center gap-2">
              <User className="w-5 h-5 text-indigo-650 dark:text-indigo-400" /> THÔNG TIN HỒ SƠ VẬN ĐỘNG VIÊN LIÊN KẾT
            </div>
            <SmartGuideTrigger guideId="profile_setup" className="normal-case text-[9px] px-1.5 py-0.5 ml-1" />
          </div>

          {profileLoading ? (
            <div className="py-20 text-center flex flex-col justify-center items-center gap-2">
              <div className="w-7 h-7 rounded-full border-2 border-slate-250 border-t-indigo-550 animate-spin"></div>
              <span className="text-xs text-slate-400">Đang đồng bộ hồ sơ đám mây...</span>
            </div>
          ) : (
            <>
              <div className="flex flex-col sm:flex-row gap-6 items-center border-b border-slate-100 dark:border-slate-805 pb-5">
                {/* Avatar preview and uploader */}
                <div className="flex flex-col items-center gap-2.5">
                  <div className="relative w-24 h-24 rounded-full border border-slate-200 dark:border-slate-850 shadow-inner overflow-hidden bg-slate-50 dark:bg-slate-950 flex items-center justify-center">
                    {avatarUrl ? (
                      <img src={avatarUrl} alt="Avatar VĐV" className="w-full h-full object-cover" />
                    ) : (
                      <User className="w-12 h-12 text-slate-300" />
                    )}
                  </div>
                  <div className="flex items-center gap-1.5">
                    <label className="text-[10px] font-bold uppercase tracking-wider text-indigo-700 bg-indigo-50 hover:bg-indigo-100 dark:bg-slate-950 dark:hover:bg-slate-800 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800 px-3 py-1.5 rounded-lg cursor-pointer flex items-center gap-1 transition-all active:scale-95">
                      <ImageIcon className="w-3.5 h-3.5" /> Thay ảnh
                      <input type="file" accept="image/*" onChange={handleAvatarFile} className="hidden" />
                    </label>
                    {(currentUser?.photoURL || currentUser?.email) && (
                      <button
                        type="button"
                        onClick={async () => {
                          if (currentUser?.photoURL) {
                            setAvatarUrl(currentUser.photoURL);
                            return;
                          }
                          if (currentUser?.email) {
                            try {
                              const pr = await getUserProfileByEmail(currentUser.email);
                              if (pr && (pr.avatarUrl || pr.photoURL)) {
                                setAvatarUrl(pr.avatarUrl || pr.photoURL);
                              } else {
                                alert(language === "en" ? "No Google avatar found on Cloud." : "Không tìm thấy ảnh đại diện Google nào trên Cloud.");
                              }
                            } catch (e) {
                              console.error(e);
                            }
                          }
                        }}
                        title={language === "en" ? "Sync Google avatar" : "Đồng bộ ảnh đại diện từ Google"}
                        className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-indigo-50 dark:bg-slate-950 hover:bg-indigo-100 dark:hover:bg-slate-800 text-indigo-700 dark:text-indigo-300 active:scale-95 transition-all flex items-center justify-center"
                      >
                        <RefreshCw className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>

                <div className="flex-1 w-full grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {/* Display Name (restricted) */}
                  <div className="sm:col-span-2">
                    <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1 flex justify-between">
                      <span className="flex items-center gap-1">Tên hiển thị VĐV (Đại diện): <span className="text-red-500">*</span></span>
                      {!nameCooldownInfo.canChange && (
                        <span className="text-amber-600 font-bold normal-case flex items-center gap-0.5">
                          <Clock className="w-3.5 h-3.5" /> Đổi tiếp sau {nameCooldownInfo.daysRemaining} ngày
                        </span>
                      )}
                    </label>
                    <input
                      type="text"
                      value={dispName}
                      onChange={(e) => setDispName(e.target.value)}
                      disabled={!nameCooldownInfo.canChange}
                      placeholder="Nguyễn Văn A"
                      className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-955 disabled:bg-slate-100/50 dark:disabled:bg-slate-900 disabled:cursor-not-allowed border border-gray-300 dark:border-slate-800 rounded-xl focus:outline-none focus:ring-1 focus:ring-blue-500 font-bold text-slate-900 dark:text-white"
                    />
                    <p className="text-[10px] text-gray-400 mt-1 leading-relaxed">
                      Tên này hiển thị như tên VĐV. Mặc định là phần tiền tố email. <strong>Chỉ tự đổi được 30 ngày một lần</strong> nhằm chống gian lận lịch sử và lưu trữ điểm số.
                    </p>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* CCCD */}
                <div>
                  <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">
                    Số CCCD / Hộ chiếu (Passport):
                  </label>
                  <input
                    type="text"
                    value={idCard}
                    onChange={(e) => setIdCard(e.target.value)}
                    placeholder="Số căn cước hoặc Passport..."
                    className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-955 border border-gray-300 dark:border-slate-800 rounded-xl focus:outline-none focus:ring-1 focus:ring-blue-500 font-mono text-slate-900 dark:text-white"
                  />
                </div>

                {/* Birthdate */}
                <div>
                  <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">
                    Ngày tháng năm sinh:
                  </label>
                  <input
                    type="date"
                    value={birthDate}
                    onChange={(e) => setBirthDate(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-955 border border-gray-300 dark:border-slate-800 rounded-xl focus:outline-none focus:ring-1 focus:ring-blue-500 text-slate-900 dark:text-white"
                  />
                </div>

                {/* Club */}
                <div>
                  <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">
                    Câu lạc bộ (CLB) / Nhóm:
                  </label>
                  {myClub ? (
                    <input
                      type="text"
                      value={myClub.name}
                      disabled={true}
                      className="w-full px-3 py-2 text-sm border rounded-xl focus:outline-none focus:ring-1 focus:ring-blue-500 font-bold bg-slate-100 dark:bg-slate-900 border-gray-200 dark:border-slate-800 text-slate-400 dark:text-slate-500 cursor-not-allowed select-none opacity-80"
                    />
                  ) : (
                    <select
                      value={clubName}
                      onChange={(e) => setClubName(e.target.value)}
                      className="w-full px-3 py-2 text-sm border border-gray-300 dark:border-slate-800 rounded-xl focus:outline-none focus:ring-1 focus:ring-blue-500 font-bold bg-slate-50 dark:bg-slate-955 text-slate-900 dark:text-white"
                    >
                      <option value="">{language === "en" ? "-- Free Agent / Independent Athlete --" : "-- Vận động viên tự do --"}</option>
                      {clubName && !systemClubs.some(c => c.name.toLowerCase().trim() === clubName.toLowerCase().trim()) && (
                        <option value={clubName}>{clubName} ({language === "en" ? "Legacy/Current" : "Hiện tại"})</option>
                      )}
                      {systemClubs.map((club) => (
                        <option key={club.id} value={club.name}>
                          {club.name} ({club.province || (language === "en" ? "Other" : "Khác")})
                        </option>
                      ))}
                    </select>
                  )}
                </div>

                {/* Province / State */}
                <div>
                  <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">
                    Tỉnh / Thành phố:
                  </label>
                  <select
                    value={province && !VIETNAM_PROVINCES.includes(province) ? "Khác" : province}
                    onChange={(e) => {
                      const val = e.target.value;
                      if (val === "Khác") {
                        setProvince("Nước Ngoài");
                      } else {
                        setProvince(val);
                      }
                    }}
                    className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-955 border border-gray-300 dark:border-slate-800 rounded-xl focus:outline-none focus:ring-1 focus:ring-blue-500 font-bold text-slate-900 dark:text-white"
                  >
                    <option value="">-- Chọn Tỉnh / Thành phố --</option>
                    {VIETNAM_PROVINCES.map((prov) => (
                      <option key={prov} value={prov}>{prov}</option>
                    ))}
                    <option value="Khác">Khác (Tự nhập)</option>
                  </select>
                  {(province === "Khác" || (province && !VIETNAM_PROVINCES.includes(province))) && (
                    <input
                      type="text"
                      value={province === "Khác" ? "" : province}
                      onChange={(e) => setProvince(e.target.value)}
                      placeholder="Nhập tỉnh thành khác..."
                      className="mt-2 w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-955 border border-gray-300 dark:border-slate-800 rounded-xl focus:outline-none focus:ring-1 focus:ring-blue-500 text-slate-900 dark:text-white font-bold"
                    />
                  )}
                </div>

                {/* Address Contact */}
                <div className="sm:col-span-2">
                  <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">
                    Địa chỉ cụ thể (Nơi ở hiện tại):
                  </label>
                  <input
                    type="text"
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    placeholder="Số nhà, ngõ/ngách, xã phường..."
                    className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-955 border border-gray-300 dark:border-slate-800 rounded-xl focus:outline-none focus:ring-1 focus:ring-blue-500 text-slate-900 dark:text-white"
                  />
                </div>

                {/* ----------------- Trang bị & Kỹ thuật ----------------- */}
                <div className="sm:col-span-2 border-t border-slate-100 dark:border-slate-850 pt-4 mt-2">
                  <h5 className="text-[11px] font-black uppercase text-indigo-650 dark:text-indigo-400 tracking-wider mb-1 flex items-center gap-1.5">
                    <span>🎯</span> {language === "en" ? "Gear & Technical Profile" : "Cấu hình Trang bị & Kỹ thuật VĐV"}
                  </h5>
                </div>

                {/* Tên loại ná */}
                <div>
                  <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">
                    {language === "en" ? "Slingshot Model:" : "Tên loại ná:"}
                  </label>
                  <input
                    type="text"
                    value={gearSlingName}
                    onChange={(e) => setGearSlingName(e.target.value)}
                    placeholder="Vô cực, VIP, Hổ, CNC..."
                    className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-955 border border-gray-300 dark:border-slate-800 rounded-xl focus:outline-none focus:ring-1 focus:ring-blue-500 font-bold text-slate-850 dark:text-white"
                  />
                </div>

                {/* Độ rộng chạc */}
                <div>
                  <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">
                    {language === "en" ? "Fork Width:" : "Độ rộng chạc:"}
                  </label>
                  <input
                    type="text"
                    value={gearForkWidth}
                    onChange={(e) => setGearForkWidth(e.target.value)}
                    placeholder="7, 7.5, 8... (cm)"
                    className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-955 border border-gray-300 dark:border-slate-800 rounded-xl focus:outline-none focus:ring-1 focus:ring-blue-500 font-bold text-slate-855 dark:text-white"
                  />
                </div>

                {/* Khổ thun sử dụng */}
                <div>
                  <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">
                    {language === "en" ? "Band Specs:" : "Khổ thun sử dụng:"}
                  </label>
                  <input
                    type="text"
                    value={gearBandSpec}
                    onChange={(e) => setGearBandSpec(e.target.value)}
                    placeholder="10-20-150 dày 0.55mm..."
                    className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-955 border border-gray-300 dark:border-slate-800 rounded-xl focus:outline-none focus:ring-1 focus:ring-blue-500 font-bold text-slate-855 dark:text-white"
                  />
                </div>

                {/* Bi sử dụng */}
                <div>
                  <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">
                    {language === "en" ? "Ammo Size:" : "Bi sử dụng (Kích cỡ):"}
                  </label>
                  <input
                    type="text"
                    value={gearAmmoSize}
                    onChange={(e) => setGearAmmoSize(e.target.value)}
                    placeholder="7, 8, 9... (mm)"
                    className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-955 border border-gray-300 dark:border-slate-800 rounded-xl focus:outline-none focus:ring-1 focus:ring-blue-500 font-bold text-slate-855 dark:text-white"
                  />
                </div>

                {/* Tư thế bắn */}
                <div className="sm:col-span-2">
                  <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">
                    {language === "en" ? "Shooting Stance:" : "Tư thế bắn:"}
                  </label>
                  <input
                    type="text"
                    value={gearStance}
                    onChange={(e) => setGearStance(e.target.value)}
                    placeholder="Tới má, Semi-butterfly, Full..."
                    className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-955 border border-gray-300 dark:border-slate-800 rounded-xl focus:outline-none focus:ring-1 focus:ring-blue-500 font-bold text-slate-855 dark:text-white"
                  />
                </div>
              </div>

              {/* Save submission button */}
              <div className="flex justify-end gap-3 mt-4 border-t border-slate-100 dark:border-slate-850 pt-4">
                <button
                  type="submit"
                  disabled={savingProfile}
                  className="w-full sm:w-auto px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 disabled:bg-indigo-400 text-white rounded-xl text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-2 shadow-xs cursor-pointer transition-all active:scale-95"
                >
                  <Save className="w-4 h-4" />
                  {savingProfile ? "Đang lưu trữ..." : "Lưu hồ sơ VĐV Cloud"}
                </button>
              </div>
            </>
          )}
        </form>

        {/* Right Column: Achievements & Stats */}
        <div className="flex flex-col gap-6">
          {/* PK Challenge Arena Stats Box */}
          <div className="bg-gradient-to-br from-rose-50 to-amber-50 dark:from-slate-900/80 dark:to-rose-950/20 border border-rose-100 dark:border-rose-900/30 rounded-3xl p-6 flex flex-col gap-4 shadow-sm">
            <h3 className="text-sm font-black tracking-tight text-rose-900 dark:text-rose-400 flex items-center gap-2 border-b border-rose-100/60 dark:border-rose-900/20 pb-3">
              <Sword className="w-4 h-4 text-rose-600" /> THÀNH TÍCH ĐẤU TRƯỜNG PK
            </h3>

            {(() => {
              const loggedInVscPoints = loggedInAthlete ? (loggedInAthlete.vscPoints !== undefined ? loggedInAthlete.vscPoints : 0) : 0;
              const loggedInVscBadge = getVscTitleAndBadge(loggedInVscPoints, myPkStats.elo);
              return (
                <>
                  {loggedInAthlete && (
                    <div className="bg-white/80 dark:bg-slate-950 p-4 rounded-2xl border border-amber-200 dark:border-amber-900/30 flex items-center justify-between shadow-xs">
                      <div className="flex flex-col">
                        <span className="text-[10px] font-extrabold text-amber-700/80 dark:text-amber-450 uppercase tracking-wider">
                          CHỨC DANH QUÂN HÀM VSC
                        </span>
                        <span className="text-sm font-black text-amber-800 dark:text-amber-400 mt-1">
                          {loggedInVscBadge.title}
                        </span>
                        <span className="text-[10px] text-slate-500 font-bold mt-0.5">
                          Tổng điểm: <strong className="text-slate-800 dark:text-slate-200">{loggedInVscBadge.totalScore}</strong> (ELO: {myPkStats.elo} + VSC: {loggedInVscPoints}/1000)
                        </span>
                      </div>
                      <div className="text-right">
                        <span className="text-[10px] font-extrabold text-slate-500 uppercase tracking-wider block">
                          ĐIỂM VSC ĐẶC QUYỀN
                        </span>
                        <span className="text-xl font-black text-amber-600 dark:text-amber-400">
                          {loggedInVscPoints} <span className="text-xs font-bold text-slate-400">/ 1000 pts</span>
                        </span>
                      </div>
                    </div>
                  )}

                  <div className="grid grid-cols-2 gap-3 text-center">
                    <div className="bg-white dark:bg-slate-950 p-4 rounded-2xl border border-rose-150/40 dark:border-slate-800 shadow-xs">
                      <div className="text-[10px] font-extrabold text-rose-700/80 dark:text-rose-400 uppercase tracking-wider">
                        ELO PK HIỆN TẠI
                      </div>
                      <div className="text-2xl font-black text-rose-600 mt-1">{myPkStats.elo}</div>
                      <div className="text-[10px] font-bold text-amber-500 mt-1.5 flex items-center justify-center gap-0.5">
                        <Flame className="w-3.5 h-3.5 fill-current text-amber-500" />
                        <span>{loggedInVscPoints} VSC</span>
                      </div>
                    </div>
                    <div className="bg-white dark:bg-slate-950 p-4 rounded-2xl border border-rose-150/40 dark:border-slate-800 shadow-xs">
                      <div className="text-[10px] font-extrabold text-slate-500 uppercase tracking-wider">
                        TỔNG TRẬN ĐẤU
                      </div>
                      <div className="text-2xl font-black text-slate-700 dark:text-slate-200 mt-1">{myPkStats.totalMatches}</div>
                    </div>
                    <div className="bg-white dark:bg-slate-950 p-3.5 rounded-2xl border border-rose-150/40 dark:border-slate-800 shadow-xs col-span-2 sm:col-span-1">
                      <div className="text-[9px] font-extrabold text-emerald-600 uppercase tracking-wide">
                        THẮNG - THUA
                      </div>
                      <div className="text-lg font-black text-emerald-600 mt-0.5">
                        {myPkStats.wins}W - {myPkStats.losses}L
                      </div>
                    </div>
                    <div className="bg-white dark:bg-slate-950 p-3.5 rounded-2xl border border-rose-150/40 dark:border-slate-800 shadow-xs col-span-2 sm:col-span-1">
                      <div className="text-[9px] font-extrabold text-amber-600 uppercase tracking-wide">
                        CHUỖI THẮNG LỚN
                      </div>
                      <div className="text-lg font-black text-amber-500 mt-0.5">
                        {myPkStats.streak > 0 ? `🔥 ${myPkStats.streak}` : "---"}
                      </div>
                    </div>
                  </div>
                </>
              );
            })()}
          </div>

          {/* Achievements Box */}
          <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200/85 dark:border-slate-800 p-6 flex flex-col gap-4 shadow-xs">
            <h3 className="text-sm font-black tracking-tight text-slate-900 dark:text-white flex items-center gap-2 border-b border-slate-100 dark:border-slate-850 pb-3">
              <Trophy className="w-4 h-4 text-amber-500" /> THÀNH TÍCH ĐIỂM SỐ CLOUD
            </h3>

            {myAchievements.length === 0 ? (
              <div className="p-8 border border-dashed border-slate-200 dark:border-slate-800 rounded-2xl text-center flex flex-col items-center justify-center gap-2.5 bg-slate-50/20 dark:bg-slate-950/20">
                <Trophy className="w-6 h-6 text-slate-300 dark:text-slate-700" />
                <div>
                  <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wide">Chưa có kết quả lưu trữ</h4>
                  <p className="text-[10px] text-slate-400 leading-normal max-w-xs mt-1">
                    Khi ban tổ chức nhập email <strong className="text-indigo-650 dark:text-indigo-400">{currentUser.email}</strong> vào vận động viên tham dự giải đấu, toàn bộ lịch sử điểm số, xếp hạng tranh tài của bạn sẽ hiển thị đầy đủ tại đây!
                  </p>
                </div>
              </div>
            ) : (
              <div className="flex flex-col gap-3">
                <p className="text-[10px] text-slate-400 mb-1 leading-normal">
                  Báo cáo kết quả thứ hạng chính thức của bạn tại các đấu trường trực tuyến:
                </p>
                <div className="max-h-96 overflow-y-auto pr-1 flex flex-col gap-2.5">
                  {myAchievements.map((item, idx) => {
                    const isPodium = item.rank <= 3;
                    const medalColor = item.rank === 1 ? "bg-amber-100 text-amber-800 border-amber-300 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800" :
                                      item.rank === 2 ? "bg-slate-100 text-slate-700 border-slate-300 dark:bg-slate-800/40 dark:text-slate-300 dark:border-slate-705" :
                                      "bg-amber-50 text-amber-900 border-amber-200 dark:bg-amber-950/25 dark:text-amber-450 dark:border-amber-900";

                    return (
                      <div key={idx} className="bg-slate-50/50 dark:bg-slate-950/30 rounded-2xl border border-slate-200/50 dark:border-slate-800/70 p-3 flex flex-col gap-2 hover:border-slate-300 dark:hover:border-slate-700 transition-all">
                        <div className="flex justify-between items-start gap-1">
                          <h4 className="text-[11px] font-black text-slate-900 dark:text-white leading-normal line-clamp-1 flex-1">
                            {item.matchName}
                          </h4>
                          <span className="text-[8px] font-black uppercase tracking-wider bg-indigo-50 text-indigo-600 dark:bg-indigo-950/60 dark:text-indigo-300 px-1.5 py-0.5 rounded-md self-center">
                            {item.mode}
                          </span>
                        </div>

                        <div className="flex justify-between items-center border-t border-slate-200/40 dark:border-slate-800/40 pt-2 text-[10px] text-slate-500">
                          <span className="flex items-center gap-1"><Calendar className="w-3.5 h-3.5 text-slate-400" /> {item.dateStr}</span>
                          <span className="font-bold text-slate-700 dark:text-slate-300">{item.score} Điểm</span>
                        </div>

                        <div className="flex items-center justify-between mt-0.5">
                          <span className="text-[10px] text-slate-400">Xem BXH giải</span>
                          {isPodium ? (
                            <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border flex items-center gap-0.5 ${medalColor}`}>
                              <Award className="w-3.5 h-3.5" /> Hạng {item.rank} / {item.totalAthletes}
                            </span>
                          ) : (
                            <span className="text-[10px] bg-slate-100 dark:bg-slate-800/60 text-slate-600 dark:text-slate-400 font-bold px-2 py-0.5 rounded-full border border-slate-200/30 dark:border-slate-750">
                              Hạng {item.rank} / {item.totalAthletes}
                            </span>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </>
  );
}

/** Tab CLB của tôi */
export function CpClubSection(props: Record<string, any>) {
  const { clubSearchQuery, currentUser, directAthleteId, editClubDesc, editClubLogoUrl, editClubName, editClubProvince, handleAddDirectMemberSubmit, handleCancelJoinRequest, handleCreateClubSubmit, handleJoinRequestSubmit, handleKickMemberClick, handleLeaveClubClick, handleRequestAction, handleTransferLeadershipSubmit, handleUpdateClubSubmit, isAddingDirectMember, isCreatingClub, isEditingClubProfile, isSubmittingJoinRequest, isTransferring, isUpdatingClub, language, myClub, myPendingRequestClub, newClubDesc, newClubLogoUrl, newClubName, newClubProvince, onChangeActiveTab, onOpenAuthModal, onlineTournaments, province, search, setClubSearchQuery, setDirectAthleteId, setEditClubDesc, setEditClubLogoUrl, setEditClubName, setEditClubProvince, setIsEditingClubProfile, setNewClubDesc, setNewClubLogoUrl, setNewClubName, setNewClubProvince, setShowTransferModal, setTransferTargetUserId, showTransferModal, systemClubs, transferTargetUserId } = props;
  return (
    <>
      <div className="flex flex-col gap-6">
        {!currentUser ? (
          <div className="p-10 border border-dashed border-slate-200 dark:border-slate-800 rounded-3xl text-center flex flex-col items-center justify-center gap-3 bg-slate-50/20 dark:bg-slate-950/10">
            <Users className="w-8 h-8 text-slate-400" />
            <div>
              <h4 className="text-sm font-bold text-slate-700 dark:text-slate-200">
                {language === "en" ? "Authentication Required" : "Yêu Cầu Đăng Nhập"}
              </h4>
              <p className="text-xs text-slate-400 max-w-xs mt-1 leading-relaxed">
                {language === "en"
                  ? "Please log in to your account to view your club status, search for clubs, or create a new one."
                  : "Vui lòng đăng nhập để xem thông tin câu lạc bộ, tìm kiếm gia nhập hoặc đăng ký thành lập CLB mới."}
              </p>
            </div>
            <button
              onClick={onOpenAuthModal}
              className="mt-2 px-5 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold rounded-xl cursor-pointer shadow-md transition-all duration-200"
            >
              {language === "en" ? "Sign In / Register" : "Đăng nhập / Đăng ký"}
            </button>
          </div>
        ) : myClub ? (
          // USER HAS A CLUB
          <div className="flex flex-col gap-6">
            {/* Club Header Banner Card */}
            <div className="relative overflow-hidden bg-white dark:bg-slate-900 border border-slate-200/60 dark:border-slate-800/80 rounded-2xl p-6 shadow-xs flex flex-col md:flex-row gap-6 items-start md:items-center justify-between">
              <div className="flex flex-col sm:flex-row gap-5 items-center">
                <img
                  src={myClub.logoUrl || "https://images.unsplash.com/photo-1579546929518-9e396f3cc809?w=150"}
                  alt={myClub.name}
                  className="w-20 h-20 rounded-2xl object-cover border-2 border-indigo-100 dark:border-indigo-950/40 shadow-xs"
                  onError={(e) => {
                    (e.target as HTMLImageElement).src = "https://images.unsplash.com/photo-1579546929518-9e396f3cc809?w=150";
                  }}
                />
                <div className="text-center sm:text-left">
                  <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
                    <h2 className="text-xl font-black tracking-tight text-slate-800 dark:text-white">
                      {myClub.name}
                    </h2>
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 border border-indigo-100 dark:border-indigo-950">
                      {myClub.province}
                    </span>
                  </div>
                  <p className="text-xs text-slate-400 mt-1 flex items-center justify-center sm:justify-start gap-1">
                    <User className="w-3.5 h-3.5 text-slate-400" />
                    {language === "en" ? "Leader:" : "Trưởng CLB:"} <strong className="text-slate-600 dark:text-slate-300">{myClub.leaderName}</strong> ({myClub.leaderEmail})
                  </p>
                  {myClub.description && (
                    <p className="text-xs text-slate-500 mt-2 max-w-lg leading-relaxed italic">
                      "{myClub.description}"
                    </p>
                  )}
                </div>
              </div>

              <div className="flex flex-wrap gap-2 w-full md:w-auto justify-end">
                {onChangeActiveTab && (
                  <button
                    onClick={() => onChangeActiveTab("vsc_clubs_directory")}
                    className="flex items-center gap-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold rounded-xl cursor-pointer transition-all shadow-xs"
                  >
                    <Building className="w-3.5 h-3.5" />
                    {language === "en" ? "Open System Club" : "Mở Không Gian CLB"}
                  </button>
                )}
                {myClub.leaderId === currentUser.uid ? (
                  <>
                    <button
                      onClick={() => setIsEditingClubProfile(!isEditingClubProfile)}
                      className="flex items-center gap-2 px-4 py-2 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-bold rounded-xl cursor-pointer transition-all"
                    >
                      <SlidersHorizontal className="w-3.5 h-3.5" />
                      {isEditingClubProfile
                        ? (language === "en" ? "View Roster" : "Xem Danh Sách")
                        : (language === "en" ? "Edit Profile" : "Chỉnh Sửa Hồ Sơ")}
                    </button>
                    <button
                      onClick={() => setShowTransferModal(true)}
                      className="flex items-center gap-2 px-4 py-2 bg-amber-50 hover:bg-amber-100 dark:bg-amber-950/20 dark:hover:bg-amber-950/40 text-amber-700 dark:text-amber-400 border border-amber-200/40 dark:border-amber-900/40 text-xs font-bold rounded-xl cursor-pointer transition-all"
                    >
                      <UserCheck className="w-3.5 h-3.5" />
                      {language === "en" ? "Transfer Leadership" : "Chuyển Trưởng CLB"}
                    </button>
                  </>
                ) : (
                  <button
                    onClick={handleLeaveClubClick}
                    className="flex items-center gap-2 px-4 py-2 bg-red-50 hover:bg-red-100 dark:bg-red-950/20 dark:hover:bg-red-950/40 text-red-600 dark:text-red-400 border border-red-200/40 dark:border-red-900/40 text-xs font-bold rounded-xl cursor-pointer transition-all"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    {language === "en" ? "Leave Club" : "Rời Câu Lạc Bộ"}
                  </button>
                )}
              </div>
            </div>

            {/* Lifetime Statistics Engine Block */}
            {(() => {
              const stats = getClubStats(myClub, onlineTournaments);
              return (
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                  <div className="bg-white dark:bg-slate-900 border border-slate-200/60 dark:border-slate-800/80 p-4 rounded-xl shadow-xs">
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                      {language === "en" ? "Total System Shots" : "Tổng Số Đường Bắn"}
                    </span>
                    <div className="flex items-center gap-2 mt-1">
                      <Activity className="w-4 h-4 text-indigo-500" />
                      <span className="text-xl font-black text-slate-800 dark:text-white">
                        {stats.totalShots}
                      </span>
                    </div>
                  </div>
                  <div className="bg-white dark:bg-slate-900 border border-slate-200/60 dark:border-slate-800/80 p-4 rounded-xl shadow-xs">
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                      {language === "en" ? "Total System Hits" : "Tổng Số Hit Đánh Trúng"}
                    </span>
                    <div className="flex items-center gap-2 mt-1">
                      <CheckCircle className="w-4 h-4 text-emerald-500" />
                      <span className="text-xl font-black text-slate-800 dark:text-white">
                        {stats.totalHits}
                      </span>
                    </div>
                  </div>
                  <div className="bg-white dark:bg-slate-900 border border-slate-200/60 dark:border-slate-800/80 p-4 rounded-xl shadow-xs">
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                      {language === "en" ? "Overall Hit Rate" : "Tỷ Lệ Trúng Trung Bình"}
                    </span>
                    <div className="flex items-center gap-2 mt-1">
                      <Sliders className="w-4 h-4 text-amber-500" />
                      <span className="text-xl font-black text-slate-800 dark:text-white">
                        {stats.hitRate.toFixed(1)}%
                      </span>
                    </div>
                  </div>
                  <div className="bg-white dark:bg-slate-900 border border-slate-200/60 dark:border-slate-800/80 p-4 rounded-xl shadow-xs">
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                      {language === "en" ? "Podium Finishes" : "Số Lần Đạt Bục (Top 3)"}
                    </span>
                    <div className="flex items-center gap-2 mt-1">
                      <Trophy className="w-4 h-4 text-yellow-500" />
                      <span className="text-xl font-black text-slate-800 dark:text-white">
                        {stats.podiums}
                      </span>
                    </div>
                  </div>
                </div>
              );
            })()}

            {/* VSC Club Directory Navigation Banner */}
            {onChangeActiveTab && (
              <div className="bg-gradient-to-r from-indigo-500/10 via-purple-500/10 to-pink-500/10 dark:from-indigo-500/20 dark:to-pink-500/20 border border-indigo-200/50 dark:border-indigo-800/40 rounded-2xl p-5 flex flex-col sm:flex-row items-center justify-between gap-4">
                <div className="flex items-start gap-3.5 text-left">
                  <div className="w-10 h-10 rounded-xl bg-indigo-600 text-white flex items-center justify-center shrink-0 shadow-md">
                    <Building className="w-5 h-5" />
                  </div>
                  <div>
                    <h4 className="text-xs sm:text-sm font-black text-slate-800 dark:text-white">
                      {language === "en" ? "Interactive Club Workspace Available" : "Không Gian Câu Lạc Bộ Chuyên Nghiệp Đã Sẵn Sàng"}
                    </h4>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 leading-relaxed max-w-xl">
                      {language === "en"
                        ? "Go to the VSC System Clubs tab to access complete details, review historical tournament rosters, approve pending shoot requests, or delete your club."
                        : "Truy cập ngay tab CLB Hệ Thống để quản lý đầy đủ danh sách, phê duyệt thành viên xin gia nhập, cập nhật ảnh logo/banner nén chất lượng cao, hoặc giải tán câu lạc bộ."}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onChangeActiveTab("vsc_clubs_directory")}
                  className="w-full sm:w-auto px-4.5 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-black cursor-pointer shadow-md flex items-center justify-center gap-2 whitespace-nowrap transition-colors"
                >
                  <span>{language === "en" ? "Go to System Clubs" : "Truy Cập Hệ Thống CLB"}</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            )}

            {/* EDIT PROFILE PANEL */}
            {isEditingClubProfile && myClub.leaderId === currentUser.uid ? (
              <form
                onSubmit={handleUpdateClubSubmit}
                className="bg-white dark:bg-slate-900 border border-slate-200/60 dark:border-slate-800/80 rounded-2xl p-6 shadow-xs flex flex-col gap-4"
              >
                <h3 className="text-sm font-bold text-slate-800 dark:text-white flex items-center gap-2 border-b border-slate-100 dark:border-slate-800 pb-3">
                  <SlidersHorizontal className="w-4 h-4 text-indigo-500" />
                  {language === "en" ? "Edit Club Information" : "Chỉnh Sửa Thông Tin Câu Lạc Bộ"}
                </h3>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[11px] font-extrabold text-slate-400 uppercase tracking-wider mb-1.5">
                      {language === "en" ? "Club Name *" : "Tên Câu Lạc Bộ *"}
                    </label>
                    <input
                      type="text"
                      required
                      value={editClubName}
                      onChange={(e) => setEditClubName(e.target.value)}
                      className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-xs text-slate-800 dark:text-white focus:outline-hidden focus:ring-2 focus:ring-indigo-500/20"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-extrabold text-slate-400 uppercase tracking-wider mb-1.5">
                      {language === "en" ? "Primary Province *" : "Tỉnh Thành Hoạt Động *"}
                    </label>
                    <select
                      required
                      value={editClubProvince}
                      onChange={(e) => setEditClubProvince(e.target.value)}
                      className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-xs text-slate-800 dark:text-white focus:outline-hidden focus:ring-2 focus:ring-indigo-500/20"
                    >
                      <option value="">-- {language === "en" ? "Select Province" : "Chọn Tỉnh Thành"} --</option>
                      {VIETNAM_PROVINCES.map((p) => (
                        <option key={p} value={p}>
                          {p}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-extrabold text-slate-400 uppercase tracking-wider mb-1.5">
                    {language === "en" ? "Club Logo URL (HTTPS)" : "Đường Dẫn Logo (Ảnh HTTPS)"}
                  </label>
                  <input
                    type="url"
                    value={editClubLogoUrl}
                    onChange={(e) => setEditClubLogoUrl(e.target.value)}
                    placeholder="https://example.com/logo.png"
                    className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-xs text-slate-800 dark:text-white focus:outline-hidden focus:ring-2 focus:ring-indigo-500/20"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-extrabold text-slate-400 uppercase tracking-wider mb-1.5">
                    {language === "en" ? "Club Motto / Description" : "Giới Thiệu / Tôn Chỉ Hoạt Động"}
                  </label>
                  <textarea
                    rows={3}
                    value={editClubDesc}
                    onChange={(e) => setEditClubDesc(e.target.value)}
                    placeholder={language === "en" ? "Brief club motto or description..." : "Giới thiệu ngắn gọn về câu lạc bộ..."}
                    className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-xs text-slate-800 dark:text-white focus:outline-hidden focus:ring-2 focus:ring-indigo-500/20 resize-none"
                  />
                </div>

                <div className="flex justify-end gap-2 mt-2">
                  <button
                    type="button"
                    onClick={() => setIsEditingClubProfile(false)}
                    className="px-4 py-2 text-xs font-bold text-slate-500 hover:text-slate-800 dark:hover:text-slate-300 cursor-pointer"
                  >
                    {language === "en" ? "Cancel" : "Hủy Bỏ"}
                  </button>
                  <button
                    type="submit"
                    disabled={isUpdatingClub}
                    className="px-5 py-2 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold rounded-xl cursor-pointer disabled:opacity-50 flex items-center gap-1"
                  >
                    <Save className="w-3.5 h-3.5" />
                    {isUpdatingClub
                      ? (language === "en" ? "Saving..." : "Đang lưu...")
                      : (language === "en" ? "Save Changes" : "Lưu Thay Đổi")}
                  </button>
                </div>
              </form>
            ) : (
              // ROSTER AND MANAGEMENT BLOCKS
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Official Members Roster */}
                <div className="lg:col-span-2 bg-white dark:bg-slate-900 border border-slate-200/60 dark:border-slate-800/80 rounded-2xl p-6 shadow-xs flex flex-col gap-4">
                  <h3 className="text-sm font-bold text-slate-800 dark:text-white flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
                    <span className="flex items-center gap-2">
                      <Users className="w-4 h-4 text-indigo-500" />
                      {language === "en" ? "Club Roster" : "Thành Viên Chính Thức"}
                    </span>
                    <span className="text-xs text-slate-400 bg-slate-50 dark:bg-slate-950 px-2.5 py-1 rounded-full border border-slate-100 dark:border-slate-850">
                      {myClub.members?.length || 0} VĐV
                    </span>
                  </h3>

                  <div className="flex flex-col divide-y divide-slate-100 dark:divide-slate-800/50">
                    {myClub.members?.map((member) => (
                      <div key={member.userId} className="py-3 flex items-center justify-between gap-3">
                        <div className="flex items-center gap-3">
                          <div className="w-9 h-9 rounded-full bg-slate-50 dark:bg-slate-950 border border-slate-100 dark:border-slate-850 flex items-center justify-center font-bold text-xs text-indigo-600">
                            {member.name ? member.name.charAt(0).toUpperCase() : "M"}
                          </div>
                          <div>
                            <div className="flex items-center gap-1.5">
                              <span className="text-xs font-bold text-slate-800 dark:text-white">
                                {member.name}
                              </span>
                              {member.role === "leader" && (
                                <span className="inline-flex items-center gap-0.5 px-2 py-0.2 rounded-full text-[9px] font-bold bg-amber-50 dark:bg-amber-950 text-amber-600 dark:text-amber-400 border border-amber-100 dark:border-amber-950">
                                  {language === "en" ? "Leader" : "Trưởng CLB"}
                                </span>
                              )}
                            </div>
                            <div className="flex flex-wrap items-center gap-x-2 text-[10px] text-slate-400 mt-0.5">
                              <span>{member.email}</span>
                              {member.athleteId && (
                                <>
                                  <span className="text-slate-200 dark:text-slate-800">•</span>
                                  <span className="font-extrabold text-indigo-500">{member.athleteId}</span>
                                </>
                              )}
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-2">
                          {myClub.leaderId === currentUser.uid && member.userId !== currentUser.uid && (
                            <button
                              onClick={() => handleKickMemberClick(member.userId, member.name)}
                              className="p-1.5 hover:bg-red-50 dark:hover:bg-red-950/20 text-slate-400 hover:text-red-500 rounded-lg transition-all cursor-pointer"
                              title={language === "en" ? "Remove Member" : "Loại khỏi CLB"}
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Leader Management Panel */}
                <div className="flex flex-col gap-6">
                  {myClub.leaderId === currentUser.uid && (
                    <>
                      {/* Direct Invitation / Member Link Add */}
                      <div className="bg-white dark:bg-slate-900 border border-slate-200/60 dark:border-slate-800/80 rounded-2xl p-5 shadow-xs flex flex-col gap-3">
                        <h4 className="text-xs font-black uppercase tracking-wider text-slate-400">
                          {language === "en" ? "Add Athlete Directly" : "Thêm Thành Viên Trực Tiếp"}
                        </h4>
                        <p className="text-[11px] text-slate-400 leading-relaxed">
                          {language === "en"
                            ? "Enter an official System Athlete ID (e.g. VSC-0001) to link and add them to your club roster."
                            : "Nhập Mã số VĐV Hệ Thống (VSC-xxxx) để thêm trực tiếp vận động viên đã có hồ sơ vào câu lạc bộ của bạn."}
                        </p>

                        <form onSubmit={handleAddDirectMemberSubmit} className="flex gap-2 mt-1">
                          <input
                            type="text"
                            value={directAthleteId}
                            onChange={(e) => setDirectAthleteId(e.target.value)}
                            placeholder="vd: VSC-0001"
                            className="flex-1 px-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-xs text-slate-800 dark:text-white focus:outline-hidden focus:ring-2 focus:ring-indigo-500/20"
                          />
                          <button
                            type="submit"
                            disabled={isAddingDirectMember}
                            className="px-3.5 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-bold cursor-pointer transition-all flex items-center justify-center"
                          >
                            {isAddingDirectMember ? (
                              <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                            ) : (
                              <Plus className="w-4 h-4" />
                            )}
                          </button>
                        </form>
                      </div>

                      {/* Pending Join Requests */}
                      <div className="bg-white dark:bg-slate-900 border border-slate-200/60 dark:border-slate-800/80 rounded-2xl p-5 shadow-xs flex flex-col gap-3">
                        <h4 className="text-xs font-black uppercase tracking-wider text-slate-400 flex items-center justify-between">
                          <span>{language === "en" ? "Pending Requests" : "Yêu Cầu Gia Nhập"}</span>
                          {myClub.pendingRequests && myClub.pendingRequests.length > 0 && (
                            <span className="w-5 h-5 rounded-full bg-indigo-600 text-white flex items-center justify-center font-bold text-[10px] animate-pulse">
                              {myClub.pendingRequests.length}
                            </span>
                          )}
                        </h4>

                        {(!myClub.pendingRequests || myClub.pendingRequests.length === 0) ? (
                          <div className="py-6 text-center text-slate-400 text-xs flex flex-col items-center justify-center gap-1 bg-slate-50/20 dark:bg-slate-950/10 rounded-xl border border-dashed border-slate-100 dark:border-slate-800">
                            <Inbox className="w-5 h-5 text-slate-300" />
                            <span>{language === "en" ? "No pending requests" : "Không có yêu cầu nào chờ duyệt"}</span>
                          </div>
                        ) : (
                          <div className="flex flex-col gap-2 max-h-60 overflow-y-auto">
                            {myClub.pendingRequests.map((req) => (
                              <div key={req.userId} className="p-3 bg-slate-50 dark:bg-slate-950 border border-slate-100 dark:border-slate-850 rounded-xl flex flex-col gap-2">
                                <div>
                                  <div className="text-xs font-bold text-slate-800 dark:text-slate-200">
                                    {req.name}
                                  </div>
                                  <div className="text-[10px] text-slate-400 mt-0.5">
                                    {req.email} {req.athleteId && <span className="text-indigo-500 font-extrabold ml-1">({req.athleteId})</span>}
                                  </div>
                                </div>
                                <div className="flex justify-end gap-1">
                                  <button
                                    onClick={() => handleRequestAction(req.userId, "reject")}
                                    className="px-2.5 py-1 text-[10px] font-bold text-red-500 hover:bg-red-50 dark:hover:bg-red-950/20 rounded-lg cursor-pointer transition-all"
                                  >
                                    {language === "en" ? "Reject" : "Từ Chối"}
                                  </button>
                                  <button
                                    onClick={() => handleRequestAction(req.userId, "approve")}
                                    className="px-3 py-1 text-[10px] font-bold text-white bg-indigo-600 hover:bg-indigo-500 rounded-lg cursor-pointer transition-all shadow-xs"
                                  >
                                    {language === "en" ? "Approve" : "Duyệt"}
                                  </button>
                                </div>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    </>
                  )}
                </div>
              </div>
            )}
          </div>
        ) : myPendingRequestClub ? (
          // USER HAS A PENDING REQUEST
          <div className="p-8 bg-white dark:bg-slate-900 border border-slate-200/60 dark:border-slate-800/80 rounded-2xl shadow-xs max-w-lg mx-auto text-center flex flex-col items-center gap-4">
            <div className="w-12 h-12 rounded-full bg-amber-50 dark:bg-amber-950/40 text-amber-500 flex items-center justify-center">
              <Clock className="w-6 h-6" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-800 dark:text-white">
                {language === "en" ? "Join Request Pending" : "Yêu Cầu Gia Nhập Đang Chờ Duyệt"}
              </h3>
              <p className="text-xs text-slate-400 mt-1 leading-relaxed">
                {language === "en"
                  ? "You have submitted a request to join the following club. The leader will review and approve your membership soon."
                  : "Yêu cầu gia nhập của bạn đã được gửi thành công. Trưởng câu lạc bộ sẽ duyệt hồ sơ của bạn sớm."}
              </p>
            </div>

            <div className="w-full bg-slate-50 dark:bg-slate-950/60 border border-slate-100 dark:border-slate-850 p-4 rounded-xl flex items-center gap-3 text-left">
              <img
                src={myPendingRequestClub.logoUrl}
                className="w-12 h-12 rounded-xl object-cover"
                onError={(e) => {
                  (e.target as HTMLImageElement).src = "https://images.unsplash.com/photo-1579546929518-9e396f3cc809?w=150";
                }}
              />
              <div>
                <div className="text-xs font-bold text-slate-800 dark:text-white">{myPendingRequestClub.name}</div>
                <div className="text-[10px] text-indigo-500 mt-0.5 font-bold uppercase tracking-wider">{myPendingRequestClub.province}</div>
                <div className="text-[10px] text-slate-400 mt-0.5">Trưởng CLB: {myPendingRequestClub.leaderName}</div>
              </div>
            </div>

            <button
              onClick={() => handleCancelJoinRequest(myPendingRequestClub.id)}
              className="px-4 py-2 bg-red-50 hover:bg-red-100 dark:bg-red-950/20 text-red-600 dark:text-red-400 border border-red-200/40 dark:border-red-900/40 text-xs font-bold rounded-xl cursor-pointer transition-all mt-2"
            >
              {language === "en" ? "Withdraw Join Request" : "Rút Lại Yêu Cầu"}
            </button>
          </div>
        ) : (
          // USER HAS NO CLUB AND NO REQUESTS -> DIRECTORY AND CREATION
          <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
            {/* Search and Join Directory Panel */}
            <div className="lg:col-span-3 bg-white dark:bg-slate-900 border border-slate-200/60 dark:border-slate-800/80 rounded-2xl p-6 shadow-xs flex flex-col gap-4">
              <h3 className="text-sm font-bold text-slate-800 dark:text-white flex items-center gap-2 border-b border-slate-100 dark:border-slate-800 pb-3">
                <Search className="w-4 h-4 text-indigo-500" />
                {language === "en" ? "Join a Slingshot Club" : "Gia Nhập Câu Lạc Bộ Toàn Quốc"}
              </h3>

              {/* Search Bar */}
              <div className="relative">
                <Search className="absolute left-3.5 top-3 w-4 h-4 text-slate-400" />
                <input
                  type="text"
                  placeholder={language === "en" ? "Search clubs by name or province..." : "Tìm câu lạc bộ theo tên hoặc tỉnh thành..."}
                  value={clubSearchQuery}
                  onChange={(e) => setClubSearchQuery(e.target.value)}
                  className="w-full pl-10 pr-4 py-2.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-xs text-slate-800 dark:text-white focus:outline-hidden focus:ring-2 focus:ring-indigo-500/20"
                />
              </div>

              {/* Directory List */}
              {(() => {
                const query = clubSearchQuery.toLowerCase().trim();
                const filtered = systemClubs.filter((c) =>
                  c.name.toLowerCase().includes(query) ||
                  c.province.toLowerCase().includes(query)
                );

                if (filtered.length === 0) {
                  return (
                    <div className="py-12 text-center text-slate-400 text-xs flex flex-col items-center justify-center gap-2 bg-slate-50/20 dark:bg-slate-950/10 border border-dashed border-slate-100 dark:border-slate-800 rounded-xl">
                      <Inbox className="w-6 h-6 text-slate-300" />
                      <span>{language === "en" ? "No clubs found" : "Không tìm thấy câu lạc bộ nào phù hợp"}</span>
                    </div>
                  );
                }

                return (
                  <div className="flex flex-col gap-3 max-h-120 overflow-y-auto pr-1">
                    {filtered.map((club) => (
                      <div
                        key={club.id}
                        className="p-4 bg-white dark:bg-slate-950 border border-slate-200/40 dark:border-slate-850 rounded-xl flex items-center justify-between gap-4 shadow-2xs hover:border-indigo-500/30 transition-all"
                      >
                        <div className="flex items-center gap-3">
                          <img
                            src={club.logoUrl || "https://images.unsplash.com/photo-1579546929518-9e396f3cc809?w=150"}
                            alt={club.name}
                            className="w-11 h-11 rounded-xl object-cover border border-slate-100 dark:border-slate-850"
                            onError={(e) => {
                              (e.target as HTMLImageElement).src = "https://images.unsplash.com/photo-1579546929518-9e396f3cc809?w=150";
                            }}
                          />
                          <div>
                            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                              <span className="text-xs font-extrabold text-slate-800 dark:text-white">
                                {club.name}
                              </span>
                              <span className="inline-flex text-[9px] font-bold bg-indigo-50 dark:bg-indigo-950/40 text-indigo-600 dark:text-indigo-400 px-1.5 py-0.2 rounded-md">
                                {club.province}
                              </span>
                            </div>
                            <div className="text-[10px] text-slate-400 mt-0.5">
                              Trưởng CLB: <strong>{club.leaderName}</strong> • {club.members?.length || 0} thành viên
                            </div>
                          </div>
                        </div>

                        <button
                          onClick={() => handleJoinRequestSubmit(club.id)}
                          disabled={isSubmittingJoinRequest}
                          className="px-3 py-1.5 bg-indigo-50 hover:bg-indigo-100 dark:bg-indigo-950/40 dark:hover:bg-indigo-950/80 text-indigo-600 dark:text-indigo-400 text-[11px] font-black rounded-lg cursor-pointer transition-all"
                        >
                          {language === "en" ? "Join" : "Xin Vào"}
                        </button>
                      </div>
                    ))}
                  </div>
                );
              })()}
            </div>

            {/* Create New Club Form Panel */}
            <div className="lg:col-span-2 bg-white dark:bg-slate-900 border border-slate-200/60 dark:border-slate-800/80 rounded-2xl p-6 shadow-xs flex flex-col gap-4">
              <div>
                <h3 className="text-sm font-bold text-slate-800 dark:text-white flex items-center gap-2">
                  <Plus className="w-4 h-4 text-emerald-500" />
                  {language === "en" ? "Register Slingshot Club" : "Thành Lập Câu Lạc Bộ Mới"}
                </h3>
                <p className="text-[11px] text-slate-400 mt-1 leading-relaxed">
                  {language === "en"
                    ? "Launch an official club on the national database to invite members and monitor combined performance stats."
                    : "Đăng ký thành lập CLB mới trên hệ thống để bắt đầu quản lý thành viên, theo dõi biểu đồ phong độ và thi đấu."}
                </p>
              </div>

              <form onSubmit={handleCreateClubSubmit} className="flex flex-col gap-3.5">
                <div>
                  <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">
                    {language === "en" ? "Club Name *" : "Tên Câu Lạc Bộ *"}
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="vd: 36 Slingshot Club"
                    value={newClubName}
                    onChange={(e) => setNewClubName(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-xs text-slate-800 dark:text-white focus:outline-hidden focus:ring-2 focus:ring-indigo-500/20"
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">
                    {language === "en" ? "Primary Province *" : "Tỉnh Thành Hoạt Động *"}
                  </label>
                  <select
                    required
                    value={newClubProvince}
                    onChange={(e) => setNewClubProvince(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-xs text-slate-800 dark:text-white focus:outline-hidden focus:ring-2 focus:ring-indigo-500/20"
                  >
                    <option value="">-- {language === "en" ? "Select Province" : "Chọn Tỉnh Thành"} --</option>
                    {VIETNAM_PROVINCES.map((p) => (
                      <option key={p} value={p}>
                        {p}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">
                    {language === "en" ? "Club Logo URL (HTTPS Image)" : "Đường Dẫn Logo (Ảnh HTTPS)"}
                  </label>
                  <input
                    type="url"
                    placeholder="https://example.com/logo.jpg"
                    value={newClubLogoUrl}
                    onChange={(e) => setNewClubLogoUrl(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-xs text-slate-800 dark:text-white focus:outline-hidden focus:ring-2 focus:ring-indigo-500/20"
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">
                    {language === "en" ? "Motto / Description" : "Mô Tả Hoạt Động / Khẩu Hiệu"}
                  </label>
                  <textarea
                    rows={2}
                    placeholder={language === "en" ? "Tập hợp các xạ thủ Sling..." : "Giới thiệu ngắn gọn..."}
                    value={newClubDesc}
                    onChange={(e) => setNewClubDesc(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-xs text-slate-800 dark:text-white focus:outline-hidden focus:ring-2 focus:ring-indigo-500/20 resize-none"
                  />
                </div>

                <button
                  type="submit"
                  disabled={isCreatingClub}
                  className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-black cursor-pointer shadow-md shadow-emerald-500/10 transition-all text-center flex items-center justify-center gap-1.5"
                >
                  <Plus className="w-4 h-4" />
                  {isCreatingClub ? (language === "en" ? "Registering..." : "Đang tạo CLB...") : (language === "en" ? "Create Slingshot Club" : "Thành Lập CLB Ngay")}
                </button>
              </form>
            </div>
          </div>
        )}

        {/* Transfer Leadership Modal */}
        {showTransferModal && myClub && (
          <div className="fixed inset-0 bg-slate-950/50 backdrop-blur-xs flex items-center justify-center p-4 z-50">
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl max-w-md w-full p-6 shadow-xl flex flex-col gap-4">
              <div>
                <h3 className="text-sm font-bold text-slate-800 dark:text-white flex items-center gap-2">
                  <UserCheck className="w-5 h-5 text-amber-500" />
                  {language === "en" ? "Transfer Club Leadership" : "Chuyển Nhượng Quyền Trưởng CLB"}
                </h3>
                <p className="text-xs text-slate-400 mt-1 leading-relaxed">
                  {language === "en"
                    ? "Select an official member of the club to hand over leadership responsibility. You will be demoted to a regular member."
                    : "Chọn một thành viên chính thức để chuyển giao vai trò Trưởng câu lạc bộ. Vai trò của bạn sẽ tự động hạ cấp xuống thành viên thường."}
                </p>
              </div>

              <form onSubmit={handleTransferLeadershipSubmit} className="flex flex-col gap-4">
                <div>
                  <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">
                    {language === "en" ? "Select New Leader" : "Chọn Trưởng CLB Mới"}
                  </label>
                  <select
                    required
                    value={transferTargetUserId}
                    onChange={(e) => setTransferTargetUserId(e.target.value)}
                    className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-xs text-slate-800 dark:text-white focus:outline-hidden focus:ring-2 focus:ring-indigo-500/20"
                  >
                    <option value="">-- {language === "en" ? "Select Member" : "Chọn Thành Viên"} --</option>
                    {myClub.members
                      ?.filter((m) => m.userId !== currentUser.uid)
                      .map((m) => (
                        <option key={m.userId} value={m.userId}>
                          {m.name} ({m.email})
                        </option>
                      ))}
                  </select>
                </div>

                <div className="flex justify-end gap-2 mt-2">
                  <button
                    type="button"
                    onClick={() => {
                      setShowTransferModal(false);
                      setTransferTargetUserId("");
                    }}
                    className="px-4 py-2 text-xs font-bold text-slate-500 hover:text-slate-800 dark:hover:text-slate-300 cursor-pointer"
                  >
                    {language === "en" ? "Cancel" : "Hủy Bỏ"}
                  </button>
                  <button
                    type="submit"
                    disabled={isTransferring || !transferTargetUserId}
                    className="px-5 py-2 bg-amber-600 hover:bg-amber-500 text-white text-xs font-bold rounded-xl cursor-pointer disabled:opacity-50"
                  >
                    {isTransferring
                      ? (language === "en" ? "Transferring..." : "Đang chuyển nhượng...")
                      : (language === "en" ? "Confirm Transfer" : "Xác Nhận Chuyển Nhượng")}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </>
  );
}

/** Tab giải tôi tạo / đồng quản lý */
export function CpCreatedSection(props: Record<string, any>) {
  const { activeHistoryId, currentUser, getTopAthletes, getTournamentAthleteStats, handleOpenCopyModal, language, myCreatedTournaments, onSelectTournament, setShowConfirmDeleteId } = props;
  return (
    <>
      <div>
        {myCreatedTournaments.length === 0 ? (
          <div className="p-10 border border-dashed border-slate-200 dark:border-slate-800 rounded-3xl text-center flex flex-col items-center justify-center gap-3 bg-slate-50/20 dark:bg-slate-950/10">
            <Inbox className="w-8 h-8 text-slate-400/80" />
            <div>
              <h4 className="text-xs font-black uppercase text-slate-500 tracking-wider">Chưa có giải đấu do bạn tạo</h4>
              <p className="text-[11px] text-slate-400 max-w-xs mt-1 leading-relaxed">
                Bạn có thể ra <strong>Trang Chủ</strong> để đăng một giải đấu nội bộ hiện tại của mình lên đám mây Cloud để quản lý dễ dàng hơn.
              </p>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {myCreatedTournaments.map((tour, idx) => {
              const isTeam = tour.competitionMode === "team";
              const activeAthletesList = isTeam ? (tour.teamAthletes || []) : (tour.athletes || []);
              const activeDistancesList = isTeam ? (tour.teamDistances || []) : (tour.distances || []);
              const topAthletes = getTopAthletes(activeAthletesList, activeDistancesList);
              const athleteStats = getTournamentAthleteStats(tour);
              const isActive = activeHistoryId === tour.id;

              const dateStr = tour.createdAt && typeof tour.createdAt.toDate === "function" 
                ? tour.createdAt.toDate().toLocaleDateString("vi-VN", { hour: "2-digit", minute: "2-digit" }) 
                : "Gần đây";

              const isCreator = tour.creatorId === currentUser?.uid || (currentUser?.email && tour.creatorEmail && tour.creatorEmail.toLowerCase().trim() === currentUser.email.toLowerCase().trim());

              return (
                <div
                  key={`ctrl-created-${tour.id}-${idx}`}
                  onClick={() => onSelectTournament(tour.id, tour)}
                  className={`relative bg-white dark:bg-slate-900 rounded-3xl border p-5 flex flex-col gap-4 shadow-xs hover:shadow-md hover:scale-[1.01] cursor-pointer transition-all ${
                    isActive 
                      ? "border-indigo-500 ring-2 ring-indigo-500/15" 
                      : "border-slate-200/80 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700"
                  }`}
                >
                  <div className="flex justify-between items-start gap-2">
                    <div className="flex flex-col gap-0.5">
                      <span className="text-[10px] text-slate-400 font-bold flex items-center gap-1">
                        <Calendar className="w-3 h-3" /> {dateStr}
                      </span>
                      <h3 className="text-sm sm:text-base font-extrabold text-slate-900 dark:text-slate-100 line-clamp-1 mt-0.5">
                        {tour.matchName}
                      </h3>
                    </div>
                    <span className={`text-[9px] font-black uppercase tracking-wider text-white px-2 py-0.5 rounded-md ${isCreator ? "bg-emerald-500" : "bg-teal-600"}`}>
                      {isCreator ? "QR Trưởng Giải" : "QR Ban Tổ Chức"}
                    </span>
                  </div>

                  {/* Summary info */}
                  <div className="bg-slate-50 dark:bg-slate-950/40 rounded-2xl p-3 border border-slate-100 dark:border-slate-800/20 text-xs flex flex-col gap-1.5">
                    <div className="flex justify-between items-center text-slate-500">
                      <span>Chế độ: <strong className="text-slate-700 dark:text-slate-300">{getTournamentModeLabel(tour, language)}</strong></span>
                      <span>VĐV tham gia: <strong className="text-slate-700 dark:text-slate-300">{athleteStats.total} VĐV {athleteStats.active > 0 && athleteStats.active !== athleteStats.total ? `(${athleteStats.active} đã thi đấu)` : ""}</strong></span>
                    </div>
                    <div className="flex justify-between items-center text-slate-500 border-t border-slate-200/40 dark:border-slate-800/40 pt-1.5">
                      <span>Trọng tài phụ trợ:</span>
                      <span className="font-bold text-slate-700 dark:text-slate-300">
                        {tour.referees && tour.referees.length > 0 ? `${tour.referees.length} người` : "Chưa chỉ định"}
                      </span>
                    </div>
                  </div>

                  {/* Action Buttons */}
                  <div className="flex gap-2 justify-end mt-1 border-t border-slate-100 dark:border-slate-800/40 pt-3">
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        setShowConfirmDeleteId(tour.id);
                      }}
                      className="p-2 text-rose-500 hover:text-white hover:bg-rose-500 border border-rose-200 hover:border-transparent dark:border-rose-950 dark:hover:bg-rose-900 rounded-xl transition-all cursor-pointer text-xs flex items-center gap-1"
                      title="Xóa giải này khỏi Cloud"
                    >
                      <Trash2 className="w-4 h-4" /> Xóa
                    </button>

                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        handleOpenCopyModal(tour);
                      }}
                      className="px-3 py-1.5 bg-blue-50 dark:bg-blue-950/40 hover:bg-blue-100 dark:hover:bg-blue-900 text-blue-600 dark:text-blue-400 border border-blue-200 dark:border-blue-800 rounded-xl text-xs font-bold flex items-center gap-1 cursor-pointer transition-all active:scale-95"
                      title="Copy giải thành giải mới (Xóa hết điểm số cũ, giữ nguyên cấu hình)"
                    >
                      <Copy className="w-3.5 h-3.5" /> Sao chép
                    </button>

                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        onSelectTournament(tour.id, tour);
                      }}
                      className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold flex items-center gap-1 cursor-pointer transition-all active:scale-95"
                    >
                      Quản lý giải đấu <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </>
  );
}

/** Tab giải tôi làm trọng tài */
export function CpRefereeSection(props: Record<string, any>) {
  const { activeHistoryId, currentUser, getTournamentAthleteStats, language, myRefereeTournaments, onSelectTournament } = props;
  return (
    <>
      <div>
        {myRefereeTournaments.length === 0 ? (
          <div className="p-10 border border-dashed border-slate-200 dark:border-slate-800 rounded-3xl text-center flex flex-col items-center justify-center gap-3 bg-slate-50/20 dark:bg-slate-950/10">
            <Award className="w-8 h-8 text-slate-400" />
            <div>
              <h4 className="text-xs font-black uppercase text-slate-500 tracking-wider">Chưa thấy giải được mời làm Trọng tài</h4>
              <p className="text-[11px] text-slate-400 max-w-sm mt-1 leading-relaxed">
                Để được phân quyền làm Trọng Tài phụ trợ nhập điểm trên mây: Hãy nhờ <strong>Trưởng giải</strong> truy cập vào tab <strong>"Cấu Hình"</strong> của giải đó &rarr; kéo xuống phần <strong>"Quản lý trọng tài (Cloud)"</strong> và thêm email <strong className="text-indigo-600 dark:text-indigo-400">{currentUser.email}</strong> của bạn vào đó nhé!
              </p>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {myRefereeTournaments.map((tour, idx) => {
              const isTeam = tour.competitionMode === "team";
              const activeAthletesList = isTeam ? (tour.teamAthletes || []) : (tour.athletes || []);
              const activeDistancesList = isTeam ? (tour.teamDistances || []) : (tour.distances || []);
              const refAthleteStats = getTournamentAthleteStats(tour);
              const isActive = activeHistoryId === tour.id;

              const dateStr = tour.createdAt && typeof tour.createdAt.toDate === "function" 
                ? tour.createdAt.toDate().toLocaleDateString("vi-VN", { hour: "2-digit", minute: "2-digit" }) 
                : "Gần đây";

              return (
                <div
                  key={`ctrl-ref-${tour.id}-${idx}`}
                  onClick={() => onSelectTournament(tour.id, tour)}
                  className={`p-5 rounded-3xl border bg-white dark:bg-slate-900 flex flex-col gap-4 shadow-xs hover:shadow-md hover:scale-[1.01] cursor-pointer transition-all ${
                    isActive 
                      ? "border-amber-500 ring-2 ring-amber-500/15" 
                      : "border-slate-200/80 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700"
                  }`}
                >
                  <div className="flex justify-between items-start gap-2">
                    <div className="flex flex-col gap-0.5">
                      <span className="text-[10px] text-slate-400 font-bold flex items-center gap-1">
                        <Calendar className="w-3 h-3" /> {dateStr}
                      </span>
                      <h3 className="text-sm sm:text-base font-extrabold text-slate-900 dark:text-slate-101 line-clamp-1 mt-0.5">
                        {tour.matchName}
                      </h3>
                    </div>
                    <span className="text-[9px] font-black uppercase tracking-wider bg-amber-550 text-white px-2 py-0.5 rounded-md bg-amber-500">
                      Trọng Tài
                    </span>
                  </div>

                  {/* Details with Creator */}
                  <div className="bg-slate-50 dark:bg-slate-950/40 rounded-2xl p-3 border border-slate-100 dark:border-slate-800/20 text-xs flex flex-col gap-2">
                    <div className="flex justify-between items-center text-slate-500">
                      <span>Chế độ: <strong className="text-slate-700 dark:text-slate-300">{getTournamentModeLabel(tour, language)}</strong></span>
                      <span>VĐV tham gia: <strong className="text-slate-700 dark:text-slate-300">{refAthleteStats.total} VĐV {refAthleteStats.active > 0 && refAthleteStats.active !== refAthleteStats.total ? `(${refAthleteStats.active} đã thi đấu)` : ""}</strong></span>
                    </div>
                    <div className="flex justify-wrap gap-1 items-center text-[10px] text-slate-400 border-t border-slate-200/40 dark:border-slate-800/40 pt-2 leading-relaxed">
                      <User className="w-3 h-3 text-indigo-505" />
                      <span>Trưởng giải tạo: <strong className="text-indigo-650 dark:text-indigo-400">{tour.creatorEmail}</strong></span>
                    </div>
                  </div>

                  <div className="flex justify-end mt-1 border-t border-slate-100 dark:border-slate-800/40 pt-3">
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        onSelectTournament(tour.id, tour);
                      }}
                      className="px-4 py-1.5 bg-amber-500 hover:bg-amber-600 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-all active:scale-95"
                    >
                      <Award className="w-4 h-4" /> Vào ghi điểm / giám sát
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </>
  );
}

/** Tab kèo PK của tôi */
export function CpPkChallengesSection(props: Record<string, any>) {
  const { activeUserPk, avatarUrl, completedUserPk, currentUser, dispName, getPlayerClubName, handleApproveJoinRequest, handleCancelPkChallenge, handleClubClick, handleDeclineJoinRequest, isGlobalAdmin, language, loggedInAthlete, myPkStats, onChangeActiveTab, onSelectPkChallenge, onViewClubHub, openEditModal, openUpdateVideoModal, profile, setCancelChallengeId, setCancelStep, setSelectedClubHub, setSelectedDetailChallenge, systemClubs } = props;
  return (
    <>
      <div className="space-y-6">
        {/* 1. Athlete ELO & stats card */}
        <div className="bg-gradient-to-br from-rose-50 to-slate-50 dark:from-rose-950/20 dark:to-slate-900 border border-rose-100/40 dark:border-rose-900/30 p-6 rounded-3xl shadow-xs flex flex-col sm:flex-row items-center justify-between gap-6">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-full overflow-hidden border-2 border-rose-500 bg-white flex items-center justify-center shadow-md">
              {avatarUrl ? (
                <img src={avatarUrl} alt={dispName} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
              ) : (
                <User className="w-6 h-6 text-slate-400" />
              )}
            </div>
            <div>
              <span className="text-[10px] text-rose-500 font-extrabold uppercase tracking-widest bg-rose-50 dark:bg-rose-950 px-2 py-0.5 rounded border border-rose-100/40 dark:border-rose-900/20">Athlete PK Pro</span>
              <h3 className="text-base sm:text-lg font-black text-slate-900 dark:text-slate-101 mt-1">{dispName}</h3>
              <p className="text-[11px] text-slate-400 font-bold uppercase mt-0.5">{profile?.club || (language === "en" ? "Independent" : "Tự do")}</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-center sm:justify-end gap-x-6 gap-y-3">
            {/* ELO Rank */}
            <div className="text-center sm:text-right bg-white dark:bg-slate-950/40 p-3 rounded-2xl border border-slate-100 dark:border-slate-800/20 min-w-[90px] shadow-xs">
              <span className="text-[9px] text-slate-400 font-black uppercase tracking-wider block">{language === "en" ? "ELO Rating" : "Điểm ELO"}</span>
              <div className="text-xl font-black text-rose-600 flex items-center justify-center sm:justify-end gap-1 mt-0.5">
                <Sword className="w-4 h-4 fill-rose-500 text-rose-500" />
                <span>{myPkStats.elo}</span>
              </div>
              <div className="text-[10px] font-bold text-amber-500 mt-1 flex items-center justify-center sm:justify-end gap-0.5">
                <Flame className="w-3 h-3 fill-current text-amber-500" />
                <span>{loggedInAthlete ? (loggedInAthlete.vscPoints !== undefined ? loggedInAthlete.vscPoints : 0) : 0} VSC</span>
              </div>
            </div>

            {/* VSC Points */}
            <div className="text-center sm:text-right bg-white dark:bg-slate-950/40 p-3 rounded-2xl border border-slate-100 dark:border-slate-800/20 min-w-[90px] shadow-xs">
              <span className="text-[9px] text-slate-400 font-black uppercase tracking-wider block">{language === "en" ? "VSC Points" : "Điểm VSC"}</span>
              <div className="text-xl font-black text-amber-500 flex items-center justify-center sm:justify-end gap-1 mt-0.5">
                <Flame className="w-4 h-4 fill-amber-500 text-amber-500" />
                <span>{loggedInAthlete ? (loggedInAthlete.vscPoints !== undefined ? loggedInAthlete.vscPoints : 0) : 0}</span>
              </div>
            </div>

            {/* Record Wins/Losses */}
            <div className="text-center sm:text-right bg-white dark:bg-slate-950/40 p-3 rounded-2xl border border-slate-100 dark:border-slate-800/20 min-w-[100px] shadow-xs">
              <span className="text-[9px] text-slate-400 font-black uppercase tracking-wider block">{language === "en" ? "W / D / L Record" : "Kỷ lục T/H/B"}</span>
              <div className="text-sm font-black text-slate-800 dark:text-slate-200 mt-1">
                <span className="text-green-600">{myPkStats.wins}T</span>
                <span className="text-slate-300 mx-1">•</span>
                <span className="text-gray-500">{myPkStats.draws}H</span>
                <span className="text-slate-300 mx-1">•</span>
                <span className="text-rose-600">{myPkStats.losses}B</span>
              </div>
            </div>

            {/* Current Streak */}
            <div className="text-center sm:text-right bg-white dark:bg-slate-950/40 p-3 rounded-2xl border border-slate-100 dark:border-slate-800/20 min-w-[90px] shadow-xs">
              <span className="text-[9px] text-slate-400 font-black uppercase tracking-wider block">{language === "en" ? "Current Streak" : "Chuỗi hiện tại"}</span>
              <div className="text-sm font-black text-amber-600 dark:text-amber-500 flex items-center justify-center sm:justify-end gap-1 mt-1">
                <span>🔥</span>
                <span>{myPkStats.streak} {language === "en" ? "Wins" : "Trận thắng"}</span>
              </div>
            </div>
          </div>
        </div>

        {/* 2. Active & Pending challenges */}
        <div className="space-y-4">
          <h3 className="text-xs font-black text-slate-400 uppercase tracking-widest flex items-center gap-2">
            <Activity className="w-4 h-4 text-rose-500 animate-pulse" />
            <span>{language === "en" ? "My Active & Pending Challenges" : "Kèo Đấu Đang Hoạt Động & Chờ Tìm Đối Thủ"}</span>
          </h3>

          {activeUserPk.length === 0 ? (
            <div className="p-10 border border-dashed border-slate-200 dark:border-slate-800 rounded-3xl text-center flex flex-col items-center justify-center gap-3 bg-slate-50/20 dark:bg-slate-950/10">
              <Inbox className="w-8 h-8 text-slate-400/80" />
              <div>
                <h4 className="text-xs font-black uppercase text-slate-500 tracking-wider">Không có kèo đấu hoạt động</h4>
                <p className="text-[11px] text-slate-400 max-w-sm mt-1 leading-relaxed">
                  Bạn không có kèo đấu PK nào đang chờ hoặc đang diễn ra. Hãy ra <strong>Sảnh Đấu Trường PK</strong> để nhận kèo đấu hoặc tự tạo kèo thách đấu mới!
                </p>
              </div>
              <button
                type="button"
                onClick={() => onChangeActiveTab?.("pk_lobby")}
                className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-bold transition-all cursor-pointer shadow-xs"
              >
                {language === "en" ? "Go to PK Arena Lobby" : "Đến Sảnh Thách Đấu PK 🏟️"}
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {activeUserPk.map((challenge) => {
                const isCreator = challenge.createdBy === currentUser?.uid || challenge.challengerUid === currentUser?.uid;
                const winMechanism = challenge.winMechanism || "by_sets";
                const formattedDate = challenge.createdAt 
                  ? (typeof challenge.createdAt.toDate === "function" 
                    ? challenge.createdAt.toDate().toLocaleDateString("vi-VN", { hour: "2-digit", minute: "2-digit" })
                    : new Date(challenge.createdAt).toLocaleDateString("vi-VN", { hour: "2-digit", minute: "2-digit" }))
                  : "Vừa xong";

                return (
                  <div 
                    key={`ctrl-pk-active-${challenge.id}`}
                    className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200/80 dark:border-slate-800 p-5 flex flex-col justify-between shadow-xs hover:border-rose-200 transition-all relative overflow-hidden"
                  >
                    {/* Status Tag and Share */}
                    <div className="absolute top-4 right-4 flex items-center gap-1.5 z-10">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          const url = `${window.location.origin}${window.location.pathname}?tab=pk_lobby&subtab=lobby&challengeId=${challenge.id}`;
                          navigator.clipboard.writeText(url).then(() => {
                            showToast(language === "en" ? "Challenge link copied!" : "Đã sao chép liên kết kèo đấu!");
                          });
                        }}
                        className="p-1 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-500 dark:text-slate-400 rounded-md transition-all cursor-pointer border border-slate-200/50 dark:border-slate-800/80"
                        title={language === "en" ? "Copy share link" : "Sao chép liên kết chia sẻ"}
                      >
                        <Share2 className="w-3 h-3" />
                      </button>
                      {challenge.status === "open" ? (
                        <span className="text-[8px] font-black uppercase tracking-wider bg-rose-50 text-rose-600 border border-rose-100 px-2 py-0.5 rounded-md animate-pulse">
                          {language === "en" ? "Awaiting opponent" : "Đang tìm đối thủ"}
                        </span>
                      ) : (
                        <span className="text-[8px] font-black uppercase tracking-wider bg-indigo-50 text-indigo-600 border border-indigo-100 px-2 py-0.5 rounded-md">
                          {language === "en" ? "Accepted & Live" : "Đã nhận kèo"}
                        </span>
                      )}
                    </div>

                    <div className="flex flex-col gap-1.5">
                      <span className="text-[9px] font-bold text-slate-400 flex items-center gap-1">
                        <Calendar className="w-3 h-3" /> {formattedDate}
                      </span>
                      <h4 className="text-sm font-black text-slate-900 dark:text-slate-101 pr-16 line-clamp-1 mt-0.5">
                        {challenge.title}
                      </h4>

                      {/* Specifications Subheader block */}
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[9px] text-gray-500 font-extrabold my-2 bg-slate-50 dark:bg-slate-950/40 py-1 px-2.5 rounded-lg border border-slate-150 dark:border-slate-800/30">
                        <span className="flex items-center gap-0.5">
                          <span>🎯</span>
                          <span>{language === "en" ? "Target:" : "Mục tiêu:"}</span>
                          <span className="text-gray-800 dark:text-gray-200">
                            {getChallengeTargetLabel(challenge.targetType, challenge.targetDetail, challenge.targetName, language)}
                          </span>
                        </span>
                        <span className="text-gray-300">•</span>
                        <span>
                          {language === "en" ? "Shots/Set:" : "Số viên/Hiệp:"} <span className="text-gray-800 dark:text-gray-200">{challenge.shotsPerSet || 5}</span>
                        </span>
                        <span className="text-gray-300">•</span>
                        <span>
                          {language === "en" ? "Sets:" : "Số Hiệp:"} <span className="text-gray-800 dark:text-gray-200">{challenge.setsCount || 3}</span>
                        </span>
                      </div>

                      {challenge.vscWager && challenge.vscWager > 0 ? (
                        <div className="flex items-center gap-2 bg-amber-500/5 dark:bg-amber-950/10 border border-amber-250 dark:border-amber-900/30 rounded-xl p-2.5 mb-2 text-amber-800 dark:text-amber-450 font-black text-[11px] shadow-3xs animate-pulse">
                          <Flame className="w-4 h-4 text-amber-550 shrink-0" />
                          <span>
                            ⚡ THÁCH ĐẤU BẰNG ĐIỂM VSC: {challenge.vscWager} VSC
                          </span>
                        </div>
                      ) : null}

                      <div className="text-xs text-slate-500 mt-1 space-y-1 bg-slate-50/50 dark:bg-slate-950/10 p-2.5 rounded-xl border border-slate-100 dark:border-slate-800/10">
                        <div>{language === "en" ? "Location: " : "Địa điểm: "} <strong className="text-slate-700 dark:text-slate-300">{challenge.location}</strong></div>
                        <div>{language === "en" ? "Win Mechanism: " : "Cách phân định: "} <strong className="text-slate-700 dark:text-slate-300">
                          {winMechanism === "by_sets" 
                            ? (language === "en" ? "Set-by-set win" : "Tính theo Hiệp") 
                            : winMechanism === "by_target_shots"
                            ? (language === "en" ? `Touch target first to ${challenge.targetTouchShots || 15}` : `Chạm ${challenge.targetTouchShots || 15} viên trước`)
                            : (language === "en" ? "Cumulative points" : "Cộng tổng điểm")}
                        </strong></div>
                        <div>{language === "en" ? "Matchup: " : "Cặp Trận: "} <strong className="text-slate-700 dark:text-slate-300">
                          <span 
                            className="hover:underline hover:text-indigo-600 cursor-pointer transition-colors"
                            onClick={() => {
                              const matchingClub = systemClubs?.find(c => c.name?.trim().toLowerCase() === challenge.challengerName?.trim().toLowerCase());
                              if (matchingClub) {
                                if (onViewClubHub) onViewClubHub(matchingClub);
                                else setSelectedClubHub(matchingClub);
                              }
                            }}
                          >
                            {challenge.challengerName}
                          </span>
                          {getPlayerClubName(challenge.challengerName) && (
                            <span 
                              className="text-[10px] text-indigo-600 hover:underline cursor-pointer ml-1 font-bold font-mono" 
                              onClick={() => handleClubClick(getPlayerClubName(challenge.challengerName)!)}
                            >
                              ({getPlayerClubName(challenge.challengerName)})
                            </span>
                          )}
                          {" vs "}
                          <span 
                            className="hover:underline hover:text-indigo-600 cursor-pointer transition-colors"
                            onClick={() => {
                              if (challenge.opponentName) {
                                const matchingClub = systemClubs?.find(c => c.name?.trim().toLowerCase() === challenge.opponentName?.trim().toLowerCase());
                                if (matchingClub) {
                                  if (onViewClubHub) onViewClubHub(matchingClub);
                                  else setSelectedClubHub(matchingClub);
                                }
                              }
                            }}
                          >
                            {challenge.opponentName || "?"}
                          </span>
                          {challenge.opponentName && getPlayerClubName(challenge.opponentName) && (
                            <span 
                              className="text-[10px] text-indigo-600 hover:underline cursor-pointer ml-1 font-bold font-mono" 
                              onClick={() => handleClubClick(getPlayerClubName(challenge.opponentName)!)}
                            >
                              ({getPlayerClubName(challenge.opponentName)})
                            </span>
                          )}
                        </strong></div>
                      </div>

                      {/* Applicant requests list */}
                      {challenge.joinRequests && challenge.joinRequests.length > 0 && (
                        <div className="mt-3 bg-rose-50/50 dark:bg-rose-950/10 p-3 rounded-xl border border-rose-100/50 dark:border-rose-950/20 text-xs">
                          <div className="flex items-center gap-1 text-rose-700 dark:text-rose-400 font-black text-[10px] uppercase tracking-wider mb-2">
                            <Users className="w-3.5 h-3.5" />
                            <span>Yêu Cầu Ứng Tuyển ({challenge.joinRequests.length})</span>
                          </div>
                          <div className="space-y-2 max-h-36 overflow-y-auto pr-1">
                            {challenge.joinRequests.map((req: any) => (
                              <div key={req.uid} className="flex items-center justify-between gap-2 bg-white dark:bg-slate-800 p-2 rounded-lg border border-gray-100 dark:border-slate-750/50 shadow-3xs">
                                <div className="flex items-center gap-2 min-w-0">
                                  <div className="w-6 h-6 rounded-full overflow-hidden shrink-0 bg-slate-50">
                                    {req.avatar ? (
                                      <img src={req.avatar} alt={req.name} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                                    ) : (
                                      <User className="w-3.5 h-3.5 text-gray-400 m-auto" />
                                    )}
                                  </div>
                                  <span className="font-bold text-gray-800 dark:text-gray-200 truncate max-w-[110px]">
                                    {req.name}
                                  </span>
                                </div>
                                {isCreator ? (
                                  <div className="flex items-center gap-1 shrink-0">
                                    <button
                                      type="button"
                                      onClick={() => handleApproveJoinRequest(challenge, req)}
                                      className="bg-green-600 hover:bg-green-750 text-white text-[9px] font-bold px-2 py-1 rounded cursor-pointer transition-colors"
                                    >
                                      {language === "en" ? "Approve" : "Duyệt"}
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => handleDeclineJoinRequest(challenge, req)}
                                      className="bg-rose-100 hover:bg-rose-200 text-rose-600 dark:bg-rose-950/50 dark:text-rose-400 text-[9px] font-bold px-2 py-1 rounded cursor-pointer transition-colors"
                                    >
                                      {language === "en" ? "Decline" : "Từ chối"}
                                    </button>
                                  </div>
                                ) : (
                                  <span className="text-[9px] text-amber-600 font-bold italic">
                                    {language === "en" ? "Pending..." : "Chờ duyệt..."}
                                  </span>
                                )}
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>

                    <div className="flex justify-end gap-2.5 mt-4 pt-3 border-t border-slate-100 dark:border-slate-800/40">
                      {challenge.status === "open" && isCreator && (
                        <button
                          type="button"
                          onClick={() => {
                            setCancelChallengeId(challenge.id);
                            setCancelStep(1);
                          }}
                          className="px-3 py-1.5 bg-rose-50 hover:bg-rose-100 text-rose-600 dark:text-rose-400 dark:bg-rose-950/20 rounded-xl text-xs font-bold transition-all flex items-center gap-1 cursor-pointer border border-rose-100"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>{language === "en" ? "Cancel Challenge" : "Hủy Kèo"}</span>
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => {
                          if (challenge.status === "open") {
                            openEditModal(challenge);
                          } else {
                            if (onSelectPkChallenge) {
                              onSelectPkChallenge(challenge.id, "dashboard");
                            } else {
                              onChangeActiveTab?.("pk_lobby");
                            }
                          }
                        }}
                        className={`px-4 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer shadow-xs text-white ${
                          challenge.status === "open"
                            ? "bg-blue-600 hover:bg-blue-700 text-white"
                            : "bg-rose-600 hover:bg-rose-700 text-white"
                        }`}
                      >
                        {challenge.status === "open" ? (
                          <>
                            <span>⚙️</span>
                            <span>{language === "en" ? "Edit Challenge" : "Sửa Kèo ⚙️"}</span>
                          </>
                        ) : (
                          <>
                            <Sword className="w-3.5 h-3.5 fill-white" />
                            <span>{language === "en" ? "Enter PK Spectator" : "Vào Khán Đài PK 🏟️"}</span>
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* 3. Completed history matches */}
        <div className="space-y-4">
          <h3 className="text-xs font-black text-slate-400 uppercase tracking-widest flex items-center gap-2">
            <Clock className="w-4 h-4 text-blue-500" />
            <span>{language === "en" ? "My Completed Battle History" : "Lịch Sử Kèo Đấu Đã Hoàn Tất của Tôi"}</span>
          </h3>

          {completedUserPk.length === 0 ? (
            <div className="p-8 border border-dashed border-slate-200 dark:border-slate-800 rounded-3xl text-center text-slate-400 text-xs italic bg-slate-50/20 dark:bg-slate-950/10">
              {language === "en" ? "No completed battle records found." : "Chưa có lịch sử kèo đấu nào được ghi nhận hoàn tất."}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {completedUserPk.map((match) => {
                const chScores = match.scores?.challengerScores || [];
                const opScores = match.scores?.opponentScores || [];
                const winMechanism = match.winMechanism || "by_sets";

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

                const formattedDate = match.dateTime || match.createdAt
                  ? (typeof match.dateTime === "string" ? match.dateTime : (match.createdAt ? (typeof match.createdAt.toDate === "function" ? match.createdAt.toDate().toLocaleDateString("vi-VN", { hour: "2-digit", minute: "2-digit" }) : new Date(match.createdAt).toLocaleDateString("vi-VN", { hour: "2-digit", minute: "2-digit" })) : ""))
                  : "";

                return (
                  <div 
                    key={`ctrl-pk-hist-${match.id}`}
                    className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200/60 dark:border-slate-800/80 shadow-xs overflow-hidden flex flex-col justify-between"
                  >
                    {/* Top Bar */}
                    <div className="px-4 py-2 bg-slate-50/50 dark:bg-slate-950/30 border-b border-slate-100 dark:border-slate-800/60 flex items-center justify-between text-[9px] text-slate-400 font-bold uppercase tracking-wider">
                      <div className="flex items-center gap-1.5">
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            const url = `${window.location.origin}${window.location.pathname}?tab=pk_lobby&subtab=history&challengeId=${match.id}`;
                            navigator.clipboard.writeText(url).then(() => {
                              showToast(language === "en" ? "Match link copied!" : "Đã sao chép liên kết trận đấu!");
                            });
                          }}
                          className="p-0.5 hover:bg-slate-200 dark:hover:bg-slate-800 text-slate-500 rounded transition-all cursor-pointer border border-slate-200/45 dark:border-slate-800"
                          title={language === "en" ? "Copy share link" : "Sao chép liên kết chia sẻ"}
                        >
                          <Share2 className="w-2.5 h-2.5" />
                        </button>
                        <span>{formattedDate}</span>
                      </div>
                      <span>
                        {match.type === "solo_1v1" ? "1v1 Solo" : "Club Team"}
                        {" • "}
                        {winMechanism === "by_sets" 
                          ? (language === "en" ? "Sets" : "Tính theo Hiệp") 
                          : winMechanism === "by_target_shots"
                          ? (language === "en" ? `Touch ${match.targetTouchShots || 15}` : `Chạm ${match.targetTouchShots || 15} Viên`)
                          : (language === "en" ? "Total Points" : "Cộng tổng điểm")}
                      </span>
                    </div>

                    {/* Card Content */}
                    <div className="p-4 flex-1 flex flex-col justify-between">
                      <div>
                        <h4 className="text-xs font-black text-slate-900 dark:text-slate-101 text-center mb-1 line-clamp-1">{match.title}</h4>

                        {/* Specifications info subheader */}
                        <div className="flex flex-wrap items-center justify-center gap-x-2 gap-y-0.5 text-[9px] text-gray-500 font-extrabold mb-3 bg-slate-100/60 dark:bg-slate-950/30 py-1 px-2.5 rounded-lg border border-slate-200/50 dark:border-slate-800/30 max-w-sm mx-auto">
                          <span className="flex items-center gap-0.5">
                            <span>🎯</span>
                            <span>{language === "en" ? "Target:" : "Mục tiêu:"}</span>
                            <span className="text-gray-800 dark:text-gray-200">
                              {getChallengeTargetLabel(match.targetType, match.targetDetail, match.targetName, language)}
                            </span>
                          </span>
                          <span className="text-gray-300">•</span>
                          <span>
                            {language === "en" ? "Shots/Set:" : "Số viên/Hiệp:"} <span className="text-gray-800 dark:text-gray-200">{match.shotsPerSet || 5}</span>
                          </span>
                          <span className="text-gray-300">•</span>
                          <span>
                            {language === "en" ? "Sets:" : "Số Hiệp:"} <span className="text-gray-800 dark:text-gray-200">{match.setsCount || 3}</span>
                          </span>
                        </div>

                        {match.vscWager && match.vscWager > 0 ? (
                          <div className="flex items-center justify-center gap-1.5 bg-amber-500/5 dark:bg-amber-950/10 border border-amber-250 dark:border-amber-900/30 rounded-xl p-2 mb-3 text-amber-800 dark:text-amber-450 font-black text-[10px] shadow-3xs animate-pulse max-w-sm mx-auto">
                            <Flame className="w-3.5 h-3.5 text-amber-550 shrink-0" />
                            <span>
                              ⚡ THÁCH ĐẤU BẰNG ĐIỂM VSC: {match.vscWager} VSC
                            </span>
                          </div>
                        ) : null}
                      </div>

                      <div className="flex items-center justify-around gap-4 bg-slate-50/50 dark:bg-slate-950/10 p-3 rounded-2xl border border-slate-100 dark:border-slate-800/10">
                        {/* Challenger */}
                        <div className="flex flex-col items-center text-center w-5/12">
                          <div className="w-8 h-8 rounded-full overflow-hidden border border-slate-200 dark:border-slate-800 bg-white flex items-center justify-center shadow-xs">
                            {match.challengerAvatar ? (
                              <img src={match.challengerAvatar} alt={match.challengerName} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                            ) : (
                              <User className="w-4 h-4 text-slate-300" />
                            )}
                          </div>
                          <span className="text-[10px] font-bold mt-1 text-slate-850 dark:text-slate-250 truncate max-w-full">{match.challengerName}</span>
                          {challengerWin && (
                            <span className="text-[7px] font-black uppercase text-green-600 bg-green-50 border border-green-100 px-1 py-0.2 rounded mt-0.5">Winner</span>
                          )}
                        </div>

                        {/* Score Sum */}
                        <div className="text-center shrink-0 flex flex-col items-center">
                          <div className="font-black text-base text-slate-900 dark:text-slate-101 leading-none">
                            {isBySets ? `${chSetsWon} - ${opSetsWon}` : `${chSum} - ${opSum}`}
                          </div>
                          <span className="text-[8px] text-slate-400 font-bold uppercase mt-1">
                            {isBySets 
                              ? (language === "en" ? `Total: ${chSum}-${opSum}` : `Tổng điểm: ${chSum}-${opSum}`) 
                              : (language === "en" ? `Sets: ${chSetsWon}-${opSetsWon}` : `Số hiệp: ${chSetsWon}-${opSetsWon}`)
                            }
                          </span>
                        </div>

                        {/* Opponent */}
                        <div className="flex flex-col items-center text-center w-5/12">
                          <div className="w-8 h-8 rounded-full overflow-hidden border border-slate-200 dark:border-slate-800 bg-white flex items-center justify-center shadow-xs">
                            {match.opponentAvatar ? (
                              <img src={match.opponentAvatar} alt={match.opponentName} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                            ) : (
                              <User className="w-4 h-4 text-slate-300" />
                            )}
                          </div>
                          <span className="text-[10px] font-bold mt-1 text-slate-850 dark:text-slate-250 truncate max-w-full">{match.opponentName || "Guest"}</span>
                          {opponentWin && (
                            <span className="text-[7px] font-black uppercase text-green-600 bg-green-50 border border-green-100 px-1 py-0.2 rounded mt-0.5">Winner</span>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Footer details */}
                    <div className="px-4 py-2 bg-slate-50/50 dark:bg-slate-950/30 border-t border-slate-100 dark:border-slate-800/40 text-[10px] text-slate-500 flex items-center justify-between">
                      <span className="truncate max-w-[45%] font-medium">
                        <span className="text-slate-400">{language === "en" ? "Loc: " : "Địa điểm: "}</span>{match.location}
                      </span>
                      <div className="flex items-center gap-1.5">
                        {(currentUser?.uid === match.challengerUid || currentUser?.uid === match.opponentUid || isGlobalAdmin) && (
                          <button
                            type="button"
                            onClick={() => openUpdateVideoModal(match)}
                            className="text-[9px] font-bold text-emerald-700 dark:text-emerald-400 hover:text-emerald-900 transition-colors cursor-pointer bg-emerald-50 hover:bg-emerald-100 dark:bg-emerald-950/30 px-2 py-1 rounded border border-emerald-200 dark:border-emerald-800"
                          >
                            {language === "en" ? "Video 📹" : "Cập nhật Video 📹"}
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedDetailChallenge(match);
                          }}
                          className="text-[9px] font-black text-rose-600 dark:text-rose-400 hover:text-rose-800 dark:hover:text-rose-300 transition-colors cursor-pointer bg-rose-50 hover:bg-rose-100 dark:bg-rose-950/30 dark:hover:bg-rose-900/40 px-2.5 py-1 rounded border border-rose-200 dark:border-rose-900/40 shadow-xs"
                        >
                          {language === "en" ? "Details 👁️" : "Xem chi tiết 👁️"}
                        </button>
                        {isGlobalAdmin && (
                          <button
                            type="button"
                            onClick={() => handleCancelPkChallenge(match.id)}
                            className="text-[9px] font-bold text-rose-600 hover:text-rose-800 transition-colors cursor-pointer bg-rose-50 hover:bg-rose-100 px-2 py-1 rounded border border-rose-200"
                          >
                            {language === "en" ? "Delete 🗑️" : "Xóa 🗑️"}
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </>
  );
}
