/**
 * KÈO NÁ CAO SU: mỗi file một kèo.
 * Điểm, tỉ số, hạng do CÔNG THỨC trong sheet tính. Mã này chỉ lo sheet NHẬP ĐIỂM (gọi VĐV, tích từng viên),
 * trang xem cho khán giả và chép ảnh. Tích viên nào ghi ngay viên đó vào ĐĂNG KÝ; LƯU ĐIỂM là chốt lượt và gọi người tiếp theo.
 * Phần chấm điểm chạy bằng onEdit nên dùng được trên điện thoại và không cần cấp quyền.
 */
var SH_CD = 'CÀI ĐẶT', SH_DK = 'ĐĂNG KÝ', SH_CHAM = 'NHẬP ĐIỂM', SH_SOLO = 'SOLO', SH_KQ = 'KẾT QUẢ';
var TRUNG = '●', TRUOT = '○', CHUA = '·'; // một lượt bắn lưu thành chuỗi, ví dụ ●○●●·· là 6 viên, còn 2 viên chưa bắn
var SO_TEAM = 4, SO_VONG = 10, SO_VDV = 40, SO_O = 4, SO_VIEN = 20, SO_SOLO = 5;
var CD_DONG = 9;                 // CÀI ĐẶT: dòng đầu của bảng team và bảng vòng
var DK_DONG = 6, DK_CHI_TIET = 15; // ĐĂNG KÝ: dòng VĐV đầu tiên; cột O = chi tiết từng viên vòng 1
var O_LUU = 1, O_GOI = 4, O_LUI = 7, DONG_NUT = 3; // các ô nút ở NHẬP ĐIỂM
var DONG_TEN = 5, DONG_VIEN = 9;
var COT_NHO = 11;                // cột K (ẩn): số thứ tự VĐV đang gọi; cột L: vòng đang chấm
var MAU_TEAM = ['#DDEBF7', '#FCE4D6', '#E2EFDA', '#EADCF4'];

function onOpen() {
  SpreadsheetApp.getUi().createMenu('🎯 Kèo ná cao su')
    .addItem('Chép KẾT QUẢ thành ảnh (dán vào Zalo)', 'chepAnhKetQua')
    .addItem('Chép vùng đang chọn thành ảnh', 'chepAnhVungChon')
    .addItem('Link bảng điểm trực tiếp (cho khán giả)', 'hienLinkBangDiem')
    .addSeparator()
    .addItem('Kèo mới: xóa điểm, giữ VĐV', 'xoaDiem')
    .addItem('Kèo mới: xóa cả VĐV và điểm', 'xoaHet')
    .addToUi();
  if (typeof dungMau_ === 'function') dungMau_(); // file trống: tự dựng các sheet (DungMau.gs)
  try {
    ss_().getSheets().forEach(function (sh) { if (laSheetCham_(sh)) chuanBiOTich_(sh); });
  } catch (e) { /* đang mở chỉ xem */ }
}

function ss_() { return SpreadsheetApp.getActiveSpreadsheet(); }
function chu_(v) { return String(v === null || v === undefined ? '' : v).trim(); }
function baoLoi_(m) { var ui = SpreadsheetApp.getUi(); ui.alert('Kèo ná cao su', m, ui.ButtonSet.OK); }
/** NHẬP ĐIỂM và các bản nhân bản của nó (mỗi trọng tài một sheet). */
function laSheetCham_(sh) { return sh.getName().indexOf(SH_CHAM) >= 0; }

/** File đưa từ Excel lên chưa có ô tích: tạo một lần. */
function chuanBiOTich_(sh) {
  if (sh.getRange(DONG_NUT, O_LUU).isChecked() !== null) return;
  [O_LUU, O_GOI, O_LUI].forEach(function (c) { sh.getRange(DONG_NUT, c).insertCheckboxes(); });
  sh.getRange(DONG_VIEN, 2, SO_VIEN, 2 * SO_O).insertCheckboxes();
  anVienThua_(sh, docVong_(chu_(sh.getRange(2, 2).getValue())));
}

// ------------------------------------------------------------------ ĐỌC DỮ LIỆU
function dsVong_() {
  return ss_().getSheetByName(SH_CD).getRange(CD_DONG, 5, SO_VONG, 3).getValues().map(function (r, i) {
    return { i: i, ten: chu_(r[0]), vien: Math.min(SO_VIEN, Math.floor(Number(r[1]) || 0)), diem: Number(r[2]) || 0 };
  });
}
function docVong_(ten) {
  if (!ten) return null;
  return dsVong_().filter(function (v) { return v.ten === ten; })[0] || null;
}
/** VĐV đã đăng ký: stt là số ở cột STT, d là các lượt đã chấm. */
function dsVdv_() {
  var gt = ss_().getSheetByName(SH_DK).getRange(DK_DONG, 1, SO_VDV, DK_CHI_TIET + SO_VONG - 1).getValues();
  var ra = [];
  gt.forEach(function (r, i) {
    if (!chu_(r[1])) return;
    ra.push({ dong: DK_DONG + i, stt: Number(r[0]), ten: chu_(r[1]), team: chu_(r[2]), d: r.slice(DK_CHI_TIET - 1).map(chu_) });
  });
  return ra;
}
function nhan_(v) { return v.stt + '. ' + v.ten + (v.team ? ' (' + v.team + ')' : ''); }
function timVdv_(ds, stt) { return ds.filter(function (v) { return v.stt === stt; })[0] || null; }
function sttTuNhan_(s) { var m = /^(\d+)\./.exec(chu_(s)); return m ? Number(m[1]) : 0; }

