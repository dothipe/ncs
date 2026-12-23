/**
 * PHẦN MỀM TỔ CHỨC GIẢI NÁ CAO SU TRÊN GOOGLE SHEET
 * Dán toàn bộ file này vào Apps Script (Tiện ích mở rộng > Apps Script), thay cho nội dung có sẵn.
 */
/**
 * BỘ MÁY TÍNH ĐIỂM (không đụng tới Google Sheet, chỉ tính toán).
 * Dùng chung cho sheet nội dung, trang nhập điểm và bảng điểm trực tiếp.
 */
var KQ_DI_TIEP = 'ĐI TIẾP';
var KQ_LOAI = 'LOẠI';
var KQ_CAN_SOLO = 'CẦN SOLO';
var KQ_SOLO_LAI = 'SOLO LẠI';
var KQ_CHUA_NHAP = 'CHƯA NHẬP';
var CHE_DO_LAY_HET = 'LẤY HẾT';

/** Đổi giá trị ô thành số, ô trống hoặc chữ không phải số thành null. */
function soHoa_(v) {
  if (v === null || v === undefined || v === '') return null;
  if (typeof v === 'number') return isFinite(v) ? v : null;
  var s = String(v).trim().replace(',', '.');
  if (s === '') return null;
  var n = Number(s);
  return isFinite(n) ? n : null;
}

/** Số người đi tiếp: trống = không loại, 0.5 hoặc "50%" = theo phần trăm (làm tròn lên). */
function soNguoiDiTiep_(n, soNguoiThi) {
  if (n === null || n === undefined || n === '') return null;
  if (typeof n === 'string') {
    var s = n.trim();
    if (s === '') return null;
    if (s.charAt(s.length - 1) === '%') {
      var p = soHoa_(s.slice(0, -1));
      return p === null ? null : Math.ceil(soNguoiThi * p / 100 - 1e-9);
    }
    n = soHoa_(s);
    if (n === null) return null;
  }
  if (n > 0 && n < 1) return Math.ceil(soNguoiThi * n - 1e-9);
  return Math.floor(n);
}

/** Điểm một vòng của một dòng: cá nhân 1 cột, đồng đội cộng các VĐV. null nếu chưa nhập gì. */
function diemVong_(vong) {
  if (!vong) return null;
  var tong = null;
  for (var i = 0; i < vong.parts.length; i++) {
    var x = soHoa_(vong.parts[i]);
    if (x !== null) tong = (tong || 0) + x;
  }
  return tong;
}

/**
 * Phân xử nhóm bằng điểm ở ranh giới bằng SOLO rồi SOLO LẠI.
 * nhom: danh sách {row, solo, solo2}; choTrong: số suất còn lại cho nhóm.
 * Trả về map index dòng -> kết quả.
 */
function phanXuSolo_(nhom, choTrong) {
  var kq = {};
  var thieuSolo = nhom.some(function (x) { return x.solo === null; });
  if (thieuSolo) {
    nhom.forEach(function (x) { kq[x.i] = KQ_CAN_SOLO; });
    return kq;
  }
  nhom.forEach(function (x) {
    var tren = 0, bang = 0;
    nhom.forEach(function (y) {
      if (y.solo > x.solo) tren++;
      else if (y.solo === x.solo) bang++;
    });
    if (tren + bang <= choTrong) { kq[x.i] = KQ_DI_TIEP; return; }
    if (tren >= choTrong) { kq[x.i] = KQ_LOAI; return; }
    // vẫn hòa sau solo: xét SOLO LẠI trong nhóm cùng điểm solo
    var nhom2 = nhom.filter(function (y) { return y.solo === x.solo; });
    var cho2 = choTrong - tren;
    if (nhom2.some(function (y) { return y.solo2 === null; })) { kq[x.i] = KQ_SOLO_LAI; return; }
    var tren2 = 0, bang2 = 0;
    nhom2.forEach(function (y) {
      if (y.solo2 > x.solo2) tren2++;
      else if (y.solo2 === x.solo2) bang2++;
    });
    if (tren2 + bang2 <= cho2) kq[x.i] = KQ_DI_TIEP;
    else if (tren2 >= cho2) kq[x.i] = KQ_LOAI;
    else kq[x.i] = KQ_SOLO_LAI; // vẫn hòa: bắn tiếp rồi sửa tay số SOLO LẠI
  });
  return kq;
}

/**
 * Tính cả nội dung.
 * cauHinh: {rounds:[{name, from, n, mode}], tiebreak, prizes:[[tu, den, ten]]}
 * dong: [{id, bo, sc:[{parts:[...], solo, solo2}]}]  (sc theo thứ tự vòng)
 * Trả về {dong:[{vong:[{diem, xet, kq}], tong, vongDat, hang, giai}], vong:[{thi, daNhap, chuaNhap, canSolo, diTiep, tomTat}]}
 */
function tinhNoiDung_(cauHinh, dong) {
  var vongs = cauHinh.rounds;
  var nV = vongs.length;
  var kqDong = dong.map(function () { return { vong: [], tong: null, vongDat: '', hang: '', giai: '', sau: -1 }; });
  var tomTat = [];
  var duocThi = dong.map(function (d) { return !d.bo; });

  for (var r = 0; r < nV; r++) {
    var cfg = vongs[r];
    var tu = soHoa_(cfg.from);
    var tuIdx = tu === null ? r : Math.max(0, Math.min(r, Math.floor(tu) - 1));
    var thi = [], daNhap = [];
    for (var i = 0; i < dong.length; i++) {
      var o = { diem: null, xet: null, kq: '' };
      kqDong[i].vong[r] = o;
      if (!duocThi[i]) continue;
      thi.push(i);
      o.diem = diemVong_(dong[i].sc[r]);
      if (o.diem === null) { o.kq = KQ_CHUA_NHAP; continue; }
      var x = 0;
      for (var k = tuIdx; k <= r; k++) x += diemVong_(dong[i].sc[k]) || 0;
      o.xet = x;
      daNhap.push(i);
      kqDong[i].sau = r;
    }
    var laVongCuoi = r === nV - 1;
    var N = soNguoiDiTiep_(cfg.n, thi.length);
    var canSolo = 0;
    if (N === null) {
      daNhap.forEach(function (i) { kqDong[i].vong[r].kq = laVongCuoi ? '' : KQ_DI_TIEP; });
    } else {
      var xetCua = function (i) { return kqDong[i].vong[r].xet; };
      // nhóm bằng điểm ở ranh giới
      var nhomRanhGioi = {};
      daNhap.forEach(function (i) {
        var x = xetCua(i), hang = 1, bang = 0;
        daNhap.forEach(function (j) {
          var y = xetCua(j);
          if (y > x) hang++;
          else if (y === x) bang++;
        });
        var o = kqDong[i].vong[r];
        if (hang + bang - 1 <= N) o.kq = KQ_DI_TIEP;
        else if (hang > N) o.kq = KQ_LOAI;
        else if (String(cfg.mode || '').trim().toUpperCase() === CHE_DO_LAY_HET) o.kq = KQ_DI_TIEP;
        else {
          var key = String(x);
          if (!nhomRanhGioi[key]) nhomRanhGioi[key] = { cho: N - (hang - 1), ds: [] };
          var sc = dong[i].sc[r] || {};
          nhomRanhGioi[key].ds.push({ i: i, solo: soHoa_(sc.solo), solo2: soHoa_(sc.solo2) });
        }
      });
      Object.keys(nhomRanhGioi).forEach(function (key) {
        var g = nhomRanhGioi[key];
        var p = phanXuSolo_(g.ds, g.cho);
        Object.keys(p).forEach(function (i) {
          kqDong[i].vong[r].kq = p[i];
          if (p[i] === KQ_CAN_SOLO || p[i] === KQ_SOLO_LAI) canSolo++;
        });
      });
    }
    var diTiep = 0;
    for (var t = 0; t < dong.length; t++) {
      var ok = duocThi[t] && kqDong[t].vong[r].kq === KQ_DI_TIEP;
      if (ok) diTiep++;
      duocThi[t] = ok;
    }
    var chuaNhap = thi.length - daNhap.length;
    var txt = thi.length + ' người thi';
    txt += chuaNhap ? ' · còn ' + chuaNhap + ' chưa nhập' : (thi.length ? ' · đủ điểm' : '');
    if (canSolo) txt += ' · ' + canSolo + ' cần solo';
    if (!laVongCuoi && thi.length && !chuaNhap && !canSolo) txt += ' · ' + diTiep + ' đi tiếp';
    tomTat.push({ ten: cfg.name, thi: thi.length, daNhap: daNhap.length, chuaNhap: chuaNhap, canSolo: canSolo, diTiep: diTiep, tomTat: txt });
  }

  // ----- xếp hạng chung cuộc
  var tb = soHoa_(cauHinh.tiebreak);
  var xep = [];
  for (var i = 0; i < dong.length; i++) {
    var kd = kqDong[i];
    var tong = null;
    for (var r = 0; r < nV; r++) {
      var dv = kd.vong[r].diem;
      if (dv !== null) tong = (tong || 0) + dv;
    }
    kd.tong = tong;
    if (dong[i].bo || kd.sau < 0) continue;
    var s = kd.sau;
    kd.vongDat = vongs[s].name;
    var sc = dong[i].sc[s] || {};
    var phu = tb === null ? null : diemVong_(dong[i].sc[Math.floor(tb) - 1]);
    xep.push({ i: i, k: [s, kd.vong[s].xet, nz_(soHoa_(sc.solo)), nz_(soHoa_(sc.solo2)), nz_(phu)] });
  }
  xep.sort(function (a, b) {
    for (var q = 0; q < a.k.length; q++) if (a.k[q] !== b.k[q]) return b.k[q] - a.k[q];
    return 0;
  });
  for (var p = 0; p < xep.length; p++) {
    var hang = p + 1;
    if (p > 0 && xep[p].k.join('|') === xep[p - 1].k.join('|')) hang = kqDong[xep[p - 1].i].hang;
    kqDong[xep[p].i].hang = hang;
  }
  var giai = cauHinh.prizes || [];
  kqDong.forEach(function (kd) {
    if (kd.hang === '') return;
    for (var g = 0; g < giai.length; g++) {
      if (kd.hang >= giai[g][0] && kd.hang <= giai[g][1]) { kd.giai = giai[g][2]; break; }
    }
  });
  return { dong: kqDong, vong: tomTat };
}

function nz_(v) { return v === null ? -1e15 : v; }

/** Đọc chuỗi giải "1:GIẢI NHẤT; 2:GIẢI NHÌ; 3-5:GIẢI BA" thành [[1,1,'GIẢI NHẤT'],...]. */
function docGiai_(s) {
  if (!s) return [];
  return String(s).split(/[;\n]/).map(function (p) {
    var m = p.match(/^\s*(\d+)\s*(?:-\s*(\d+))?\s*:\s*(.+?)\s*$/);
    if (!m) return null;
    return [Number(m[1]), Number(m[2] || m[1]), m[3]];
  }).filter(function (x) { return x; });
}

/**
 * Xếp thứ tự bốc thăm sao cho người cùng team cách xa nhau.
 * ds: [{key, team}] -> trả về ds đã xếp.
 */
/**
 * Chia số trống cho người chưa có số sao cho người cùng team / CLB không có số liền kề
 * (khi còn xếp được) và cách nhau càng xa càng tốt; vẫn ngẫu nhiên mỗi lần bốc.
 * cho: [{team}], soTrong: các số còn trống (tăng dần), teamTheoSo: {số đã có: team}.
 * Trả về mảng số, cùng thứ tự với cho. Team trống hoặc TỰ DO coi như mỗi người một team.
 */
var PHAT_KHOANG_CACH = [0, 1000, 40, 12, 5, 2, 1]; // phạt khi 2 người cùng team cách nhau 1..6 số

function khoaTeam_(team, rieng) {
  var t = String(team === null || team === undefined ? '' : team).trim().toUpperCase();
  return (t === '' || t === 'TỰ DO') ? '#' + rieng : t;
}

