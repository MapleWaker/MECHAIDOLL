"""Optional print companion for a checked R03 assembly. All lengths are PDF points."""
import json
import os
import re
import sys
from pathlib import Path

from pypdf import PdfReader
from reportlab.lib.colors import HexColor
from reportlab.lib.pagesizes import A4, landscape
from reportlab.pdfbase import pdfmetrics as fonts
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.pdfgen import canvas

work = Path(sys.argv[1])
data = json.loads((work / "book.json").read_text(encoding="utf-8"))
parts, spec = data["parts"], data["assembly"]
lookup = {p["id"]: p for p in parts}
order = sorted(parts, key=lambda p: p["id"])
total = 5 + (len(parts) + 2) // 3
width, height = landscape(A4)
target = work / "V4-001-R03-Assembly.pdf"
c = canvas.Canvas(str(target), pagesize=(width, height), pageCompression=1)
c.setTitle("白隼 V4-001 R03  实体装配手册")
c.setAuthor("MECHAIDOLL / vv4k3r / Codex")
c.setSubject("V4-001 GYRFALCON, CC BY 4.0. R03 experimental assembly and fit studies.")
ink, dim, edge, faint = "#1d2937", "#516275", "#d1dae1", "#f0f4f6"
orange, blue, teal, white = "#d94810", "#125b81", "#087b70", "#ffffff"
for code, system, index in [("SC", "STHeiti Light.ttc", 1), ("Bold", "STHeiti Medium.ttc", 1),
                            ("Mono", "Menlo.ttc", 0), ("Code", "Menlo.ttc", 1)]:
    override = os.getenv("ASSEMBLY_FONT_" + code.upper())
    source = override or "/System/Library/Fonts/" + system
    fonts.registerFont(TTFont(code, source, subfontIndex=0 if override else index))


def rect(x, y, w, h, color):
    c.setFillColor(HexColor(color))
    c.rect(x, height - y - h, w, h, stroke=0, fill=1)


def line(x, y, u, v, color=edge, weight=.6):
    c.setStrokeColor(HexColor(color))
    c.setLineWidth(weight)
    c.line(x, height - y, u, height - v)


def text(x, y, label, size=10, font="SC", color=ink, align="left", limit=None):
    label = str(label)
    span = fonts.stringWidth(label, font, size)
    if limit and span > limit:
        size *= limit / span
        assert size >= 7.6, (label, size)
        span = limit
    if align == "right":
        x -= span
    elif align == "center":
        x -= span / 2
    assert x >= 0 and x + span <= width + .05 and 0 <= y <= height, label
    assert all(ord(char) in fonts.getFont(font).face.charWidths for char in label), (label, font)
    c.setFont(font, size)
    c.setFillColor(HexColor(color))
    c.drawString(x, height - y, label)


def prose(x, y, w, label, size=10, leading=15, color=ink, max_lines=4):
    lines, current = [], ""
    for token in re.findall(r"[a-zA-Z0-9.]+|.", label):
        if fonts.stringWidth(current + token, "SC", size) > w and token not in "。，、）":
            lines.append(current.rstrip())
            current = ""
        current += token.lstrip() if not current else token
    lines.append(current)
    assert len(lines) <= max_lines, (label, lines)
    for i, row in enumerate(lines):
        text(x, y + i * leading, row, size, color=color, limit=w)
    return y + len(lines) * leading


def image(key, x, y, w, h):
    c.drawImage(str(work / (key + ".jpg")), x, height-y-h, width=w, height=h, preserveAspectRatio=True, anchor="c")


def area(x, y, w, h):
    return x, height-y-h, x+w, height-y


def goto(n, x, y, w, h):
    assert 1 <= n <= total
    c.linkRect("", "page-" + str(n), area(x, y, w, h), relative=0, thickness=0)


def web(query, x, y, w, h):
    c.linkURL("http://127.0.0.1:8788/v4-001.html?assembly=R03" + query, area(x, y, w, h), relative=0, thickness=0)


def number(p):
    return 5 + p["index"] // 3


