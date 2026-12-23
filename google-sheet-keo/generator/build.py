"""Sinh file MẪU KÈO NÁ CAO SU (.xlsx, mở bằng Google Sheet hoặc Excel). Toàn bộ tính điểm bằng công thức.
Dùng: python3 build.py <file.xlsx> [du_lieu.json]
du_lieu.json: {"ten","ngay","diaDiem","ghiChu","teams":[..],"vong":[[tên, số viên, điểm mỗi viên]..],
               "vdv":[[tên, team, "●○●..." từng vòng]],"solo":{team:[..]}}
Sau khi đưa lên Google Sheet, dán Code.gs để sheet NHẬP ĐIỂM có ô tích và LƯU ĐIỂM.
"""
import json, sys
from openpyxl import Workbook
from openpyxl.formatting.rule import FormulaRule
from openpyxl.styles import Alignment, Border, Font, PatternFill, Protection, Side
from openpyxl.utils import get_column_letter as L
from openpyxl.worksheet.datavalidation import DataValidation

NT, NV, NP, NS = 4, 10, 40, 5            # số team, vòng, VĐV, lượt solo tối đa
NB, NO = 20, 4                           # số viên tối đa mỗi vòng, số ô gọi VĐV ở NHẬP ĐIỂM (khớp Code.gs)
DAU, NHAP, XAM = "1F3864", "FFF2CC", "EFEFEF"
MAU = ["DDEBF7", "FCE4D6", "E2EFDA", "EADCF4"]   # màu 4 team
CD, ND, SL, KQ, TI, HD = "CÀI ĐẶT", "ĐĂNG KÝ", "SOLO", "KẾT QUẢ", "MÁY TÍNH", "HƯỚNG DẪN"
CH = "NHẬP ĐIỂM"
TRUNG, CHUA = "●", "·"                # viên trúng, viên chưa bắn (trượt là ○)
P0, P1 = 6, 6 + NP - 1                   # dòng VĐV ở ĐĂNG KÝ

fill = lambda c: PatternFill("solid", fgColor=c, bgColor=c)
F = lambda **k: Font(name="Arial", **{"size": 11, **k})
line = Side(style="thin", color="BFBFBF")
BOX = Border(left=line, right=line, top=line, bottom=line)
MID = Alignment(horizontal="center", vertical="center", wrap_text=True)
LEFT = Alignment(horizontal="left", vertical="center")
OPEN = Protection(locked=False)

HUONG_DAN = [
    "KÈO NÁ CAO SU",
    "Mỗi file là MỘT kèo. Có kèo mới: vào Tệp > Tạo bản sao từ file mẫu. Chỉ gõ vào ô VÀNG, các ô khác máy tự tính.",
    "",
    "1. CÀI ĐẶT: ghi tên kèo, tên các team (2 đến 4 team) và các vòng (tối đa 10). Mỗi vòng ghi SỐ VIÊN và ĐIỂM MỖI VIÊN TRÚNG, ví dụ vòng 10m là 10 điểm, vòng 15m là 15 điểm. Vòng nào không dùng thì xóa trống cả dòng. SỐ VĐV MỖI LƯỢT (1 đến 4) là số người chấm cùng lúc, NHẬP ĐIỂM hiện đúng bấy nhiêu ô. CÁCH GỌI VĐV: Tự chọn (ai lên bắn thì chọn người đó), Gọi ngẫu nhiên, hoặc Gọi theo danh sách. LÀM KÈO MỚI: chọn trong ô đó để xóa điểm, hoặc xóa cả VĐV và điểm.",
    "2. ĐĂNG KÝ: ghi họ tên VĐV và chọn team. Điểm ở sheet này máy tự ghi, không gõ vào.",
    "3. NHẬP ĐIỂM: chọn vòng, gọi VĐV vào (chọn tên, hoặc tích GỌI TIẾP để máy gọi người chưa bắn, xen kẽ các team; gọi chưa đúng thì chọn lại tên khác, điểm người cũ vẫn giữ). Mỗi viên tích vào TRÚNG hoặc TRƯỢT, tích viên nào máy lưu ngay viên đó. Lỡ thoát ra thì mở lại chấm tiếp. Bắn xong lượt thì tích LƯU ĐIỂM để chốt, rồi chọn người tiếp theo (hoặc máy gọi, tùy CÁCH GỌI VĐV).",
    "4. Còn viên chưa chấm thì máy chưa chốt và báo còn thiếu mấy viên. Muốn sửa: tích LƯỢT TRƯỚC, hoặc chọn lại đúng vòng và tên VĐV, rồi tích lại viên sai.",
    "5. Không ai bị loại. Mọi người bắn hết các vòng, điểm cộng vào tổng của team. Team nào tổng cao hơn thì thắng.",
    "6. SOLO: chấm đủ mà các team dẫn đầu bằng nhau thì máy báo CẦN SOLO. Sang sheet SOLO gõ điểm (hoặc số viên trúng) SOLO 1 của từng team. Vẫn bằng thì gõ tiếp SOLO 2, SOLO 3... "
    "Ai bắn SOLO (đại diện hay cả team) do các bên thống nhất. Điểm SOLO chỉ để phân thắng thua, không cộng vào tổng.",
    "7. KẾT QUẢ: phía trên là tỉ số các team, phía dưới là đóng góp của từng người (chỉ để tham khảo). Điểm cao nhất mỗi vòng được tô xanh.",
    "8. Menu 🎯 Kèo ná cao su (trên máy tính): xóa để làm kèo mới, chép kết quả thành ảnh để dán vào Zalo, link chấm điểm và xem điểm.",
    "9. CHẤM BẰNG ĐIỆN THOẠI: mở Link trọng tài ở sheet CÀI ĐẶT. Mỗi viên một ô: chạm 1 lần là V (trúng), 2 lần là X (trượt), 3 lần là trống (chưa bắn). Bấm ✕ cạnh tên để đổi VĐV. Mất mạng thì điểm giữ trên máy và tự gửi lại. Chỉ gửi link này cho trọng tài; khán giả dùng Link khán giả.",
    "",
    "LƯU Ý",
    "• Team lệch người thì máy cảnh báo nhưng vẫn cộng hết điểm của mọi người.",
    "• Máy chỉ báo THẮNG khi mọi VĐV đã chấm đủ các vòng và không còn lỗi ở dòng cảnh báo.",
    "• VĐV vắng hoặc bỏ vòng: gọi vào rồi tích TRƯỢT hết các viên.",
    "• Hai trọng tài chấm cùng lúc: nhân bản sheet NHẬP ĐIỂM (chuột phải vào tab > Nhân bản), mỗi người dùng một sheet.",
    "• Bỏ một VĐV thì xóa tên, team và phần chi tiết từng viên của người đó (phím Delete), không xóa cả dòng.",
    "• Đổi tên team ở CÀI ĐẶT sau khi đã nhập VĐV thì phải chọn lại team cho từng người.",
]


