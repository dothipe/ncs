"""Chuyển file mẫu .xlsx thành DungMau.gs: mã tự dựng các sheet khi mở một Google Sheet trống (chạy bằng onOpen, không cần cấp quyền).
Dùng: python3 dump_gs.py <mau.xlsx> <DungMau.gs>
"""
import json, sys
import openpyxl
from openpyxl.utils import get_column_letter as L, range_boundaries

wb = openpyxl.load_workbook(sys.argv[1])
px = lambda w: round(w * 7 + 5)
def mau(c, md):
    return "#" + c.rgb[-6:] if c is not None and c.type == "rgb" and c.rgb else md
def rle(ds):  # [[giá trị, số lần], ...] theo thứ tự từng dòng
    o = []
    for v in ds:
        if o and o[-1][0] == v: o[-1][1] += 1
        else: o.append([v, 1])
    return o
def hcn(o):  # gom các ô có khung thành hình chữ nhật
    o = set(o); ra = []
    while o:
        r, c = min(o); c1 = c
        while (r, c1 + 1) in o: c1 += 1
        r1 = r
        while all((r1 + 1, x) in o for x in range(c, c1 + 1)): r1 += 1
        o -= {(y, x) for y in range(r, r1 + 1) for x in range(c, c1 + 1)}
        ra.append([r, c, r1 - r + 1, c1 - c + 1])
    return ra

ds = []
for ws in wb:
    R, C = ws.max_row, ws.max_column
    o = [ws.cell(r, c) for r in range(1, R + 1) for c in range(1, C + 1)]
    f = lambda g: rle([g(x) for x in o])
    s = {"ten": ws.title, "R": R, "C": C, "v": f(lambda x: "" if x.value is None else x.value),
         "bg": f(lambda x: mau(x.fill.fgColor, "#FFFFFF") if x.fill.fill_type else "#FFFFFF"),
         "fc": f(lambda x: mau(x.font.color, "#000000")), "fs": f(lambda x: x.font.sz), "fw": f(lambda x: "bold" if x.font.b else "normal"),
         "fi": f(lambda x: "italic" if x.font.i else "normal"), "ha": f(lambda x: x.alignment.horizontal if x.alignment.horizontal in ("center", "left") else "left"),
         "va": f(lambda x: {"center": "middle", "top": "top"}.get(x.alignment.vertical, "middle")), "wr": f(lambda x: bool(x.alignment.wrap_text)),
         "nf": f(lambda x: x.number_format), "khung": hcn((x.row, x.column) for x in o if x.border.left and x.border.left.style),
         "gop": [str(m) for m in ws.merged_cells.ranges],
         "w": [[c, px(ws.column_dimensions[L(c)].width)] for c in range(1, C + 1) if L(c) in ws.column_dimensions and ws.column_dimensions[L(c)].width != 13],
         "h": [[r, round(d.height * 4 / 3)] for r, d in ws.row_dimensions.items() if d.height],
         "anCot": [c for c in range(1, C + 1) if L(c) in ws.column_dimensions and ws.column_dimensions[L(c)].hidden],
         "dv": [[str(d.sqref), d.type, d.formula1, d.formula2, bool(d.showErrorMessage), d.error or ""] for d in ws.data_validations.dataValidation],
         "cf": [[str(k.sqref), "=" + r.formula[0], mau(r.dxf.fill.bgColor if r.dxf.fill else None, ""), mau(r.dxf.font.color if r.dxf.font else None, "") if r.dxf.font else "", bool(r.dxf.font and r.dxf.font.b)]
                for k, rs in ws.conditional_formatting._cf_rules.items() for r in rs],
         "bang": [int(ws.freeze_panes[1:]) - 1, openpyxl.utils.column_index_from_string(ws.freeze_panes[0]) - 1] if ws.freeze_panes else [0, 0],
         "tab": mau(ws.sheet_properties.tabColor, "") if ws.sheet_properties.tabColor else "", "an": ws.sheet_state != "visible"}
    ds.append(s)