/** Toàn bộ trạng thái của một sheet chấm, đọc một lần. */
function docSheetCham_(sh) {
  var g = sh.getRange(1, 1, DONG_VIEN + SO_VIEN - 1, COT_NHO + 1).getValues();
  var t = { sh: sh, tenVong: chu_(g[1][1]), tin: chu_(g[3][0]), o: [],
    nut: [O_LUU, O_GOI, O_LUI].filter(function (c) { return g[DONG_NUT - 1][c - 1] === true; }) };
  for (var k = 0; k < SO_O; k++) {
    var x = { k: k, nhan: chu_(g[DONG_TEN - 1][1 + 2 * k]), stt: Number(g[DONG_TEN - 1 + k][COT_NHO - 1]) || 0,
      vong: chu_(g[DONG_TEN - 1 + k][COT_NHO]), trung: [], truot: [] };
    for (var n = 0; n < SO_VIEN; n++) {
      x.trung.push(g[DONG_VIEN - 1 + n][1 + 2 * k] === true);
      x.truot.push(g[DONG_VIEN - 1 + n][2 + 2 * k] === true);
    }
    t.o.push(x);
  }
  return t;
}
/** Lượt bắn đã chấm đủ mọi viên chưa. */
function du_(chuoi, vg) { return chuoi.length === vg.vien && chuoi.indexOf(CHUA) < 0; }

// ------------------------------------------------------------------ GHI LÊN SHEET CHẤM
function nhanTin_(sh, m) { sh.getRange(4, 1).setValue(m); }
function anVienThua_(sh, vg) {
  var n = vg && vg.vien > 0 ? vg.vien : SO_VIEN;
  sh.showRows(DONG_VIEN, SO_VIEN);
  if (n < SO_VIEN) sh.hideRows(DONG_VIEN + n, SO_VIEN - n);
}
/** Đưa VĐV v (hoặc null) vào ô k, hiện lại điểm đã lưu của vòng vg nếu có. */
function dat_(sh, k, v, vg) {
  var cu = v && vg ? v.d[vg.i] : '', bang = [];
  for (var n = 0; n < SO_VIEN; n++) bang.push([cu.charAt(n) === TRUNG, cu.charAt(n) === TRUOT]);
  sh.getRange(DONG_VIEN, 2 + 2 * k, SO_VIEN, 2).setValues(bang);
  sh.getRange(DONG_TEN, 2 + 2 * k).setValue(v ? nhan_(v) : '');
  sh.getRange(DONG_TEN + k, COT_NHO, 1, 2).setValues([[v ? v.stt : '', v && vg ? vg.ten : '']]);
}

// ------------------------------------------------------------------ TỰ CHẠY KHI SỬA Ô
/**
 * Google BỎ bớt lần chạy onEdit khi sửa ô quá nhanh, nên không dựa vào từng lần sửa: mỗi lần chạy xử lý mọi thứ đang có
 * trên sheet (nút đang tích, tên và vòng vừa đổi, mọi viên đang tích), rồi nhìn lại đến khi không còn gì mới.
 */
function onEdit(ev) {
  if (!ev || !ev.range) return;
  var rg = ev.range, sh = rg.getSheet();
  if (!laSheetCham_(sh)) return;
  var r = rg.getRow(), c = rg.getColumn(), r1 = r + rg.getNumRows() - 1, c1 = c + rg.getNumColumns() - 1, cuoi = 1 + 2 * SO_O, sua = null;
  if (r1 >= DONG_VIEN && c1 >= 2 && c <= cuoi) {
    // chụp trạng thái trước khi chờ khóa, để biết ô đối diện được tích trước hay sau ô này
    sua = { r: Math.max(r, DONG_VIEN), r1: r1, c: Math.max(c, 2), c1: Math.min(c1, cuoi), truoc: sh.getRange(DONG_VIEN, 2, SO_VIEN, 2 * SO_O).getValues() };
  }
  var doiOVong = r <= 2 && r1 >= 2 && c <= 2 && c1 >= 2;
  var lock = LockService.getDocumentLock();
  if (lock && !lock.tryLock(15000)) return; // lần chạy đang giữ khóa sẽ xử lý giúp
  try {
    if (doiOVong) doiVong_(sh);
    for (var lan = 0; lan < 5; lan++) {
      var coViec = xuLy_(sh, lan ? null : sua);
      SpreadsheetApp.flush();
      if (lan && !coViec) break;
      Utilities.sleep(400);
    }
  } finally { if (lock) lock.releaseLock(); }
}

/** Xử lý mọi thứ đang chờ trên sheet chấm. Trả về true nếu có thay đổi. */
function xuLy_(sh, sua) {
  var t = docSheetCham_(sh);
  if (t.o.some(function (x) { return x.stt && x.vong !== t.tenVong; })) { doiVong_(sh); return true; }
  if (t.o.some(function (x) { return sttTuNhan_(x.nhan) !== x.stt || (x.nhan && !x.stt); })) { doiVdv_(sh); return true; }
  if (t.nut.length) {
    var viec = t.nut[0] === O_LUU ? luuDiem_ : t.nut[0] === O_GOI ? goiTiep_ : luotTruoc_;
    try { viec(sh, sua); } finally { t.nut.forEach(function (c) { sh.getRange(DONG_NUT, c).setValue(false); }); }
    return true;
  }
  return ghiDiem_(sh, sua || {}).doi;
}

/**
 * Viên n của ô x đang tích cả TRÚNG và TRƯỢT: giữ ô được tích SAU, bỏ ô kia. cu là ký hiệu đã lưu của viên đó.
 * Trọng tài sửa rất nhanh thì các lần chạy có thể trễ; không chắc ô nào sau thì để nguyên cả hai và báo, không đoán.
 */