function chiaSoTachTeam_(cho, soTrong, teamTheoSo, ngauNhien) {
  ngauNhien = ngauNhien || Math.random;
  var W = PHAT_KHOANG_CACH.length - 1;
  var N = soTrong.length ? soTrong[soTrong.length - 1] : 0;
  Object.keys(teamTheoSo || {}).forEach(function (k) { if (+k > N) N = +k; });
  var o = new Array(N + W + 2); // o[số] = khóa team
  Object.keys(teamTheoSo || {}).forEach(function (k) { o[+k] = khoaTeam_(teamTheoSo[k], 'co' + k); });

  // nhóm người chờ theo team, xáo trộn trong nhóm
  var nhom = {}, khoa = cho.map(function (x, i) { return khoaTeam_(x.team, 'cho' + i); });
  khoa.forEach(function (k, i) { (nhom[k] = nhom[k] || []).push(i); });
  var dsK = Object.keys(nhom);
  dsK.forEach(function (k) {
    var g = nhom[k];
    for (var i = g.length - 1; i > 0; i--) { var j = Math.floor(ngauNhien() * (i + 1)); var t = g[i]; g[i] = g[j]; g[j] = t; }
  });
  var con = {}, han = {}, buoc = {};
  dsK.forEach(function (k) {
    con[k] = nhom[k].length; buoc[k] = N / nhom[k].length;
    han[k] = ngauNhien() * buoc[k];
  });

  // 1) xếp tham lam: mỗi ô trống chọn team "đến hạn" sớm nhất, không trùng team ô bên cạnh
  var tamThoi = {}; // số -> khóa
  soTrong.forEach(function (so, idx) {
    var conLai = soTrong.length - idx;
    var hopLe = dsK.filter(function (k) { return con[k] > 0 && o[so - 1] !== k && o[so + 1] !== k; });
    var batBuoc = hopLe.filter(function (k) { return con[k] > (conLai + 1) / 2; });
    var ung = batBuoc.length ? batBuoc : (hopLe.length ? hopLe : dsK.filter(function (k) { return con[k] > 0; }));
    var chon = null, tot = Infinity;
    ung.forEach(function (k) {
      var diem = han[k] + ngauNhien() * 0.5;
      if (diem < tot) { tot = diem; chon = k; }
    });
    o[so] = chon; tamThoi[so] = chon;
    con[chon]--; han[chon] = Math.max(han[chon], so) + buoc[chon];
  });

  // 2) đổi chỗ ngẫu nhiên giữa các ô trống nếu làm giảm điểm phạt (hoặc bằng, để vẫn ngẫu nhiên)
  function phat(so) {
    var k = o[so], p = 0;
    for (var d = 1; d <= W; d++) {
      if (so - d >= 1 && o[so - d] === k) p += PHAT_KHOANG_CACH[d];
      if (o[so + d] === k) p += PHAT_KHOANG_CACH[d];
    }
    return p;
  }
  var M = soTrong.length;
  for (var lan = 0; M > 1 && lan < 300 * M; lan++) {
    var a = soTrong[Math.floor(ngauNhien() * M)], b = soTrong[Math.floor(ngauNhien() * M)];
    if (o[a] === o[b]) continue;
    var truoc = phat(a) + phat(b);
    var t = o[a]; o[a] = o[b]; o[b] = t;
    var sau = phat(a) + phat(b);
    if (sau > truoc || (sau === truoc && ngauNhien() < 0.5)) { t = o[a]; o[a] = o[b]; o[b] = t; }
  }

  // 3) gán số cho từng người theo team của ô
  var ketQua = new Array(cho.length), viTri = {};
  dsK.forEach(function (k) { viTri[k] = 0; });
  soTrong.forEach(function (so) { var k = o[so]; ketQua[nhom[k][viTri[k]++]] = so; });
  return ketQua;
}

function xepTachTeam_(ds, ngauNhien) {
  ngauNhien = ngauNhien || Math.random;
  var nhom = {};
  ds.forEach(function (x, i) {
    var t = String(x.team || '').trim().toUpperCase();
    if (t === '' || t === 'TỰ DO') t = '#' + i;
    (nhom[t] = nhom[t] || []).push(x);
  });
  var thuTu = [];
  Object.keys(nhom).forEach(function (t) {
    var g = nhom[t];
    for (var i = g.length - 1; i > 0; i--) { // xáo trộn trong team
      var j = Math.floor(ngauNhien() * (i + 1));
      var tmp = g[i]; g[i] = g[j]; g[j] = tmp;
    }
    var lech = ngauNhien();
    g.forEach(function (x, i) { thuTu.push({ x: x, k: (i + lech) / g.length, r: ngauNhien() }); });
  });
  thuTu.sort(function (a, b) { return a.k - b.k || a.r - b.r; });
  return thuTu.map(function (o) { return o.x; });
}

/**
 * PHẦN GOOGLE SHEET: menu, cài đặt, đăng ký, bốc thăm, sheet nội dung, in danh sách, xếp hạng.
 * Trọng tài Điểm gõ điểm (đã nhân hệ số) thẳng vào sheet nội dung; máy tự tính ngay khi gõ.
 */
var SH_HD = 'HƯỚNG DẪN';
var SH_CD = 'CÀI ĐẶT';
var SH_DK = 'ĐĂNG KÝ';
var SH_TK = 'ĐĂNG KÝ TEAM';
var SH_XH = 'BẢNG XẾP HẠNG';
var SH_NHAP = 'NHẬP ĐIỂM';
var SH_TT = 'NHÀ TÀI TRỢ';
var SHEET_HE_THONG = [SH_HD, SH_CD, SH_DK, SH_TK, SH_NHAP, SH_XH, SH_TT];
var SHEET_CU = ['IN DANH SÁCH']; // sheet của bản cũ, tự xóa khi tạo lại cấu trúc
var XEP_SBD = 'THEO SBD', XEP_THAP = 'ĐIỂM THẤP BẮN TRƯỚC', XEP_CAO = 'ĐIỂM CAO BẮN TRƯỚC';
var THE_LOAI = ['BIA ĐỔ', 'BIA GIẤY', 'BIA MỤC TIÊU'];
var DONG_DAU_NHAP = 6;   // dòng dữ liệu đầu tiên của sheet NHẬP ĐIỂM
var COT_NHAP = 8;        // cột đầu tiên ô nhập điểm ở sheet NHẬP ĐIỂM

var MAU_DAU = '#1F3864', MAU_PHU = '#D9E1F2', MAU_NHAP = '#FFF2CC', MAU_CAI = '#E2EFDA', MAU_XAM = '#EFEFEF';
var DONG_DAU_ND = 4;     // dòng dữ liệu đầu tiên của sheet nội dung
var SO_COT_CO_DINH = 8;  // SBD | HỌ TÊN | TEAM | BỎ THI | TỔNG | VÒNG ĐẠT | HẠNG | GIẢI
var MOC_ND = 'NỘI DUNG THI ĐẤU', MOC_VONG = 'CÁC VÒNG THI';

// ------------------------------------------------------------------ MENU
function onOpen() {
  SpreadsheetApp.getUi().createMenu('🎯 Tổ chức giải')
    .addItem('1. Tạo giải mới (xóa sạch dữ liệu cũ)', 'taoCauTruc')
    .addSeparator()
    .addItem('2. Cập nhật cột nội dung ở sheet đăng ký', 'capNhatCotDangKy')
    .addItem('3. Bốc thăm SBD (người chưa có số)', 'bocThamSBD')
    .addItem('4. Bốc thăm thứ tự team (team chưa có số)', 'bocThamTeam')
    .addItem('5. Tạo / cập nhật sheet nội dung', 'capNhatSheetNoiDung')
    .addSeparator()
    .addItem('Tính lại tất cả', 'tinhLaiTatCa')
    .addItem('Link bảng điểm trực tiếp (cho khán giả)', 'hienLinkBangDiem')
    .addItem('Chép vùng đang chọn thành ảnh (dán vào Zalo)', 'chepAnhVungChon')
    .addSeparator()
    .addItem('Nạp dữ liệu chạy thử (Bia đổ VSC 2025)', 'napDuLieuMau')
    .addToUi();
  try { damBaoSheetTaiTro_(); } catch (e) { /* file chưa cấp quyền hoặc đang mở chỉ xem */ }
}

function ss_() { return SpreadsheetApp.getActiveSpreadsheet(); }
function thongBao_(msg, tieuDe) {
  try { ss_().toast(msg, tieuDe || 'Tổ chức giải', 8); } catch (e) { /* chạy ngoài giao diện */ }
}
function hoi_(msg) {
  var ui = SpreadsheetApp.getUi();
  return ui.alert('Tổ chức giải', msg, ui.ButtonSet.YES_NO) === ui.Button.YES;
}
function baoLoi_(msg) {
  try { SpreadsheetApp.getUi().alert('Tổ chức giải', msg, SpreadsheetApp.getUi().ButtonSet.OK); }
  catch (e) { thongBao_(msg); }
}
function layHoacTaoSheet_(ten) {
  return ss_().getSheetByName(ten) || ss_().insertSheet(ten);
}
function tieuDe_(range) {
  return range.setBackground(MAU_DAU).setFontColor('#FFFFFF').setFontWeight('bold')
    .setHorizontalAlignment('center').setVerticalAlignment('middle').setWrap(true);
}
function chuanTen_(s) { return String(s === null || s === undefined ? '' : s).trim(); }
function maSo_(v) {
  var n = soHoa_(v);
  if (n !== null) return String(n);
  return chuanTen_(v);
}

// ------------------------------------------------------------------ 1. CẤU TRÚC FILE
function taoCauTruc() {
  var ss = ss_();
  var coSan = SHEET_HE_THONG.filter(function (t) { return ss.getSheetByName(t); });
  if (coSan.length && !hoi_('Tạo giải mới sẽ XÓA SẠCH đăng ký, điểm và cài đặt đang có trong file này.\n' +
      'Muốn giữ giải cũ thì bấm Không, rồi Tệp > Tạo bản sao trước. Tiếp tục?')) return;
  ss.getSheets().forEach(function (sh) { // xóa sheet nội dung của giải cũ
    if (SHEET_HE_THONG.indexOf(sh.getName()) < 0 && docBoCuc_(sh.getName()) && ss.getSheets().length > 1) ss.deleteSheet(sh);
  });
  taoCauTruc_({
    tenGiai: 'GIẢI NÁ CAO SU ...',
    theLoai: 'BIA ĐỔ',
    noiDung: [
      ['CÁ NHÂN', 'CÁ NHÂN', 15, 1, '1:GIẢI NHẤT; 2:GIẢI NHÌ; 3-5:GIẢI BA; 6-15:TOP 10'],
      ['ĐỒNG ĐỘI', 'ĐỒNG ĐỘI', 10, '', '1:GIẢI NHẤT; 2:GIẢI NHÌ; 3:GIẢI BA']
    ],
    vong: [
      ['CÁ NHÂN', 1, 'VÒNG 1 10M', '', '', 'SOLO', XEP_SBD],
      ['CÁ NHÂN', 2, 'VÒNG 1 15M', 1, 91, 'SOLO', XEP_THAP],
      ['CÁ NHÂN', 3, 'CHUNG KẾT', 1, '', 'SOLO', XEP_THAP],
      ['ĐỒNG ĐỘI', 1, 'VÒNG ĐỒNG ĐỘI', '', '', 'SOLO', XEP_SBD]
    ]
  });
  capNhatCotDangKy();
  docCaiDat_().forEach(function (e) { dungSheetNoiDung_(e); });
  capNhatChonNoiDung_();
  sapXepSheet_();
  ss.setActiveSheet(ss.getSheetByName(SH_CD));
  thongBao_('Đã tạo xong. Sửa sheet CÀI ĐẶT cho đúng luật giải, rồi nhập ĐĂNG KÝ.');
}