def build(out, d):
    wb = Workbook()
    cd = wb.active; cd.title = CD
    nd, ch, sl, kq, hd, ti = (wb.create_sheet(t) for t in (ND, CH, SL, KQ, HD, TI))

    def put(ws, a, v=None, font=None, bg=None, al=None, box=False, fmt=None, mo=False):
        c = ws[a]
        if v is not None: c.value = v
        c.font = font or F()
        if bg: c.fill = fill(bg)
        if al: c.alignment = al
        if box: c.border = BOX
        if fmt: c.number_format = fmt
        if mo: c.protection = OPEN
        return c

    def head(ws, r, c0, ds):
        for i, v in enumerate(ds):
            put(ws, f"{L(c0+i)}{r}", v, F(bold=True, color="FFFFFF"), DAU, MID, True)
        ws.row_dimensions[r].height = 32

    # ------------------------------------------------ CÀI ĐẶT
    put(cd, "A1", "CÀI ĐẶT KÈO", F(bold=True, size=16, color=DAU))
    put(cd, "A2", "Chỉ gõ vào ô vàng. Mỗi file một kèo.", F(italic=True, size=10, color="666666"))
    for r, (n, k) in enumerate([("Tên kèo", "ten"), ("Ngày giờ", "ngay"), ("Địa điểm", "diaDiem"), ("Ghi chú", "ghiChu")], 3):
        put(cd, f"A{r}", n, F(bold=True), al=LEFT)
        put(cd, f"B{r}", d.get(k) or None, F(bold=(r == 3)), NHAP, LEFT, True, "@", True)
    put(cd, "A7", "Số VĐV mỗi lượt", F(bold=True), al=LEFT)
    put(cd, "B7", d.get("moiLuot", 2), F(bold=True), NHAP, LEFT, True, "0", True)
    x = DataValidation(type="list", formula1='"1,2,3,4"', allow_blank=False, showErrorMessage=True, errorTitle="Số VĐV", error="Chọn 1 đến 4.")
    x.add("B7"); cd.add_data_validation(x)
    head(cd, 8, 1, ["TEAM", "TÊN TEAM"]); head(cd, 8, 4, ["VÒNG", "TÊN VÒNG", "SỐ VIÊN", "ĐIỂM MỖI VIÊN TRÚNG"])
    for i in range(NT):
        put(cd, f"A{9+i}", i + 1, F(bold=True), MAU[i], MID, True)
        put(cd, f"B{9+i}", (d["teams"] + [None] * NT)[i], F(bold=True), NHAP, LEFT, True, "@", True)
    for i in range(NV):
        put(cd, f"D{9+i}", i + 1, F(bold=True), XAM, MID, True)
        v = (d["vong"] + [[None] * 3] * NV)[i]
        put(cd, f"E{9+i}", v[0], None, NHAP, LEFT, True, "@", True)
        put(cd, f"F{9+i}", v[1], None, NHAP, MID, True, "General", True)
        put(cd, f"G{9+i}", v[2], None, NHAP, MID, True, "General", True)
    put(cd, "A14", "Kèo 2 team thì để trống TEAM 3 và 4.", F(italic=True, size=10, color="666666"))
    for c, w in zip("ABCDEFG", (17, 34, 4, 9, 26, 10, 16)): cd.column_dimensions[c].width = w
    for a, lo, hi, m in ((f"F9:F{8+NV}", 1, NB, f"Số viên từ 1 đến {NB}."), (f"G9:G{8+NV}", 0, 1000, "Gõ số điểm của một viên trúng, ví dụ 10.")):
        x = DataValidation(type="decimal" if lo == 0 else "whole", operator="between", formula1=str(lo), formula2=str(hi),
                           allow_blank=True, showErrorMessage=True, errorTitle="Vòng", error=m)
        x.add(a); cd.add_data_validation(x)

    # ------------------------------------------------ MÁY TÍNH (ẩn)
    T0, T1, Q0, Q1 = 3, 2 + NT, 10, 9 + NP
    rng = lambda c, a=T0, b=T1: f"${c}${a}:${c}${b}"
    cR = [L(5 + i) for i in range(NV)]            # E:N điểm từng vòng
    cS = [L(16 + i) for i in range(NS)]           # P:T điểm solo
    cB = [L(21 + i) for i in range(NS)]           # U:Y ô solo còn trống
    N = f"'{ND}'!"
    ten, team = f"{N}$B${P0}:$B${P1}", f"{N}$C${P0}:$C${P1}"
    luoi = f"{N}$D${P0}:$M${P1}"; dau = f"{N}$D$4:$M$4"
    chitiet = f"{N}$O${P0}:$X${P1}"; svR, hsR = "$E$7:$N$7", "$E$8:$N$8"
    ti["A1"] = "Sheet máy tính, không sửa."  # ẩn
    for i, h in enumerate(["#", "TEAM", "CÓ", "SỐ NGƯỜI"] + [f"V{i+1}" for i in range(NV)] + ["TỔNG"] +
                          [f"S{i+1}" for i in range(NS)] + [f"TRỐNG{i+1}" for i in range(NS)] +
                          ["HẠNG", "ĐỒNG HẠNG", "THIẾU SOLO", "THỨ TỰ", "CÙNG TỔNG"], 1):
        ti.cell(2, i, h)
    for i in range(NT):
        r = T0 + i
        ti[f"A{r}"] = i + 1
        ti[f"B{r}"] = f"=TRIM('{CD}'!$B${9+i}&\"\")"
        ti[f"C{r}"] = f'=IF(B{r}="",0,1)'
        ti[f"D{r}"] = f"=SUMPRODUCT(({rng('C',Q0,Q1)}=A{r})*1)"
        for v, c in enumerate(cR):
            col = L(4 + v)
            ti[f"{c}{r}"] = (f"=IF({N}${col}$4=\"\",0,SUMPRODUCT(({rng('C',Q0,Q1)}=$A{r})*1,{N}${col}${P0}:${col}${P1}))")
        ti[f"O{r}"] = f"=SUM({cR[0]}{r}:{cR[-1]}{r})"
        for s in range(NS):
            o = f"'{SL}'!${L(3+s)}${5+i}"
            ti[f"{cS[s]}{r}"] = f"=N({o})"
            ti[f"{cB[s]}{r}"] = f"=IF(ISNUMBER({o}),0,1)"
        # hạng: tổng điểm, rồi SOLO 1, SOLO 2...
        hon = "0"; bang = "1"; thieu = "0"
        for s in reversed(range(NS)):
            hon = f"({rng(cS[s])}>{cS[s]}{r})+({rng(cS[s])}={cS[s]}{r})*({hon})"
            bang = f"({rng(cS[s])}={cS[s]}{r})*{bang}"
            thieu = f"({rng(cB[s])}<>{cB[s]}{r})+({rng(cS[s])}={cS[s]}{r})*({thieu})"
        cung = f"{rng('C')}*({rng('O')}=O{r})"
        ti[f"Z{r}"] = f"=IF(C{r}=0,99,1+SUMPRODUCT({rng('C')}*({rng('O')}>O{r}))+SUMPRODUCT({cung}*({hon})))"
        ti[f"AA{r}"] = f"=IF(C{r}=0,0,SUMPRODUCT({cung}*{bang})-1)"
        ti[f"AB{r}"] = f"=IF(C{r}=0,0,IF(SUMPRODUCT({cung}*({thieu}))>0,1,0))"
        ti[f"AC{r}"] = f"=Z{r}+COUNTIF($Z${T0}:Z{r},Z{r})-1" if i else f"=Z{r}"
        ti[f"AD{r}"] = f"=IF(C{r}=0,0,SUMPRODUCT({cung})-1)"
    ti["A7"], ti["A8"] = "SỐ VIÊN", "ĐIỂM MỖI VIÊN"
    for v, c in enumerate(cR):
        ti[f"{c}7"] = f"=N('{CD}'!$F${9+v})"; ti[f"{c}8"] = f"=N('{CD}'!$G${9+v})"
    for i, h in enumerate(["#", "TÊN", "TEAM SỐ", "TỔNG", "TỈ LỆ", "HẠNG", "THỨ TỰ", "CAO NHẤT TEAM", "TRÚNG", "BẮN"], 1): ti.cell(9, i, h)
    for i in range(NP):
        r = Q0 + i
        ti[f"A{r}"] = i + 1
        ti[f"B{r}"] = f"=TRIM(INDEX({ten},A{r})&\"\")"
        t = f"TRIM(INDEX({team},A{r})&\"\")"
        ti[f"C{r}"] = f'=IF({t}="",0,IFERROR(MATCH({t},{rng("B")},0),0))'
        ti[f"D{r}"] = f"=IF(C{r}=0,-1000000,SUMPRODUCT(({dau}<>\"\")*1,INDEX({luoi},A{r},0)))"
        ti[f"E{r}"] = f"=IF(C{r}=0,0,IF(INDEX({rng('O')},C{r})=0,0,D{r}/INDEX({rng('O')},C{r})))"
        ti[f"F{r}"] = f"=IF(C{r}=0,999,1+SUMPRODUCT(({rng('C',Q0,Q1)}>0)*({rng('D',Q0,Q1)}>D{r})))"
        ti[f"G{r}"] = f"=F{r}+COUNTIF($F${Q0}:F{r},F{r})-1"
        ti[f"H{r}"] = f"=IF(C{r}=0,0,IF(AND(D{r}>0,SUMPRODUCT(({rng('C',Q0,Q1)}=C{r})*({rng('D',Q0,Q1)}>D{r}))=0),1,0))"
        ct = f"INDEX({chitiet},A{r},0)"
        ti[f"I{r}"] = f"=SUMPRODUCT(({dau}<>\"\")*(LEN({ct})-LEN(SUBSTITUTE({ct},\"{TRUNG}\",\"\"))))"
        ti[f"J{r}"] = f"=SUMPRODUCT(({dau}<>\"\")*LEN(SUBSTITUTE({ct},\"{CHUA}\",\"\")))"
    # các con số chung: AG nhãn, AH giá trị
    g = {}
    def G(k, f):
        r = 3 + len(g); ti[f"AG{r}"] = k; ti[f"AH{r}"] = "=" + f; g[k] = f"'{TI}'!$AH${r}"
    dung = f"(({ten}<>\"\")+({team}<>\"\")>0)"
    act, hang = rng('C'), rng('Z')
    G("số team", f"SUM({act})")
    G("số vòng", f"SUMPRODUCT(({dau}<>\"\")*1)")
    G("số VĐV", f"SUMPRODUCT(({rng('C',Q0,Q1)}>0)*1)")
    G("ô chưa nhập", f"SUMPRODUCT({dung}*({dau}<>\"\")*(((LEN({chitiet})=0)+(LEN(SUBSTITUTE({chitiet},\"{CHUA}\",\"\"))<LEN({chitiet})))>0))")
    G("sai team", f"SUMPRODUCT(({rng('B',Q0,Q1)}<>\"\")*({rng('C',Q0,Q1)}=0))")
    G("thiếu tên", f"SUMPRODUCT(({rng('B',Q0,Q1)}=\"\")*({rng('C',Q0,Q1)}>0))")
    G("lệch số viên", f"SUMPRODUCT(({dau}<>\"\")*({chitiet}<>\"\")*(LEN({chitiet})<>{svR}))")
    G("vòng thiếu luật", f"SUMPRODUCT(({dau}<>\"\")*((({svR}<1)+({hsR}<=0))>0))")
    G("trùng tên team", "+".join(f"IF(C{T0+i}=1,IF(COUNTIF({rng('B')},B{T0+i})>1,1,0),0)" for i in range(NT)))
    G("team trống", f"SUMPRODUCT({act}*({rng('D')}=0))")
    G("đông nhất", f"MAX({rng('D')})")
    G("ít nhất", f"{g['đông nhất']}-SUMPRODUCT(MAX({act}*({g['đông nhất']}-{rng('D')})))")
    G("điểm vòng không dùng", f"SUMPRODUCT(({dau}=\"\")*({chitiet}<>\"\"))")
    G("lỗi", "+".join(g[k] for k in ("sai team", "lệch số viên", "vòng thiếu luật", "trùng tên team", "team trống")))
    G("đứng đầu", f"SUMPRODUCT({act}*({hang}=1))")
    G("đầu thiếu solo", f"SUMPRODUCT({act}*({rng('O')}=SUMPRODUCT(MAX({act}*({rng('O')}+1000000)))-1000000)*{rng('AB')})")
    G("đầu đã solo", f"SUMPRODUCT({act}*({hang}=1)*({rng('U')}=0))")
    G("đầu hết solo", f"SUMPRODUCT({act}*({hang}=1)*({rng(cB[-1])}=0))")
    # trạng thái: 0 chưa đủ thông tin, 1 đang bắn, 2 cần solo, 3 solo lại, 4 thiếu ô solo, 5 xong, 6 hòa hết solo
    G("trạng thái", f"IF(OR({g['số team']}<2,{g['số vòng']}=0,{g['số VĐV']}=0,{g['lỗi']}>0),0,IF({g['ô chưa nhập']}>0,1,"
      f"IF({g['đầu thiếu solo']}>0,4,IF({g['đứng đầu']}=1,5,IF({g['đầu đã solo']}=0,2,IF({g['đầu hết solo']}>0,6,3))))))")
    st = g["trạng thái"]
    TB = f"'{TI}'!$B${T0}:$B${T1}"; TZ = f"'{TI}'!$Z${T0}:$Z${T1}"
    dau1 = f"INDEX({TB},MATCH(1,{TZ},0))"
    cotO = f"'{TI}'!$O${T0}:$O${T1}"; cotAC = f"'{TI}'!$AC${T0}:$AC${T1}"
    cach = f"INDEX({cotO},MATCH(1,{cotAC},0))-INDEX({cotO},MATCH(2,{cotAC},0))"
    dan = f'IF({g["đứng đầu"]}=1,{dau1}&" đang dẫn "&({cach})&" điểm","Đang bằng điểm")'
    G("dòng trạng thái",
      f'IF({st}=0,IF(AND({g["số VĐV"]}>0,{g["lỗi"]}>0),"⚠ Cần sửa lỗi ở dòng cảnh báo trong sheet {ND}","Điền CÀI ĐẶT, rồi nhập VĐV ở sheet {ND} để bắt đầu"),'
      f'IF({st}=1,"ĐANG BẮN: còn "&{g["ô chưa nhập"]}&" lượt bắn chưa chấm. "&{dan},'
      f'IF({st}=2,"⚠ BẰNG ĐIỂM: CẦN SOLO. Nhập điểm ở sheet {SL}",'
      f'IF({st}=3,"⚠ SOLO VẪN BẰNG: SOLO LẠI. Nhập lượt tiếp ở sheet {SL}",'
      f'IF({st}=4,"⚠ Nhập đủ điểm SOLO cho các team đang bằng điểm",'
      f'IF({st}=5,"🏆 "&{dau1}&" THẮNG"&IF({cach}=0," (nhờ SOLO)"," (hơn "&({cach})&" điểm)"),"HÒA sau {NS} lượt SOLO"))))))')
    canh = [("sai team", "VĐV chưa chọn team hoặc team không có trong CÀI ĐẶT"), ("thiếu tên", "dòng chưa ghi tên VĐV"),
            ("vòng thiếu luật", "vòng chưa ghi SỐ VIÊN hoặc ĐIỂM MỖI VIÊN TRÚNG ở CÀI ĐẶT"),
            ("lệch số viên", "lượt đã chấm có số viên khác CÀI ĐẶT, cần chấm lại"), ("team trống", "team chưa có VĐV"),
            ("điểm vòng không dùng", "lượt đã chấm nằm ở vòng chưa đặt tên (không được cộng)")]
    G("cảnh báo", "TRIM(" + "&".join(f'IF({"AND("+g[k]+">0,"+g["số VĐV"]+">0)" if k == "team trống" else g[k]+">0"},"⚠ "&{g[k]}&" {m}. ","")' for k, m in canh) +
      f'&IF({g["trùng tên team"]}>0,"⚠ Có team trùng tên. ","")'
      f'&IF(AND({g["số team"]}>1,{g["số VĐV"]}>0,{g["team trống"]}=0,{g["đông nhất"]}<>{g["ít nhất"]}),"⚠ Các team lệch người ("&' +
      '&'.join((f'IF(C{T0+i}=1,"{" / " if i else ""}"&D{T0+i},"")') for i in range(NT)) + '&"). ",""))')

    # ------------------------------------------------ ĐĂNG KÝ (kèm bảng điểm)
    put(nd, "A1", f"=\"ĐĂNG KÝ VĐV VÀ BẢNG ĐIỂM: \"&'{CD}'!$B$3", F(bold=True, size=14, color=DAU))
    put(nd, "A2", "=" + g["dòng trạng thái"], F(bold=True, size=12))
    put(nd, "A3", "=" + g["cảnh báo"], F(bold=True, size=10, color="C00000"))
    ten_v = [f"='{CD}'!$E${9+i}&\"\"" for i in range(NV)]
    head(nd, 4, 1, ["STT", "HỌ VÀ TÊN", "TEAM"] + ten_v + ["TỔNG"] + ten_v)
    sub = F(size=9, italic=True, color="666666")
    for j in range(1, 25): put(nd, f"{L(j)}5", None, sub, XAM, MID, True)
    nd["B5"] = "Gõ tên vào ô vàng"; nd["C5"] = "Chọn team"
    for v in range(NV):
        nd[f"{L(4+v)}5"] = f"=IF({L(4+v)}$4=\"\",\"\",'{TI}'!{cR[v]}$7&\" viên × \"&'{TI}'!{cR[v]}$8&\"đ\")"
        nd[f"{L(15+v)}5"] = f"=IF({L(15+v)}$4=\"\",\"\",\"từng viên\")"
    ds = d.get("vdv", [])
    for i in range(NP):
        r = P0 + i; row = ds[i] if i < len(ds) else []
        put(nd, f"A{r}", i + 1, F(color="808080"), al=MID, box=True)
        put(nd, f"B{r}", row[0] if row else None, F(bold=True), NHAP, LEFT, True, "@", True)
        put(nd, f"C{r}", row[1] if row else None, None, NHAP, LEFT, True, "@", True)
        for v in range(NV):
            c = f"{L(15+v)}{r}"
            put(nd, f"{L(4+v)}{r}", f'=IF({c}="","",(LEN({c})-LEN(SUBSTITUTE({c},"{TRUNG}","")))*\'{TI}\'!{cR[v]}$8)', al=MID, box=True)
            put(nd, c, row[2 + v] if len(row) > 2 + v else None, F(size=9, color="1F3864"), al=Alignment(horizontal="center", vertical="center"), box=True, fmt="@")
        k = f"ROW()-{P0-1}"
        tc = f"INDEX('{TI}'!$C${Q0}:$C${Q1},{k})"
        put(nd, f"N{r}", f"=IF({tc}=0,\"\",INDEX('{TI}'!$D${Q0}:$D${Q1},{k}))", F(bold=True), XAM, MID, True)
        put(nd, f"Y{r}", f"={tc}")
        put(nd, f"Z{r}", f'=IF(B{r}="","",A{r}&". "&B{r}&IF(C{r}="",""," ("&C{r}&")"))')
    for a in (f"D4:M{P1}", f"O4:X{P1}"):
        nd.conditional_formatting.add(a, FormulaRule(formula=[f'{a[0]}$4=""'], fill=fill("D9D9D9"), stopIfTrue=True))
    for i in range(NT):
        nd.conditional_formatting.add(f"B{P0}:C{P1}", FormulaRule(formula=[f"$Y{P0}={i+1}"], fill=fill(MAU[i])))
    nd.conditional_formatting.add(f"C{P0}:C{P1}", FormulaRule(formula=[f'AND($B{P0}<>"",$Y{P0}=0)'], fill=fill("FFC7CE")))
    dv = DataValidation(type="list", formula1=f"='{CD}'!$B$9:$B${8+NT}", allow_blank=True, showErrorMessage=True,
                        errorTitle="Team", error="Chọn team có trong sheet CÀI ĐẶT.")
    dv.add(f"C{P0}:C{P1}"); nd.add_data_validation(dv)
    def so(ws, a):
        x = DataValidation(type="decimal", operator="between", formula1="-1000", formula2="100000", allow_blank=True,
                           showErrorMessage=True, errorTitle="Điểm", error="Chỉ gõ số điểm.")
        x.add(a); ws.add_data_validation(x)
    nd.freeze_panes = "C6"
    for c, w in {"A": 6, "B": 26, "C": 18, "N": 10}.items(): nd.column_dimensions[c].width = w
    for v in range(NV):
        nd.column_dimensions[L(4 + v)].width = 13; nd.column_dimensions[L(15 + v)].width = 16
    for c in "YZ": nd.column_dimensions[c].hidden = True

    # ------------------------------------------------ NHẬP ĐIỂM (chấm từng viên; ô tích và LƯU do Code.gs)
    # Bố cục dọc cho điện thoại: mỗi viên một dòng, mỗi VĐV hai cột TRÚNG / TRƯỢT.
    cuoi = L(1 + 2 * NO)
    def gop(a, b, v, font, bg=None, al=MID, box=True, fmt=None):
        put(ch, a, v, font, bg, al, box, fmt)
        if box:
            for hang_ in ch[f"{a}:{b}"]:
                for o in hang_: o.border = BOX
        ch.merge_cells(f"{a}:{b}")
    vg = f"MATCH($B$2,'{CD}'!$E$9:$E${8+NV},0)"
    ch["K2"] = f"=IFERROR(INDEX('{TI}'!{svR},{vg}),0)"; ch["L2"] = f"=IFERROR(INDEX('{TI}'!{hsR},{vg}),0)"; ch["M2"] = f"=IFERROR({vg},0)"
    gop("A1", f"{cuoi}1", "=" + g["dòng trạng thái"], F(bold=True, size=10, color=DAU), al=Alignment(vertical="center", wrap_text=True), box=False)
    put(ch, "A2", "VÒNG", F(bold=True, size=9), al=MID)
    gop("B2", "E2", d["vong"][0][0] if d["vong"] else None, F(bold=True, size=13), NHAP, fmt="@")
    gop("F2", f"{cuoi}2", '=IF($K$2=0,"Chọn vòng",$K$2&" viên × "&$L$2&" điểm")', F(bold=True, size=10, color="C00000"), box=False)
    for o, x, y, t, m in (("A", "B", "C", "◄ LƯU ĐIỂM", "00A04A"), ("D", "E", "F", "◄ GỌI TIẾP", "2F75B5"), ("G", "H", "I", "◄ LƯỢT TRƯỚC", "7F7F7F")):
        put(ch, f"{o}3", None, F(bold=True, size=18, color=m), al=MID, box=True)
        gop(f"{x}3", f"{y}3", t, F(bold=True, size=11, color="FFFFFF"), m)
    gop("A4", f"{cuoi}4", "Tích ô bên trái nút để bấm.", F(bold=True, size=10, color="C00000"), al=Alignment(vertical="center", wrap_text=True), box=False)
    for r, t in ((5, "VĐV"), (6, "ĐIỂM"), (7, ""), (8, "VIÊN")): put(ch, f"A{r}", t, F(bold=True, size=9), al=MID)
    R0, R1 = 9, 8 + NB
    for n in range(NB): put(ch, f"A{R0+n}", n + 1, F(bold=True, size=12), "D9E1F2", MID, True); ch.row_dimensions[R0 + n].height = 27
    for k in range(NO):
        x, y = L(2 + 2 * k), L(3 + 2 * k)
        t_, o_ = f"{x}${R0}:{x}${R1}", f"{y}${R0}:{y}${R1}"
        T = f"SUMPRODUCT(($A${R0}:$A${R1}<=$K$2)*({t_}=TRUE))"; O = f"SUMPRODUCT(($A${R0}:$A${R1}<=$K$2)*({o_}=TRUE))"
        H = f"SUMPRODUCT(({t_}=TRUE)*({o_}=TRUE))"
        LU = f"IFERROR(INDEX({chitiet},MATCH($K${5+k},{N}$A${P0}:$A${P1},0),$M$2)&\"\",\"\")"
        LD = f"LEN(SUBSTITUTE({LU},\"{CHUA}\",\"\"))"
        gop(f"{x}5", f"{y}5", None, F(bold=True, size=11), NHAP, fmt="@")
        gop(f"{x}6", f"{y}6", f'=IF({x}$5="","",{T}*$L$2)', F(bold=True, size=18, color="C00000"))
        gop(f"{x}7", f"{y}7", f'=IF({x}$5="","",IF({H}>0,"⚠ Tích cả hai ô",{T}&" trúng, "&IF({T}+{O}<$K$2,"còn "&($K$2-{T}-{O}),"đủ viên"))'
            f'&CHAR(10)&"Đã lưu "&{LD}&"/"&$K$2&" viên")', F(size=9, color="444444"))
        put(ch, f"{x}8", "TRÚNG", F(bold=True, size=8, color="006100"), "C6EFCE", MID, True)
        put(ch, f"{y}8", "TRƯỢT", F(bold=True, size=8, color="9C0006"), "FFC7CE", MID, True)
        for n in range(NB):
            put(ch, f"{x}{R0+n}", None, F(size=17, color="00803C"), al=MID, box=True)
            put(ch, f"{y}{R0+n}", None, F(size=17, color="C00000"), al=MID, box=True)
        ch.conditional_formatting.add(f"{x}{R0}:{x}{R1}", FormulaRule(formula=[f"{x}{R0}=TRUE"], fill=fill("A9E5B5")))
        ch.conditional_formatting.add(f"{y}{R0}:{y}{R1}", FormulaRule(formula=[f"{y}{R0}=TRUE"], fill=fill("FFB3B9")))
        for w in (x, y): ch.column_dimensions[w].width = 8
    for r, h in ((1, 28), (2, 26), (3, 30), (4, 28), (5, 34), (6, 26), (7, 28), (8, 18)): ch.row_dimensions[r].height = h
    ch.column_dimensions["A"].width = 6.5
    for c in "KLM": ch.column_dimensions[c].hidden = True
    ch.freeze_panes = "A6"
    # không chặn cứng: Code.gs tự ghi lại tên khi cần
    dv = DataValidation(type="list", formula1=f"='{ND}'!$Z${P0}:$Z${P1}", allow_blank=True, showErrorMessage=False)
    for k in range(NO): dv.add(f"{L(2+2*k)}5")
    ch.add_data_validation(dv)
    dv = DataValidation(type="list", formula1=f"='{CD}'!$E$9:$E${8+NV}", allow_blank=True, showErrorMessage=False); dv.add("B2"); ch.add_data_validation(dv)

    # ------------------------------------------------ SOLO
    put(sl, "A1", "BẮN SOLO PHÂN THẮNG THUA", F(bold=True, size=14, color=DAU))
    put(sl, "A2", "=" + g["dòng trạng thái"], F(bold=True, size=12))
    put(sl, "A3", "Chỉ dùng khi bằng tổng điểm. Gõ điểm SOLO của cả team vào ô vàng, vẫn bằng thì gõ lượt tiếp theo. Điểm SOLO không cộng vào tổng.",
        F(italic=True, size=10, color="666666"))
    head(sl, 4, 1, ["TEAM", "TỔNG ĐIỂM"] + [f"SOLO {i+1}" for i in range(NS)] + ["TRẠNG THÁI"])
    for i in range(NT):
        r, t = 5 + i, T0 + i; X = lambda c: f"'{TI}'!${c}${t}"
        put(sl, f"A{r}", "=" + X("B"), F(bold=True), MAU[i], LEFT, True)
        put(sl, f"B{r}", f'=IF({X("C")}=0,"",{X("O")})', F(bold=True), XAM, MID, True)
        tm = (d["teams"] + [None] * NT)[i]; sv = d.get("solo", {}).get(tm, [])
        for s in range(NS):
            put(sl, f"{L(3+s)}{r}", sv[s] if s < len(sv) else None, None, NHAP, MID, True, "General", True)
        put(sl, f"{L(3+NS)}{r}",
            f'=IF({X("C")}=0,"",IF({st}=0,"",IF({st}=1,"Chưa nhập đủ điểm các vòng",IF({X("AD")}=0,"Không cần SOLO",'
            f'IF({X("AB")}=1,"NHẬP ĐỦ SOLO",IF({X("AA")}=0,"Đã phân hạng "&{X("Z")},'
            f'IF({X("Z")}=1,IF({X("U")}=1,"CẦN SOLO",IF({X(cB[-1])}=0,"HÒA","SOLO LẠI")),"Đồng hạng "&{X("Z")}&", SOLO nếu cần")))))))', F(bold=True), XAM, MID, True)
        sl.row_dimensions[r].height = 24
    tt = L(3 + NS)
    sl.conditional_formatting.add(f"{tt}5:{tt}8", FormulaRule(
        formula=[f'OR({tt}5="CẦN SOLO",{tt}5="SOLO LẠI",{tt}5="NHẬP ĐỦ SOLO")'], fill=fill("FFEB9C"), font=Font(color="9C5700", bold=True)))
    so(sl, f"C5:{L(2+NS)}8")
    sl.column_dimensions["A"].width = 26; sl.column_dimensions["B"].width = 12; sl.column_dimensions[tt].width = 32
    sl.freeze_panes = "B5"

    # ------------------------------------------------ KẾT QUẢ
    V0 = 8  # cột H: vòng đầu tiên
    put(kq, "A1", f"=IF('{CD}'!$B$3=\"\",\"KÈO NÁ CAO SU\",'{CD}'!$B$3&\"\")", F(bold=True, size=16, color=DAU))
    put(kq, "A2", f"='{CD}'!$B$4&IF(AND('{CD}'!$B$4<>\"\",'{CD}'!$B$5<>\"\"),\" · \",\"\")&'{CD}'!$B$5", F(size=10, color="666666"))
    put(kq, "A3", "=" + g["dòng trạng thái"], F(bold=True, size=14, color="C00000"))
    def dauBang(r, ds):
        head(kq, r, 1, ds)
        for v in range(NV):
            put(kq, f"{L(V0+v)}{r}", f"={N}{L(4+v)}$4", F(bold=True), al=MID)
        a = f"{L(V0)}{r}:{L(V0+NV-1)}{r}"
        kq.conditional_formatting.add(a, FormulaRule(formula=[f'{L(V0)}{r}<>""'], fill=fill(DAU), font=Font(color="FFFFFF", bold=True)))
    dauBang(5, ["HẠNG", "TEAM", "SỐ NGƯỜI", "TỔNG ĐIỂM", "SOLO", "KÉM ĐỘI ĐẦU", "KẾT QUẢ"])
    for i in range(NT):
        r = 6 + i
        vt = f"MATCH({i+1},{cotAC},0)"
        I = lambda c: f"INDEX('{TI}'!${c}${T0}:${c}${T1},$R{r})"
        put(kq, f"R{r}", f"=IFERROR({vt},0)")
        E = lambda f: f'=IF($R{r}=0,"",{f})'
        solo = "&".join(f'IF({I(cB[s])}=1,"",{chr(34)+", "+chr(34)+"&" if s else ""}{I(cS[s])})' for s in range(NS))
        vals = [E(I("Z")), E(I("B")), E(I("D")), E(I("O")), E(f'IF({I("AD")}=0,"",{solo})'),
                E(f"INDEX({cotO},MATCH(1,{cotAC},0))-{I('O')}"),
                E(f'IF({st}=0,"",IF({st}=1,IF(AND({I("Z")}=1,{g["đứng đầu"]}=1),"ĐANG DẪN",""),IF({I("Z")}=1,'
                  f'IF({st}=5,"THẮNG",IF({st}=6,"HÒA","CẦN SOLO")),IF(AND({st}=4,{I("AB")}=1),"CẦN SOLO",IF({g["số team"]}=2,"THUA","HẠNG "&{I("Z")})))))')]
        for j, f in enumerate(vals):
            put(kq, f"{L(1+j)}{r}", f, F(bold=True, size=14 if j in (1, 3) else 11), al=LEFT if j == 1 else MID)
        for v in range(NV):
            put(kq, f"{L(V0+v)}{r}", f'=IF(OR($R{r}=0,{L(V0+v)}$5=""),"",{I(cR[v])})', al=MID)
        kq.row_dimensions[r].height = 26
    a = f"{L(V0)}6:{L(V0+NV-1)}{5+NT}"; h = L(V0)
    kq.conditional_formatting.add(a, FormulaRule(formula=[f'AND({h}6<>"",{h}6=MAX({h}$6:{h}${5+NT}),{h}6>0)'],
                                                fill=fill("C6EFCE"), font=Font(color="006100", bold=True)))
    kq.conditional_formatting.add(f"G6:G{5+NT}", FormulaRule(formula=['G6="THẮNG"'], fill=fill("FFD966"), font=Font(color="C00000", bold=True)))
    kq.conditional_formatting.add(f"G6:G{5+NT}", FormulaRule(formula=['G6="CẦN SOLO"'], fill=fill("FFEB9C"), font=Font(color="9C5700", bold=True)))

    put(kq, "A11", "ĐÓNG GÓP CÁ NHÂN (chỉ để tham khảo)", F(bold=True, size=12, color=DAU))
    dauBang(12, ["HẠNG", "HỌ VÀ TÊN", "TEAM", "TỔNG ĐIỂM", "% ĐIỂM CỦA TEAM", "SỐ VIÊN TRÚNG", "GHI CHÚ"])
    C0, C1 = 13, 12 + NP
    for i in range(NP):
        r = C0 + i
        J = lambda c: f"INDEX('{TI}'!${c}${Q0}:${c}${Q1},$S{r})"
        put(kq, f"S{r}", f"=IFERROR(MATCH({i+1},'{TI}'!$G${Q0}:$G${Q1},0),0)")
        put(kq, f"R{r}", f"=IF(S{r}=0,0,{J('C')})")
        E = lambda f: f'=IF($R{r}=0,"",{f})'
        vals = [J("F"), J("B"), f"INDEX({TB},$R{r})", J("D"), J("E"),
                f"{J('I')}&\" / \"&{J('J')}", f'IF({J("H")}=1,"Cao nhất team","")']
        for j, f in enumerate(vals):
            put(kq, f"{L(1+j)}{r}", E(f), F(bold=j in (1, 3)), al=LEFT if j in (1, 2) else MID, fmt=("0%" if j == 4 else None))
        for v in range(NV):
            o = f"INDEX({luoi},$S{r},{v+1})"
            put(kq, f"{L(V0+v)}{r}", f'=IF(OR($R{r}=0,{L(V0+v)}$12=""),"",IF({o}="","",{o}))', al=MID)
    for a, b in ((6, 5 + NT), (C0, C1)):
        for i in range(NT):
            kq.conditional_formatting.add(f"A{a}:G{b}", FormulaRule(formula=[f"$R{a}={i+1}"], fill=fill(MAU[i])))
    for c, w in zip("ABCDEFG", (8, 28, 18, 12, 13, 14, 16)): kq.column_dimensions[c].width = w
    for v in range(NV): kq.column_dimensions[L(V0 + v)].width = 11
    for c in "RS": kq.column_dimensions[c].hidden = True
    kq.freeze_panes = "C4"

    # ------------------------------------------------ HƯỚNG DẪN
    hd.column_dimensions["A"].width = 120
    for i, s in enumerate(HUONG_DAN, 1):
        dam = i == 1 or s == "LƯU Ý"
        put(hd, f"A{i}", s, F(bold=dam, size=16 if i == 1 else 11, color=DAU if dam else "000000"),
            al=Alignment(wrap_text=True, vertical="top"))
    for ws in (cd, nd, ch, sl, kq, hd):
        ws.sheet_view.showGridLines = False
        ws.page_setup.orientation = "landscape"; ws.page_setup.paperSize = 9
        ws.page_setup.fitToWidth = 1; ws.page_setup.fitToHeight = 0; ws.sheet_properties.pageSetUpPr.fitToPage = True
    ti.sheet_state = "hidden"
    for ws, c in ((cd, "7F7F7F"), (nd, "4472C4"), (ch, "FFC000"), (sl, "ED7D31"), (kq, "70AD47")): ws.sheet_properties.tabColor = c
    wb.save(out)


MAU_TRONG = {"ten": "KÈO NÁ CAO SU ...", "teams": ["TEAM A", "TEAM B"], "vong": [["VÒNG 1 10M", 10, 10], ["VÒNG 2 15M", 10, 15]]}
if __name__ == "__main__":
    build(sys.argv[1], json.load(open(sys.argv[2], encoding="utf-8")) if len(sys.argv) > 2 else MAU_TRONG)