function giuOTichSau_(sh, x, n, cu, sua) {
  var dong = DONG_VIEN + n, cT = 2 + 2 * x.k, cO = cT + 1, giuT;
  if (cu === TRUNG) giuT = false;       // đã lưu TRÚNG, ô mới là TRƯỢT
  else if (cu === TRUOT) giuT = true;
  else {
    var trongDong = sua.truoc && dong >= sua.r && dong <= sua.r1;
    var suaT = trongDong && cT >= sua.c && cT <= sua.c1, suaO = trongDong && cO >= sua.c && cO <= sua.c1;
    // lúc ô này vừa tích mà ô đối diện chưa tích thì ô đối diện là ô tích sau
    if (suaT === suaO || sua.truoc[n][(suaT ? cO : cT) - 2] === true) return;
    giuT = !suaT;
  }
  sh.getRange(dong, giuT ? cO : cT).setValue(false);
  if (giuT) x.truot[n] = false; else x.trung[n] = false;
}

/**
 * Ghi mọi viên đang tích vào ĐĂNG KÝ. Trả về { ten, thieu, diem } của từng VĐV đã ghi và danh sách lỗi.
 * sua: vùng vừa sửa (khi gọi từ onEdit). Ô đang đổi tên / đổi vòng dở thì không ghi, để không ghi nhầm sang người khác.
 */
function ghiDiem_(sh, sua) {
  var t = docSheetCham_(sh), ds = dsVdv_(), vg = docVong_(t.tenVong), kq = { t: t, ds: ds, vg: vg, xong: [], loi: [], doi: false };
  if (!vg || vg.vien < 1 || vg.diem <= 0) {
    kq.loi.push('vòng này chưa ghi SỐ VIÊN hoặc ĐIỂM MỖI VIÊN TRÚNG ở CÀI ĐẶT');
  } else {
    var dk = ss_().getSheetByName(SH_DK);
    t.o.forEach(function (x) {
      if (!x.nhan && !x.stt) {
        if (x.trung.concat(x.truot).some(function (b) { return b; })) kq.loi.push('ô VĐV ' + (x.k + 1) + ' chưa chọn tên');
        return;
      }
      var v = timVdv_(ds, x.stt);
      if (!v || sttTuNhan_(x.nhan) !== x.stt || x.vong !== vg.ten) { kq.loi.push((x.nhan || 'ô VĐV ' + (x.k + 1)) + ' chưa gọi xong, chọn lại tên'); return; }
      var s = '', trung = 0, thieu = 0, ca2 = [];
      for (var n = 0; n < vg.vien; n++) {
        if (x.trung[n] && x.truot[n]) giuOTichSau_(sh, x, n, v.d[vg.i].charAt(n), sua || {});
        if (x.trung[n] && x.truot[n]) ca2.push(n + 1);
        if (x.trung[n] === x.truot[n]) { s += CHUA; thieu++; } // chưa tích, hoặc tích cả hai
        else if (x.trung[n]) { s += TRUNG; trung++; }
        else s += TRUOT;
      }
      if (thieu === vg.vien) s = '';
      if (v.d[vg.i] !== s) { dk.getRange(v.dong, DK_CHI_TIET + vg.i).setValue(s); v.d[vg.i] = s; kq.doi = true; }
      if (ca2.length) kq.loi.push(v.ten + ' viên ' + ca2.join(', ') + ' tích cả hai ô, bỏ bớt một ô');
      kq.xong.push({ ten: v.ten, thieu: thieu, diem: trung * vg.diem });
    });
  }
  var tin = '⚠ CHƯA LƯU: ' + kq.loi.join('; ') + '.';
  if (kq.loi.length) { if (t.tin !== tin) { nhanTin_(sh, tin); kq.doi = true; } }
  else if (sua && kq.doi && t.tin.charAt(0) === '⚠') nhanTin_(sh, ''); // lời báo cũ đã hết đúng
  return kq;
}

/** Nút LƯU ĐIỂM: chốt lượt; mọi người đủ viên thì gọi lượt tiếp theo. */
function luuDiem_(sh, sua) {
  var kq = ghiDiem_(sh, sua);
  if (kq.loi.length) return;
  if (!kq.xong.length) { nhanTin_(sh, 'Chưa gọi VĐV nào. Tích GỌI TIẾP hoặc chọn tên.'); return; }
  var thieu = kq.xong.filter(function (x) { return x.thieu; });
  if (thieu.length) {
    nhanTin_(sh, '⚠ Chưa chốt: ' + thieu.map(function (x) { return x.ten + ' còn ' + x.thieu + ' viên chưa chấm'; }).join(', ') + '. Các viên đã tích vẫn được lưu.');
    return;
  }
  goi_(sh, kq, '✅ ' + kq.xong.map(function (x) { return x.ten + ' ' + x.diem + 'đ'; }).join(', ') + '. ');
}
/** Nút GỌI TIẾP: bỏ qua lượt đang mở (điểm đã tích vẫn lưu), gọi người chưa bắn. */
function goiTiep_(sh, sua) {
  var kq = ghiDiem_(sh, sua);
  if (!kq.loi.length || !kq.vg) goi_(sh, kq, '');
}