function taoCauTruc_(mau) {
  var ss = ss_();
  // HƯỚNG DẪN
  var hd = layHoacTaoSheet_(SH_HD);
  hd.clear();
  var dongHD = HUONG_DAN.map(function (x) { return [x]; });
  hd.getRange(1, 1, dongHD.length, 1).setValues(dongHD).setWrap(true).setVerticalAlignment('top');
  hd.getRange(1, 1).setFontSize(14).setFontWeight('bold').setFontColor(MAU_DAU);
  hd.setColumnWidth(1, 900);

  // CÀI ĐẶT
  var cd = layHoacTaoSheet_(SH_CD);
  cd.clear();
  cd.getDataRange().clearDataValidations();
  cd.getRange(1, 1).setValue('CÀI ĐẶT GIẢI').setFontSize(14).setFontWeight('bold').setFontColor(MAU_DAU);
  cd.getRange(2, 1, 2, 2).setValues([['Tên giải:', mau.tenGiai], ['Thể loại:', mau.theLoai || THE_LOAI[0]]]);
  cd.getRange(2, 2, 2, 1).setBackground(MAU_NHAP).setFontWeight('bold');
  cd.getRange(3, 2).setDataValidation(SpreadsheetApp.newDataValidation().requireValueInList(THE_LOAI, true).build());
  cd.getRange(3, 3).setValue('Mỗi file một thể loại. Giải có nhiều thể loại: sao chép file này (Tệp > Tạo bản sao) cho mỗi thể loại.')
    .setFontStyle('italic').setFontSize(9);

  cd.getRange(4, 1).setValue(MOC_ND).setFontWeight('bold');
  cd.getRange(4, 3).setValue('Thường có 2 dòng: CÁ NHÂN và ĐỒNG ĐỘI. Không thi đồng đội thì xóa dòng ĐỒNG ĐỘI (cả ở bảng vòng bên dưới).')
    .setFontStyle('italic').setFontSize(9);
  tieuDe_(cd.getRange(5, 1, 1, 6).setValues([['NỘI DUNG', 'LOẠI', 'SỐ LANE / LOẠT',
    'HÒA KHI XẾP HẠNG: SO ĐIỂM VÒNG SỐ', 'CÁC GIẢI (vd: 1:GIẢI NHẤT; 2:GIẢI NHÌ; 3-5:GIẢI BA)', 'SỐ VĐV / TEAM']]));
  var nd = mau.noiDung.map(function (r) { return [r[0], r[1], r[2], r[3], r[4], r[1] === 'ĐỒNG ĐỘI' ? 3 : '']; });
  cd.getRange(6, 1, 8, 6).setBackground(MAU_NHAP);
  if (nd.length) cd.getRange(6, 1, nd.length, 6).setValues(nd);
  cd.getRange(6, 2, 8, 1).setDataValidation(SpreadsheetApp.newDataValidation()
    .requireValueInList(['CÁ NHÂN', 'ĐỒNG ĐỘI'], true).build());

  cd.getRange(15, 1).setValue(MOC_VONG).setFontWeight('bold');
  cd.getRange(15, 3).setValue('Mỗi vòng một dòng. Số đi tiếp: số người (92) hoặc phần trăm (50%); để trống = không loại ' +
    '(vòng cuối để trống = xếp hạng chung cuộc). Cộng dồn từ vòng số: để trống = chỉ tính điểm vòng này. ' +
    'Xếp thứ tự bắn: vòng 1 luôn theo SBD; vòng sau mặc định ĐIỂM THẤP BẮN TRƯỚC (theo điểm xét vòng trước).')
    .setFontStyle('italic').setFontSize(9);
  tieuDe_(cd.getRange(16, 1, 1, 7).setValues([['NỘI DUNG', 'VÒNG SỐ', 'TÊN VÒNG', 'CỘNG DỒN TỪ VÒNG SỐ',
    'SỐ ĐI TIẾP SAU VÒNG', 'BẰNG ĐIỂM Ở RANH GIỚI', 'XẾP THỨ TỰ BẮN']]));
  cd.getRange(17, 1, 60, 7).setBackground(MAU_CAI);
  var vong = mau.vong.map(function (v) { v = v.slice(0, 7); while (v.length < 7) v.push(''); if (!v[6]) v[6] = v[1] === 1 ? XEP_SBD : XEP_THAP; return v; });
  if (vong.length) cd.getRange(17, 1, vong.length, 7).setValues(vong);
  cd.getRange(17, 1, 60, 1).setDataValidation(SpreadsheetApp.newDataValidation()
    .requireValueInRange(cd.getRange(6, 1, 8, 1), true).build());
  cd.getRange(17, 6, 60, 1).setDataValidation(SpreadsheetApp.newDataValidation()
    .requireValueInList(['SOLO', CHE_DO_LAY_HET], true).build());
  cd.getRange(17, 7, 60, 1).setDataValidation(SpreadsheetApp.newDataValidation()
    .requireValueInList([XEP_THAP, XEP_CAO, XEP_SBD], true).build());
  [170, 110, 150, 150, 330, 150, 190].forEach(function (w, i) { cd.setColumnWidth(i + 1, w); });

  // ĐĂNG KÝ
  var dk = layHoacTaoSheet_(SH_DK);
  dk.clear();
  dk.getRange(1, 1).setValue('ĐĂNG KÝ VẬN ĐỘNG VIÊN').setFontSize(14).setFontWeight('bold').setFontColor(MAU_DAU);
  dk.getRange(2, 1).setValue('Cột nội dung: ghi lệ phí hoặc x là có đăng ký. SBD: tự ghi nếu VĐV tự bốc, ' +
    'để trống thì bấm menu Bốc thăm SBD. Đã có điểm thì không đổi SBD.').setFontStyle('italic').setFontSize(9);
  dk.setFrozenRows(3);
  dk.setColumnWidth(2, 220); dk.setColumnWidth(3, 220);

  var tk = layHoacTaoSheet_(SH_TK);
  tk.clear();
  tk.getRange(1, 1).setValue('ĐĂNG KÝ TEAM').setFontSize(14).setFontWeight('bold').setFontColor(MAU_DAU);
  tk.getRange(2, 1).setValue('Cột nội dung: x là có đăng ký. SỐ THỨ TỰ để trống thì bấm menu Bốc thăm thứ tự team.')
    .setFontStyle('italic').setFontSize(9);
  tk.setFrozenRows(3);
  tk.setColumnWidth(2, 260);

  [SH_NHAP, SH_XH].forEach(function (t) { layHoacTaoSheet_(t).clear(); });
  var tt = ss.getSheetByName(SH_TT);
  if (tt) tt.clear();
  damBaoSheetTaiTro_();
  SHEET_CU.forEach(function (t) { var x = ss.getSheetByName(t); if (x && ss.getSheets().length > 1) ss.deleteSheet(x); });
  // bỏ sheet trống mặc định của file mới
  ss.getSheets().forEach(function (sh) {
    if (/^(Sheet|Trang tính)\s*\d+$/.test(sh.getName()) && sh.getLastRow() === 0 && ss.getSheets().length > 1) ss.deleteSheet(sh);
  });
  sapXepSheet_();
}

function sapXepSheet_() {
  var ss = ss_();
  var thuTu = [SH_HD, SH_CD, SH_DK, SH_TK].concat([SH_NHAP], docCaiDat_().map(function (e) { return e.name; }), [SH_XH, SH_TT]);
  var vt = 1;
  thuTu.forEach(function (t) {
    var sh = ss.getSheetByName(t);
    if (!sh) return;
    ss.setActiveSheet(sh);
    ss.moveActiveSheet(vt++);
  });
}

// ------------------------------------------------------------------ NHÀ TÀI TRỢ
/** Tạo sheet NHÀ TÀI TRỢ nếu chưa có (hoặc đang trống). Không đụng vào dữ liệu đã nhập. */
function damBaoSheetTaiTro_() {
  var ss = ss_();
  var sh = ss.getSheetByName(SH_TT);
  if (sh && sh.getLastRow() > 0) return;
  if (!sh) sh = ss.insertSheet(SH_TT, ss.getSheets().length);
  sh.getRange(1, 1).setValue('NHÀ TÀI TRỢ / DANH SÁCH ỦNG HỘ').setFontSize(14).setFontWeight('bold').setFontColor(MAU_DAU);
  sh.getRange(2, 1).setValue('Tiền mặt ghi số (1000000 hoặc 1.000.000). Hiện vật ghi chữ (vd: 1 lẵng hoa 500k). Thứ tự dòng là thứ tự vinh danh.')
    .setFontStyle('italic').setFontSize(9);
  sh.getRange(2, 4).setValue('TỔNG TIỀN MẶT:').setFontWeight('bold').setHorizontalAlignment('right');
  sh.getRange(2, 5).setFormula('=SUM(C4:C)').setNumberFormat('#,##0" đ"').setFontWeight('bold').setFontColor('#C00000');
  tieuDe_(sh.getRange(3, 1, 1, 5).setValues([['STT', 'TÊN NHÀ TÀI TRỢ / NGƯỜI ỦNG HỘ', 'TIỀN MẶT (đ)', 'HIỆN VẬT', 'GHI CHÚ']]));
  sh.getRange(4, 1, 200, 5).setBackground(MAU_NHAP);
  sh.getRange(4, 3, 200, 1).setNumberFormat('#,##0');
  sh.setFrozenRows(3);
  [60, 300, 140, 280, 220].forEach(function (w, i) { sh.setColumnWidth(i + 1, w); });
}

// ------------------------------------------------------------------ ĐỌC CÀI ĐẶT
function timMoc_(gt, moc) {
  for (var r = 0; r < gt.length; r++) if (chuanTen_(gt[r][0]).toUpperCase() === moc) return r;
  return -1;
}

/** Trả về danh sách nội dung: {name, team, parts, lanes, tiebreak, prizes, rounds:[{name, from, n, mode}]} */
function docCaiDat_() {
  var cd = ss_().getSheetByName(SH_CD);
  if (!cd) return [];
  var gt = cd.getDataRange().getValues();
  var ds = [], theoTen = {};
  var r0 = timMoc_(gt, MOC_ND);
  if (r0 >= 0) {
    for (var r = r0 + 2; r < gt.length && chuanTen_(gt[r][0]) !== '' && chuanTen_(gt[r][0]).toUpperCase() !== MOC_VONG; r++) {
      var ten = chuanTen_(gt[r][0]);
      var doi = chuanTen_(gt[r][1]).toUpperCase() === 'ĐỒNG ĐỘI';
      var e = {
        name: ten, team: doi,
        parts: doi ? (soHoa_(gt[r][5]) || 3) : 1,
        lanes: soHoa_(gt[r][2]) || 15,
        tiebreak: soHoa_(gt[r][3]),
        prizes: docGiai_(gt[r][4]),
        rounds: []
      };
      ds.push(e); theoTen[ten] = e;
    }
  }
  var r1 = timMoc_(gt, MOC_VONG);
  if (r1 >= 0) {
    var vs = [];
    for (var r = r1 + 2; r < gt.length; r++) {
      var ten = chuanTen_(gt[r][0]);
      if (ten === '' || !theoTen[ten] || chuanTen_(gt[r][2]) === '') continue;
      vs.push({ nd: ten, so: soHoa_(gt[r][1]) || 99, name: chuanTen_(gt[r][2]), from: gt[r][3], n: gt[r][4],
        mode: chuanTen_(gt[r][5]) || 'SOLO', order: chuanTen_(gt[r][6]).toUpperCase() });
    }
    vs.sort(function (a, b) { return a.so - b.so; });
    vs.forEach(function (v) { theoTen[v.nd].rounds.push({ name: v.name, from: v.from, n: v.n, mode: v.mode, order: v.order }); });
  }
  return ds.filter(function (e) { return e.rounds.length > 0 && SHEET_HE_THONG.indexOf(e.name) < 0; });
}

function tenGiai_() {
  var cd = ss_().getSheetByName(SH_CD);
  if (!cd) return '';
  var v = cd.getRange(2, 2, 2, 1).getValues();
  var ten = chuanTen_(v[0][0]), loai = chuanTen_(v[1][0]);
  return loai && ten.toUpperCase().indexOf(loai.toUpperCase()) < 0 ? ten + ' · ' + loai : ten;
}

// ------------------------------------------------------------------ 2. ĐĂNG KÝ
/** Đọc một sheet đăng ký: trả về {sh, hdr:{tên cột: index}, rows: [...]} */
function docDangKy_(tenSheet) {
  var sh = ss_().getSheetByName(tenSheet);
  if (!sh) return null;
  var nC = Math.max(sh.getLastColumn(), 1), nR = sh.getLastRow();
  var hdrRow = sh.getRange(3, 1, 1, nC).getValues()[0];
  var hdr = {};
  hdrRow.forEach(function (h, i) { if (chuanTen_(h)) hdr[chuanTen_(h)] = i; });
  var rows = nR >= 4 ? sh.getRange(4, 1, nR - 3, nC).getValues() : [];
  return { sh: sh, hdr: hdr, hdrRow: hdrRow, rows: rows };
}

function capNhatCotDangKy() {
  var ds = docCaiDat_();
  // chỉ cần cột đánh dấu khi có từ 2 nội dung cùng loại; 1 nội dung thì ai có tên trong danh sách là thi
  var cot = function (doi) {
    var x = ds.filter(function (e) { return e.team === doi; }).map(function (e) { return e.name; });
    return x.length > 1 ? x : [];
  };
  capNhatCot_(SH_DK, ['STT', 'HỌ VÀ TÊN', 'TEAM / CLB', 'SBD'], cot(false));
  capNhatCot_(SH_TK, ['STT', 'TÊN TEAM', 'SỐ THỨ TỰ'], cot(true));
  thongBao_('Đã cập nhật cột nội dung ở sheet đăng ký.');
}

/** Giữ nguyên dữ liệu, chỉ sắp lại cột theo danh sách nội dung hiện tại (cột cũ không còn dùng được giữ ở cuối). */
function capNhatCot_(tenSheet, cotCoDinh, cotNoiDung) {
  var d = docDangKy_(tenSheet);
  var sh = d ? d.sh : layHoacTaoSheet_(tenSheet);
  var cu = d ? d.hdrRow.map(chuanTen_) : [];
  var moi = cotCoDinh.concat(cotNoiDung);
  cu.forEach(function (h) { if (h && moi.indexOf(h) < 0 && h !== 'GHI CHÚ') moi.push(h); });
  moi.push('GHI CHÚ');
  var rows = d ? d.rows : [];
  var data = rows.map(function (row) {
    return moi.map(function (h) { var i = cu.indexOf(h); return i >= 0 ? row[i] : ''; });
  });
  var nCu = Math.max(cu.length, 1);
  sh.getRange(3, 1, Math.max(rows.length, 1) + 1, Math.max(nCu, moi.length)).clearContent();
  tieuDe_(sh.getRange(3, 1, 1, moi.length).setValues([moi]));
  if (data.length) sh.getRange(4, 1, data.length, moi.length).setValues(data);
  var soDong = Math.max(sh.getMaxRows() - 3, 1);
  sh.getRange(4, 2, soDong, moi.length - 1).setBackground(MAU_NHAP);
  sh.getRange(4, 1, soDong, 1).setBackground(null);
  sh.setFrozenRows(3);
}

