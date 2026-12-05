/** Danh sách quốc gia hay dùng khi tạo hồ sơ VĐV. */
export const PRESET_COUNTRIES = [
  { code: "VN", name: "Việt Nam", emoji: "🇻🇳" },
  { code: "TH", name: "Thái Lan", emoji: "🇹🇭" },
  { code: "LA", name: "Lào", emoji: "🇱🇦" },
  { code: "KH", name: "Campuchia", emoji: "🇰🇭" },
  { code: "SG", name: "Singapore", emoji: "🇸🇬" },
  { code: "MY", name: "Malaysia", emoji: "🇲🇾" },
  { code: "ID", name: "Indonesia", emoji: "🇮🇩" },
  { code: "JP", name: "Nhật Bản", emoji: "🇯🇵" },
  { code: "KR", name: "Hàn Quốc", emoji: "🇰🇷" },
  { code: "US", name: "Hoa Kỳ", emoji: "🇺🇸" },
  { code: "OTHER", name: "Khác (Tự nhập)", emoji: "🌐" }
];

/** Cờ emoji của quốc gia theo mã; không có thì trả về 🌐. */
export const getCountryEmoji = (code: string) => {
  const found = PRESET_COUNTRIES.find(c => c.code === code);
  return found ? found.emoji : "🌐";
};