def start(n, title, note="", front=False):
    assert n == c.getPageNumber()
    bookmark = "page-" + str(n)
    c.bookmarkPage(bookmark)
    c.addOutlineEntry(title, bookmark, level=0)
    if front:
        return
    rect(28, 23, 5, 22, orange)
    text(45, 40, "V4-001", 15.5, "Code")
    text(113, 40, "R03", 15.5, "Code", orange)
    text(156, 41, title, 18.2, "Bold", limit=370)
    text(810, 39, note, 10, color=dim, align="right", limit=284)
    line(28, 58, 814, 58, ink, 1)


def finish(n):
    line(28, 552, 814, 552, ink, .9)
    text(29, 572, "V4-001 GYRFALCON  /  vv4k3r  /  CC BY 4.0", 8, "Mono", dim)
    text(252, 572, "R03 实验改稿    实物配合待验证    尺寸单位 mm", 8.5, color=dim)
    for x, label, page in [(546, "试合组", 2), (599, "查件索引", 3), (664, "试动与配合", total)]:
        text(x, 572, label, 9, "Bold", blue)
        goto(page, x - 2, 559, 50, 20)
    text(812, 572, f"{n:02d} / {total:02d}", 10, "Code", ink, "right")
    c.showPage()


def cover():
    start(1, "白隼实体装配手册", front=True)
    rect(30, 32, 37, 6, orange)
    text(31, 65, "MECHAIDOLL   /   GYRFALCON", 11, "Code", dim)
    text(28, 133, "V4-001", 42, "Code")
    text(198, 133, "R03", 42, "Code", orange)
    text(31, 186, "白隼", 37, "Bold")
    text(123, 184, "实体装配手册", 21, "Bold")
    line(31, 219, 277, 219)
    text(31, 251, "从胸腔主架装到整机", 15.5, "Bold")
    prose(31, 281, 238, "全高 160 mm，沿用 96 个涂装编号。40 件骨架与 79 件外装共用一套安装坐标。", 11.4, 20, dim)
    for i, (page, label) in enumerate([(2, "先试合上臂和前裙"), (3, "按编号查件"), (5, "从第一步开始"), (total, "检查关节与间隙")]):
        y = 363 + 33*i
        line(31, y-21, 277, y-21)
        text(31, y, f"{page:02d}", 11, "Code", orange)
        text(75, y, label, 11, "Bold", blue)
        text(273, y, ">", 10, "Code", blue, "right")
        goto(page, 30, y - 19, 247, 29)
    text(31, 519, "本机打开实验组装台", 10.5, "Bold", blue)
    web("", 29, 500, 190, 25)
    image("cover-0", 295, 35, 246, 442)
    image("cover-1", 532, 35, 284, 442)
    for x, label in [(417, "承力骨架"), (674, "整机")]:
        text(x, 509, label, 12, "Bold", ink, "center")
    finish(1)


def trial():
    start(2, "上臂与前裙试合组", "11 件   /   按机体自身区分左右")
    image("cover-2", 14, 68, 355, 335)
    text(40, 411, "两处接口，共用一副骨架", 14.5, "Bold")
    prose(40, 437, 304, "用工装固定 B02。先把两根梁穿销固定，再装上臂甲和大腿甲。前裙单耳送入骨盆双耳，最后从机体外侧穿入 D05.P。", 10.7, 17, dim)
    text(40, 516, "本机载入这 11 件，继续装成整机", 10.6, "Bold", blue)
    web("&stage=trial", 39, 500, 266, 23)
    for x, key in [(381, "次序"), (427, "编号"), (512, "实体"), (658, "直接承接件"), (777, "页码")]:
        text(x, 91, key, 9.3, "Bold", dim)
    for i, code in enumerate(data["trial"]):
        p = lookup[code]
        y = 122 + i*29
        line(380, y-18, 811, y-18)
        text(381, y, f"{i+1:02d}", 10, "Mono", dim)
        text(427, y, code, 10.7, "Code", orange if i >= 7 else ink)
        text(512, y, p["name"], 10.6, "Bold")
        text(658, y, p["parent"] or "固定基准", 10, "Mono" if p["parent"] else "SC", dim)
        text(799, y, f"{number(p):02d}", 10.5, "Code", blue, "right")
        goto(number(p), 380, y-17, 430, 26)
    rect(380, 438, 432, 89, faint)
    text(396, 461, "怎样读后面的装配图", 11.7, "Bold")
    prose(396, 483, 401, "点编号跳转。橙箭头指向安装座，绿箭头标出配套轴销。剖面显示装齐后的局部，轴销按各自步骤安装。分件单独缩放，缩放比例不能用于量尺寸。", 10, 15, dim)
    finish(2)


