# Kiểm thử

Cần Java 11+ (cho Firebase Emulator). Không động vào database thật.

```bash
npm run test:rules   # 52 tình huống phân quyền trực tiếp trên firestore.rules
npm run test:flows   # chạy chính code service của app (src/lib/*) với Auth + Firestore Emulator
npm test             # chạy cả hai
```

`test:flows` đóng vai chủ giải, sub-admin, trọng tài, VĐV, khán giả, admin để kiểm tra:
tạo/sửa/xoá giải, nhập điểm, 2 trọng tài chấm cùng lúc, VĐV tự đăng ký và bốc thăm,
hồ sơ VĐV hệ thống, CLB, chat phòng, tin nhắn riêng, thông báo, Solo PK.

Chạy app với emulator khi phát triển: tạo `.env.local` có `VITE_USE_FIREBASE_EMULATOR=true`,
mở `npx firebase emulators:start --config firebase.test.json --only auth,firestore`, rồi `npm run dev`.