function goi_(sh, kq, dau) {
  var t = kq.t, ds = kq.ds, dung = dsVong_().filter(function (v) { return v.ten && v.vien > 0; });
  if (!dung.length || !ds.length) { nhanTin_(sh, '⚠ Chưa có vòng ở CÀI ĐẶT hoặc chưa có VĐV ở ĐĂNG KÝ.'); return; }
  var ban = dangChamNoiKhac_(sh), dangMo = {};
  t.o.forEach(function (x) { if (x.stt) dangMo[x.stt + '|' + x.vong] = true; });
  var cho = function (vg) { return ds.filter(function (v) { return !du_(v.d[vg.i], vg) && !ban[v.stt]; }); };
  var vt = 0, vg = null, con = [];
  dung.forEach(function (v, i) { if (v.ten === t.tenVong) vt = i; });
  for (var q = 0; q < dung.length && !con.length; q++) { vg = dung[(vt + q) % dung.length]; con = cho(vg); }
  if (!con.length) {
    var khac = Object.keys(ban).length && dung.some(function (v) { return ds.some(function (x) { return !du_(x.d[v.i], v); }); });
    nhanTin_(sh, dau + (khac ? 'Những người còn lại đang được chấm ở sheet khác.' : '🏁 Đã chấm hết các vòng. Xem sheet KẾT QUẢ.'));
    return;
  }
  // người đang mở dở chỉ gọi lại khi không còn ai khác
  var moiTinh = con.filter(function (v) { return !dangMo[v.stt + '|' + vg.ten]; });
  if (moiTinh.length) con = moiTinh;
  var soGoi = Math.max(1, Math.min(SO_O, Number(ss_().getSheetByName(SH_CD).getRange(7, 2).getValue()) || 2));
  // xen kẽ team: ưu tiên team chưa có người trong lượt, rồi team còn nhiều người chờ nhất
  var chon = [];
  while (chon.length < soGoi && con.length) {
    var dem = {}, daGoi = {}, tot = null;
    con.forEach(function (v) { dem[v.team] = (dem[v.team] || 0) + 1; });
    chon.forEach(function (v) { daGoi[v.team] = (daGoi[v.team] || 0) + 1; });
    con.forEach(function (v) {
      var d = dem[v.team] - 1000 * (daGoi[v.team] || 0);
      if (!tot || d > tot.d) tot = { v: v, d: d };
    });
    chon.push(tot.v);
    con = con.filter(function (v) { return v !== tot.v; });
  }
  nhoLuot_(sh, t);
  if (vg.ten !== t.tenVong) sh.getRange(2, 2).setValue(vg.ten);
  anVienThua_(sh, vg);
  for (var k = 0; k < SO_O; k++) dat_(sh, k, chon[k] || null, vg);
  nhanTin_(sh, dau + (vg.ten !== t.tenVong ? 'Sang ' + vg.ten + '. ' : '') + 'Mời ' + chon.map(function (v) { return v.ten; }).join(', ') + '.');
}
/** VĐV đang mở ở sheet NHẬP ĐIỂM khác (trọng tài khác): stt -> tên sheet. */
function dangChamNoiKhac_(sh) {
  var ra = {};
  ss_().getSheets().forEach(function (s2) {
    if (!laSheetCham_(s2) || s2.getName() === sh.getName()) return;
    docSheetCham_(s2).o.forEach(function (x) { if (x.stt) ra[x.stt] = s2.getName(); });
  });
  return ra;
}

/** Nhớ lượt vừa chấm (ô ẩn K10, L10) để nút LƯỢT TRƯỚC mở lại khi cần sửa. */
function nhoLuot_(sh, t) {
  var stt = t.o.filter(function (x) { return x.stt; }).map(function (x) { return x.stt; });
  if (stt.length) sh.getRange(10, COT_NHO, 1, 2).setValues([['#' + stt.join(','), t.tenVong]]);
}
function luotTruoc_(sh, sua) {
  var nho = sh.getRange(10, COT_NHO, 1, 2).getValues()[0], vg = docVong_(chu_(nho[1]));
  if (!chu_(nho[0]) || !vg) { nhanTin_(sh, 'Chưa có lượt trước.'); return; }
  var kq = ghiDiem_(sh, sua);
  if (kq.loi.length && kq.vg) return;
  var ban = dangChamNoiKhac_(sh);
  var ds = chu_(nho[0]).slice(1).split(',').map(function (n) { return timVdv_(kq.ds, Number(n)); }).filter(function (v) { return v && !ban[v.stt]; });
  nhoLuot_(sh, kq.t);
  sh.getRange(2, 2).setValue(vg.ten);
  anVienThua_(sh, vg);
  for (var k = 0; k < SO_O; k++) dat_(sh, k, ds[k] || null, vg);
  nhanTin_(sh, 'Mở lại lượt trước, ' + vg.ten + '. Tích lại là lưu ngay.');
}

function doiVong_(sh) {
  var t = docSheetCham_(sh), ds = dsVdv_(), vg = docVong_(t.tenVong);
  var cu = t.o.filter(function (x) { return x.stt; })[0];
  if (!vg) { nhanTin_(sh, '⚠ Chọn vòng có trong CÀI ĐẶT.'); if (cu) sh.getRange(2, 2).setValue(cu.vong); return; }
  if (cu && cu.vong === vg.ten) return;
  anVienThua_(sh, vg);
  t.o.forEach(function (x) { if (x.stt) dat_(sh, x.k, timVdv_(ds, x.stt), vg); });
  nhanTin_(sh, 'Đang chấm ' + vg.ten + '.');
}

function doiVdv_(sh) {
  var t = docSheetCham_(sh), ds = dsVdv_(), vg = docVong_(t.tenVong), tin = [], ban = null;
  t.o.forEach(function (x) {
    var stt = sttTuNhan_(x.nhan);
    if (stt === x.stt && (stt || !x.nhan)) return;
    var cu = timVdv_(ds, x.stt), moi = timVdv_(ds, stt);
    if (!moi && x.nhan) { // gõ tay tên cũng nhận nếu chỉ có một người tên đó
      var trung = ds.filter(function (v) { return v.ten.toLowerCase() === x.nhan.toLowerCase(); });
      if (trung.length === 1) moi = trung[0];
    }
    var loi = '';
    if (x.nhan && !moi) loi = 'Không có VĐV "' + x.nhan + '" trong ĐĂNG KÝ.';
    else if (moi && t.o.some(function (y) { return y.k !== x.k && y.stt === moi.stt; })) loi = moi.ten + ' đã được gọi ở ô khác.';
    else if (moi && !vg) loi = 'Chọn vòng trước.';
    else if (moi) {
      ban = ban || dangChamNoiKhac_(sh);
      if (ban[moi.stt]) loi = moi.ten + ' đang mở ở sheet ' + ban[moi.stt] + '.';
    }
    if (loi) { sh.getRange(DONG_TEN, 2 + 2 * x.k).setValue(cu ? nhan_(cu) : ''); tin.push('⚠ ' + loi); return; }
    dat_(sh, x.k, moi, vg);
    x.stt = moi ? moi.stt : 0;
    if (moi) tin.push(moi.ten + (!moi.d[vg.i] ? ': sẵn sàng chấm.' : du_(moi.d[vg.i], vg) ? ' đã chấm vòng này, tích lại để sửa.' : ': chấm tiếp phần còn dở.'));
  });
  if (vg) anVienThua_(sh, vg);
  if (tin.length) nhanTin_(sh, tin.join(' '));
}