// ------------------------------------------------------------------ 3-4. BỐC THĂM
function bocThamSBD() { bocTham_(SH_DK, 'SBD', 'TEAM / CLB', 'HỌ VÀ TÊN', 'VĐV'); }
function bocThamTeam() { bocTham_(SH_TK, 'SỐ THỨ TỰ', null, 'TÊN TEAM', 'team'); }

function bocTham_(tenSheet, cotSo, cotTeam, cotTen, nhan) {
  var d = docDangKy_(tenSheet);
  if (!d || d.hdr[cotSo] === undefined) { baoLoi_('Chưa có sheet ' + tenSheet + '. Chạy menu 1 trước.'); return; }
  var iSo = d.hdr[cotSo], iTen = d.hdr[cotTen], iTeam = cotTeam ? d.hdr[cotTeam] : undefined;
  var daCo = {}, teamTheoSo = {}, cho = [];
  d.rows.forEach(function (row, r) {
    if (chuanTen_(row[iTen]) === '') return;
    var so = soHoa_(row[iSo]);
    if (so !== null) { daCo[so] = (daCo[so] || 0) + 1; teamTheoSo[so] = iTeam === undefined ? '' : row[iTeam]; }
    else cho.push({ r: r, team: iTeam === undefined ? '' : row[iTeam] });
  });
  var trung = Object.keys(daCo).filter(function (k) { return daCo[k] > 1; });
  if (trung.length) { baoLoi_('Có số bị trùng: ' + trung.join(', ') + '. Sửa trước khi bốc thăm.'); return; }
  if (!cho.length) {
    sapXepTheoSo_(d, iSo, iTen);
    thongBao_('Tất cả ' + nhan + ' đều đã có số (đã xếp lại theo số). Muốn bốc lại thì xóa cột ' + cotSo + ' trước.');
    return;
  }
  var soTrong = [];
  for (var n = 1; soTrong.length < cho.length; n++) if (!daCo[n]) soTrong.push(n);
  var soMoi = chiaSoTachTeam_(cho, soTrong, teamTheoSo);
  var cot = d.rows.map(function (row) { return [row[iSo]]; });
  cho.forEach(function (x, k) { cot[x.r][0] = soMoi[k]; });
  cot.forEach(function (x, r) { d.rows[r][iSo] = x[0]; });
  sapXepTheoSo_(d, iSo, iTen);
  thongBao_('Đã bốc số cho ' + cho.length + ' ' + nhan + ' và xếp lại danh sách theo số từ 1. Bước tiếp: menu 5. Tạo / cập nhật sheet nội dung.');
}

/** Xếp lại các dòng đăng ký theo số (SBD / số thứ tự) từ nhỏ đến lớn, đánh lại cột STT. Dòng chưa có tên xuống cuối. */
function sapXepTheoSo_(d, iSo, iTen) {
  if (!d.rows.length) return;
  var iStt = d.hdr['STT'];
  var ds = d.rows.map(function (row, r) { return { row: row, r: r }; });
  var khoa = function (x) {
    if (chuanTen_(x.row[iTen]) === '') return [2, 0];
    var so = soHoa_(x.row[iSo]);
    return so === null ? [1, 0] : [0, so];
  };
  ds.sort(function (a, b) {
    var ka = khoa(a), kb = khoa(b);
    return ka[0] - kb[0] || ka[1] - kb[1] || a.r - b.r;
  });
  var stt = 0;
  var out = ds.map(function (x) {
    var row = x.row.slice();
    if (iStt !== undefined) row[iStt] = chuanTen_(row[iTen]) === '' ? '' : ++stt;
    return row;
  });
  d.sh.getRange(4, 1, out.length, out[0].length).setValues(out);
}

// ------------------------------------------------------------------ 5. SHEET NỘI DUNG
function boCuc_(e) {
  var nhap = [], tinh = [];
  if (e.parts > 1) for (var k = 1; k <= e.parts; k++) nhap.push('VĐV ' + k);
  else nhap.push('ĐIỂM');
  nhap.push('SOLO', 'SOLO LẠI');
  if (e.parts > 1) tinh.push('ĐIỂM');
  tinh.push('ĐIỂM XÉT', 'KẾT QUẢ');
  return { nhap: nhap, tinh: tinh, rong: nhap.length + tinh.length };
}
function cotVong_(e, r) { return SO_COT_CO_DINH + r * boCuc_(e).rong; } // chỉ số cột 0-based đầu khối vòng r

/** Đọc bố cục thật của sheet nội dung từ dòng tiêu đề: {parts, rounds:[tên vòng]} hoặc null. */
function docBoCuc_(ten) {
  var sh = ss_().getSheetByName(ten);
  if (!sh || SHEET_HE_THONG.indexOf(ten) >= 0 || sh.getLastColumn() <= SO_COT_CO_DINH) return null;
  var h = sh.getRange(2, 1, 2, sh.getLastColumn()).getValues();
  if (chuanTen_(h[1][3]) !== 'BỎ THI (x)') return null;
  var parts = 0;
  for (var c = SO_COT_CO_DINH; c < h[1].length && /^VĐV \d+$/.test(chuanTen_(h[1][c])); c++) parts++;
  var bc = boCuc_({ parts: Math.max(parts, 1) });
  var rounds = [];
  for (var c = SO_COT_CO_DINH; c < h[0].length; c += bc.rong) {
    if (chuanTen_(h[0][c]) === '') break;
    rounds.push(chuanTen_(h[0][c]));
  }
  return { parts: Math.max(parts, 1), rounds: rounds };
}

/** Danh sách người/team đăng ký nội dung e: [{id, ten, team}] */
function dsDangKy_(e) {
  var d = docDangKy_(e.team ? SH_TK : SH_DK);
  var kq = [], thieuSo = 0;
  var cungLoai = docCaiDat_().filter(function (x) { return x.team === e.team; }).length;
  var tatCa = cungLoai <= 1; // chỉ 1 nội dung cùng loại: không cần cột đánh dấu
  if (!d || (!tatCa && d.hdr[e.name] === undefined)) return { ds: kq, thieuSo: 0, khongCot: !!d };
  var iTen = d.hdr[e.team ? 'TÊN TEAM' : 'HỌ VÀ TÊN'], iSo = d.hdr[e.team ? 'SỐ THỨ TỰ' : 'SBD'];
  var iTeam = e.team ? undefined : d.hdr['TEAM / CLB'], iND = d.hdr[e.name];
  d.rows.forEach(function (row) {
    if (chuanTen_(row[iTen]) === '' || (iND !== undefined && chuanTen_(row[iND]) === '')) return;
    if (soHoa_(row[iSo]) === null && chuanTen_(row[iSo]) === '') { thieuSo++; return; }
    kq.push({ id: maSo_(row[iSo]), ten: chuanTen_(row[iTen]), team: iTeam === undefined ? '' : chuanTen_(row[iTeam]) });
  });
  return { ds: kq, thieuSo: thieuSo };
}

function capNhatSheetNoiDung() {
  var ds = docCaiDat_();
  if (!ds.length) { baoLoi_('Sheet CÀI ĐẶT chưa có nội dung nào có vòng thi.'); return; }
  var bao = [];
  khoa_(function () {
    ds.forEach(function (e) { bao.push(dungSheetNoiDung_(e)); });
  });
  capNhatChonNoiDung_();
  sapXepSheet_();
  baoLoi_(bao.join('\n'));
}

/** Dựng (hoặc dựng lại) sheet nội dung, giữ nguyên điểm đã nhập theo SBD và tên vòng. */
function dungSheetNoiDung_(e) {
  var ss = ss_();
  var dk = dsDangKy_(e);
  var cu = {};      // id -> {bo, team, vong: {tên vòng: [giá trị nhập]}}
  var thuTuCu = [];
  var sh = ss.getSheetByName(e.name);
  var bcCu = docBoCuc_(e.name);
  if (sh && bcCu && sh.getLastRow() >= DONG_DAU_ND) {
    var eCu = { parts: bcCu.parts };
    var bc = boCuc_(eCu);
    var gt = sh.getRange(DONG_DAU_ND, 1, sh.getLastRow() - DONG_DAU_ND + 1,
      SO_COT_CO_DINH + bcCu.rounds.length * bc.rong).getValues();
    gt.forEach(function (row) {
      var id = maSo_(row[0]);
      if (id === '') return;
      var o = { ten: row[1], team: row[2], bo: row[3], vong: {}, coDiem: false };
      bcCu.rounds.forEach(function (tenV, r) {
        var c = SO_COT_CO_DINH + r * bc.rong;
        var v = row.slice(c, c + bc.nhap.length);
        if (v.some(function (x) { return chuanTen_(x) !== ''; })) o.coDiem = true;
        o.vong[tenV] = v;
      });
      cu[id] = o; thuTuCu.push(id);
    });
  } else if (!sh) {
    sh = ss.insertSheet(e.name);
  } else if (!bcCu && sh.getLastRow() > 0) {
    return e.name + ': BỎ QUA vì đã có sheet tên này nhưng không phải sheet nội dung. Đổi tên sheet đó rồi chạy lại.';
  }

  // danh sách mới: người đăng ký + người cũ đã có điểm (không tự xóa điểm)
  var dong = [], daCo = {};
  dk.ds.forEach(function (x) { if (!daCo[x.id]) { daCo[x.id] = 1; dong.push(x); } });
  var giuLai = 0;
  thuTuCu.forEach(function (id) {
    var o = cu[id];
    if (!daCo[id] && (o.coDiem || chuanTen_(o.bo) !== '')) {
      daCo[id] = 1; giuLai++;
      dong.push({ id: id, ten: chuanTen_(o.ten), team: chuanTen_(o.team), giu: true });
    }
  });
  dong.sort(function (a, b) {
    var x = soHoa_(a.id), y = soHoa_(b.id);
    if (x !== null && y !== null) return x - y;
    return String(a.id).localeCompare(String(b.id));
  });

  var bc = boCuc_(e);
  var nC = SO_COT_CO_DINH + e.rounds.length * bc.rong;
  sh.getRange(1, 1, sh.getMaxRows(), sh.getMaxColumns()).breakApart();
  sh.clear();
  sh.clearConditionalFormatRules();
  sh.getDataRange().clearDataValidations();
  sh.getProtections(SpreadsheetApp.ProtectionType.RANGE).forEach(function (p) { p.remove(); });
  var canDong = DONG_DAU_ND + Math.max(dong.length, 1) + 5;
  if (sh.getMaxRows() < canDong) sh.insertRowsAfter(sh.getMaxRows(), canDong - sh.getMaxRows());
  if (sh.getMaxColumns() < nC) sh.insertColumnsAfter(sh.getMaxColumns(), nC - sh.getMaxColumns());

  // tiêu đề
  sh.getRange(1, 1).setValue(e.name).setFontSize(14).setFontWeight('bold').setFontColor(MAU_DAU);
  var co = [e.team ? 'SỐ TT' : 'SBD', e.team ? 'TÊN TEAM' : 'HỌ VÀ TÊN', e.team ? 'THÀNH VIÊN' : 'TEAM / CLB',
    'BỎ THI (x)', 'TỔNG CỘNG', 'VÒNG ĐẠT', 'HẠNG', 'GIẢI'];
  var h2 = [], h3 = co.slice();
  for (var i = 0; i < SO_COT_CO_DINH; i++) h2.push('');
  e.rounds.forEach(function (v) {
    var khoi = bc.nhap.concat(bc.tinh);
    khoi.forEach(function (t, k) { h2.push(k === 0 ? v.name : ''); h3.push(t); });
  });
  sh.getRange(2, 1, 2, nC).setValues([h2, h3]);
  tieuDe_(sh.getRange(3, 1, 1, nC));
  e.rounds.forEach(function (v, r) {
    var c = cotVong_(e, r) + 1;
    tieuDe_(sh.getRange(2, c, 1, bc.rong).merge()).setBackground(r % 2 ? '#2F5597' : MAU_DAU);
  });

  // dữ liệu
  if (dong.length) {
    var data = dong.map(function (x) {
      var o = cu[x.id] || { vong: {} };
      var row = [soHoa_(x.id) !== null ? soHoa_(x.id) : x.id, x.ten,
        e.team ? (o.team || '') : x.team, o.bo || '', '', '', '', ''];
      e.rounds.forEach(function (v) {
        var vc = o.vong[v.name] || [];
        var nhap = [];
        // đổi số VĐV/team: giữ phần đầu
        for (var k = 0; k < bc.nhap.length - 2; k++) nhap.push(vc.length - 2 > k ? vc[k] : '');
        nhap.push(vc.length >= 2 ? vc[vc.length - 2] : '', vc.length >= 2 ? vc[vc.length - 1] : '');
        row = row.concat(nhap);
        bc.tinh.forEach(function () { row.push(''); });
      });
      return row;
    });
    sh.getRange(DONG_DAU_ND, 1, data.length, nC).setValues(data);
    var n = data.length;
    sh.getRange(DONG_DAU_ND, 4, n, 1).setBackground(MAU_NHAP).setHorizontalAlignment('center');
    e.rounds.forEach(function (v, r) {
      var c = cotVong_(e, r) + 1;
      sh.getRange(DONG_DAU_ND, c, n, bc.nhap.length).setBackground(MAU_NHAP).setHorizontalAlignment('center');
      sh.getRange(DONG_DAU_ND, c + bc.nhap.length, n, bc.tinh.length).setBackground(MAU_XAM).setHorizontalAlignment('center');
      sh.getRange(DONG_DAU_ND, c, n, bc.nhap.length).setDataValidation(SpreadsheetApp.newDataValidation()
        .requireNumberBetween(-1000, 100000).setAllowInvalid(false).setHelpText('Nhập số điểm (đã nhân hệ số).').build());
    });
    sh.getRange(DONG_DAU_ND, 5, n, 4).setBackground(MAU_XAM).setHorizontalAlignment('center');
    sh.getRange(DONG_DAU_ND, 1, n, 1).setFontWeight('bold').setHorizontalAlignment('center');
    sh.getRange(DONG_DAU_ND, 7, n, 2).setFontWeight('bold');
    datToMauDieuKien_(sh, e, n);
  }
  sh.setFrozenRows(3);
  sh.setFrozenColumns(3);
  sh.setColumnWidth(1, 55); sh.setColumnWidth(2, 190); sh.setColumnWidth(3, 170);
  for (var c = 4; c <= nC; c++) sh.setColumnWidth(c, 72);
  sh.setColumnWidth(6, 115);
  tinhNoiDungSheet_(e.name, true);

  var msg = e.name + ': ' + dong.length + (e.team ? ' team' : ' VĐV');
  if (dk.khongCot) msg += ' (chưa có cột "' + e.name + '" ở sheet đăng ký, chạy menu 2)';
  if (!dk.ds.length && !dong.length) msg += ' (chưa có ai đăng ký)';
  if (dk.thieuSo) msg += ', ' + dk.thieuSo + ' chưa có số nên chưa đưa vào (bốc thăm trước)';
  if (giuLai) msg += ', giữ lại ' + giuLai + ' dòng đã có điểm nhưng không còn trong đăng ký';
  return msg;
}

