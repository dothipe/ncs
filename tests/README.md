# Kiểm thử Firestore rules

Chạy bằng Firebase Emulator (cần Java 11+):

```bash
npm i -D firebase-tools @firebase/rules-unit-testing
npx firebase emulators:exec --only firestore --project demo-vsc "node tests/firestore-rules.test.mjs"
```

Bộ test kiểm tra quyền của khán giả, người dùng thường, chủ giải, sub-admin, trọng tài và admin
trên giải đấu, VĐV hệ thống, CLB, PK, thông báo và chat.