// ------------------------------------------------------------------ KÈO MỚI
function xoaDiem() { keoMoi_(false); }
function xoaHet() { keoMoi_(true); }
function keoMoi_(caVdv) {
  var ui = SpreadsheetApp.getUi();
  if (ui.alert('Kèo ná cao su', (caVdv ? 'Xóa hết VĐV và điểm' : 'Xóa hết điểm (giữ VĐV)') + ' trong file này để làm kèo mới?\n' +
      'Muốn giữ kèo cũ thì bấm Không, rồi Tệp > Tạo bản sao trước.', ui.ButtonSet.YES_NO) !== ui.Button.YES) return;
  var dk = ss_().getSheetByName(SH_DK), vong = docVong_(dsVong_().map(function (v) { return v.ten; }).filter(String)[0]);
  dk.getRange(DK_DONG, DK_CHI_TIET, SO_VDV, SO_VONG).clearContent();
  if (caVdv) dk.getRange(DK_DONG, 2, SO_VDV, 2).clearContent();
  ss_().getSheetByName(SH_SOLO).getRange(5, 3, SO_TEAM, SO_SOLO).clearContent();
  ss_().getSheets().forEach(function (sh) {
    if (!laSheetCham_(sh)) return;
    for (var k = 0; k < SO_O; k++) dat_(sh, k, null, null);
    if (vong) { sh.getRange(2, 2).setValue(vong.ten); anVienThua_(sh, vong); }
    sh.getRange(10, COT_NHO, 1, 2).clearContent();
    nhanTin_(sh, 'Kèo mới. Tích ô bên trái GỌI TIẾP để bắt đầu.');
  });
}

// ------------------------------------------------------------------ BẢNG ĐIỂM CHO KHÁN GIẢ (chỉ xem)
/** Bật: Triển khai > Tùy chọn triển khai mới > Ứng dụng web; Thực thi: Tôi; Truy cập: Bất kỳ ai. */
function doGet() {
  try { // nhớ link của chính file này (bản sao có mã script khác nên không dùng nhầm)
    var url = ScriptApp.getService().getUrl();
    if (url) ss_().getSheetByName(SH_CD).getRange(1, 1).setNote(ScriptApp.getScriptId() + '|' + url);
  } catch (e) { /* không sao */ }
  return HtmlService.createHtmlOutput(TRANG_KEO).setTitle('Bảng điểm kèo ná cao su')
    .addMetaTag('viewport', 'width=device-width, initial-scale=1');
}

/** Dữ liệu cho trang khán giả, đọc từ sheet KẾT QUẢ. */
function duLieuKeo() {
  var kq = ss_().getSheetByName(SH_KQ), g = kq.getRange(1, 1, 12 + SO_VDV, 18).getDisplayValues();
  var goc = ss_().getSheetByName(SH_CD).getRange(CD_DONG, 2, SO_TEAM, 1).getDisplayValues().map(function (r) { return chu_(r[0]); }); // màu theo thứ tự team
  var vong = [];
  for (var c = 7; c < 7 + SO_VONG; c++) if (g[4][c]) vong.push({ c: c, ten: g[4][c] });
  var dong = function (r) { return { o: r.slice(0, 7), v: vong.map(function (x) { return r[x.c]; }), m: goc.indexOf(chu_(r[1])) >= 0 && r.laTeam ? goc.indexOf(chu_(r[1])) : goc.indexOf(chu_(r[2])) }; };
  g.slice(5, 5 + SO_TEAM).forEach(function (r) { r.laTeam = true; });
  return JSON.stringify({
    ten: g[0][0], phu: g[1][0], tt: g[2][0], vong: vong.map(function (x) { return x.ten; }),
    team: g.slice(5, 5 + SO_TEAM).filter(function (r) { return r[1]; }).map(dong),
    vdv: g.slice(12).filter(function (r) { return r[1]; }).map(dong),
    luc: Utilities.formatDate(new Date(), 'Asia/Ho_Chi_Minh', 'HH:mm:ss')
  });
}

function hienLinkBangDiem() {
  var p = String(ss_().getSheetByName(SH_CD).getRange(1, 1).getNote()).split('|');
  var url = p.length === 2 && p[0] === ScriptApp.getScriptId() ? p[1] : '';
  var html = url
    ? '<p>Gửi link này cho khán giả. Trang chỉ xem, tự cập nhật mỗi 15 giây:</p><p><a href="' + url + '" target="_blank">' + url + '</a></p>'
    : '<p>Chưa bật bảng điểm. Làm một lần cho mỗi file:</p><ol><li>Tiện ích mở rộng &gt; Apps Script.</li>' +
      '<li><b>Triển khai</b> &gt; <b>Tùy chọn triển khai mới</b>, bấm bánh răng chọn <b>Ứng dụng web</b>.</li>' +
      '<li>Thực thi với tư cách: <b>Tôi</b>. Người có quyền truy cập: <b>Bất kỳ ai</b>.</li>' +
      '<li>Bấm Triển khai, mở link hiện ra một lần, rồi bấm lại menu này.</li></ol>';
  SpreadsheetApp.getUi().showModalDialog(HtmlService.createHtmlOutput('<div style="font-family:Arial;font-size:14px">' + html + '</div>')
    .setWidth(520).setHeight(280), 'Bảng điểm trực tiếp');
}