function datToMauDieuKien_(sh, e, n) {
  var bc = boCuc_(e), rules = [];
  var rKQ = [];
  e.rounds.forEach(function (v, r) {
    var c = cotVong_(e, r) + 1;
    rKQ.push(sh.getRange(DONG_DAU_ND, c + bc.rong - 1, n, 1));
    // ô không được thi vòng này: tô xám
    if (r > 0) {
      var cotKQTruoc = cotChu_(cotVong_(e, r - 1) + bc.rong);
      rules.push(SpreadsheetApp.newConditionalFormatRule()
        .whenFormulaSatisfied('=$' + cotKQTruoc + DONG_DAU_ND + '<>"' + KQ_DI_TIEP + '"')
        .setBackground('#D9D9D9').setFontColor('#999999')
        .setRanges([sh.getRange(DONG_DAU_ND, c, n, bc.nhap.length)]).build());
    }
  });
  rules.push(SpreadsheetApp.newConditionalFormatRule().whenFormulaSatisfied('=$D' + DONG_DAU_ND + '<>""')
    .setBackground('#D9D9D9').setFontColor('#999999').setStrikethrough(true)
    .setRanges([sh.getRange(DONG_DAU_ND, 2, n, 1)]).build());
  [[KQ_DI_TIEP, '#C6EFCE', '#006100'], [KQ_LOAI, '#FFC7CE', '#9C0006'], [KQ_CAN_SOLO, '#FFEB9C', '#9C5700'],
    [KQ_SOLO_LAI, '#FFEB9C', '#9C5700'], [KQ_CHUA_NHAP, '#FFFFFF', '#7F7F7F']].forEach(function (m) {
    rules.push(SpreadsheetApp.newConditionalFormatRule().whenTextEqualTo(m[0])
      .setBackground(m[1]).setFontColor(m[2]).setBold(true).setRanges(rKQ).build());
  });
  rules.push(SpreadsheetApp.newConditionalFormatRule().whenFormulaSatisfied('=$H' + DONG_DAU_ND + '<>""')
    .setBackground('#FCE4D6').setBold(true).setRanges([sh.getRange(DONG_DAU_ND, 7, n, 2)]).build());
  sh.setConditionalFormatRules(rules);
}

function cotChu_(c) { // 1 -> A
  var s = '';
  while (c > 0) { var m = (c - 1) % 26; s = String.fromCharCode(65 + m) + s; c = Math.floor((c - 1) / 26); }
  return s;
}

// ------------------------------------------------------------------ TÍNH ĐIỂM TRÊN SHEET
/** Đọc sheet nội dung -> {e, sh, dong, ket} rồi ghi kết quả (nếu ghi=true). */
function tinhNoiDungSheet_(ten, ghi) {
  var e = docCaiDat_().filter(function (x) { return x.name === ten; })[0];
  var bcLuu = docBoCuc_(ten);
  var sh = ss_().getSheetByName(ten);
  if (!e || !bcLuu || !sh) return null;
  if (bcLuu.parts !== e.parts || bcLuu.rounds.join('|') !== e.rounds.map(function (v) { return v.name; }).join('|')) {
    thongBao_('Sheet ' + ten + ': các vòng trong CÀI ĐẶT đã đổi. Chạy menu 5 để cập nhật sheet.', 'Cần cập nhật');
    return null;
  }
  var bc = boCuc_(e);
  var nC = SO_COT_CO_DINH + e.rounds.length * bc.rong;
  var n = sh.getLastRow() - DONG_DAU_ND + 1;
  if (n < 1) return { e: e, sh: sh, dong: [], ket: tinhNoiDung_(e, []) };
  var gt = sh.getRange(DONG_DAU_ND, 1, n, nC).getValues();
  var dong = [], viTri = [];
  gt.forEach(function (row, i) {
    if (maSo_(row[0]) === '') return;
    var d = { id: maSo_(row[0]), ten: chuanTen_(row[1]), team: chuanTen_(row[2]), bo: chuanTen_(row[3]) !== '', sc: [] };
    e.rounds.forEach(function (v, r) {
      var c = cotVong_(e, r);
      d.sc.push({ parts: row.slice(c, c + e.parts), solo: row[c + e.parts], solo2: row[c + e.parts + 1] });
    });
    dong.push(d); viTri.push(i);
  });
  var ket = tinhNoiDung_(e, dong);
  if (ghi) {
    var coDinh = gt.map(function () { return ['', '', '', '']; });
    var khoi = e.rounds.map(function () { return gt.map(function () { return bc.tinh.map(function () { return ''; }); }); });
    ket.dong.forEach(function (k, j) {
      var i = viTri[j];
      coDinh[i] = [k.tong === null ? '' : k.tong, k.vongDat, k.hang, k.giai];
      k.vong.forEach(function (o, r) {
        var x = [];
        if (e.parts > 1) x.push(o.diem === null ? '' : o.diem);
        x.push(o.xet === null ? '' : o.xet, o.kq);
        khoi[r][i] = x;
      });
    });
    sh.getRange(DONG_DAU_ND, 5, n, 4).setValues(coDinh);
    var dong1 = [];
    e.rounds.forEach(function (v, r) {
      var c = cotVong_(e, r) + 1;
      sh.getRange(DONG_DAU_ND, c + bc.nhap.length, n, bc.tinh.length).setValues(khoi[r]);
      for (var k = 0; k < bc.rong; k++) dong1.push(k === 0 ? ket.vong[r].tomTat : '');
    });
    sh.getRange(1, SO_COT_CO_DINH + 1, 1, dong1.length).setValues([dong1]);
    xoaBoNho_();
  }
  return { e: e, sh: sh, dong: dong, ket: ket };
}

function tinhLaiTatCa() {
  khoa_(function () {
    docCaiDat_().forEach(function (e) { tinhNoiDungSheet_(e.name, true); });
    veNhapDiem_();
    veXepHang_();
  });
  thongBao_('Đã tính lại tất cả nội dung.');
}

function khoa_(fn, imLang) {
  var lock = LockService.getDocumentLock();
  if (!lock) return fn();
  if (imLang) { if (!lock.tryLock(28000)) return; } // lần chạy sau sẽ đồng bộ bù
  else lock.waitLock(25000);
  try { return fn(); } finally { lock.releaseLock(); }
}

/** Tự chạy mỗi khi có người sửa ô. */
function onEdit(ev) {
  if (!ev || !ev.range) return;
  var sh = ev.range.getSheet(), ten = sh.getName();
  var r = ev.range.getRow(), c = ev.range.getColumn();
  if (ten === SH_NHAP) {
    if (c === 2 && r <= 3) { veNhapDiem_(); return; }
    if (r + ev.range.getNumRows() - 1 < DONG_DAU_NHAP) return;
    // Chụp ngay giá trị vừa gõ + nội dung/vòng đang chọn, TRƯỚC khi chờ khóa:
    // trọng tài gõ liên tục thì các lần chạy xếp hàng chờ nhau, không được để mất điểm.
    var r0 = Math.max(r, DONG_DAU_NHAP), nr = r + ev.range.getNumRows() - r0;
    var chup = {
      chon: sh.getRange(2, 2, 2, 1).getValues(),
      gt: sh.getRange(r0, 1, nr, Math.max(sh.getLastColumn(), COT_NHAP + 4)).getValues()
    };
    khoa_(function () { ghiTuNhapDiem_(sh, chup); }, true);
    return;
  }
  if (ten === SH_XH) {
    if (c === 2 && r === 2) sh.getRange(3, 2).setValue(XH_TAT_CA);
    if (c === 2 && r <= 3) veXepHang_();
    return;
  }
  if (ten === SH_CD) { // đổi luật (số đi tiếp, solo...) thì tính lại ngay
    khoa_(function () { docCaiDat_().forEach(function (e) { tinhNoiDungSheet_(e.name, true); }); });
    return;
  }
  if (SHEET_HE_THONG.indexOf(ten) >= 0) return;
  if (!docBoCuc_(ten) || r + ev.range.getNumRows() - 1 < DONG_DAU_ND) return;
  khoa_(function () {
    tinhNoiDungSheet_(ten, true);
    veLaiCacBang_(ten);
  });
}

/** Vẽ lại các sheet xem (nhập điểm, in danh sách, xếp hạng) đang chọn nội dung này. */
function veLaiCacBang_(ten) {
  var chon = function (t) { var s = ss_().getSheetByName(t); return s && chuanTen_(s.getRange(2, 2).getValue()) === ten; };
  if (chon(SH_NHAP)) veNhapDiem_();
  if (chon(SH_XH)) veXepHang_();
}

// ------------------------------------------------------------------ IN DANH SÁCH / BẢNG XẾP HẠNG
function capNhatChonNoiDung_() {
  var ten = docCaiDat_().map(function (e) { return e.name; });
  if (!ten.length) return;
  var rule = SpreadsheetApp.newDataValidation().requireValueInList(ten, true).build();
  var sXH = layHoacTaoSheet_(SH_XH), sNhap = layHoacTaoSheet_(SH_NHAP);
  [sNhap, sXH].forEach(function (s) {
    s.getRange(2, 1).setValue('Nội dung:').setFontWeight('bold');
    var o = s.getRange(2, 2);
    o.setDataValidation(rule).setBackground(MAU_NHAP).setFontWeight('bold');
    if (ten.indexOf(chuanTen_(o.getValue())) < 0) o.setValue(ten[0]);
  });
  [sNhap].forEach(function (s) {
    s.getRange(3, 1).setValue('Vòng số:').setFontWeight('bold');
    var v = s.getRange(3, 2);
    v.setDataValidation(SpreadsheetApp.newDataValidation().requireValueInList(['1', '2', '3', '4', '5', '6', '7', '8'], true).build())
      .setBackground(MAU_NHAP).setFontWeight('bold');
    if (soHoa_(v.getValue()) === null) v.setValue(1);
  });
  veNhapDiem_();
  veXepHang_();
}

/**
 * Thứ tự bắn của vòng r (danh sách chỉ số dòng): vòng 1 theo SBD; vòng sau chỉ người ĐI TIẾP,
 * xếp theo điểm xét vòng trước từ THẤP đến CAO (ít điểm bắn trước, nhiều điểm bắn cuối).
 */
function thuTuBan_(t, r) {
  var ds = [];
  t.dong.forEach(function (d, j) {
    if (d.bo) return;
    if (r > 0 && t.ket.dong[j].vong[r - 1].kq !== KQ_DI_TIEP) return;
    ds.push(j);
  });
  var cach = r === 0 ? XEP_SBD : (t.e.rounds[r].order || XEP_THAP);
  if (cach !== XEP_SBD) {
    var dau = cach === XEP_CAO ? -1 : 1;
    var k = function (j) {
      var o = t.ket.dong[j].vong[r - 1], sc = t.dong[j].sc[r - 1] || {};
      return [o.xet === null ? -1e15 : o.xet, nz_(soHoa_(sc.solo)), nz_(soHoa_(sc.solo2))];
    };
    ds.sort(function (a, b) {
      var x = k(a), y = k(b);
      for (var q = 0; q < x.length; q++) if (x[q] !== y[q]) return dau * (x[q] - y[q]);
      return (soHoa_(t.dong[a].id) || 0) - (soHoa_(t.dong[b].id) || 0);
    });
  }
  return ds;
}

