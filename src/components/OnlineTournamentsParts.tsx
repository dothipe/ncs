import { ChevronLeft, ChevronRight, CloudUpload, Plus, RefreshCw, Trophy, X } from "lucide-react";

/** Hộp thoại xuất bản giải */
export function OtPublishModal(props: Record<string, any>) {
  const { activeHistoryId, creating, currentSetup, customPublishName, formatDateDMY, getTournamentStatus, handleOverwriteExisting, handlePublishNew, isPublishModalOpen, setCustomPublishName, setIsPublishModalOpen, userOwnedTournaments } = props;
  return (
    <>{isPublishModalOpen && (
        <div className="fixed inset-0 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center z-50 p-4 animate-fadeIn">
          <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-6 max-w-2xl w-full max-h-[90vh] overflow-y-auto flex flex-col gap-5 shadow-2xl relative">
            
            {/* Close Button */}
            <button 
              onClick={() => setIsPublishModalOpen(false)}
              className="absolute top-4 right-4 p-2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-full hover:bg-slate-50 dark:hover:bg-slate-800 transition-all cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            {/* Modal Header */}
            <div className="flex items-center gap-3 border-b border-slate-100 dark:border-slate-800 pb-4 pr-10">
              <div className="p-3 bg-indigo-50 dark:bg-indigo-950/40 text-indigo-600 dark:text-indigo-400 rounded-2xl shrink-0">
                <CloudUpload className="w-6 h-6 animate-bounce" />
              </div>
              <div>
                <h3 className="text-lg font-black text-slate-900 dark:text-slate-100 tracking-tight uppercase">
                  ĐĂNG GIẢI ĐẤU LÊN CLOUD
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Lựa chọn hình thức đăng tải phù hợp để tránh đồng bộ đè dữ liệu trực tuyến ngoài ý muốn.
                </p>
              </div>
            </div>

            {/* Modal Body */}
            <div className="flex flex-col gap-6 font-sans">
              
              {/* Option 1: Create New */}
              <div className="flex flex-col gap-3.5 bg-slate-50/50 dark:bg-slate-950/20 p-4 border border-slate-100 dark:border-slate-800/80 rounded-2xl">
                <div className="flex items-center gap-2">
                  <span className="w-6 h-6 rounded-full bg-indigo-100 dark:bg-indigo-950 text-indigo-600 dark:text-indigo-400 flex items-center justify-center text-xs font-black">1</span>
                  <h4 className="text-xs font-black text-slate-900 dark:text-slate-101 uppercase tracking-wider">Đăng làm Giải Đấu Trực Tuyến MỚI</h4>
                </div>
                <p className="text-xs text-slate-500 leading-relaxed pr-2">
                  Tạo một giải đấu độc lập hoàn toàn mới trên Cloud. Bảng điểm sẽ có đường link xem online riêng.
                </p>
                
                <div className="flex flex-col gap-1.5 mt-1">
                  <label className="text-[10px] uppercase font-black text-slate-400 tracking-widest">Tên hiển thị trên Cloud</label>
                  <div className="flex gap-2">
                     <input 
                       type="text"
                       value={customPublishName}
                       onChange={(e) => setCustomPublishName(e.target.value)}
                       placeholder="Nhập tên giải đấu..."
                       className="flex-1 px-3 py-2 text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-indigo-500 text-slate-800 dark:text-slate-100 font-bold"
                     />
                     <span className="bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 px-3 py-2 text-[11px] font-bold rounded-xl flex items-center shrink-0">
                       (Online Cloud)
                     </span>
                  </div>
                </div>

                <button
                  onClick={handlePublishNew}
                  disabled={creating}
                  className="mt-1.5 w-full sm:w-auto self-end px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold tracking-wide uppercase shadow-sm transition-all active:scale-95 flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  {creating ? (
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Plus className="w-3.5 h-3.5" />
                  )}
                  Xác nhận Đăng Giải Mới
                </button>
              </div>

              {/* Divider */}
              <div className="relative flex items-center justify-center -my-2.5">
                <div className="absolute inset-0 flex items-center">
                  <span className="w-full border-t border-slate-200 dark:border-slate-800" />
                </div>
                <span className="relative bg-white dark:bg-slate-900 px-3 text-[10px] font-black text-slate-400 uppercase tracking-widest">HOẶC GHI ĐÈ GIẢI ĐÃ CÓ</span>
              </div>

              {/* Option 2: Overwrite Existing user owned */}
              <div className="flex flex-col gap-3">
                <div className="flex items-center gap-2">
                  <span className="w-6 h-6 rounded-full bg-indigo-100 dark:bg-indigo-950 text-indigo-600 dark:text-indigo-400 flex items-center justify-center text-xs font-black">2</span>
                  <h4 className="text-xs font-black text-slate-900 dark:text-slate-101 uppercase tracking-wider">Cập Nhật / Ghi Đè Lên Giải Cloud Đang Có</h4>
                </div>
                
                <p className="text-xs text-slate-500 leading-relaxed pr-2">
                  Chọn một trong các giải đấu Cloud dưới đây do bạn làm chủ để ghi đè cấu hình và điểm số hiện tại từ máy lên.
                </p>

                {/* Direct quick overwrite for current active Cloud tournament */}
                {activeHistoryId && activeHistoryId.startsWith("tour-") && (
                  <div className="p-4 bg-amber-500/15 dark:bg-amber-505/5 border border-amber-500/30 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-left">
                    <div className="flex flex-col gap-0.5">
                      <span className="text-[10px] font-black text-amber-600 dark:text-amber-400 uppercase tracking-wider flex items-center gap-1">
                        🌟 GIẢI ĐANG HOẠT ĐỘNG
                      </span>
                      <strong className="text-xs font-black text-slate-900 dark:text-slate-101 uppercase">{currentSetup.matchName}</strong>
                      <span className="text-[9px] text-slate-400">ID: {activeHistoryId}</span>
                    </div>
                    <button
                      onClick={() => handleOverwriteExisting(activeHistoryId, currentSetup.matchName)}
                      disabled={creating}
                      className="px-4 py-2 bg-amber-500 hover:bg-amber-600 text-white rounded-xl text-xs font-extrabold uppercase tracking-wide transition-all active:scale-95 flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50 shadow-md"
                    >
                      <RefreshCw className="w-3.5 h-3.5" />
                      Xác nhận ghi đè giải đấu và load ra ngoài trang chủ
                    </button>
                  </div>
                )}

                {userOwnedTournaments.length === 0 ? (
                  <div className="py-6 text-center border-2 border-dashed border-slate-200 dark:border-slate-800 rounded-2xl flex flex-col items-center justify-center text-slate-400 dark:text-slate-600">
                    <Trophy className="w-6 h-6 mb-1 text-slate-300 dark:text-slate-700" />
                    <span className="text-xs font-bold uppercase tracking-wider">Không tìm thấy giải đấu của bạn trên Cloud</span>
                    <p className="text-[10px] mt-0.5">Bạn hãy lựa chọn tạo giải đấu MỚI ở phía trên.</p>
                  </div>
                ) : (
                  <div className="flex flex-col gap-2 max-h-[220px] overflow-y-auto pr-1 border border-slate-150 dark:border-slate-800 rounded-2xl p-2 bg-slate-50/20 dark:bg-slate-950/10">
                    {userOwnedTournaments.map((t, idx) => {
                      const status = getTournamentStatus(t.startDate, t.endDate);
                      let sLabel = "ĐANG BẮN";
                      let sColor = "bg-emerald-500";
                      if (status === "upcoming") {
                        sLabel = "SẮP DIỄN RA";
                        sColor = "bg-blue-500";
                      } else if (status === "ended") {
                        sLabel = "ĐÃ KẾT THÚC";
                        sColor = "bg-slate-400";
                      }

                      return (
                        <div 
                          key={`user-owned-${t.id}-${idx}`}
                          className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3 bg-white dark:bg-slate-900 border border-slate-155 dark:border-slate-800 rounded-xl hover:border-indigo-455 dark:hover:border-indigo-400/30 transition-all shadow-xs"
                        >
                          <div className="flex flex-col gap-1 truncate text-left">
                            <span className="text-xs font-black text-slate-900 dark:text-slate-101 truncate flex items-center gap-2">
                              <span className={`w-2 h-2 rounded-full ${sColor}`} />
                              {t.matchName}
                            </span>
                            <span className="text-[10px] font-semibold text-slate-450 dark:text-slate-400 flex items-center gap-1">
                              {t.startDate ? `📅 Lịch: ${formatDateDMY(t.startDate)}${t.endDate ? ` - ${formatDateDMY(t.endDate)}` : ""}` : `Trạng thái: ${sLabel}`}
                            </span>
                          </div>

                          <button
                            onClick={() => handleOverwriteExisting(t.id, t.matchName)}
                            disabled={creating}
                            className="sm:self-center px-3.5 py-2 bg-amber-500 hover:bg-amber-600 text-white rounded-xl text-[10px] font-black uppercase tracking-wider transition-all active:scale-95 flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
                          >
                            <RefreshCw className="w-3.5 h-3.5" />
                            Xác nhận ghi đè giải đấu và load ra ngoài trang chủ
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
            
            {/* Modal Footer */}
            <div className="border-t border-slate-100 dark:border-slate-800 pt-4 flex justify-end">
              <button
                onClick={() => setIsPublishModalOpen(false)}
                className="px-4 py-2 border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-xl text-xs font-bold text-slate-705 dark:text-slate-300 transition-all cursor-pointer"
              >
                Đóng lại
              </button>
            </div>

          </div>
        </div>
      )}</>
  );
}

/** Danh sách giải trực tuyến */
export function OtTournamentLists(props: Record<string, any>) {
  const { featuredDragProps, featuredScrollRef, filteredTournaments, getTournamentStatus, getViewCount, isDesktop, language, loading, mostViewedDragProps, mostViewedScrollRef, onGoToManageTournaments, renderTournamentCard, scrollContainer, sentinelRef, tabFilter, visibleCount } = props;
  return (
    <>{loading ? (
        <div className="flex flex-col items-center justify-center py-20 gap-3 font-sans">
          <RefreshCw className="w-8 h-8 text-indigo-500 animate-spin" />
          <p className="text-xs text-slate-500">
            {language === "en" ? "Syncing online tournament data..." : "Đang tải đồng bộ dữ liệu giải đấu online..."}
          </p>
        </div>
      ) : filteredTournaments.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-16 text-center border-2 border-dashed border-slate-200 dark:border-slate-800 rounded-3xl p-6 font-sans">
          <Trophy className="w-10 h-10 text-slate-300 dark:text-slate-700 mb-2.5" />
          <h4 className="text-sm font-extrabold text-slate-700 dark:text-slate-300 uppercase tracking-wide">
            {language === "en" ? "Empty / Unconfigured" : "Trống / Không cấu hình"}
          </h4>
          <p className="text-xs text-slate-400 max-w-xs mt-1">
            {language === "en"
              ? "No online tournaments found. Sign in and click 'Publish Tournament to Cloud' above to bring your local tournament online!"
              : "Không tìm thấy giải đấu trực tuyến nào. Đăng nhập và nhấp vào \"Đăng giải đấu lên Cloud\" ở trên để đưa giải đấu nội bộ của bạn trực tuyến!"}
          </p>
        </div>
      ) : tabFilter !== "all" ? (
        <div className="flex flex-col gap-8 font-sans">
          <div>
            <div className="flex items-center mb-4 mt-2 select-none">
              <div className="bg-red-600 text-white font-extrabold uppercase text-xs sm:text-sm px-4 py-2 rounded-r-lg relative flex items-center shadow-md">
                <span className="mr-1">
                  {tabFilter === "active" 
                    ? (language === "en" ? "Active Tournaments" : "Giải đang diễn ra")
                    : tabFilter === "followed"
                    ? (language === "en" ? "Followed Tournaments" : "Giải đang theo dõi")
                    : (language === "en" ? "All Tournaments" : "Tất cả giải đấu")
                  }
                </span>
                <div className="absolute right-0 top-0 bottom-0 w-3 bg-red-600 transform skew-x-12 translate-x-1.5 rounded-r-md -z-10" />
              </div>
              <div className="flex-1 h-[2px] bg-red-600/20 dark:bg-red-600/30 ml-4" />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-4">
              {filteredTournaments.slice(0, visibleCount).map((tour, idx) => renderTournamentCard(tour, `filter-card-${tour.id}-${idx}`))}
            </div>

            {/* Sentinel for infinite scroll */}
            {filteredTournaments.length > visibleCount && (
              <div ref={sentinelRef} className="h-12 w-full flex items-center justify-center mt-6">
                <RefreshCw className="w-5 h-5 text-indigo-500 animate-spin" />
              </div>
            )}
          </div>
        </div>
      ) : (
        <div className="flex flex-col gap-8 font-sans">
          
          {/* Section 1: GIẢI ĐẤU NỔI BẬT */}
          {(() => {
            const featuredList = filteredTournaments.filter(tour => {
              const status = getTournamentStatus(tour.startDate, tour.endDate);
              return status === "active" || status === "upcoming";
            });
            const displayFeatured = [...featuredList];
            if (displayFeatured.length < 8) {
              const remaining = filteredTournaments.filter(t => !displayFeatured.some(d => d.id === t.id));
              displayFeatured.push(...remaining.slice(0, 8 - displayFeatured.length));
            }
            const finalFeatured = displayFeatured.slice(0, 8);

            return (
              <div>
                <div className="flex items-center justify-between mb-4 mt-2 select-none">
                  <div className="flex items-center flex-1">
                    <div className="bg-red-600 text-white font-extrabold uppercase text-xs sm:text-sm px-4 py-2 rounded-r-lg relative flex items-center shadow-md">
                      <span className="mr-1">{language === "en" ? "Featured Tournaments" : "Giải đấu nổi bật"}</span>
                      <div className="absolute right-0 top-0 bottom-0 w-3 bg-red-600 transform skew-x-12 translate-x-1.5 rounded-r-md -z-10" />
                    </div>
                    <div className="flex-1 h-[2px] bg-red-600/20 dark:bg-red-600/30 ml-4" />
                  </div>

                  {finalFeatured.length > 0 && (
                    <div className="flex items-center gap-1.5 ml-3">
                      <button
                        type="button"
                        onClick={() => scrollContainer(featuredScrollRef, "left")}
                        className="p-1.5 rounded-full bg-slate-200/80 hover:bg-slate-300 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 transition-all cursor-pointer shadow-sm active:scale-95"
                        title={language === "en" ? "Scroll left" : "Cuộn sang trái"}
                      >
                        <ChevronLeft className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => scrollContainer(featuredScrollRef, "right")}
                        className="p-1.5 rounded-full bg-slate-200/80 hover:bg-slate-300 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 transition-all cursor-pointer shadow-sm active:scale-95"
                        title={language === "en" ? "Scroll right" : "Cuộn sang phải"}
                      >
                        <ChevronRight className="w-4 h-4" />
                      </button>
                    </div>
                  )}
                </div>
                
                {/* 1 Hàng Ngang - Horizontal Scroll Row for both Mobile and Web with Mouse Drag */}
                <div
                  ref={featuredScrollRef}
                  {...featuredDragProps}
                  className="flex overflow-x-auto gap-4 pb-4 pt-1 cursor-grab active:cursor-grabbing select-none [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden scroll-smooth px-1"
                >
                  {finalFeatured.map((tour, idx) => (
                    <div key={`featured-wrap-${tour.id}-${idx}`} className="w-[280px] sm:w-[320px] shrink-0 snap-center">
                      {renderTournamentCard(tour, `featured-card-${tour.id}-${idx}`)}
                    </div>
                  ))}
                </div>
              </div>
            );
          })()}

          {/* Section 2: GIẢI NHIỀU NGƯỜI XEM */}
          {(() => {
            const mostViewedList = [...filteredTournaments]
              .sort((a, b) => getViewCount(b) - getViewCount(a))
              .slice(0, 8);

            return (
              <div>
                <div className="flex items-center justify-between mb-4 mt-2 select-none">
                  <div className="flex items-center flex-1">
                    <div className="bg-red-600 text-white font-extrabold uppercase text-xs sm:text-sm px-4 py-2 rounded-r-lg relative flex items-center shadow-md">
                      <span className="mr-1">{language === "en" ? "Most Viewed" : "Giải nhiều người xem"}</span>
                      <div className="absolute right-0 top-0 bottom-0 w-3 bg-red-600 transform skew-x-12 translate-x-1.5 rounded-r-md -z-10" />
                    </div>
                    <div className="flex-1 h-[2px] bg-red-600/20 dark:bg-red-600/30 ml-4" />
                  </div>

                  {mostViewedList.length > 0 && (
                    <div className="flex items-center gap-1.5 ml-3">
                      <button
                        type="button"
                        onClick={() => scrollContainer(mostViewedScrollRef, "left")}
                        className="p-1.5 rounded-full bg-slate-200/80 hover:bg-slate-300 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 transition-all cursor-pointer shadow-sm active:scale-95"
                        title={language === "en" ? "Scroll left" : "Cuộn sang trái"}
                      >
                        <ChevronLeft className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => scrollContainer(mostViewedScrollRef, "right")}
                        className="p-1.5 rounded-full bg-slate-200/80 hover:bg-slate-300 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 transition-all cursor-pointer shadow-sm active:scale-95"
                        title={language === "en" ? "Scroll right" : "Cuộn sang phải"}
                      >
                        <ChevronRight className="w-4 h-4" />
                      </button>
                    </div>
                  )}
                </div>
                
                {/* 1 Hàng Ngang - Horizontal Scroll Row for both Mobile and Web with Mouse Drag */}
                <div
                  ref={mostViewedScrollRef}
                  {...mostViewedDragProps}
                  className="flex overflow-x-auto gap-4 pb-4 pt-1 cursor-grab active:cursor-grabbing select-none [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden scroll-smooth px-1"
                >
                  {mostViewedList.map((tour, idx) => (
                    <div key={`mostviewed-wrap-${tour.id}-${idx}`} className="w-[280px] sm:w-[320px] shrink-0 snap-center">
                      {renderTournamentCard(tour, `mostviewed-card-${tour.id}-${idx}`)}
                    </div>
                  ))}
                </div>
              </div>
            );
          })()}

          {/* Section 3: TẤT CẢ GIẢI ĐẤU */}
          <div>
            <div className="flex items-center mb-4 mt-2 select-none">
              <div className="bg-red-600 text-white font-extrabold uppercase text-xs sm:text-sm px-4 py-2 rounded-r-lg relative flex items-center shadow-md">
                <span className="mr-1">{language === "en" ? "All Tournaments" : "Tất cả giải đấu"}</span>
                <div className="absolute right-0 top-0 bottom-0 w-3 bg-red-600 transform skew-x-12 translate-x-1.5 rounded-r-md -z-10" />
              </div>
              <div className="flex-1 h-[2px] bg-red-600/20 dark:bg-red-600/30 ml-4" />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-4">
              {filteredTournaments.slice(0, visibleCount).map((tour, idx) => renderTournamentCard(tour, `all-card-${tour.id}-${idx}`))}
            </div>

            {/* Sentinel for infinite scroll */}
            {filteredTournaments.length > visibleCount && visibleCount < (isDesktop ? 160 : 60) && (
              <div ref={sentinelRef} className="h-12 w-full flex items-center justify-center mt-6">
                <RefreshCw className="w-5 h-5 text-indigo-500 animate-spin" />
              </div>
            )}

            {/* Xem thêm button */}
            <div className="mt-8 flex justify-center pb-2">
              <button
                onClick={onGoToManageTournaments}
                className="px-6 py-2.5 bg-indigo-650 hover:bg-indigo-700 text-white rounded-xl text-xs font-black uppercase tracking-wider shadow-md hover:shadow-lg transition-all flex items-center justify-center gap-1.5 cursor-pointer hover:scale-105 active:scale-95 border border-indigo-700"
              >
                <Trophy className="w-4 h-4 text-yellow-400 animate-pulse" />
                {language === "en" ? "See more...." : "Xem thêm...."}
              </button>
            </div>
          </div>

        </div>
      )}</>
  );
}