var TRANG_KEO = '<!DOCTYPE html><html><head><base target="_top"><meta charset="utf-8"><style>' +
'body{margin:0;font-family:Arial,Helvetica,sans-serif;background:#0f1b33;color:#fff}main{max-width:900px;margin:auto;padding:14px 12px 40px}' +
'h1{font-size:22px;margin:0}#phu,#luc{font-size:13px;color:#b8c7e6;margin:4px 0}#tt{font-size:18px;font-weight:bold;color:#ffd966;margin:12px 0}' +
'#team{display:flex;gap:10px;flex-wrap:wrap}.k{flex:1 1 140px;border-radius:12px;padding:12px;color:#111;text-align:center}' +
'.k b{display:block;font-size:17px;overflow-wrap:anywhere}.k .s{font-size:44px;font-weight:bold;line-height:1.15}.k .g{font-size:13px;min-height:17px}.k.w{outline:4px solid #ffd966}' +
'h2{font-size:15px;margin:22px 0 8px;color:#ffd966}.w0{overflow-x:auto;border-radius:8px}' +
'table{border-collapse:collapse;width:100%;color:#111;font-size:14px;background:#fff}th{background:#2F5597;color:#fff;padding:7px 6px;font-size:12px}' +
'td{padding:7px 6px;border-bottom:1px solid #ccc;text-align:center;white-space:nowrap}td.t{text-align:left}' +
'</style></head><body><main><h1 id="ten">Bảng điểm kèo</h1><div id="phu"></div><div id="tt">Đang tải…</div><div id="team"></div>' +
'<h2>ĐIỂM TỪNG VÒNG</h2><div class="w0"><table id="bv"></table></div><h2>ĐÓNG GÓP CÁ NHÂN (tham khảo)</h2><div class="w0"><table id="bn"></table></div><div id="luc"></div></main><script>' +
'var M=__MAU__;function $(i){return document.getElementById(i);}' +
'function e(s){return String(s).replace(/[&<>"]/g,function(c){return{"&":"&amp;","<":"&lt;",">":"&gt;","\\"":"&quot;"}[c];});}' +
'function ve(j){var d=JSON.parse(j);$("ten").textContent=d.ten;$("phu").textContent=d.phu;$("tt").textContent=d.tt;$("luc").textContent="Cập nhật lúc "+d.luc+", tự làm mới mỗi 15 giây";' +
'$("team").innerHTML=d.team.map(function(x){return"<div class=\\"k"+(x.o[6]==="THẮNG"?" w":"")+"\\" style=\\"background:"+(M[x.m]||"#fff")+"\\"><b>"+e(x.o[1])+"</b><div class=s>"+e(x.o[3])+"</div><div class=g>"+e(x.o[6])+(x.o[4]?" · SOLO "+e(x.o[4]):"")+"</div></div>";}).join("");' +
'var h=d.vong.map(function(v){return"<th>"+e(v)+"</th>";}).join("");' +
'$("bv").innerHTML="<tr><th>TEAM</th>"+h+"<th>TỔNG</th></tr>"+d.team.map(function(x){return"<tr style=\\"background:"+(M[x.m]||"#fff")+"\\"><td class=t><b>"+e(x.o[1])+"</b></td>"+x.v.map(function(v){return"<td>"+e(v)+"</td>";}).join("")+"<td><b>"+e(x.o[3])+"</b></td></tr>";}).join("");' +
'$("bn").innerHTML="<tr><th>HẠNG</th><th>VĐV</th><th>TEAM</th><th>TỔNG</th><th>% TEAM</th><th>VIÊN TRÚNG</th>"+h+"</tr>"+d.vdv.map(function(x){return"<tr style=\\"background:"+(M[x.m]||"#fff")+"\\"><td>"+e(x.o[0])+"</td><td class=t><b>"+e(x.o[1])+"</b></td><td class=t>"+e(x.o[2])+"</td><td><b>"+e(x.o[3])+"</b></td><td>"+e(x.o[4])+"</td><td>"+e(x.o[5])+"</td>"+x.v.map(function(v){return"<td>"+e(v)+"</td>";}).join("")+"</tr>";}).join("");}' +
'function tai(){google.script.run.withSuccessHandler(ve).withFailureHandler(function(x){$("luc").textContent="Lỗi tải: "+x.message;}).duLieuKeo();}tai();setInterval(tai,15000);' +
'</script></body></html>';
TRANG_KEO = TRANG_KEO.replace('__MAU__', JSON.stringify(MAU_TEAM));

// ------------------------------------------------------------------ CHÉP THÀNH ẢNH
var CHUP_MAX_DONG = 400, CHUP_MAX_COT = 40;