// ------------------------------------------------------------------ SHEET NHẬP ĐIỂM (theo từng vòng)
function veNhapDiem_() {
  var s = ss_().getSheetByName(SH_NHAP);
  if (!s) return;
  var ten = chuanTen_(s.getRange(2, 2).getValue());
  var r = (soHoa_(s.getRange(3, 2).getValue()) || 1) - 1;
  var t = tinhNoiDungSheet_(ten, false);
  var nC = Math.max(s.getLastColumn(), 16);
  if (s.getLastRow() >= 5) {
    var cu = s.getRange(5, 1, s.getLastRow() - 4, nC);
    cu.clear();
    cu.clearDataValidations();
  }
  s.getRange(1, 1).setValue('NHẬP ĐIỂM THEO VÒNG').setFontSize(14).setFontWeight('bold').setFontColor(MAU_DAU);
  s.getRange(1, 4).setValue(tenGiai_()).setFontWeight('bold').setFontColor(MAU_DAU);
  if (!t) { s.getRange(2, 4).setValue('Chưa có sheet nội dung này (chạy menu 5).'); return; }
  var e = t.e;
  if (r >= e.rounds.length) { r = e.rounds.length - 1; s.getRange(3, 2).setValue(r + 1); }
  var bc = boCuc_(e);
  var ds = thuTuBan_(t, r);
  var tt = t.ket.vong[r];
  var chuaChot = r > 0 ? t.ket.vong[r - 1].canSolo + t.ket.vong[r - 1].chuaNhap : 0;
  var dong2 = e.rounds[r].name + ': ' + tt.tomTat;
  var cach = r === 0 ? XEP_SBD : (e.rounds[r].order || XEP_THAP);
  var dong3 = cach === XEP_SBD ? 'Thứ tự bắn: theo SBD.' : cach === XEP_CAO
    ? 'Thứ tự bắn: theo điểm xét vòng trước, NHIỀU điểm bắn trước, ÍT điểm bắn cuối.'
    : 'Thứ tự bắn: theo điểm xét vòng trước, ÍT điểm bắn trước, NHIỀU điểm bắn cuối.';
  if (chuaChot) dong3 = '⚠ Vòng trước còn ' + chuaChot + ' người chưa nhập điểm hoặc cần solo: danh sách CHƯA CHỐT.';
  s.getRange(2, 4).setValue(dong2).setFontWeight('bold').setFontColor('#000000');
  s.getRange(3, 4).setValue(dong3).setFontColor(chuaChot ? '#C00000' : '#555555').setFontWeight(chuaChot ? 'bold' : 'normal');
  var hdr = ['STT', 'LOẠT', 'LANE', e.team ? 'SỐ TT' : 'SBD', e.team ? 'TÊN TEAM' : 'HỌ VÀ TÊN', e.team ? 'THÀNH VIÊN' : 'TEAM / CLB',
    r === 0 ? '' : 'ĐIỂM XÉT VÒNG TRƯỚC'].concat(bc.nhap, bc.tinh);
  tieuDe_(s.getRange(5, 1, 1, hdr.length).setValues([hdr]));
  if (ds.length) {
    var data = ds.map(function (j, k) {
      var d = t.dong[j], kq = t.ket.dong[j].vong[r], sc = d.sc[r];
      var row = [k + 1, Math.floor(k / e.lanes) + 1, k % e.lanes + 1, soHoa_(d.id) !== null ? soHoa_(d.id) : d.id, d.ten, d.team,
        r === 0 ? '' : t.ket.dong[j].vong[r - 1].xet];
      row = row.concat(sc.parts.map(function (x) { return x === null || x === undefined ? '' : x; }),
        [sc.solo === undefined ? '' : sc.solo, sc.solo2 === undefined ? '' : sc.solo2]);
      if (e.parts > 1) row.push(kq.diem === null ? '' : kq.diem);
      row.push(kq.xet === null ? '' : kq.xet, kq.kq === KQ_CHUA_NHAP ? '' : kq.kq);
      return row;
    });
    var n = data.length;
    s.getRange(DONG_DAU_NHAP, 1, n, hdr.length).setValues(data).setBorder(true, true, true, true, true, true)
      .setHorizontalAlignment('center').setBackground(null);
    s.getRange(DONG_DAU_NHAP, 5, n, 2).setHorizontalAlignment('left');
    s.getRange(DONG_DAU_NHAP, 4, n, 1).setFontWeight('bold');
    s.getRange(DONG_DAU_NHAP, COT_NHAP, n, bc.nhap.length).setBackground(MAU_NHAP)
      .setDataValidation(SpreadsheetApp.newDataValidation().requireNumberBetween(-1000, 100000).setAllowInvalid(false)
        .setHelpText('Nhập số điểm (đã nhân hệ số).').build());
    s.getRange(DONG_DAU_NHAP, COT_NHAP + bc.nhap.length, n, bc.tinh.length).setBackground(MAU_XAM);
    // tách loạt bằng màu nền xen kẽ ở cột LOẠT/LANE
    var mau = data.map(function (row) { return [row[1] % 2 ? '#DDEBF7' : '#FFFFFF', row[1] % 2 ? '#DDEBF7' : '#FFFFFF']; });
    s.getRange(DONG_DAU_NHAP, 2, n, 2).setBackgrounds(mau);
    var kqR = s.getRange(DONG_DAU_NHAP, hdr.length, n, 1);
    var rules = [[KQ_DI_TIEP, '#C6EFCE', '#006100'], [KQ_LOAI, '#FFC7CE', '#9C0006'], [KQ_CAN_SOLO, '#FFEB9C', '#9C5700'],
      [KQ_SOLO_LAI, '#FFEB9C', '#9C5700']].map(function (m) {
      return SpreadsheetApp.newConditionalFormatRule().whenTextEqualTo(m[0]).setBackground(m[1]).setFontColor(m[2])
        .setBold(true).setRanges([kqR]).build();
    });
    s.setConditionalFormatRules(rules);
  }
  s.setFrozenRows(5);
  [45, 130, 50, 60, 200, 190, 90].forEach(function (w, i) { s.setColumnWidth(i + 1, w); });
  for (var c = COT_NHAP; c <= hdr.length; c++) s.setColumnWidth(c, 80);
}

/**
 * Trọng tài gõ ở sheet NHẬP ĐIỂM: ghi về sheet nội dung theo SBD, tính lại, vòng đủ điểm thì chuyển vòng sau.
 * Không bao giờ ghi đè cột nhập của sheet NHẬP ĐIỂM (trừ khi chuyển vòng), để gõ liên tục không bị mất điểm.
 * Mỗi lần chạy đồng bộ TẤT CẢ ô nhập đang hiện, nên lần chạy nào bị lỡ thì lần sau bù lại.
 */
function ghiTuNhapDiem_(s, chup) {
  var ten = chuanTen_(chup.chon[0][0]);
  var r = (soHoa_(chup.chon[1][0]) || 1) - 1;
  var e = docCaiDat_().filter(function (x) { return x.name === ten; })[0];
  var sh = ss_().getSheetByName(ten);
  if (!e || !sh || !docBoCuc_(ten) || r >= e.rounds.length) return;
  var bc = boCuc_(e), nNhap = bc.nhap.length;
  var hienTai = s.getRange(2, 2, 2, 1).getValues();
  var cungView = chuanTen_(hienTai[0][0]) === ten && (soHoa_(hienTai[1][0]) || 1) - 1 === r;
  var rows = chup.gt;
  if (cungView && s.getLastRow() >= DONG_DAU_NHAP) {
    rows = s.getRange(DONG_DAU_NHAP, 1, s.getLastRow() - DONG_DAU_NHAP + 1, COT_NHAP + nNhap - 1).getValues();
  }
  var nMain = sh.getLastRow() - DONG_DAU_ND + 1;
  if (nMain < 1) return;
  var ids = sh.getRange(DONG_DAU_ND, 1, nMain, 1).getValues().map(function (x) { return maSo_(x[0]); });
  var cotMain = cotVong_(e, r) + 1;
  var khoi = sh.getRange(DONG_DAU_ND, cotMain, nMain, nNhap).getValues();
  var doi = false;
  rows.forEach(function (row) {
    var i = ids.indexOf(maSo_(row[3]));
    if (maSo_(row[3]) === '' || i < 0) return;
    for (var k = 0; k < nNhap; k++) {
      var v = row[COT_NHAP - 1 + k];
      if (v === undefined) continue;
      if (String(v) !== String(khoi[i][k])) { khoi[i][k] = v; doi = true; }
    }
  });
  if (!doi) return; // lần chạy trước đã ghi giúp rồi
  var xong = function (tt) { var v = tt && tt.ket.vong[r]; return !!(v && v.thi && !v.chuaNhap && !v.canSolo); };
  var xongTruoc = xong(tinhNoiDungSheet_(ten, false)); // sửa điểm ở vòng đã xong thì không tự nhảy vòng
  sh.getRange(DONG_DAU_ND, cotMain, nMain, nNhap).setValues(khoi);
  var t = tinhNoiDungSheet_(ten, true);
  if (!t) return;
  if (xong(t) && !xongTruoc) {
    if (r < e.rounds.length - 1) {
      if (cungView) { s.getRange(3, 2).setValue(r + 2); veNhapDiem_(); }
      thongBao_(e.rounds[r].name + ' đã đủ điểm. Đã chuyển sang ' + e.rounds[r + 1].name + ' với thứ tự bắn mới.', 'Xong vòng');
    } else {
      if (cungView) capNhatCotTinhNhap_(s, t, r);
      thongBao_('Đã nhập xong vòng cuối. Xem kết quả ở sheet BẢNG XẾP HẠNG.', 'Xong nội dung');
    }
  } else if (cungView) {
    capNhatCotTinhNhap_(s, t, r);
  }
  var xh = ss_().getSheetByName(SH_XH);
  if (xh && chuanTen_(xh.getRange(2, 2).getValue()) === ten) veXepHang_();
}

/** Chỉ cập nhật các cột máy tính (ĐIỂM, ĐIỂM XÉT, KẾT QUẢ) và dòng tóm tắt của sheet NHẬP ĐIỂM. */
function capNhatCotTinhNhap_(s, t, r) {
  var e = t.e, bc = boCuc_(e);
  s.getRange(2, 4).setValue(e.rounds[r].name + ': ' + t.ket.vong[r].tomTat);
  var n = s.getLastRow() - DONG_DAU_NHAP + 1;
  if (n < 1) return;
  var viTri = {};
  t.dong.forEach(function (d, j) { viTri[d.id] = j; });
  var out = s.getRange(DONG_DAU_NHAP, 4, n, 1).getValues().map(function (x) {
    var j = viTri[maSo_(x[0])];
    var row = [];
    if (j === undefined) { bc.tinh.forEach(function () { row.push(''); }); return row; }
    var kq = t.ket.dong[j].vong[r];
    if (e.parts > 1) row.push(kq.diem === null ? '' : kq.diem);
    row.push(kq.xet === null ? '' : kq.xet, kq.kq === KQ_CHUA_NHAP ? '' : kq.kq);
    return row;
  });
  s.getRange(DONG_DAU_NHAP, COT_NHAP + bc.nhap.length, n, bc.tinh.length).setValues(out);
}

var XH_TAT_CA = 'TẤT CẢ';

function veXepHang_() {
  var s = ss_().getSheetByName(SH_XH);
  if (!s) return;
  var ten = chuanTen_(s.getRange(2, 2).getValue());
  var t = tinhNoiDungSheet_(ten, false);
  if (s.getLastRow() >= 4) s.getRange(4, 1, s.getLastRow() - 3, Math.max(s.getLastColumn(), 8)).clear();
  s.getRange(3, 4).clearContent();
  s.setConditionalFormatRules([]);
  s.getRange(1, 1).setValue('BẢNG XẾP HẠNG').setFontSize(14).setFontWeight('bold').setFontColor(MAU_DAU);
  if (!t) { s.getRange(2, 4).setValue('Chưa có sheet nội dung này (chạy menu 5).'); return; }
  // ô chọn vòng: TẤT CẢ hoặc tên từng vòng của nội dung đang chọn
  var tenVong = t.e.rounds.map(function (v) { return v.name; });
  s.getRange(3, 1).setValue('Vòng:').setFontWeight('bold');
  var o = s.getRange(3, 2);
  o.setDataValidation(SpreadsheetApp.newDataValidation().requireValueInList([XH_TAT_CA].concat(tenVong), true).build())
    .setBackground(MAU_NHAP).setFontWeight('bold');
  var chonV = chuanTen_(o.getValue());
  var r = tenVong.indexOf(chonV);
  if (r < 0 && chonV !== XH_TAT_CA) o.setValue(XH_TAT_CA);
  s.getRange(2, 4).setValue(tenGiai_());
  var x = r < 0 ? bangXepHang_(t) : bangVong_(t, r);
  if (r >= 0) s.getRange(3, 4).setValue(tenVong[r] + ': ' + t.ket.vong[r].tomTat).setFontColor('#555555');
  tieuDe_(s.getRange(4, 1, 1, x.hdr.length).setValues([x.hdr]));
  if (x.rows.length) {
    s.getRange(5, 1, x.rows.length, x.hdr.length).setValues(x.rows).setBorder(true, true, true, true, true, true);
    s.getRange(5, 1, x.rows.length, 2).setHorizontalAlignment('center').setFontWeight('bold');
    if (r >= 0) {
      s.getRange(5, 5, x.rows.length, x.hdr.length - 4).setHorizontalAlignment('center');
      var kqR = s.getRange(5, x.hdr.length, x.rows.length, 1);
      s.setConditionalFormatRules([[KQ_DI_TIEP, '#C6EFCE', '#006100'], [KQ_LOAI, '#FFC7CE', '#9C0006'],
        [KQ_CAN_SOLO, '#FFEB9C', '#9C5700'], [KQ_SOLO_LAI, '#FFEB9C', '#9C5700']].map(function (m) {
        return SpreadsheetApp.newConditionalFormatRule().whenTextEqualTo(m[0]).setBackground(m[1]).setFontColor(m[2])
          .setBold(true).setRanges([kqR]).build();
      }));
    }
  }
  s.setColumnWidth(3, 200); s.setColumnWidth(4, 190);
}

