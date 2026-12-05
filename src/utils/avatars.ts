// Ảnh đại diện mặc định (SVG nhúng), tách riêng để không kéo cả màn hình quản lý VĐV vào bundle chính
export const AVATAR_MALE = "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'><rect width='100' height='100' fill='%23f1f5f9'/><circle cx='50' cy='38' r='20' fill='%2364748b'/><path d='M22 85c0-14 11-22 28-22s28 8 28 22z' fill='%2364748b'/></svg>";
export const AVATAR_FEMALE = "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'><rect width='100' height='100' fill='%23fdf2f8'/><circle cx='50' cy='38' r='20' fill='%23ec4899'/><path d='M22 85c0-14 11-22 28-22s28 8 28 22z' fill='%23ec4899'/></svg>";

/** Ảnh đại diện có sẵn để chọn nhanh. */
export const PRESET_AVATARS = [
  AVATAR_MALE,
  AVATAR_FEMALE
];