/** Tự chọn đúng phần có dữ liệu của KẾT QUẢ, không cần bôi đen. */
function chepAnhKetQua() {
  var sh = ss_().getSheetByName(SH_KQ), g = sh.getRange(1, 1, 12 + SO_VDV, 7 + SO_VONG).getDisplayValues();
  var cot = 7, dong = 12;
  for (var c = 7; c < 7 + SO_VONG; c++) if (g[4][c]) cot = c + 1;
  for (var r = 12; r < g.length; r++) if (g[r][1]) dong = r + 1;
  hienAnh_(sh, sh.getRange(1, 1, dong, cot));
}
function chepAnhVungChon() {
  var sh = SpreadsheetApp.getActiveSheet(), rg = sh.getActiveRange();
  if (!rg || (rg.getNumRows() === 1 && rg.getNumColumns() === 1)) { baoLoi_('Hãy bôi đen vùng cần chụp, rồi bấm lại menu này.'); return; }
  if (rg.getNumRows() > CHUP_MAX_DONG || rg.getNumColumns() > CHUP_MAX_COT) { baoLoi_('Vùng chọn quá lớn, hãy chọn vùng nhỏ hơn.'); return; }
  hienAnh_(sh, rg);
}
function hienAnh_(sh, rg) {
  var json = JSON.stringify(duLieuChup_(sh, rg)).replace(/</g, '\\u003c');
  SpreadsheetApp.getUi().showModalDialog(HtmlService.createHtmlOutput(TRANG_CHUP.replace('__DATA__', function () { return json; }))
    .setWidth(1000).setHeight(640), 'Ảnh để dán vào Zalo');
}

function duLieuChup_(sh, rg) {
  var r0 = rg.getRow(), c0 = rg.getColumn(), nr = rg.getNumRows(), nc = rg.getNumColumns(), w = [], h = [];
  for (var c = 0; c < nc; c++) w.push(sh.isColumnHiddenByUser(c0 + c) ? 0 : sh.getColumnWidth(c0 + c));
  for (var r = 0; r < nr; r++) h.push(sh.isRowHiddenByUser(r0 + r) ? 0 : sh.getRowHeight(r0 + r));
  var bg = rg.getBackgrounds(), fc = rg.getFontColors(), v = rg.getDisplayValues();
  if (sh.getName() === SH_KQ) toMauKetQua_(sh, r0, c0, v, bg, fc);
  return {
    v: v, bg: bg, fc: fc, fw: rg.getFontWeights(), fi: rg.getFontStyles(), fs: rg.getFontSizes(),
    ha: rg.getHorizontalAlignments(), va: rg.getVerticalAlignments(),
    wr: rg.getWrapStrategies().map(function (x) { return x.map(function (y) { return String(y) === 'WRAP'; }); }),
    w: w, h: h, kq: {}, ten: sh.getName(),
    gop: rg.getMergedRanges().map(function (m) { return [m.getRow() - r0, m.getColumn() - c0, m.getNumRows(), m.getNumColumns()]; })
  };
}
/** Apps Script không đọc được màu của định dạng có điều kiện, nên tô lại. */
function toMauKetQua_(sh, r0, c0, v, bg, fc) {
  var team = sh.getRange(1, 18, 12 + SO_VDV, 1).getValues(), ten = sh.getRange(6, 2, SO_TEAM, 1).getDisplayValues();
  var thu = soTeamTheoHang_(ten), max = {};
  var vg = sh.getRange(6, 8, SO_TEAM, SO_VONG).getValues();
  for (var c = 0; c < SO_VONG; c++) max[c] = Math.max.apply(null, vg.map(function (r) { return Number(r[c]) || 0; }));
  for (var i = 0; i < v.length; i++) {
    var r = r0 + i, dau = r === 5 || r === 12;
    var t = r >= 6 && r < 6 + SO_TEAM ? thu[r - 6] : r > 12 ? Number(team[r - 1][0]) || 0 : 0;
    for (var j = 0; j < v[i].length; j++) {
      var cot = c0 + j, x = v[i][j];
      if (cot > 7 && dau && x) { bg[i][j] = '#1F3864'; fc[i][j] = '#FFFFFF'; }
      if (cot <= 7 && t) bg[i][j] = MAU_TEAM[t - 1];
      if (cot === 7 && x === 'THẮNG') { bg[i][j] = '#FFD966'; fc[i][j] = '#C00000'; }
      if (cot > 7 && r >= 6 && r < 6 + SO_TEAM && x !== '' && max[cot - 8] > 0 && Number(vg[r - 6][cot - 8]) === max[cot - 8]) { bg[i][j] = '#C6EFCE'; fc[i][j] = '#006100'; }
    }
  }
}
/** KẾT QUẢ xếp team theo hạng; màu team theo thứ tự ở CÀI ĐẶT. */
function soTeamTheoHang_(ten) {
  var goc = ss_().getSheetByName(SH_CD).getRange(CD_DONG, 2, SO_TEAM, 1).getDisplayValues().map(function (r) { return chu_(r[0]); });
  return ten.map(function (r) { return chu_(r[0]) ? goc.indexOf(chu_(r[0])) + 1 : 0; });
}