/** Bảng xếp hạng dạng bảng, dùng cho sheet và trang bảng điểm. */
function bangXepHang_(t) {
  var e = t.e;
  var hdr = ['HẠNG', e.team ? 'SỐ TT' : 'SBD', e.team ? 'TÊN TEAM' : 'HỌ VÀ TÊN', e.team ? 'THÀNH VIÊN' : 'TEAM / CLB']
    .concat(e.rounds.map(function (v) { return v.name; }), ['TỔNG', 'VÒNG ĐẠT', 'GIẢI']);
  var ds = [];
  t.dong.forEach(function (d, j) {
    var k = t.ket.dong[j];
    if (d.bo) return;
    ds.push({ h: k.hang === '' ? 1e9 : k.hang, id: soHoa_(d.id) !== null ? soHoa_(d.id) : d.id,
      row: [k.hang, soHoa_(d.id) !== null ? soHoa_(d.id) : d.id, d.ten, d.team]
        .concat(k.vong.map(function (o) { return o.diem === null ? '' : o.diem; }), [k.tong === null ? '' : k.tong, k.vongDat, k.giai]) });
  });
  ds.sort(function (a, b) { return a.h - b.h || (a.id > b.id ? 1 : -1); });
  return { hdr: hdr, rows: ds.map(function (x) { return x.row; }), vong: t.ket.vong };
}

// ------------------------------------------------------------------ HƯỚNG DẪN
var HUONG_DAN = [
  'PHẦN MỀM TỔ CHỨC GIẢI NÁ CAO SU TRÊN GOOGLE SHEET',
  'Mỗi file dùng cho MỘT thể loại (Bia đổ, Bia giấy hoặc Bia mục tiêu), gồm nội dung Cá nhân và Đồng đội. Giải có nhiều thể loại: Tệp > Tạo bản sao cho mỗi thể loại.',
  'Ô vàng / xanh lá là ô nhập. Ô xám là máy tự tính, không gõ vào. Menu "🎯 Tổ chức giải" nằm trên thanh menu (cạnh Trợ giúp).',
  '',
  'QUY TRÌNH',
  '1. CÀI ĐẶT: tên giải, thể loại; bảng nội dung (CÁ NHÂN, ĐỒNG ĐỘI): số lane mỗi loạt, các mức giải; bảng vòng thi: tên vòng, cộng dồn từ vòng số mấy, số người đi tiếp, bằng điểm ở ranh giới thì SOLO hay LẤY HẾT, và XẾP THỨ TỰ BẮN (vòng 1 luôn theo SBD; vòng sau chọn ĐIỂM THẤP BẮN TRƯỚC, ĐIỂM CAO BẮN TRƯỚC hoặc THEO SBD).',
  '2. ĐĂNG KÝ: nhập họ tên, team. VĐV tự bốc số thì ghi vào cột SBD. ĐĂNG KÝ TEAM: nhập tên team thi đồng đội.',
  '3. Bấm menu "3. Bốc thăm SBD" (và "4. Bốc thăm thứ tự team"): máy chia số cho người chưa có số, tách người cùng team ra xa nhau. Số đã có giữ nguyên.',
  '4. Bấm menu "5. Tạo / cập nhật sheet nội dung". Đăng ký thêm người hay đổi số vòng thì bấm lại, điểm đã nhập được giữ nguyên.',
  '5. NHẬP ĐIỂM: chọn nội dung và vòng ở ô vàng. Sheet chỉ hiện người được thi vòng đó, đã xếp thứ tự bắn và chia loạt / lane (in ra phát trọng tài bàn: Ctrl+P). Trọng tài Điểm gõ điểm (đã nhân hệ số) vào cột ĐIỂM. Máy tự tính ĐIỂM XÉT và KẾT QUẢ: ĐI TIẾP / LOẠI / CẦN SOLO. Nhập đủ cả vòng (kể cả solo) thì sheet tự chuyển sang vòng tiếp theo.',
  '6. CẦN SOLO: nhập số trúng solo vào cột SOLO cho cả nhóm bằng điểm. Vẫn hòa thì máy báo SOLO LẠI, nhập tiếp cột SOLO LẠI.',
  '7. Sheet CÁ NHÂN / ĐỒNG ĐỘI là bảng tổng hợp mọi vòng; sửa điểm ở đó cũng được. Ai bỏ thi thì đánh x ở cột BỎ THI, không xóa dòng.',
  '8. BẢNG XẾP HẠNG: chọn nội dung, máy xếp hạng (vào vòng sâu hơn đứng trên, cùng vòng thì so điểm xét, rồi solo, rồi điểm vòng ghi ở cột HÒA KHI XẾP HẠNG) và ghi tên giải.',
  '9. Bảng điểm trực tiếp cho khán giả (không bắt buộc): xem menu "Link bảng điểm trực tiếp".',
  '10. Gửi bảng qua Zalo: bôi đen vùng cần gửi, bấm menu "Chép vùng đang chọn thành ảnh", bấm Sao chép ảnh, sang Zalo bấm Ctrl+V.',
  '11. NHÀ TÀI TRỢ: ghi tên, tiền mặt, hiện vật của từng nhà tài trợ / người ủng hộ để vinh danh. Máy tự cộng tổng tiền mặt.',
  '',
  'LƯU Ý',
  '• Chỉ một người (trọng tài Điểm) nhập điểm. Ai khác chỉ cần quyền Xem.',
  '• Sửa nhầm thì gõ lại số đúng, hoặc bấm Ctrl+Z. Google Sheet lưu lịch sử: Tệp > Nhật ký phiên bản.',
  '• Nếu máy chưa tự tính, bấm menu "Tính lại tất cả".',
  '• Người không có điểm ở một vòng mà đáng lẽ phải thi được ghi CHƯA NHẬP và chưa được xếp hạng ở vòng đó.'
];

// ------------------------------------------------------------------ DỮ LIỆU CHẠY THỬ
function napDuLieuMau() {
  if (typeof DU_LIEU_MAU === 'undefined') { baoLoi_('Chưa dán file DuLieuMau vào Apps Script.'); return; }
  if (!hoi_('Nạp dữ liệu chạy thử (Bia đổ VSC 2025) sẽ XÓA toàn bộ dữ liệu đang có trong file này. Tiếp tục?')) return;
  napDuLieuMau_();
  baoLoi_('Đã nạp dữ liệu Bia đổ VSC 2025. Mở sheet NHẬP ĐIỂM, chọn vòng để xem thứ tự bắn; thử sửa một điểm để thấy máy tự tính lại.');
}

function napDuLieuMau_() {
  var m = DU_LIEU_MAU;
  var ss = ss_();
  // xóa sheet nội dung cũ
  ss.getSheets().forEach(function (sh) {
    if (SHEET_HE_THONG.indexOf(sh.getName()) < 0 && docBoCuc_(sh.getName())) ss.deleteSheet(sh);
  });
  taoCauTruc_({ tenGiai: m.tenGiai, theLoai: m.theLoai, noiDung: m.noiDung, vong: m.vong });
  capNhatCotDangKy();
  var dk = ss.getSheetByName(SH_DK);
  dk.getRange(4, 1, m.vdv.length, 4).setValues(m.vdv.map(function (r, i) { return [i + 1].concat(r); }));
  var tk = ss.getSheetByName(SH_TK);
  tk.getRange(4, 1, m.team.length, 3).setValues(m.team.map(function (r, i) { return [i + 1].concat(r); }));
  docCaiDat_().forEach(function (e) {
    dungSheetNoiDung_(e);
    var sh = ss.getSheetByName(e.name);
    var bc = boCuc_(e);
    var nC = SO_COT_CO_DINH + e.rounds.length * bc.rong;
    var n = sh.getLastRow() - DONG_DAU_ND + 1;
    if (n < 1) return;
    var gt = sh.getRange(DONG_DAU_ND, 1, n, nC).getValues();
    var d = m.diem[e.name] || {};
    gt.forEach(function (row) {
      var x = d[maSo_(row[0])];
      if (!x) return;
      row[3] = x.bo;
      x.d.forEach(function (v, r) {
        var c = cotVong_(e, r);
        for (var k = 0; k < v.length; k++) row[c + k] = v[k];
      });
    });
    sh.getRange(DONG_DAU_ND, 1, n, nC).setValues(gt);
    tinhNoiDungSheet_(e.name, true);
  });
  capNhatChonNoiDung_();
  sapXepSheet_();
}

/**
 * BẢNG ĐIỂM TRỰC TIẾP cho khán giả (chỉ xem, không sửa được gì).
 * Cách bật: Triển khai > Tùy chọn triển khai mới > Ứng dụng web,
 * Thực thi với tư cách: Tôi; Người có quyền truy cập: Bất kỳ ai.
 */
function doGet() {
  ghiNhoLinkBangDiem_();
  return HtmlService.createHtmlOutput(TRANG_BANG_DIEM)
    .setTitle('Bảng điểm trực tiếp')
    .addMetaTag('viewport', 'width=device-width, initial-scale=1');
}

/** Gọi từ trang bảng điểm. Có bộ nhớ đệm 20 giây để nhiều người xem cùng lúc không làm chậm file. */
function bangDiemDuLieu(ten, vong) {
  var cache = CacheService.getScriptCache();
  var r = soHoa_(vong);
  var key = 'bd:' + (ten || '') + (r === null ? '' : ':' + r);
  var c = cache.get(key);
  if (c) return c;
  var ds = docCaiDat_().map(function (e) { return e.name; });
  if (ds.indexOf(ten) < 0) ten = ds[0];
  var out = { tenGiai: tenGiai_(), noiDung: ds, chon: ten, capNhat: Utilities.formatDate(new Date(), 'Asia/Ho_Chi_Minh', 'HH:mm:ss') };
  var t = ten ? tinhNoiDungSheet_(ten, false) : null;
  if (t) {
    out.dsVong = t.e.rounds.map(function (v) { return v.name; });
    if (r !== null && (r < 0 || r >= t.e.rounds.length)) r = null;
    out.chonVong = r === null ? '' : r;
    if (r === null) {
      var x = bangXepHang_(t);
      out.hdr = x.hdr; out.rows = x.rows;
      out.vong = x.vong.map(function (v) { return v.ten + ': ' + v.tomTat; });
    } else {
      var y = bangVong_(t, r);
      out.hdr = y.hdr; out.rows = y.rows; out.hl = y.hl;
      out.vong = [t.e.rounds[r].name + ': ' + t.ket.vong[r].tomTat];
    }
  }
  out.taiTro = dsTaiTro_();
  var s = JSON.stringify(out);
  try { cache.put(key, s, 20); } catch (err) { /* quá 100KB thì bỏ qua đệm */ }
  return s;
}

/**
 * Bảng của một vòng: chỉ người được thi vòng đó, xếp theo điểm xét (cao trước), rồi solo, solo lại.
 * Người chưa có điểm đứng cuối. Tô sáng người ĐI TIẾP.
 */
