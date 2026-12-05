import React from "react";

/** Cảnh báo khi dán link chia sẻ Facebook dạng ngắn (không nhúng được). */
export const FacebookUrlWarning: React.FC<{ url: string; language: "vi" | "en" }> = ({ url, language }) => {
  if (!url) return null;
  const isShareUrl = url.toLowerCase().includes("facebook.com/share") || 
                     url.toLowerCase().includes("fb.watch") || 
                     url.toLowerCase().includes("facebook.com/reel") ||
                     /facebook\.com\/share\/[vr]\//i.test(url);
  
  if (!isShareUrl) return null;

  return (
    <div className="mt-1 bg-amber-50 border border-amber-200 rounded-lg p-2.5 text-[10px] text-amber-800 leading-normal font-semibold">
      {language === "en" ? (
        <>
          ⚠️ <strong className="text-amber-900">Facebook Share Links not supported:</strong> Short share links (like <code>/share/v/</code> or <code>fb.watch</code>) redirect dynamic tokens and will show as <strong className="text-red-700">"VIDEO UNAVAILABLE"</strong> in the player. Please open the video in your browser and copy the full URL from the browser's address bar (e.g., <code>facebook.com/.../videos/...</code>) instead!
        </>
      ) : (
        <>
          ⚠️ <strong className="text-amber-900">Cảnh báo Link Chia Sẻ Facebook:</strong> Link chia sẻ dạng ngắn (như <code>/share/v/</code>, <code>fb.watch</code>) tự động chuyển hướng động nên sẽ bị báo <strong className="text-red-700">"VIDEO KHÔNG KHẢ DỤNG"</strong> khi nhúng. Bạn vui lòng vào thẳng video trên trình duyệt rồi sao chép đường dẫn gốc đầy đủ từ thanh địa chỉ (dạng <code>facebook.com/.../videos/mã-số...</code>) để hiển thị thành công!
        </>
      )}
    </div>
  );
};