var TRANG_CHUP = '<!DOCTYPE html><html><head><base target="_top"><meta charset="utf-8"><style>' +
'body{font-family:Arial,sans-serif;margin:0;padding:10px;color:#222}' +
'.nut{display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-bottom:8px}' +
'button,a.b{font-size:14px;padding:8px 14px;border-radius:6px;border:0;background:#1F3864;color:#fff;cursor:pointer;text-decoration:none}' +
'a.b{background:#2F5597}#tb{font-size:13px;color:#555}' +
'.khung{overflow:auto;border:1px solid #ddd;max-height:520px;background:#f5f5f5}img{display:block;max-width:none}' +
'</style></head><body>' +
'<div class="nut"><button id="chep" onclick="chep()">📋 Sao chép ảnh</button><a class="b" id="tai" download="bang.png">⬇ Tải ảnh</a>' +
'<span id="tb">Đang vẽ…</span></div><div class="khung"><img id="anh" alt="Ảnh vùng đã chọn"></div>' +
'<script>var D=__DATA__;' +
'var S=2,LINE="#9E9E9E";' +
'function so(s){return /^[-+]?[\\d.,]+%?$/.test(String(s).trim());}' +
'function font(r,c){var f=(D.fi[r][c]==="italic"?"italic ":"")+(D.fw[r][c]==="bold"?"bold ":"")+(D.fs[r][c]*4/3)+"px Arial";return f;}' +
'function ngat(ctx,t,maxW){var out=[];String(t).split("\\n").forEach(function(p){var w=p.split(" "),l="";w.forEach(function(x){var th=l?l+" "+x:x;if(ctx.measureText(th).width>maxW&&l){out.push(l);l=x;}else l=th;});out.push(l);});return out;}' +
'function ve(){var nr=D.v.length,nc=D.v[0].length;' +
'var phu={},goc={};D.gop.forEach(function(m){if(m[0]<0||m[1]<0)return;goc[m[0]+","+m[1]]=m;for(var i=0;i<m[2];i++)for(var j=0;j<m[3];j++)if(i||j)phu[(m[0]+i)+","+(m[1]+j)]=1;});' +
'var c0=document.createElement("canvas").getContext("2d");var h=D.h.slice();' +
'for(var r=0;r<nr;r++){if(!h[r])continue;for(var c=0;c<nc;c++){if(!D.wr[r][c]||phu[r+","+c]||!D.v[r][c])continue;c0.font=font(r,c);var ww=D.w[c];var m=goc[r+","+c];if(m){ww=0;for(var j=0;j<m[3];j++)ww+=D.w[c+j]||0;}' +
'var n=ngat(c0,D.v[r][c],ww-8).length,lh=D.fs[r][c]*4/3*1.25,can=n*lh+6;if(!m||m[2]===1)h[r]=Math.max(h[r],can);}}' +
'var X=[0],Y=[0];for(var c=0;c<nc;c++)X.push(X[c]+D.w[c]);for(var r=0;r<nr;r++)Y.push(Y[r]+h[r]);' +
'var W=X[nc]+1,H=Y[nr]+1;var cv=document.createElement("canvas");cv.width=W*S;cv.height=H*S;var g=cv.getContext("2d");g.scale(S,S);' +
'g.fillStyle="#fff";g.fillRect(0,0,W,H);g.textBaseline="middle";' +
'for(var P=0;P<2;P++)for(var r=0;r<nr;r++){if(!h[r])continue;for(var c=0;c<nc;c++){if(!D.w[c]||phu[r+","+c])continue;' +
'var m=goc[r+","+c],x=X[c]+.5,y=Y[r]+.5,w=D.w[c],hh=h[r];if(m){w=X[Math.min(nc,c+m[3])]-X[c];hh=Y[Math.min(nr,r+m[2])]-Y[r];}' +
'var t=D.v[r][c],bg=D.bg[r][c]||"#ffffff",fc=D.fc[r][c]||"#000000",k=D.kq[String(t).trim()];' +
'if(k&&(bg.toLowerCase()==="#ffffff"||bg.toLowerCase()==="#efefef")){bg=k[0];fc=k[1];}' +
'if(P===0){g.fillStyle=bg;g.fillRect(x,y,w,hh);g.strokeStyle=LINE;g.lineWidth=1;g.strokeRect(x,y,w,hh);continue;}' +
'if(t==="")continue;var ha=String(D.ha[r][c]||"general").toLowerCase(),al=ha.indexOf("center")>=0?"center":ha.indexOf("right")>=0?"right":ha.indexOf("left")>=0?"left":(so(t)?"right":"left");' +
'var cw=w;if(!D.wr[r][c]&&!m&&al==="left"){for(var q=c+1;q<nc&&D.v[r][q]===""&&!phu[r+","+q]&&!goc[r+","+q];q++)cw+=D.w[q];}' +
'g.save();g.beginPath();g.rect(x+1,y+1,cw-2,hh-2);g.clip();g.font=font(r,c);if(k)g.font="bold "+g.font.replace("bold ","");g.fillStyle=fc;' +
'var tx=al==="center"?x+w/2:al==="right"?x+w-4:x+4;g.textAlign=al;' +
'var lines=D.wr[r][c]?ngat(g,t,w-8):[String(t).replace(/\\n/g," ")],lh=D.fs[r][c]*4/3*1.25,tot=lines.length*lh;' +
'var va=String(D.va[r][c]||"bottom").toLowerCase(),y0=va==="top"?y+3:va==="middle"?y+(hh-tot)/2:y+hh-tot-3;' +
'lines.forEach(function(l,i){g.fillText(l,tx,y0+lh*(i+.5));});g.restore();}}' +
'return cv;}' +
'var BLOB=null;' +
'try{var cv=ve();var url=cv.toDataURL("image/png");document.getElementById("anh").src=url;document.getElementById("anh").style.width=(cv.width/S)+"px";' +
'document.getElementById("tai").href=url;document.getElementById("tai").download=(D.ten||"bang")+".png";' +
'cv.toBlob(function(b){BLOB=b;});document.getElementById("tb").textContent="Bấm Sao chép ảnh rồi dán (Ctrl+V) vào Zalo. Không được thì bấm chuột phải vào ảnh → Sao chép hình ảnh.";}' +
'catch(e){document.getElementById("tb").textContent="Lỗi vẽ ảnh: "+e.message;}' +
'function chep(){var tb=document.getElementById("tb");' +
'if(!BLOB||!navigator.clipboard||!window.ClipboardItem){tb.textContent="Trình duyệt không cho chép tự động. Bấm chuột phải vào ảnh → Sao chép hình ảnh, rồi dán vào Zalo.";return;}' +
'navigator.clipboard.write([new ClipboardItem({"image/png":BLOB})]).then(function(){tb.textContent="✅ Đã chép ảnh. Sang Zalo bấm Ctrl+V để dán.";},' +
'function(){tb.textContent="Trình duyệt không cho chép tự động. Bấm chuột phải vào ảnh → Sao chép hình ảnh, rồi dán vào Zalo.";});}' +
'</script></body></html>';