function bangVong_(t, r) {
  var e = t.e, cfg = e.rounds[r];
  var tu = soHoa_(cfg.from);
  var coXet = tu !== null && Math.floor(tu) - 1 < r;
  var ds = thuTuBan_(t, r).map(function (j) {
    var d = t.dong[j], o = t.ket.dong[j].vong[r], sc = d.sc[r] || {};
    return { j: j, d: d, o: o, solo: soHoa_(sc.solo), solo2: soHoa_(sc.solo2), id: soHoa_(d.id) !== null ? soHoa_(d.id) : d.id };
  });
  var coSolo = ds.some(function (x) { return x.solo !== null; });
  var coSolo2 = ds.some(function (x) { return x.solo2 !== null; });
  var khoa = function (x) { return [x.o.xet === null ? -1e15 : x.o.xet, nz_(x.solo), nz_(x.solo2)]; };
  ds.sort(function (a, b) {
    var p = khoa(a), q = khoa(b);
    for (var i = 0; i < p.length; i++) if (p[i] !== q[i]) return q[i] - p[i];
    return a.id > b.id ? 1 : a.id < b.id ? -1 : 0;
  });
  var hdr = ['HẠNG VÒNG', e.team ? 'SỐ TT' : 'SBD', e.team ? 'TÊN TEAM' : 'HỌ VÀ TÊN', e.team ? 'THÀNH VIÊN' : 'TEAM / CLB', 'ĐIỂM']
    .concat(coXet ? ['ĐIỂM XÉT'] : [], coSolo ? ['SOLO'] : [], coSolo2 ? ['SOLO LẠI'] : [], ['KẾT QUẢ']);
  var rows = [], hl = [], hang = 0, truoc = null;
  ds.forEach(function (x, k) {
    var kk = khoa(x).join('|');
    if (kk !== truoc) { hang = k + 1; truoc = kk; }
    var row = [x.o.xet === null ? '' : hang, x.id, x.d.ten, x.d.team, x.o.diem === null ? '' : x.o.diem];
    if (coXet) row.push(x.o.xet === null ? '' : x.o.xet);
    if (coSolo) row.push(x.solo === null ? '' : x.solo);
    if (coSolo2) row.push(x.solo2 === null ? '' : x.solo2);
    row.push(x.o.kq);
    rows.push(row); hl.push(x.o.kq === KQ_DI_TIEP);
  });
  return { hdr: hdr, rows: rows, hl: hl };
}

/** Tên nhà tài trợ theo thứ tự trong sheet NHÀ TÀI TRỢ (chỉ tên, không kèm tiền / hiện vật). */
function dsTaiTro_() {
  var sh = ss_().getSheetByName(SH_TT);
  if (!sh || sh.getLastRow() < 4) return [];
  return sh.getRange(4, 2, sh.getLastRow() - 3, 1).getValues()
    .map(function (r) { return chuanTen_(r[0]); })
    .filter(function (t) { return t !== ''; });
}

function xoaBoNho_() {
  try {
    var keys = ['bd:'];
    docCaiDat_().forEach(function (e) {
      keys.push('bd:' + e.name);
      for (var r = 0; r < e.rounds.length; r++) keys.push('bd:' + e.name + ':' + r);
    });
    CacheService.getScriptCache().removeAll(keys);
  } catch (err) { /* không sao */ }
}

/**
 * Ghi nhớ link bảng điểm của CHÍNH file này (ghi chú ở ô A1 sheet CÀI ĐẶT: mã script|link).
 * File tạo bản sao có mã script khác nên không dùng nhầm link của file gốc.
 */
function ghiNhoLinkBangDiem_() {
  try {
    var url = ScriptApp.getService().getUrl() || '';
    var cd = ss_().getSheetByName(SH_CD);
    if (!url || !cd) return;
    var ghi = ScriptApp.getScriptId() + '|' + url;
    var o = cd.getRange(1, 1);
    if (o.getNote() !== ghi) o.setNote(ghi);
  } catch (err) { /* không sao */ }
}

function linkBangDiem_() {
  try {
    var cd = ss_().getSheetByName(SH_CD);
    var p = String(cd ? cd.getRange(1, 1).getNote() : '').split('|');
    return p.length === 2 && p[0] === ScriptApp.getScriptId() ? p[1] : '';
  } catch (err) { return ''; }
}

function hienLinkBangDiem() {
  var url = linkBangDiem_();
  var html = url
    ? '<p>Link bảng điểm trực tiếp (gửi cho khán giả, chiếu lên màn hình):</p><p><a href="' + url + '" target="_blank">' + url + '</a></p>' +
      '<p style="color:#666">Trang tự cập nhật mỗi 20 giây. Khán giả chỉ xem được, không sửa được gì.</p>'
    : '<p>Chưa bật bảng điểm trực tiếp. Cách bật (làm một lần):</p><ol>' +
      '<li>Menu Tiện ích mở rộng &gt; Apps Script.</li>' +
      '<li>Bấm nút xanh <b>Triển khai</b> &gt; <b>Tùy chọn triển khai mới</b>.</li>' +
      '<li>Bấm bánh răng, chọn <b>Ứng dụng web</b>.</li>' +
      '<li>Thực thi với tư cách: <b>Tôi</b>. Người có quyền truy cập: <b>Bất kỳ ai</b>.</li>' +
      '<li>Bấm Triển khai. Bấm vào link Ứng dụng web hiện ra để mở bảng điểm một lần.</li>' +
      '<li>Quay lại bấm menu này: link sẽ hiện ở đây để gửi khán giả.</li></ol>' +
      '<p style="color:#666">File tạo bản sao từ file khác cũng phải làm lại các bước này một lần.</p>';
  SpreadsheetApp.getUi().showModalDialog(
    HtmlService.createHtmlOutput('<div style="font-family:Arial;font-size:14px">' + html + '</div>').setWidth(520).setHeight(300),
    'Bảng điểm trực tiếp');
}

var TRANG_BANG_DIEM = '<!DOCTYPE html><html><head><base target="_top"><meta charset="utf-8">' +
'<style>' +
'body{margin:0;font-family:Arial,Helvetica,sans-serif;background:#0f1b33;color:#fff}' +
'header{padding:14px 16px;background:#1F3864;position:sticky;top:0}' +
'h1{margin:0 0 8px;font-size:20px}' +
'select{font-size:16px;padding:6px 8px;border-radius:6px;border:0;max-width:100%}.chon{display:flex;flex-wrap:wrap;gap:8px}' +
'#tt{font-size:12px;color:#b8c7e6;margin-top:6px}' +
'#vong{padding:8px 16px;font-size:13px;color:#ffd966}' +
'.wrap{overflow-x:auto;padding:0 8px 24px}' +
'table{border-collapse:collapse;width:100%;background:#fff;color:#111;font-size:14px}' +
'th{background:#2F5597;color:#fff;padding:6px;position:sticky;top:0;white-space:nowrap}' +
'td{padding:5px 6px;border-bottom:1px solid #ddd;text-align:center;white-space:nowrap}' +
'td.t{text-align:left}tr.g td{background:#FFF2CC;font-weight:bold}' +
'#taitro{padding:8px 16px 32px;text-align:center}#taitro h2{font-size:16px;color:#ffd966;margin:8px 0}' +
'#taitro ol{list-style:none;padding:0;margin:0;display:flex;flex-wrap:wrap;justify-content:center;gap:6px 18px;font-size:14px}' +
'</style></head><body>' +
'<header><h1 id="giai">Bảng điểm trực tiếp</h1>' +
'<div class="chon"><select id="nd" onchange="doiNd()"></select><select id="vg" onchange="tai()"><option value="">TẤT CẢ CÁC VÒNG</option></select></div><div id="tt">Đang tải…</div></header>' +
'<div id="vong"></div><div class="wrap"><table id="bang"></table></div><div id="taitro"></div>' +
'<script>' +
'function esc(s){return String(s===null||s===undefined?"":s).replace(/[&<>"]/g,function(c){return{"&":"&amp;","<":"&lt;",">":"&gt;","\\"":"&quot;"}[c];});}' +
'function ve(s){var d=JSON.parse(s);document.getElementById("giai").textContent=d.tenGiai||"Bảng điểm trực tiếp";' +
'var sel=document.getElementById("nd");if(sel.options.length!==d.noiDung.length){sel.innerHTML=d.noiDung.map(function(n){return"<option>"+esc(n)+"</option>";}).join("");}' +
'sel.value=d.chon;var vg=document.getElementById("vg"),dv=d.dsVong||[],ma=dv.join("|");if(vg.getAttribute("data-ma")!==ma){vg.setAttribute("data-ma",ma);vg.innerHTML="<option value=\\"\\">TẤT CẢ CÁC VÒNG</option>"+dv.map(function(n,i){return"<option value=\\""+i+"\\">"+esc(n)+"</option>";}).join("");}vg.value=String(d.chonVong===undefined?"":d.chonVong);document.getElementById("tt").textContent="Cập nhật lúc "+d.capNhat+" · tự làm mới mỗi 20 giây";' +
'document.getElementById("vong").innerHTML=(d.vong||[]).map(esc).join("<br>");' +
'var tt=d.taiTro||[];document.getElementById("taitro").innerHTML=tt.length?"<h2>CẢM ƠN CÁC NHÀ TÀI TRỢ</h2><ol>"+tt.map(function(n){return"<li>"+esc(n)+"</li>";}).join("")+"</ol>":"";' +
'if(!d.hdr){document.getElementById("bang").innerHTML="";return;}' +
'var h="<tr>"+d.hdr.map(function(x){return"<th>"+esc(x)+"</th>";}).join("")+"</tr>";' +
'd.rows.forEach(function(r,k){h+="<tr"+((d.hl?d.hl[k]:r[r.length-1])?" class=g":"")+">"+r.map(function(x,i){return"<td"+(i===2||i===3?" class=t":"")+">"+esc(x)+"</td>";}).join("")+"</tr>";});' +
'document.getElementById("bang").innerHTML=h;}' +
'function doiNd(){document.getElementById("vg").value="";tai();}' +
'function tai(){var n=document.getElementById("nd").value,v=document.getElementById("vg").value;google.script.run.withSuccessHandler(ve).withFailureHandler(function(e){document.getElementById("tt").textContent="Lỗi tải: "+e.message;}).bangDiemDuLieu(n,v);}' +
'tai();setInterval(tai,20000);' +
'</script></body></html>';

/**
 * CHÉP VÙNG ĐANG CHỌN THÀNH ẢNH: chọn một vùng trong sheet, bấm menu, máy vẽ lại vùng đó thành ảnh PNG
 * (giữ màu nền, màu chữ, chữ đậm, độ rộng cột, ô gộp) để dán vào Zalo, Messenger...
 */
var CHUP_MAX_DONG = 400, CHUP_MAX_COT = 40;
// màu của định dạng có điều kiện (Apps Script không đọc được), tô lại theo chữ
var CHUP_MAU_KQ = {};
CHUP_MAU_KQ[KQ_DI_TIEP] = ['#C6EFCE', '#006100'];
CHUP_MAU_KQ[KQ_LOAI] = ['#FFC7CE', '#9C0006'];
CHUP_MAU_KQ[KQ_CAN_SOLO] = ['#FFEB9C', '#9C5700'];
CHUP_MAU_KQ[KQ_SOLO_LAI] = ['#FFEB9C', '#9C5700'];

function chepAnhVungChon() {
  var sh = SpreadsheetApp.getActiveSheet();
  var rg = sh.getActiveRange();
  if (!rg || (rg.getNumRows() === 1 && rg.getNumColumns() === 1)) {
    baoLoi_('Hãy bôi đen vùng cần chụp (ví dụ cả bảng), rồi bấm lại menu này.');
    return;
  }
  if (rg.getNumRows() > CHUP_MAX_DONG || rg.getNumColumns() > CHUP_MAX_COT) {
    baoLoi_('Vùng chọn quá lớn (tối đa ' + CHUP_MAX_DONG + ' dòng, ' + CHUP_MAX_COT + ' cột). Hãy chọn vùng nhỏ hơn.');
    return;
  }
  var d = duLieuChup_(sh, rg);
  var html = HtmlService.createHtmlOutput(TRANG_CHUP.replace('__DATA__', JSON.stringify(d).replace(/</g, '\\u003c')))
    .setWidth(1000).setHeight(640);
  SpreadsheetApp.getUi().showModalDialog(html, 'Ảnh vùng đã chọn');
}

function duLieuChup_(sh, rg) {
  var r0 = rg.getRow(), c0 = rg.getColumn(), nr = rg.getNumRows(), nc = rg.getNumColumns();
  var w = [], h = [];
  for (var c = 0; c < nc; c++) w.push(sh.isColumnHiddenByUser(c0 + c) ? 0 : sh.getColumnWidth(c0 + c));
  for (var r = 0; r < nr; r++) {
    var an = sh.isRowHiddenByUser(r0 + r);
    try { an = an || sh.isRowHiddenByFilter(r0 + r); } catch (e) { /* không có bộ lọc */ }
    h.push(an ? 0 : sh.getRowHeight(r0 + r));
  }
  var gop = rg.getMergedRanges().map(function (m) {
    return [m.getRow() - r0, m.getColumn() - c0, m.getNumRows(), m.getNumColumns()];
  });
  return {
    v: rg.getDisplayValues(), bg: rg.getBackgrounds(), fc: rg.getFontColors(), fw: rg.getFontWeights(),
    fi: rg.getFontStyles(), fs: rg.getFontSizes(), ha: rg.getHorizontalAlignments(), va: rg.getVerticalAlignments(),
    wr: rg.getWrapStrategies().map(function (r) { return r.map(function (x) { return String(x) === 'WRAP'; }); }), w: w, h: h, gop: gop, kq: CHUP_MAU_KQ, ten: sh.getName()
  };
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