JS = r'''/**
 * TỰ DỰNG FILE MẪU: chỉ dùng cho một Google Sheet trống. onOpen (Code.gs) gọi dungMau_(); dựng xong thì không làm gì nữa.
 * File này được sinh từ generator/dump_gs.py, không sửa tay. Sau khi dựng xong có thể xóa file này khỏi Apps Script.
 */
function dungMau_() {
  var ss = SpreadsheetApp.getActiveSpreadsheet(), t0 = Date.now();
  var dau = ss.getSheetByName('CÀI ĐẶT');
  if (!dau) {
    if (ss.getSheets().length > 1 || ss.getSheets()[0].getLastRow() > 0) return; // không phải file trống
    ss.setSpreadsheetLocale('en_US'); ss.setSpreadsheetTimeZone('Asia/Ho_Chi_Minh');
    var cu = ss.getSheets()[0];
    MAU_KEO.forEach(function (d, i) {
      var sh = ss.insertSheet(d.ten, i), mr = sh.getMaxRows(), mc = sh.getMaxColumns();
      // chỉnh số dòng, cột trước khi có công thức, vì chèn cột sau đó sẽ làm lệch tham chiếu
      if (mc < d.C) sh.insertColumnsAfter(mc, d.C - mc); else if (mc > d.C) sh.deleteColumns(d.C + 1, mc - d.C);
      if (mr > d.R + 1) sh.deleteRows(d.R + 2, mr - d.R - 1);
      sh.getRange(1, 1).setNote('ĐANG DỰNG');
    });
    ss.deleteSheet(cu);
  }
  for (var i = 0; i < MAU_KEO.length; i++) {
    var sh = ss.getSheetByName(MAU_KEO[i].ten);
    if (!sh || sh.getRange(1, 1).getNote() !== 'ĐANG DỰNG') continue;
    if (Date.now() - t0 > 17000) { ss.toast('Đang dựng file, tải lại trang (F5) để làm tiếp.', 'Kèo ná cao su', 20); return; }
    dungSheet_(sh, MAU_KEO[i]);
    sh.getRange(1, 1).setNote('');
    SpreadsheetApp.flush();
  }
}
function dungSheet_(sh, d) {
  var trai = function (x) {
    var a = [], o = [];
    x.forEach(function (p) { for (var i = 0; i < p[1]; i++) a.push(p[0]); });
    for (var r = 0; r < d.R; r++) o.push(a.slice(r * d.C, (r + 1) * d.C));
    return o;
  };
  var v = sh.getRange(1, 1, d.R, d.C);
  v.setNumberFormats(trai(d.nf).map(function (r) { return r.map(function (x) { return x === 'General' ? '0.##########' === x ? x : 'General' : x; }); }));
  v.setValues(trai(d.v)).setFontFamily('Arial').setBackgrounds(trai(d.bg)).setFontColors(trai(d.fc)).setFontSizes(trai(d.fs))
    .setFontWeights(trai(d.fw)).setFontStyles(trai(d.fi)).setHorizontalAlignments(trai(d.ha)).setVerticalAlignments(trai(d.va)).setWraps(trai(d.wr));
  d.khung.forEach(function (k) { sh.getRange(k[0], k[1], k[2], k[3]).setBorder(true, true, true, true, true, true, '#BFBFBF', SpreadsheetApp.BorderStyle.SOLID); });
  d.gop.forEach(function (g) { sh.getRange(g).merge(); });
  d.w.forEach(function (x) { sh.setColumnWidth(x[0], x[1]); });
  d.h.forEach(function (x) { sh.setRowHeight(x[0], x[1]); });
  if (d.bang[0]) sh.setFrozenRows(d.bang[0]);
  if (d.bang[1]) sh.setFrozenColumns(d.bang[1]);
  d.dv.forEach(function (x) {
    var b = SpreadsheetApp.newDataValidation(), m;
    if (x[1] === 'list') {
      if (x[2].charAt(0) === '"') b.requireValueInList(x[2].replace(/"/g, '').split(','), true);
      else { m = /^='(.+)'!(.+)$/.exec(x[2]); b.requireValueInRange(sh.getParent().getSheetByName(m[1]).getRange(m[2].replace(/\$/g, '')), true); }
    } else b.requireNumberBetween(Number(x[2]), Number(x[3]));
    b.setAllowInvalid(!x[4]); if (x[5]) b.setHelpText(x[5]);
    x[0].split(' ').forEach(function (a) { sh.getRange(a).setDataValidation(b.build()); });
  });
  if (d.cf.length) sh.setConditionalFormatRules(d.cf.map(function (x) {
    var b = SpreadsheetApp.newConditionalFormatRule().whenFormulaSatisfied(x[1]).setRanges([sh.getRange(x[0])]);
    if (x[2]) b.setBackground(x[2]);
    if (x[3]) b.setFontColor(x[3]);
    if (x[4]) b.setBold(true);
    return b.build();
  }));
  d.anCot.forEach(function (c) { sh.hideColumns(c); });
  sh.setHiddenGridlines(true);
  if (d.tab) sh.setTabColor(d.tab);
  if (d.an) sh.hideSheet();
}
'''
JS = JS.replace("trai(d.nf).map(function (r) { return r.map(function (x) { return x === 'General' ? '0.##########' === x ? x : 'General' : x; }); })", "trai(d.nf)")
open(sys.argv[2], "w", encoding="utf-8").write(JS + "\nvar MAU_KEO = " + json.dumps(ds, ensure_ascii=False, separators=(",", ":")) + ";\n")
