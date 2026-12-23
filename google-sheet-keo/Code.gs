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
    .addItem('Link chấm điểm (trọng tài) và xem điểm (khán giả)', 'hienLinkBangDiem')
    .addSeparator()
    .addItem('Kèo mới: xóa điểm, giữ VĐV', 'xoaDiem')
    .addItem('Kèo mới: xóa cả VĐV và điểm', 'xoaHet')
    .addToUi();
  if (typeof dungMau_ === 'function') dungMau_(); // file trống: tự dựng các sheet (DungMau.gs)
  try {
    ss_().getSheets().forEach(function (sh) { if (laSheetCham_(sh)) chuanBiOTich_(sh); });
    capNhatVong_(null);
    lienKet_();
    oThem_();
  } catch (e) { /* đang mở chỉ xem */ }
}

var SS_MO = null; // trang web mở một file kèo khác thì đặt vào đây
function ss_() { return SS_MO || SpreadsheetApp.getActiveSpreadsheet(); }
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
  var t = { sh: sh, tenVong: chu_(g[1][1]), tin: chu_(g[3][0]), so: Number(g[8][COT_NHO - 1]) || SO_O, o: [],
    nut: [O_LUU, O_GOI, O_LUI].filter(function (c) { return g[DONG_NUT - 1][c - 1] === true; }) };
  for (var k = 0; k < t.so; k++) {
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
/** Số VĐV mỗi lượt ghi ở CÀI ĐẶT. */
function soMoiLuot_() { return Math.max(1, Math.min(SO_O, Math.floor(Number(ss_().getSheetByName(SH_CD).getRange(7, 2).getValue())) || 2)); }
/** Số ô VĐV đang hiện trên sheet chấm (nhớ ở ô ẩn K9; trống là hiện đủ SO_O ô). */
function soHien_(sh) { return Number(sh.getRange(9, COT_NHO).getValue()) || SO_O; }
/** Hiện đúng số ô VĐV theo CÀI ĐẶT. Ô bị bớt đang có người thì lưu điểm đã tích trước rồi mới cất. */
function capSoO_(sh) {
  var cu = soHien_(sh), moi = soMoiLuot_(), k;
  if (cu === moi) return;
  if (moi < cu) {
    if (docSheetCham_(sh).o.slice(moi).some(function (x) { return x.stt || x.nhan; }) && ghiDiem_(sh, null).loi.length) return;
    for (k = moi; k < cu; k++) {
      dat_(sh, k, null, null);
      sh.getRange(DONG_VIEN, 2 + 2 * k, SO_VIEN, 2).removeCheckboxes().clearContent();
      sh.getRange(DONG_TEN, 2 + 2 * k).clearDataValidations();
      sh.getRange(8, 2 + 2 * k, 1, 2).clearContent();
      sh.getRange(DONG_TEN, 2 + 2 * k, DONG_VIEN + SO_VIEN - DONG_TEN, 2).setBackground(null).setBorder(false, false, false, false, false, false);
    }
  } else {
    var chonTen = sh.getRange(DONG_TEN, 2).getDataValidation();
    for (k = cu; k < moi; k++) {
      sh.getRange(DONG_VIEN, 2 + 2 * k, SO_VIEN, 2).insertCheckboxes();
      sh.getRange(DONG_TEN, 2 + 2 * k).setDataValidation(chonTen);
      sh.getRange(DONG_TEN, 2 + 2 * k, 1, 2).setBackground('#FFF2CC');
      sh.getRange(8, 2 + 2 * k, 1, 2).setValues([['TRÚNG', 'TRƯỢT']]).setBackgrounds([['#C6EFCE', '#FFC7CE']]);
    }
  }
  // kẻ lại khung sau cùng, vì cạnh ô bị bớt chung với ô bên cạnh
  sh.getRange(DONG_TEN, 2, DONG_VIEN + SO_VIEN - DONG_TEN, 2 * moi).setBorder(true, true, true, true, true, true, '#BFBFBF', SpreadsheetApp.BorderStyle.SOLID);
  sh.getRange(9, COT_NHO).setValue(moi);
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
  if (sh.getName() === SH_CD) { suaCaiDat_(ev); return; }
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

function suaCaiDat_(ev) {
  var lock = LockService.getDocumentLock();
  if (lock) lock.tryLock(15000);
  try {
    var o = ev.range.getSheet().getRange(18, 2);
    if (ev.range.getRow() === 18 && ev.range.getColumn() === 2) {
      var chon = KEO_MOI.indexOf(chu_(o.getValue()));
      if (chon >= 0) { xoaKeo_(chon === 1); o.setValue(''); }
      return;
    }
    capNhatVong_(ev);
    lienKet_();
    oThem_();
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

/** Nút LƯU ĐIỂM: chốt lượt; mọi người đủ viên thì chờ chọn người tiếp theo, hoặc máy gọi, tùy CÀI ĐẶT. */
function luuDiem_(sh, sua) {
  var kq = ghiDiem_(sh, sua);
  if (kq.loi.length) return;
  if (!kq.xong.length) { nhanTin_(sh, 'Chưa gọi VĐV nào. Chọn tên, hoặc tích GỌI TIẾP để máy gọi.'); return; }
  var thieu = kq.xong.filter(function (x) { return x.thieu; });
  if (thieu.length) {
    nhanTin_(sh, '⚠ Chưa chốt: ' + thieu.map(function (x) { return x.ten + ' còn ' + x.thieu + ' viên chưa chấm'; }).join(', ') + '. Các viên đã tích vẫn được lưu.');
    return;
  }
  goi_(sh, kq, '✅ ' + kq.xong.map(function (x) { return x.ten + ' ' + x.diem + 'đ'; }).join(', ') + '. ', !cachGoi_());
}
/** Nút GỌI TIẾP: bỏ qua lượt đang mở (điểm đã tích vẫn lưu), máy gọi người chưa bắn, kể cả khi đang để Tự chọn. */
function goiTiep_(sh, sua) {
  var kq = ghiDiem_(sh, sua);
  if (!kq.loi.length || !kq.vg) goi_(sh, kq, '');
}

/** tuChon: chỉ dọn các ô để trọng tài chọn người, không gọi ai. */
function goi_(sh, kq, dau, tuChon) {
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
  if (tuChon) {
    nhoLuot_(sh, t);
    if (vg.ten !== t.tenVong) sh.getRange(2, 2).setValue(vg.ten);
    anVienThua_(sh, vg);
    for (var j = 0; j < t.so; j++) dat_(sh, j, null, vg);
    nhanTin_(sh, dau + (vg.ten !== t.tenVong ? 'Sang ' + vg.ten + '. ' : '') + 'Chọn VĐV bắn tiếp. Chưa bắn: ' + con.map(function (v) { return v.ten; }).join(', ') + '.');
    return;
  }
  // người đang mở dở chỉ gọi lại khi không còn ai khác
  var moiTinh = con.filter(function (v) { return !dangMo[v.stt + '|' + vg.ten]; });
  if (moiTinh.length) con = moiTinh;
  capSoO_(sh);
  var soO = soHien_(sh), soGoi = Math.min(soO, soMoiLuot_());
  // xen kẽ team: ưu tiên team chưa có người trong lượt, rồi team còn nhiều người chờ nhất; trong team thì ngẫu nhiên hoặc theo danh sách
  var ngauNhien = cachGoi_() !== 2;
  if (ngauNhien) con.forEach(function (v) { v.so = Math.random(); });
  var chon = [];
  while (chon.length < soGoi && con.length) {
    var dem = {}, daGoi = {}, tot = null;
    con.forEach(function (v) { dem[v.team] = (dem[v.team] || 0) + 1; });
    chon.forEach(function (v) { daGoi[v.team] = (daGoi[v.team] || 0) + 1; });
    con.forEach(function (v) {
      var d = dem[v.team] - 1000 * (daGoi[v.team] || 0) + (ngauNhien ? v.so * 0.9 : 0);
      if (!tot || d > tot.d) tot = { v: v, d: d };
    });
    chon.push(tot.v);
    con = con.filter(function (v) { return v !== tot.v; });
  }
  nhoLuot_(sh, t);
  if (vg.ten !== t.tenVong) sh.getRange(2, 2).setValue(vg.ten);
  anVienThua_(sh, vg);
  for (var k = 0; k < soO; k++) dat_(sh, k, chon[k] || null, vg);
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
  for (var k = 0; k < kq.t.so; k++) dat_(sh, k, ds[k] || null, vg);
  nhanTin_(sh, 'Mở lại lượt trước, ' + vg.ten + '. Tích lại là lưu ngay.');
}

/**
 * CÀI ĐẶT vừa đổi: các sheet NHẬP ĐIỂM hiện lại đúng số viên, đổi tên vòng thì tên đang chọn đổi theo.
 * Tăng số viên thì các lượt đã chấm giữ nguyên và báo còn viên chưa chấm. Giảm số viên không xóa viên nào đã chấm.
 */
function capNhatVong_(ev) {
  var vongs = dsVong_(), rg = ev && ev.range, i = rg ? rg.getRow() - CD_DONG : -1;
  var tenCu = rg && rg.getColumn() === 5 && rg.getNumRows() === 1 && rg.getNumColumns() === 1 && vongs[i] ? chu_(ev.oldValue) : '';
  ss_().getSheets().forEach(function (sh) {
    if (!laSheetCham_(sh)) return;
    capSoO_(sh);
    var ten = chu_(sh.getRange(2, 2).getValue()), vg = vongs.filter(function (v) { return v.ten && v.ten === ten; })[0];
    if (tenCu && tenCu === ten && !vg && vongs[i].ten) {
      vg = vongs[i];
      sh.getRange(2, 2).setValue(vg.ten);
      var nho = sh.getRange(DONG_TEN, COT_NHO + 1, SO_O, 1);
      nho.setValues(nho.getValues().map(function (r) { return [chu_(r[0]) === tenCu ? vg.ten : r[0]]; }));
    }
    if (!vg && !sh.getRange(DONG_TEN, COT_NHO, SO_O, 1).getValues().some(function (r) { return r[0]; })) {
      vg = vongs.filter(function (v) { return v.ten; })[0]; // vòng đang chọn đã bị xóa
      if (vg) sh.getRange(2, 2).setValue(vg.ten);
    }
    anVienThua_(sh, vg);
  });
  // lượt đã chấm ngắn hơn số viên mới thì thêm viên chưa bắn; dài hơn mà phần thừa chưa bắn thì cắt
  var o = ss_().getSheetByName(SH_DK).getRange(DK_DONG, DK_CHI_TIET, SO_VDV, SO_VONG), gt = o.getValues();
  gt.forEach(function (r, d) {
    vongs.forEach(function (v) {
      var cu = chu_(r[v.i]), moi = cu;
      if (!cu || !v.ten || v.vien < 1) return;
      while (moi.length < v.vien) moi += CHUA;
      while (moi.length > v.vien && moi.charAt(moi.length - 1) === CHUA) moi = moi.slice(0, -1);
      if (moi !== cu) o.getCell(d + 1, v.i + 1).setValue(moi);
    });
  });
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
  xoaKeo_(caVdv);
}
/** Ô "Làm kèo mới" ở CÀI ĐẶT (B18): chọn trong danh sách là xóa, dùng được cả trên điện thoại. */
var KEO_MOI = ['Xóa điểm, giữ VĐV', 'Xóa cả VĐV và điểm'];
/** Ô "Cách gọi VĐV" ở CÀI ĐẶT (B15): sau LƯU ĐIỂM thì chờ trọng tài chọn người, hay máy gọi. */
var CACH_GOI = ['Tự chọn', 'Gọi ngẫu nhiên', 'Gọi theo danh sách'];
function cachGoi_() { return Math.max(0, CACH_GOI.indexOf(chu_(ss_().getSheetByName(SH_CD).getRange(15, 2).getValue()))); }
/** Các ô chọn ở CÀI ĐẶT do mã này tạo thêm. */
function oThem_() {
  oChon_(15, 'Cách gọi VĐV', CACH_GOI, 'Tự chọn: chốt lượt xong thì trọng tài chọn người bắn tiếp.', CACH_GOI[0]);
  oChon_(18, 'Làm kèo mới', KEO_MOI, 'Chọn là xóa ngay. Muốn giữ kèo cũ thì tạo bản sao trước.', '');
}
function oChon_(dong, ten, ds, giup, macDinh) {
  var cd = ss_().getSheetByName(SH_CD);
  if (chu_(cd.getRange(dong, 1).getValue()) === ten) return;
  cd.getRange(dong, 1).setValue(ten).setFontFamily('Arial').setFontSize(10).setFontWeight('bold');
  cd.getRange(dong, 2).setDataValidation(SpreadsheetApp.newDataValidation().requireValueInList(ds, true).setAllowInvalid(false).setHelpText(giup).build())
    .setValue(macDinh).setBackground('#FFF2CC').setFontFamily('Arial').setFontSize(10).setFontWeight('bold');
}
function xoaKeo_(caVdv) {
  var dk = ss_().getSheetByName(SH_DK), vong = docVong_(dsVong_().map(function (v) { return v.ten; }).filter(String)[0]);
  dk.getRange(DK_DONG, DK_CHI_TIET, SO_VDV, SO_VONG).clearContent();
  if (caVdv) dk.getRange(DK_DONG, 2, SO_VDV, 2).clearContent();
  ss_().getSheetByName(SH_SOLO).getRange(5, 3, SO_TEAM, SO_SOLO).clearContent();
  ss_().getSheets().forEach(function (sh) {
    if (!laSheetCham_(sh)) return;
    for (var k = 0, n = soHien_(sh); k < n; k++) dat_(sh, k, null, null);
    if (vong) { sh.getRange(2, 2).setValue(vong.ten); anVienThua_(sh, vong); }
    sh.getRange(10, COT_NHO, 1, 2).clearContent();
    nhanTin_(sh, 'Kèo mới. Chọn tên VĐV, hoặc tích GỌI TIẾP để máy gọi.');
  });
  ss_().getSheetByName(SH_CD).getRange(19, 1).setValue('✓ Đã xóa ' + (caVdv ? 'VĐV và điểm' : 'điểm') + ' lúc ' +
    Utilities.formatDate(new Date(), 'Asia/Ho_Chi_Minh', 'HH:mm dd/MM') + '.').setFontFamily('Arial').setFontSize(10).setFontColor('#006100');
}

// ------------------------------------------------------------------ TRANG WEB: CHẤM ĐIỂM (trọng tài) VÀ XEM (khán giả)
/**
 * Chỉ triển khai MỘT lần, trong file mẫu: Triển khai > Ứng dụng web; Thực thi: Tôi; Truy cập: Bất kỳ ai.
 * Mọi bản sao dùng chung trang đó, mỗi kèo có link riêng ở CÀI ĐẶT:
 *   ?cham=<mã file>&k=<khóa>  trọng tài, ghi được điểm      ?xem=<mã file>  khán giả, chỉ xem
 * Ghi chú ô B16: mã file|khóa. Ghi chú ô B17: địa chỉ trang web (đi theo khi tạo bản sao).
 */
function lienKet_() {
  var ss = ss_(), cd = ss.getSheetByName(SH_CD), id = ss.getId();
  var g = cd.getRange(16, 1, 2, 2), khoa = g.getCell(1, 2).getNote(), goc = g.getCell(2, 2).getNote();
  if (khoa.split('|')[0] !== id) { // file mới tạo bản sao: khóa riêng, không dùng khóa của file gốc
    khoa = id + '|' + Utilities.getUuid().replace(/-/g, '').slice(0, 16);
    g.getCell(1, 2).setNote(khoa);
  }
  var chuaBat = 'Chưa bật (xem menu Link chấm điểm)';
  var moi = [['Link trọng tài', goc ? goc + '?cham=' + id + '&k=' + khoa.split('|')[1] : chuaBat],
    ['Link khán giả', goc ? goc + '?xem=' + id : chuaBat]];
  if (JSON.stringify(g.getValues()) !== JSON.stringify(moi)) {
    g.setValues(moi).setFontFamily('Arial').setFontSize(10).setWrapStrategy(SpreadsheetApp.WrapStrategy.CLIP);
    cd.getRange(16, 1, 2, 1).setFontWeight('bold');
  }
}

function doGet(e) {
  var p = (e && e.parameter) || {};
  try { // nhớ địa chỉ trang trong chính file có trang này
    var url = ScriptApp.getService().getUrl(), cd = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SH_CD);
    if (/\/exec$/.test(url) && cd.getRange(17, 2).getNote() !== url) { cd.getRange(17, 2).setNote(url); lienKet_(); }
  } catch (err) { /* không sao */ }
  var trang = p.cham ? TRANG_CHAM : TRANG_KEO;
  var q = JSON.stringify({ id: String(p.cham || p.xem || ''), k: String(p.k || '') }).replace(/</g, '\\u003c');
  return HtmlService.createHtmlOutput(trang.replace('__Q__', function () { return q; }))
    .setTitle(p.cham ? 'Chấm điểm kèo ná' : 'Bảng điểm kèo ná cao su')
    .addMetaTag('viewport', 'width=device-width, initial-scale=1');
}

/** Mở file kèo theo mã. khoa khác undefined thì phải đúng khóa trọng tài. */
function moKeo_(id, khoa) {
  if (id) {
    if (!/^[\w-]{20,100}$/.test(id)) throw new Error('Link không đúng.');
    var ss;
    try { ss = SpreadsheetApp.openById(id); } catch (e) { throw new Error('Không mở được file kèo. Xin lại link.'); }
    if (![SH_CD, SH_DK, SH_KQ, SH_SOLO].every(function (t) { return ss.getSheetByName(t); })) throw new Error('Link không đúng.');
    SS_MO = ss;
  }
  if (khoa !== undefined) {
    var p = ss_().getSheetByName(SH_CD).getRange(16, 2).getNote().split('|');
    if (!khoa || p.length !== 2 || p[0] !== ss_().getId() || p[1] !== khoa) throw new Error('Link trọng tài không đúng hoặc đã đổi. Xin lại link ở sheet CÀI ĐẶT.');
  }
}

/** Dữ liệu cho trang khán giả, đọc từ sheet KẾT QUẢ. */
function duLieuKeo(id) {
  moKeo_(id);
  var kq = ss_().getSheetByName(SH_KQ), g = kq.getRange(1, 1, 12 + SO_VDV, 7 + SO_VONG).getDisplayValues();
  var goc = tenTeam_(), vong = [];
  for (var c = 7; c < 7 + SO_VONG; c++) if (g[4][c]) vong.push({ c: c, ten: g[4][c] });
  var dong = function (cotTeam) {
    return function (r) { return { o: r.slice(0, 7), v: vong.map(function (x) { return r[x.c]; }), m: goc.indexOf(chu_(r[cotTeam])) }; };
  };
  return JSON.stringify({
    ten: g[0][0], phu: g[1][0], tt: g[2][0], vong: vong.map(function (x) { return x.ten; }),
    team: g.slice(5, 5 + SO_TEAM).filter(function (r) { return r[1]; }).map(dong(1)),
    vdv: g.slice(12).filter(function (r) { return r[1]; }).map(dong(2)),
    luc: Utilities.formatDate(new Date(), 'Asia/Ho_Chi_Minh', 'HH:mm:ss')
  });
}
/** Tên team theo thứ tự ở CÀI ĐẶT (cũng là thứ tự màu). */
function tenTeam_() {
  return ss_().getSheetByName(SH_CD).getRange(CD_DONG, 2, SO_TEAM, 1).getDisplayValues().map(function (r) { return chu_(r[0]); });
}

/**
 * Trang trọng tài gọi định kỳ và mỗi khi chấm. ghi: [{ stt, ten, v: chỉ số vòng, s: chuỗi viên }];
 * may: mã máy, mo: các VĐV đang mở trên máy đó (để hai máy không gọi trùng người). Trả về trạng thái mới nhất.
 */
function chamDiem(id, khoa, may, mo, ghi) {
  moKeo_(id, khoa);
  var loi = [];
  if (ghi && ghi.length) {
    var lock = LockService.getScriptLock();
    lock.waitLock(20000);
    try { ghiTuWeb_(ghi.slice(0, 100), loi); SpreadsheetApp.flush(); } finally { lock.releaseLock(); }
  }
  var cache = CacheService.getScriptCache(), key = 'mo:' + ss_().getId(), ds = {}, gio = Date.now(), ban = [];
  try { ds = JSON.parse(cache.get(key) || '{}'); } catch (e) { ds = {}; }
  ds[String(may).slice(0, 40)] = { t: gio, mo: (mo || []).slice(0, SO_O).map(Number) };
  Object.keys(ds).forEach(function (m) {
    if (gio - ds[m].t > 60000) delete ds[m];
    else if (m !== String(may).slice(0, 40)) ban = ban.concat(ds[m].mo);
  });
  cache.put(key, JSON.stringify(ds), 120);
  var team = tenTeam_(), kq = ss_().getSheetByName(SH_KQ).getRange(1, 1, 5 + SO_TEAM, 4).getDisplayValues();
  return JSON.stringify({
    ten: kq[0][0], tt: kq[2][0], loi: loi, ban: ban,
    moi: soMoiLuot_(), goi: cachGoi_(),
    team: kq.slice(5).filter(function (r) { return r[1]; }).map(function (r) { return { ten: r[1], diem: r[3], m: team.indexOf(chu_(r[1])) }; }),
    vong: dsVong_().filter(function (v) { return v.ten && v.vien > 0; }),
    vdv: dsVdv_().map(function (v) { return { stt: v.stt, ten: v.ten, team: v.team, m: team.indexOf(v.team), d: v.d }; }),
    solo: ss_().getSheetByName(SH_SOLO).getRange(5, 1, SO_TEAM, 3 + SO_SOLO).getDisplayValues().filter(function (r) { return chu_(r[0]); })
  });
}
function ghiTuWeb_(ghi, loi) {
  var ds = dsVdv_(), vongs = dsVong_(), dk = ss_().getSheetByName(SH_DK), cham = ss_().getSheets().filter(laSheetCham_);
  ghi.forEach(function (x) {
    var v = timVdv_(ds, Number(x.stt)), vg = vongs[Number(x.v)], s = String(x.s || '');
    if (!v || v.ten !== x.ten || !vg || !vg.ten || vg.ten !== x.tv) { loi.push(x.ten + ': VĐV hoặc vòng vừa đổi, chấm lại lượt này.'); return; }
    if (s && vg) { // số viên vừa đổi ở CÀI ĐẶT: thêm viên chưa bắn, hoặc cắt phần thừa chưa bắn
      while (s.length < vg.vien) s += CHUA;
      while (s.length > vg.vien && s.charAt(s.length - 1) === CHUA) s = s.slice(0, -1);
    }
    if (!/^[●○·]*$/.test(s) || (s && s.length !== vg.vien)) { loi.push(x.ten + ': số viên của ' + vg.ten + ' vừa đổi, xem lại lượt này.'); return; }
    if (!/[●○]/.test(s)) s = '';
    dk.getRange(v.dong, DK_CHI_TIET + vg.i).setValue(s);
    v.d[vg.i] = s;
    // người này đang mở ở sheet NHẬP ĐIỂM thì cập nhật luôn các ô tích ở đó
    cham.forEach(function (sh) {
      sh.getRange(DONG_TEN, COT_NHO, SO_O, 2).getValues().forEach(function (o, k) {
        if (Number(o[0]) === v.stt && chu_(o[1]) === vg.ten) dat_(sh, k, v, vg);
      });
    });
  });
}
/** Ghi điểm SOLO của một team từ trang trọng tài. */
function chamSolo(id, khoa, team, lan, diem) {
  moKeo_(id, khoa);
  var i = tenTeam_().indexOf(String(team)), l = Number(lan), d = diem === '' ? '' : Number(diem);
  if (i < 0 || !(l >= 0 && l < SO_SOLO) || (d !== '' && !(d >= 0 && d <= 100000))) throw new Error('Điểm SOLO không đúng.');
  ss_().getSheetByName(SH_SOLO).getRange(5 + i, 3 + l).setValue(d);
  SpreadsheetApp.flush();
}

function hienLinkBangDiem() {
  lienKet_();
  var v = ss_().getSheetByName(SH_CD).getRange(16, 2, 2, 1).getValues(), e = function (u) { return '<a href="' + u + '" target="_blank">' + u + '</a>'; };
  var html = /^https:/.test(v[0][0])
    ? '<p><b>Link trọng tài</b> (ai có link này đều chấm được điểm, chỉ gửi cho trọng tài):</p><p>' + e(v[0][0]) + '</p><p><b>Link khán giả</b> (chỉ xem):</p><p>' + e(v[1][0]) + '</p>'
    : '<p>Trang web chưa bật. Làm MỘT lần trong file mẫu, các kèo tạo sau đó đều có link sẵn:</p><ol><li>Tiện ích mở rộng &gt; Apps Script.</li>' +
      '<li><b>Triển khai</b> &gt; <b>Tùy chọn triển khai mới</b>, bấm bánh răng chọn <b>Ứng dụng web</b>.</li>' +
      '<li>Thực thi với tư cách: <b>Tôi</b>. Người có quyền truy cập: <b>Bất kỳ ai</b>.</li>' +
      '<li>Bấm Triển khai, cấp quyền, rồi mở link hiện ra một lần.</li></ol>';
  SpreadsheetApp.getUi().showModalDialog(HtmlService.createHtmlOutput('<div style="font-family:Arial;font-size:14px;overflow-wrap:anywhere">' + html + '</div>')
    .setWidth(520).setHeight(320), 'Link chấm điểm và xem điểm');
}

/** Trang chấm điểm: chạm một ô để xoay vòng trống, V (trúng), X (trượt). Lưu trên máy trước, gửi lên Sheet sau, mất mạng thì tự gửi lại. */
var TRANG_CHAM = [
  "<!DOCTYPE html><html><head><base target=\"_top\"><meta charset=\"utf-8\"><style>",
  "*{box-sizing:border-box;-webkit-tap-highlight-color:transparent}",
  "body{margin:0;font-family:Arial,Helvetica,sans-serif;background:#f2f4f8;color:#111;touch-action:manipulation}",
  "header{position:sticky;top:0;z-index:2;background:#1F3864;color:#fff;padding:8px 10px}",
  "#tiso{display:flex;gap:6px;overflow-x:auto}#tiso span{flex:1 0 auto;color:#111;border-radius:6px;padding:4px 8px;font-size:14px;text-align:center}#tiso b{font-size:18px}",
  "#tt{font-size:13px;margin:6px 0 0;color:#ffd966;font-weight:bold}#luu{font-size:13px;margin-top:4px;font-weight:bold}",
  "#luu.ok{color:#a9e5b5}#luu.cho{color:#fff}#luu.loi{background:#c00000;padding:6px 8px;border-radius:6px}",
  "main{padding:10px 10px 90px;max-width:720px;margin:auto}",
  "select{width:100%;font-size:17px;font-weight:bold;padding:10px;border:2px solid #1F3864;border-radius:8px;background:#fff;color:#111}",
  "#tin{font-size:14px;font-weight:bold;color:#c00000;margin:8px 0;min-height:18px}",
  ".the{border-radius:12px;padding:10px;margin-bottom:10px}.the select{border-width:1px;font-size:16px;padding:8px}",
  ".dau{display:flex;gap:10px;align-items:center;margin-bottom:8px}.dau select{flex:1;min-width:0}.diem{font-size:30px;font-weight:bold;color:#c00000;min-width:64px;text-align:right}",
  ".vien{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:7px}",
  ".vien button{height:62px;border-radius:10px;border:2px solid #9aa5b8;background:#fff;font-size:30px;font-weight:bold;color:#9aa5b8;position:relative;padding:0;user-select:none;-webkit-user-select:none}",
  ".vien button i{position:absolute;left:6px;top:3px;font:bold 12px Arial;color:inherit}",
  ".vien button.v{background:#00a04a;border-color:#00803c;color:#fff}.vien button.x{background:#d92d3a;border-color:#a81c28;color:#fff}",
  ".con{font-size:13px;margin-top:6px;color:#333}.bo{flex:0 0 42px;height:42px;border:1px solid #1F3864;border-radius:8px;background:#fff;color:#1F3864;font-size:20px;font-weight:bold;padding:0}#cho{margin-bottom:10px}#cho p{font-size:14px;font-weight:bold;margin:0 0 8px}#cho div{display:flex;flex-wrap:wrap;gap:8px}#cho button{min-height:50px;border:2px solid #1F3864;border-radius:10px;padding:8px 14px;font-size:17px;font-weight:bold;color:#111}#cho .ngau{background:#1F3864;color:#fff}",
  "footer{position:fixed;left:0;right:0;bottom:0;background:#fff;border-top:1px solid #ccc;padding:8px 10px;display:flex;gap:8px;justify-content:center}",
  "footer button{height:54px;border:0;border-radius:10px;font-size:16px;font-weight:bold;color:#fff;background:#7f7f7f;flex:1;max-width:220px}#chot{background:#00a04a;flex:2;max-width:440px}",
  "#solo table{width:100%;border-collapse:collapse;background:#fff}#solo td,#solo th{border:1px solid #bbb;padding:6px;text-align:center;font-size:14px}#solo input{width:52px;font-size:18px;text-align:center;padding:8px 2px}",
  "</style></head><body><header><div id=\"tiso\"></div><div id=\"tt\">Đang tải…</div><div id=\"luu\" class=\"cho\"></div></header>",
  "<main><select id=\"vong\"></select><div id=\"tin\"></div><div id=\"cho\"></div><div id=\"ds\"></div><div id=\"solo\"></div></main>",
  "<footer><button id=\"lui\">Lượt trước</button><button id=\"chot\">LƯU ĐIỂM, gọi tiếp</button></footer><script>",
  "var Q=__Q__,M=__MAU__,V=\"●\",X=\"○\",T=\"·\";",
  "var D=null,kyCu=\"\",moiLai=[],vi=0,o=[],truoc=null,cho={},dangGui=false,loiMang=0,hen=null,baoMo=false,may=nho(\"may\")||Math.random().toString(36).slice(2);nho(\"may\",may);",
  "function $(i){return document.getElementById(i);}",
  "function nho(k,v){k=\"keo:\"+Q.id+\":\"+k;try{if(v===undefined)return localStorage.getItem(k);localStorage.setItem(k,v);}catch(e){}return null;}",
  "try{cho=JSON.parse(nho(\"cho\")||\"{}\")||{};}catch(e){cho={};}",
  "function el(t,c,x){var e=document.createElement(t);if(c)e.className=c;if(x!==undefined)e.textContent=x;return e;}",
  "function vong(){return D.vong.filter(function(v){return v.i===vi;})[0]||D.vong[0];}",
  "function vdv(s){return D.vdv.filter(function(v){return v.stt===s;})[0];}",
  "function chuoi(v,g){var c=cho[v.stt+\"|\"+g.i],s=c&&c.ten===v.ten&&c.tv===g.ten?c.s:v.d[g.i]||\"\";while(s.length<g.vien)s+=T;return s.slice(0,g.vien);}",
  "function du(v,g){return chuoi(v,g).indexOf(T)<0;}",
  "function dem(s,k){return s.split(k).length-1;}",
  "function tin(s){$(\"tin\").textContent=s||\"\";}",
  "function ghi(v,g,s){if(!/[●○]/.test(s))s=\"\";cho[v.stt+\"|\"+g.i]={stt:v.stt,ten:v.ten,v:g.i,tv:g.ten,s:s,n:Date.now()+Math.random()};nho(\"cho\",JSON.stringify(cho));baoLuu();clearTimeout(hen);hen=setTimeout(gui,350);}",
  "function soCho(){return Object.keys(cho).length;}",
  "function baoLuu(){var n=soCho(),e=$(\"luu\");if(!n&&!loiMang){e.className=\"ok\";e.textContent=\"✓ Đã lưu hết vào Google Sheet\";}",
  "else if(loiMang){e.className=\"loi\";e.textContent=n?\"⚠ Mất mạng: \"+n+\" lượt chưa gửi được. Điểm vẫn giữ trên máy này, máy đang tự gửi lại.\":\"⚠ Mất mạng, đang thử kết nối lại.\";}",
  "else{e.className=\"cho\";e.textContent=\"Đang lưu…\";}}",
  "function gui(){if(dangGui)return;clearTimeout(hen);dangGui=true;baoMo=false;var g=Object.keys(cho).map(function(k){return cho[k];}),xong=false;",
  "var het=setTimeout(function(){ket(new Error(\"mạng\"));},30000);",
  "function ket(loi,j){if(xong)return;xong=true;clearTimeout(het);dangGui=false;",
  "if(loi){if(/Link|file kèo/.test(loi.message)){$(\"tt\").textContent=loi.message;$(\"luu\").textContent=soCho()?soCho()+\" lượt chưa gửi được.\":\"\";$(\"luu\").className=\"loi\";return;}",
  "loiMang++;baoLuu();hen=setTimeout(gui,Math.min(15000,1500*loiMang));return;}",
  "loiMang=0;g.forEach(function(x){var k=x.stt+\"|\"+x.v;if(cho[k]&&cho[k].n===x.n)delete cho[k];});nho(\"cho\",JSON.stringify(cho));",
  "var cu=D;D=JSON.parse(j);if(!cu)batDau();ve();if(D.loi.length)tin(\"⚠ \"+D.loi.join(\" \"));else{var tr=o.filter(function(x){return D.ban.indexOf(x)>=0;}).map(vdv).filter(Boolean);if(tr.length)tin(\"⚠ Máy khác cũng đang mở \"+tr.map(function(v){return v.ten;}).join(\", \")+\". Chỉ một máy chấm người này, máy kia chọn VĐV khác.\");}baoLuu();clearTimeout(hen);hen=setTimeout(gui,soCho()||baoMo?200:12000);}",
  "google.script.run.withSuccessHandler(function(j){ket(null,j);}).withFailureHandler(function(e){ket(e);}).chamDiem(Q.id,Q.k,may,o,g);}",
  "function batDau(){var m=null;try{m=JSON.parse(nho(\"mo\")||\"null\");}catch(e){}if(m&&D.vong.some(function(v){return v.i===m.vi;})){vi=m.vi;o=m.o.filter(vdv);}else if(D.vong.length)vi=D.vong[0].i;if(!o.length){if(D.goi)goi(\"\");else tin(\"Chạm tên VĐV lên bắn.\");}}",
  "function luuMo(){nho(\"mo\",JSON.stringify({vi:vi,o:o}));baoMo=true;if(!dangGui&&!loiMang){clearTimeout(hen);hen=setTimeout(gui,150);}}",
  "function goi(dau,tuChon){if(!D.vong.length||!D.vdv.length){tin(\"Chưa có vòng ở CÀI ĐẶT hoặc chưa có VĐV ở ĐĂNG KÝ.\");return;}",
  "var p=0,g,con=[],cu=vi;D.vong.forEach(function(v,i){if(v.i===vi)p=i;});",
  "for(var q=0;q<D.vong.length&&!con.length;q++){g=D.vong[(p+q)%D.vong.length];con=D.vdv.filter(function(v){return!du(v,g)&&D.ban.indexOf(v.stt)<0;});}",
  "if(!con.length){var ai=D.vdv.some(function(v){return D.vong.some(function(x){return!du(v,x);});});tin(dau+(ai?\"Những người còn lại đang được chấm ở máy khác.\":\"Đã chấm hết các vòng.\"));return;}",
  "if(tuChon){if(o.length)truoc={vi:cu,o:o.slice()};vi=g.i;o=[];luuMo();ve();window.scrollTo(0,0);tin(dau+(g.i!==cu?\"Sang \"+g.ten+\". \":\"\")+\"Chọn VĐV bắn tiếp.\");return;}var moi=con.filter(function(v){return g.i!==cu||o.indexOf(v.stt)<0;});if(moi.length)con=moi;var c=[],nn=D.goi!==2,so={};con.forEach(function(v){so[v.stt]=nn?Math.random()*0.9:0;});",
  "while(c.length<D.moi&&con.length){var n={},d={},t=null;con.forEach(function(v){n[v.team]=(n[v.team]||0)+1;});c.forEach(function(v){d[v.team]=(d[v.team]||0)+1;});",
  "con.forEach(function(v){var x=n[v.team]-1000*(d[v.team]||0)+so[v.stt];if(!t||x>t.x)t={v:v,x:x};});c.push(t.v);con=con.filter(function(v){return v!==t.v;});}",
  "if(o.length)truoc={vi:cu,o:o.slice()};vi=g.i;o=c.map(function(v){return v.stt;});luuMo();ve();window.scrollTo(0,0);tin(dau+(g.i!==cu?\"Sang \"+g.ten+\". \":\"\")+\"Mời \"+c.map(function(v){return v.ten;}).join(\", \")+\".\");}",
  "function ve(ep){veDau();var a=document.activeElement,ky=JSON.stringify([vi,o,D.vong,D.moi,D.goi,D.vdv.map(function(v){return[v.stt,v.ten,v.team,v.m];}),D.solo,/SOLO/.test(D.tt)]);if(ky===kyCu){moiLai.forEach(function(f){f();});return;}if(!ep&&a&&/^(SELECT|INPUT)$/.test(a.tagName)){moiLai.forEach(function(f){f();});return;}kyCu=ky;moiLai=[];",
  "var s=$(\"vong\"),g=vong();s.innerHTML=\"\";D.vong.forEach(function(v){var p=el(\"option\",\"\",v.ten+\" (\"+v.vien+\" viên × \"+v.diem+\" điểm)\");p.value=v.i;s.appendChild(p);});if(!g)return;vi=g.i;s.value=vi;",
  "var t=o.filter(vdv);if(t.length!==o.length){o=t;kyCu=\"\";}var ds=$(\"ds\");ds.innerHTML=\"\";var n=Math.max(o.length,Math.min(D.moi,D.vdv.length));for(var k=0;k<n;k++)ds.appendChild(the(k,g));$(\"chot\").textContent=D.goi?\"LƯU ĐIỂM, gọi tiếp\":\"LƯU ĐIỂM\";veCho();moiLai.push(veCho);veSolo();}",
  "function veCho(){var z=$(\"cho\"),g=vong();z.innerHTML=\"\";if(o.length>=D.moi)return;var c=D.vdv.filter(function(v){return o.indexOf(v.stt)<0&&D.ban.indexOf(v.stt)<0&&!du(v,g);});if(!c.length)return;z.appendChild(el(\"p\",\"\",\"Chưa bắn \"+g.ten+\", chạm tên để chấm:\"));var b=el(\"div\");c.forEach(function(v){var n=el(\"button\",\"\",v.ten);n.type=\"button\";n.style.background=M[v.m]||\"#fff\";n.onclick=function(){if(o.length>=D.moi||o.indexOf(v.stt)>=0)return;o.push(v.stt);luuMo();tin(\"\");ve(true);};b.appendChild(n);});if(!o.length){var r=el(\"button\",\"ngau\",\"Máy gọi giúp\");r.type=\"button\";r.onclick=function(){goi(\"\");};b.appendChild(r);}z.appendChild(b);}function veDau(){$(\"tt\").textContent=D.tt;var t=$(\"tiso\");t.innerHTML=\"\";D.team.forEach(function(x){var e=el(\"span\");e.style.background=M[x.m]||\"#fff\";e.appendChild(document.createTextNode(x.ten+\" \"));e.appendChild(el(\"b\",\"\",x.diem));t.appendChild(e);});}",
  "function the(k,g){var v=vdv(o[k]),c=el(\"div\",\"the\");c.style.background=v?M[v.m]||\"#fff\":\"#fff\";var d=el(\"div\",\"dau\"),s=el(\"select\");s.setAttribute(\"aria-label\",\"Chọn VĐV\");",
  "var op=[],p=el(\"option\",\"\",\"Chọn VĐV…\");p.value=\"\";s.appendChild(p);D.vdv.forEach(function(x){if(o.indexOf(x.stt)>=0&&x!==v)return;var q=el(\"option\");q.value=x.stt;s.appendChild(q);op.push([q,x.stt]);});function nhan(){op.forEach(function(p){var x=vdv(p[1]),t=x?x.stt+\". \"+x.ten+(x.team?\" (\"+x.team+\")\":\"\")+(du(x,g)?\" ✓\":D.ban.indexOf(x.stt)>=0?\" (máy khác đang chấm)\":\"\"):\"\";if(p[0].textContent!==t)p[0].textContent=t;});}nhan();moiLai.push(nhan);s.value=v?v.stt:\"\";",
  "s.onchange=function(){if(s.value)o[k]=Number(s.value);else o.splice(k,1);o=o.filter(Boolean);luuMo();tin(\"\");s.blur();ve(true);};",
  "var diem=el(\"div\",\"diem\");d.appendChild(s);if(v){var bo=el(\"button\",\"bo\",\"✕\");bo.type=\"button\";bo.setAttribute(\"aria-label\",\"Đổi VĐV khác thay \"+v.ten);bo.onclick=function(){o.splice(o.indexOf(v.stt),1);luuMo();tin(\"Chọn VĐV khác. Điểm đã chấm của \"+v.ten+\" vẫn được giữ.\");ve(true);};d.appendChild(bo);}d.appendChild(diem);c.appendChild(d);if(!v)return c;",
  "var b=el(\"div\",\"vien\"),con=el(\"div\",\"con\"),nut=[];",
  "function hien(){v=vdv(v.stt)||v;var x=chuoi(v,g);nut.forEach(function(n,i){var h=x.charAt(i);n.className=h===V?\"v\":h===X?\"x\":\"\";n.lastChild.nodeValue=h===V?\"V\":h===X?\"X\":\"\";n.setAttribute(\"aria-label\",\"Viên \"+(i+1)+\": \"+(h===V?\"trúng\":h===X?\"trượt\":\"chưa bắn\"));});",
  "diem.textContent=dem(x,V)*g.diem;var c0=dem(x,T);con.textContent=dem(x,V)+\" trúng, \"+dem(x,X)+\" trượt\"+(c0?\", còn \"+c0+\" viên\":\", đủ viên\");}",
  "for(var i=0;i<g.vien;i++)(function(i){var n=el(\"button\");n.type=\"button\";n.appendChild(el(\"i\",\"\",i+1));n.appendChild(document.createTextNode(\"\"));",
  "n.onclick=function(){var vv=vdv(v.stt);if(!vv||vv.ten!==v.ten)return;var x=chuoi(vv,g),h=x.charAt(i);v=vv;ghi(vv,g,x.slice(0,i)+(h===T?V:h===V?X:T)+x.slice(i+1));hien();};nut.push(n);b.appendChild(n);})(i);",
  "c.appendChild(b);c.appendChild(con);hien();moiLai.push(hien);return c;}",
  "function veSolo(){var z=$(\"solo\");z.innerHTML=\"\";if(!/SOLO/.test(D.tt)||!D.solo.length)return;z.appendChild(el(\"h3\",\"\",\"Điểm SOLO (gõ điểm của cả team)\"));var b=el(\"table\"),h=el(\"tr\");h.appendChild(el(\"th\",\"\",\"TEAM\"));var cot=1;",
  "D.solo.forEach(function(r){for(var i=0;i<5;i++)if(r[2+i]!==\"\")cot=Math.max(cot,i+1);});if(/SOLO LẠI/.test(D.tt))cot=Math.min(5,cot+1);for(var i=0;i<cot;i++)h.appendChild(el(\"th\",\"\",\"LẦN \"+(i+1)));b.appendChild(h);",
  "D.solo.forEach(function(r){var t=el(\"tr\");t.appendChild(el(\"td\",\"\",r[0]));for(var i=0;i<cot;i++)(function(i){var c=el(\"td\"),n=el(\"input\");n.type=\"text\";n.inputMode=\"numeric\";n.value=r[2+i];n.setAttribute(\"aria-label\",\"SOLO \"+(i+1)+\" của \"+r[0]);",
  "n.onchange=function(){var x=n.value.trim();if(x!==\"\"&&!/^\\d+$/.test(x)){tin(\"Điểm SOLO chỉ gõ số.\");return;}tin(\"Đang lưu điểm SOLO…\");google.script.run.withSuccessHandler(function(){tin(\"Đã lưu SOLO \"+(i+1)+\" của \"+r[0]+\".\");gui();}).withFailureHandler(function(e){tin(\"⚠ CHƯA LƯU điểm SOLO của \"+r[0]+\", gõ lại. \"+e.message);}).chamSolo(Q.id,Q.k,r[0],i,x);};c.appendChild(n);t.appendChild(c);})(i);b.appendChild(t);});z.appendChild(b);}",
  "$(\"vong\").onchange=function(){vi=Number(this.value);luuMo();tin(\"\");this.blur();ve(true);};",
  "$(\"chot\").onclick=function(){if(!D)return;var g=vong(),l=o.map(vdv).filter(Boolean),c=l.filter(function(v){return!du(v,g);});",
  "if(c.length){tin(\"⚠ Chưa chốt: \"+c.map(function(v){return v.ten+\" còn \"+dem(chuoi(v,g),T)+\" viên\";}).join(\", \")+\". Các viên đã chấm vẫn được lưu.\");window.scrollTo(0,0);return;}",
  "gui();goi(l.length?\"✓ \"+l.map(function(v){return v.ten+\" \"+dem(chuoi(v,g),V)*g.diem+\"đ\";}).join(\", \")+\". \":\"\",!D.goi);};",
  "$(\"lui\").onclick=function(){if(!D)return;if(!truoc){tin(\"Chưa có lượt trước.\");return;}var t=truoc;truoc={vi:vi,o:o.slice()};vi=t.vi;o=t.o;luuMo();ve();tin(\"Mở lại lượt trước. Chạm lại là lưu ngay.\");};",
  "window.addEventListener(\"online\",function(){gui();});",
  "window.addEventListener(\"beforeunload\",function(e){if(soCho()){e.preventDefault();e.returnValue=\"\";}});",
  "gui();",
  "</script></body></html>"
].join('\n').replace('__MAU__', JSON.stringify(MAU_TEAM));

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
'var Q=__Q__,M=__MAU__;function $(i){return document.getElementById(i);}' +
'function e(s){return String(s).replace(/[&<>"]/g,function(c){return{"&":"&amp;","<":"&lt;",">":"&gt;","\\"":"&quot;"}[c];});}' +
'function ve(j){var d=JSON.parse(j);$("ten").textContent=d.ten;$("phu").textContent=d.phu;$("tt").textContent=d.tt;$("luc").textContent="Cập nhật lúc "+d.luc+", tự làm mới mỗi 15 giây";' +
'$("team").innerHTML=d.team.map(function(x){return"<div class=\\"k"+(x.o[6]==="THẮNG"?" w":"")+"\\" style=\\"background:"+(M[x.m]||"#fff")+"\\"><b>"+e(x.o[1])+"</b><div class=s>"+e(x.o[3])+"</div><div class=g>"+e(x.o[6])+(x.o[4]?" · SOLO "+e(x.o[4]):"")+"</div></div>";}).join("");' +
'var h=d.vong.map(function(v){return"<th>"+e(v)+"</th>";}).join("");' +
'$("bv").innerHTML="<tr><th>TEAM</th>"+h+"<th>TỔNG</th></tr>"+d.team.map(function(x){return"<tr style=\\"background:"+(M[x.m]||"#fff")+"\\"><td class=t><b>"+e(x.o[1])+"</b></td>"+x.v.map(function(v){return"<td>"+e(v)+"</td>";}).join("")+"<td><b>"+e(x.o[3])+"</b></td></tr>";}).join("");' +
'$("bn").innerHTML="<tr><th>HẠNG</th><th>VĐV</th><th>TEAM</th><th>TỔNG</th><th>% TEAM</th><th>VIÊN TRÚNG</th>"+h+"</tr>"+d.vdv.map(function(x){return"<tr style=\\"background:"+(M[x.m]||"#fff")+"\\"><td>"+e(x.o[0])+"</td><td class=t><b>"+e(x.o[1])+"</b></td><td class=t>"+e(x.o[2])+"</td><td><b>"+e(x.o[3])+"</b></td><td>"+e(x.o[4])+"</td><td>"+e(x.o[5])+"</td>"+x.v.map(function(v){return"<td>"+e(v)+"</td>";}).join("")+"</tr>";}).join("");}' +
'function tai(){google.script.run.withSuccessHandler(ve).withFailureHandler(function(x){$("luc").textContent="Lỗi tải: "+x.message;}).duLieuKeo(Q.id);}tai();setInterval(tai,15000);' +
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
  var team = sh.getRange(1, 18, 12 + SO_VDV, 1).getValues(), goc = tenTeam_();
  var ten = sh.getRange(6, 2, SO_TEAM, 1).getDisplayValues();
  var thu = ten.map(function (r) { return chu_(r[0]) ? goc.indexOf(chu_(r[0])) + 1 : 0; }), max = {};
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