def directory(n):
    subset = order[(n-3)*60:(n-2)*60]
    other = 4 if n == 3 else 3
    start(n, "零件索引    " + subset[0]["id"] + " - " + subset[-1]["id"], "点任一行查安装位置和就位剖面")
    for j in range(3):
        x = 31 + 265*j
        text(x, 82, "编号", 9, "Bold", dim)
        text(x+74, 82, "实体", 9, "Bold", dim)
        text(x+241, 82, "页码", 9, "Bold", dim, "right")
    for i, p in enumerate(subset):
        x, y = 31 + 265*(i//20), 105 + 21*(i%20)
        first = i == 0 or p["id"][0] != subset[i-1]["id"][0]
        line(x, y-14, x+242, y-14, orange if first else edge)
        text(x, y, p["id"], 9.6, "Code", ink if p["kind"] == "frame" else orange)
        text(x+74, y, p["name"], 9.7, color=ink, limit=142)
        text(x+240, y, f"{number(p):02d}", 10, "Code", blue, "right")
        goto(number(p), x-2, y-13, 244, 19)
    text(31, 535, "深色编号为骨架，橙色编号为外装。后缀 U 为上臂梁，T 为大腿梁，P 为轴销。", 9.2, color=dim)
    text(802, 535, "索引另一页  >" if n == 3 else "<  索引上一页", 10, "Bold", blue, "right")
    goto(other, 690, 517, 120, 26)
    finish(n)


def item(p, y):
    code = p["id"]
    parent = p.get("parent")
    tint = orange if p["kind"] == "shell" else ink
    rect(28, y, 3.7, 114, tint)
    text(42, y+13, f'{p["index"]+1:03d}', 10.3, "Mono", dim)
    text(77, y+13, code, 13, "Code", tint)
    text(42, y+37, p["name"], 12.2, "Bold", limit=128)
    text(42, y+59, p["material"]+" / "+p["surface"], 9.4, color=dim, limit=126)
    text(42, y+77, " x ".join(f"{v:.2f}" for v in p["metric"]["size"]), 8.6, "Mono", dim, limit=125)
    group = "骨架" if p["kind"] == "frame" else "外装"
    text(42, y+105, group+"   /   涂装组 "+p["group"], 9.2, color=dim)
    for i, x in enumerate([174, 316, 458]):
        image(code+"-"+str(i), x, y+3, 133, 108)
    x = 606
    if parent:
        text(x, y+11, "承接件", 9.6, "Bold", dim)
        text(x+40, y+11, parent, 10.7, "Code", blue)
        text(811, y+11, p["fit"], 9.4, "Bold", ink, "right", limit=110)
        goto(number(lookup[parent]), x+34, y-3, 60, 19)
    else:
        text(x, y+11, "装配基准   /   工装固定", 10.2, "Bold")
    text(x, y+31, p["tolerance"], 9.2, "Bold", teal, limit=205)
    guide = p.get("guide")
    if not guide and p["sites"]:
        site = p["sites"][0]
        if site["type"] == "key":
            guide = f'对正 {len(p["sites"])} 处定位榫，推至台肩贴合。榫端与孔底预留 {site["end"]:.2f} mm。'
        if site["type"] == "pivot":
            guide = f'对齐两侧叉耳和中间轴眼，下一步装 {site["pin"]}。'
    guide = p["method"] + guide if parent else "将 B02 固定在工装上。依次接入腰轴、颈轴与两肩，作为其余组件的安装基准。"
    prose(x, y+51, 204, guide, 9.7, 13.6, ink, 4)
    if p["id"] != "B02":
        web("&mode=inspect&part="+code+"&section=1", x+131, y+96, 77, 20)
        text(811, y+111, "本机查看剖面", 8.8, "Bold", blue, "right")
    else:
        web("&stage=start", x+119, y+96, 88, 20)
        text(811, y+111, "本机从头试装", 8.8, "Bold", blue, "right")
    if p.get("joint"):
        joint = p["joint"]
        text(x, y+111, f'行程 {joint["min"]}° 至 {joint["max"]}°', 8.8, color=dim)
    elif p["sites"] and p["sites"][0]["type"] == "key":
        land = sum(s["landMM2"] for s in p["sites"])
        text(x, y+111, f"台肩贴合共 {land:.3f} mm²", 8.8, color=dim, limit=125)
    rect(28, y+123, 786, 18, faint)
    text(36, y+136, "用途", 8.5, "Bold", dim)
    text(65, y+136, p["use"], 8.7, color=ink, limit=268)
    text(346, y+136, "安装位", 8.5, "Bold", dim)
    text(384, y+136, p["seat"], 8.7, color=ink, limit=177)
    text(577, y+136, "前置件", 8.5, "Bold", dim)
    text(616, y+136, " ".join(p["requires"]) or "-", 8.5, "Mono", ink, limit=193)


def sheet(n):
    start_idx = (n-5)*3
    rows = parts[start_idx:start_idx+3]
    start(n, f"装配步骤    {start_idx+1:03d} - {start_idx+len(rows):03d}",
          "按三位步骤号装入，拆卸反向进行" if start_idx else "第一步先认主架，右图为装齐后的骨架")
    for x, title in [(41, "实体与外形尺寸"), (195, "分件安装面"), (329, "与承接件对位"), (474, "装齐后局部剖面"), (606, "安装方法与配合")]:
        text(x, 78, title, 9.7, "Bold", dim)
    for i, p in enumerate(rows):
        item(p, 90 + 155*i)
    if len(rows) < 3:
        image("cover-1", 36, 395, 141, 145)
        text(193, 425, "119 件就位", 17, "Bold")
        prose(193, 454, 438, "检查 19 根轴销的轴肩和前裙闭合状态。转动上臂，确认上臂甲随梁运动，肩甲仍由门形肩托支承。逐侧抬腿，观察滑靴开始接触前裙的位置。", 11, 18, dim)
        text(193, 513, "检查重力、摩擦与配合余量   >", 10, "Bold", blue)
        goto(total, 190, 498, 228, 23)
    finish(n)


def assessment():
    m = data["motion"]
    f = m["follower"]
    start(total, "试动与配合", "数字样机   /   关节行程按指定姿态采样")
    text(31, 93, "抬腿时，滑靴推开同侧前裙", 14.5, "Bold")
    prose(31, 120, 351, f'闭合时滑靴与前裙相距 {f["initialGap"]:.2f} mm。抬髋 {f["onset"]:.2f}° 后开始接触。抬到 {f["max"]}°，前裙打开 {f["open"]:.2f}°，膝甲与前裙仍相距约 {f["kneeGap"]:.3f} mm。', 10.5, 16, dim)
    px = lambda t: 74 + 7.15*t
    py = lambda t: 286 - 4.85*t
    text(31, 181, "前裙角度", 9.4, "Bold", dim)
    for v in [0, 10, 20]:
        line(px(0), py(v), px(40), py(v))
        text(65, py(v)+3, f"{v}°", 9.0, "Mono", dim, "right")
    for v in [0, 10, 20, 30, 40]:
        text(px(v), 302, f"{v}°", 9, "Mono", dim, "center")
    for i, v in enumerate(m["angles"][1:]):
        line(px(i/2), py(m["angles"][i]), px((i+1)/2), py(v), orange, 2.1)
    text(352, 323, "抬髋角度", 9.4, "Bold", dim, "right")
    text(31, 353, "本机观察前裙随动   >", 10.2, "Bold", blue)
    web("&mode=exercise&part=G02.T&angle=40&section=1&preload=3", 30, 337, 155, 24)
    line(411, 76, 411, 365)
    text(438, 93, "每次从 40° 松手，比较压紧力", 14.5, "Bold")
    prose(438, 120, 364, f'固定胸梁。左髋起始重力矩约 {m["torque"]:.3f} N·mm。假设两面均匀受压，摩擦系数 {m["friction"]}。改变每面压紧力，观察同一关节最终停在哪里。', 10.5, 16, dim)
    for x, label in [(439, "每面压紧力"), (558, "可抵抗力矩"), (709, "回落后角度")]:
        text(x, 191, label, 9.3, "Bold", dim)
    for j, entry in enumerate(m["release"]):
        y = 221+32*j
        line(438, y-19, 808, y-19)
        for x, s in [(439, f'{entry["force"]:.1f} N'), (558, f'{entry["torque"]:.3f} N·mm'), (709, f'{entry["rest"]:.1f}°')]:
            text(x, y, s, 11.2, "Code", ink)
    prose(438, 318, 361, "按整机质量分布与等效阻尼估算。上表中的压紧力供比较，不能代替样件测量。自由站立时还需考虑足底反力与倾倒。", 10.3, 15, dim)
    rect(28, 381, 786, 151, faint)
    text(44, 411, "配合面偏差试算", 12.5, "Bold")
    for i, row in enumerate(m["tolerance"]):
        text(44, 439+i*28, f'每面 {row["value"]:.3f} mm', 10.5)
        text(167, 439+i*28, f'最小余量 {row["min"]:.3f} mm', 10.5)
        text(322, 439+i*28, f'{row["lost"]} / {row["count"]} 处耗尽', 10.5, "Bold", orange if row["lost"] else teal)
    text(482, 411, "试制前", 12.5, "Bold")
    prose(482, 438, 310, "先核对上臂双榫、前裙销孔和滑靴间隙。试算按两面等量侵入，未计入变形和公差累积。单材质 STL 仅保留形状，预埋磁吸件、弹性衬圈及摩擦垫的保持力仍需实测。", 10.6, 17, dim, 5)
    finish(total)


cover()
trial()
directory(3)
directory(4)
for page in range(5, total):
    sheet(page)
assessment()
c.save()
reader = PdfReader(target)
assert len(reader.pages) == total
extracted = [p.extract_text() for p in reader.pages]
for p in parts:
    row = extracted[number(p)-1]
    assert p["id"] in row and p["name"] in row, p["id"]
    assert p["id"] in extracted[2]+extracted[3]
    if p["sites"] and p["sites"][0]["type"] == "key":
        assert f'{sum(s["landMM2"] for s in p["sites"]):.3f} mm²' in row
assert "白隼" in extracted[0] and "滑靴" in extracted[-1]
# Check the links in the final PDF, not only the page numbers printed beside them.
def destinations(page):
    return [a.get_object()["/Dest"][0].idnum for a in page["/Annots"] if "/Dest" in a.get_object()]


def page_ref(p):
    return reader.pages[number(p)-1].indirect_reference.idnum


assert destinations(reader.pages[1])[:-3] == [page_ref(lookup[code]) for code in data["trial"]]
for i in range(2):
    assert destinations(reader.pages[2+i])[:-4] == [page_ref(p) for p in order[60*i:60*(i+1)]]
for i in range(0, len(parts), 3):
    page = reader.pages[4+i//3]
    links = [a.get_object()["/A"]["/URI"] for a in page["/Annots"] if "/A" in a.get_object()]
    expected = []
    rows = parts[i:i+3]
    for p in rows:
        query = "&mode=inspect&part=" + p["id"] + "&section=1" if p.get("parent") else "&stage=start"
        expected.append("http://127.0.0.1:8788/v4-001.html?assembly=R03" + query)
    assert links == expected
    parents = [page_ref(lookup[p["parent"]]) for p in rows if p.get("parent")]
    assert destinations(page)[:len(parents)] == parents
print(f"核对完毕，{total} 页，{len(parts)} 件，试合组、索引、承接件与本机入口均已核对")
