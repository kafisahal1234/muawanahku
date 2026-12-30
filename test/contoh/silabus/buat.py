# Membuat contoh silabus FIKTIF untuk test/silabus_baca.mjs dan test/silabus_unggah_layar.py.
# Hasilnya ikut disimpan di folder ini, jadi skrip ini hanya dijalankan bila contohnya diubah.
# Perlu: python-docx, openpyxl, reportlab, Pillow, dan LibreOffice (soffice). Jalankan: python3 test/contoh/silabus/buat.py
import subprocess, sys, io
from pathlib import Path
from docx import Document
from docx.enum.section import WD_ORIENT
from docx.shared import Pt, Cm
from openpyxl import Workbook
from reportlab.lib.pagesizes import A4, landscape
from reportlab.pdfgen import canvas
D = Path(__file__).resolve().parent

def dok(datar=True):
    d = Document(); s = d.sections[0]
    if datar: s.orientation = WD_ORIENT.LANDSCAPE; s.page_width, s.page_height = Cm(29.7), Cm(21)
    s.left_margin = s.right_margin = Cm(2); d.styles["Normal"].font.size = Pt(11); return d
def isi(sel, t):
    b = t if isinstance(t, list) else [t]; sel.text = b[0]
    for x in b[1:]: sel.add_paragraph(x)
def tabel(d, kepala, baris, gabung=()):
    t = d.add_table(rows=1 + len(baris), cols=len(kepala)); t.style = "Table Grid"
    for i, k in enumerate(kepala): t.cell(0, i).text = k
    for r, b in enumerate(baris, 1):
        for c, x in enumerate(b):
            if x is not None: isi(t.cell(r, c), x)
    for (r1, c1), (r2, c2) in gabung: t.cell(r1, c1).merge(t.cell(r2, c2))
    return t

# 1. format K-13: KD digabung ke bawah, materi berbutir, alokasi JP digabung untuk dua materi, ada tabel identitas dan tanda tangan
d = dok(); d.add_heading("SILABUS PEMBELAJARAN", 1)
i = d.add_table(rows=4, cols=2)
for r, (a, b) in enumerate([("Satuan Pendidikan", ": Pondok Contoh"), ("Mata Pelajaran", ": Fiqih"), ("Kelas / Semester", ": VII / Genap"), ("Tahun Pelajaran", ": 2026/2027")]): i.cell(r, 0).text = a; i.cell(r, 1).text = b
d.add_paragraph()
tabel(d, ["No", "Kompetensi Dasar", "Materi Pokok", "Kegiatan Pembelajaran", "Penilaian", "Alokasi Waktu", "Sumber Belajar"], [
    ["1", ["3.1 Memahami ketentuan thaharah", "4.1 Mempraktikkan cara bersuci"], ["• Pengertian thaharah", "• Macam-macam air", "• Macam-macam najis"], "Santri menyimak penjelasan guru dan bertanya jawab", "Tes tulis", "6 JP", "Buku paket"],
    ["2", ["3.2 Memahami tata cara wudhu dan tayammum"], "Tata cara wudhu", "Santri mempraktikkan wudhu", "Praktik", "4 JP", "Safinatun Najah"],
    ["3", None, "Tayammum", "Santri mempraktikkan tayammum", "Praktik", None, "Safinatun Najah"],
    ["4", "3.3 Memahami ketentuan shalat fardhu", "Syarat dan rukun shalat", "Diskusi kelompok", "Tes lisan", "2 x 40 menit", "Safinatun Najah"],
    ["5", "3.4 Memahami shalat berjamaah", "Shalat berjamaah dan makmum masbuq", "Simulasi", "Praktik", "4 JP", "Safinatun Najah"],
    ["", "", "Penilaian Akhir Semester", "", "", "2 JP", ""], ["Jumlah", "", "", "", "", "18 JP", ""]], [((2, 1), (3, 1)), ((2, 5), (3, 5))])
d.add_paragraph(); t = d.add_table(rows=1, cols=2); t.cell(0, 0).text = "Mengetahui,\nMudir"; t.cell(0, 1).text = "Guru Mapel"
d.save(D / "k13.docx")

# 2. format ATP Kurikulum Merdeka: urutan kolom lain, judul dua tingkat, elemen digabung, pekan rentang, cukup panjang untuk dua halaman
d = dok(); d.add_paragraph("ALUR TUJUAN PEMBELAJARAN"); d.add_paragraph("Mata Pelajaran: Bahasa Inggris"); d.add_paragraph("Kelas: 8   Semester: Genap")
M = [("Menyimak dan berbicara", "Asking for opinion", "Santri mampu meminta dan memberi pendapat dengan ungkapan yang sesuai", "1-2", "2"), ("", "Giving suggestion", "Santri mampu memberi saran sederhana kepada temannya", "3", "1"),
     ("Membaca dan memirsa", "Recount text", "Santri mampu menemukan urutan peristiwa di dalam teks recount tentang pengalaman pribadi", "4-6", "3"), ("", "Past tense in context", "Santri mampu mengenali bentuk lampau kata kerja di dalam teks", "7", "1"), ("", "Narrative text", "Santri mampu menjelaskan pesan moral cerita rakyat yang dibacanya", "8-10", "3"),
     ("Menulis", "Writing a diary", "Santri mampu menulis catatan harian sepanjang satu paragraf", "11", "1"), ("", "Writing an invitation", "Santri mampu menulis undangan kegiatan pondok dengan susunan yang benar", "12-13", "2"), ("", "Writing an announcement", "Santri mampu menulis pengumuman singkat untuk papan informasi asrama", "14", "1"), ("", "Class project", "Santri mampu menyusun majalah dinding bersama kelompoknya", "15-16", "2")]
t = tabel(d, ["Pelaksanaan", "", "Elemen", "Tujuan Pembelajaran", "Materi", "Asesmen"], [["Pekan ke", "Jumlah Pertemuan", "", "", "", ""]] + [[p, j, e or None, tj, m, "Lembar kerja dan pengamatan guru selama kegiatan berlangsung"] for e, m, tj, p, j in M])
t.cell(0, 0).merge(t.cell(0, 1))
for c in range(2, 6): t.cell(0, c).merge(t.cell(1, c))
for a, z in [(2, 3), (4, 6), (7, 10)]: t.cell(a, 2).merge(t.cell(z, 2))
d.save(D / "merdeka.docx")

# 3. daftar tanpa tabel: bab, materi, rincian, label tujuan dan waktu
d = dok(False); d.add_paragraph("SILABUS AKIDAH AKHLAK"); d.add_paragraph("Kelas : 9A"); d.add_paragraph("Semester : Genap")
for x in ["BAB I", "Iman kepada Hari Akhir", "A. Pengertian hari akhir", "Tujuan: santri mampu menjelaskan arti hari akhir", "Alokasi waktu: 2 pertemuan", "B. Tanda-tanda hari akhir", "1. Tanda kecil", "2. Tanda besar", "C. Hikmah beriman kepada hari akhir",
          "BAB II", "Akhlak kepada Sesama", "A. Tawadhu'", "B. Taat kepada orang tua dan guru", "C. Tolong-menolong", "D. Menjaga lisan"]: d.add_paragraph(x)
d.save(D / "daftar.docx")
# 3b. daftar memakai penomoran otomatis Word dan judul bagian
d = dok(False); d.add_heading("Tujuan Pembelajaran", 1); d.add_paragraph("Santri memahami perangkat komputer", style="List Number"); d.add_heading("Materi Pokok", 1)
for x in ["Mengenal komputer", "Sistem operasi"]:
    d.add_paragraph(x, style="List Number")
    for y in (["Perangkat keras", "Perangkat lunak"] if x[0] == "M" else ["Mengelola folder", "Pengaturan dasar"]): d.add_paragraph(y, style="List Bullet 2")
d.add_heading("Penilaian", 1); d.add_paragraph("Tes tulis", style="List Number"); d.add_paragraph("Praktik", style="List Number"); d.save(D / "daftar_otomatis.docx")

# 4. Arab dan Indonesia
d = dok(); tabel(d, ["الرقم", "الباب", "الموضوع", "عدد الحصص"], [["١", "الطهارة", "أقسام المياه", "٢ حصص"], ["٢", None, "فروض الوضوء", "٣ حصص"], ["٣", "الصلاة", "شروط الصلاة", "٢ حصص"]], [((1, 1), (2, 1))]); d.save(D / "arab.docx")
# 5. tabel tanpa judul kolom yang dikenal
d = dok(False); tabel(d, ["Ke", "Yang diajarkan", "Capaian santri"], [["1", "Mim sukun", "Membaca dengan benar"], ["2", "Nun sukun", "Membaca dengan benar"], ["3", "Mad thabi'i", "Membaca dengan benar"]]); d.save(D / "kolom_asing.docx")
d = dok(); d.save(D / "kosong.docx")

# 6. Excel: dua lembar kelas, dua semester, bab digabung, baris jumlah
w = Workbook()
for n, k in enumerate(["7", "8"]):
    s = w.active if not n else w.create_sheet(); s.title = "Kelas " + k; s.append(["PROGRAM TAHUNAN INFORMATIKA"]); s.append(["Kelas " + k]); s.append([])
    s.append(["No", "Bab", "Materi Pembelajaran", "JP", "Ket"]); s.append(["SEMESTER GANJIL"]); s.merge_cells("A5:E5")
    for r in [[1, "Pengenalan Komputer", f"Sejarah komputer kelas {k}", 2, ""], [2, None, "Perangkat keras", 4, ""], [3, "Mengetik", "Sepuluh jari", 4, ""]]: s.append(r)
    s.merge_cells("B6:B7"); s.append(["SEMESTER GENAP"]); s.merge_cells("A9:E9")
    for r in [[1, "Pengolah Kata", "Mengatur paragraf", 4, ""], [2, None, "Menyisipkan tabel", 2, ""], [3, None, "Mencetak dokumen", 2, "praktik"], [4, "Pengolah Angka", "Rumus dasar", 6, ""]]: s.append(r)
    s.merge_cells("B10:B12"); s.append(["Jumlah", None, None, 24, None])
w.save(D / "prota.xlsx")

# 7. PDF: dari Word (garis tabel), tanpa garis, bergaris kotak tipis seperti keluaran Word, hasil scan, terkunci
subprocess.run(["soffice", "--headless", "--convert-to", "pdf", "--outdir", str(D)] + [str(D / f) for f in ["k13.docx", "merdeka.docx", "daftar.docx", "arab.docx"]], check=True, capture_output=True)
R = [("Pekan", "Materi", "Tujuan"), ("1", "Tajwid: hukum nun sukun", "Santri mampu membedakan izhar dan idgham"), ("2", "Tajwid: hukum mim sukun", "Santri mampu membaca ikhfa syafawi"), ("3", "Tajwid: mad thabi'i", "Santri mampu menakar panjang dua harakat"), ("4", "Tajwid: mad wajib", "Santri mampu menakar panjang empat harakat")]
c = canvas.Canvas(str(D / "tanpa_garis.pdf"), pagesize=A4); c.setFont("Helvetica-Bold", 13); c.drawString(60, 780, "Rencana Materi Tajwid Kelas 7 Semester Genap"); c.setFont("Helvetica", 11)
for i, r in enumerate(R):
    for x, t in zip((60, 120, 300), r): c.drawString(x, 740 - i * 22, t)
c.save()
c = canvas.Canvas(str(D / "garis_kotak.pdf"), pagesize=landscape(A4)); X = [50, 90, 210, 470, 640, 780]; K = ["No", "Bab", "Materi", "Alokasi Waktu", "Keterangan"]
B = [["1", "Shalat Jama' dan Qashar", "Pengertian dan syarat jama'", "1 pertemuan", ""], ["2", None, "Tata cara jama' taqdim dan jama' ta'khir bagi santri yang bepergian jauh", "2 pertemuan", "praktik"], ["3", None, "Shalat qashar", "1 pertemuan", ""], ["4", "Puasa", "Syarat wajib puasa", "1 pertemuan", ""]]
y = [520, 495, 465, 425, 400, 375]; c.setFont("Helvetica", 11)
def garis(x1, y1, x2, y2): c.rect(min(x1, x2) - .24, min(y1, y2) - .24, abs(x2 - x1) + .48, abs(y2 - y1) + .48, stroke=0, fill=1)
for r in range(6):
    for k in range(5):
        if r in (2, 3) and k == 1: continue # sel bab digabung
        garis(X[k], y[r], X[k + 1], y[r])
for x in X:
    for r in range(5): garis(x, y[r], x, y[r + 1])
from reportlab.lib.utils import simpleSplit
for r, b in enumerate([K] + B):
    for k, t in enumerate(b):
        for j, l in enumerate(simpleSplit(t or "", "Helvetica", 11, X[k + 1] - X[k] - 10)): c.drawString(X[k] + 5, y[r] - 14 - j * 13, l)
c.save()
from PIL import Image, ImageDraw
g = Image.new("RGB", (900, 1200), "white"); ImageDraw.Draw(g).text((80, 80), "Silabus hasil scan", fill="black"); g.save(D / "scan.pdf")
c = canvas.Canvas(str(D / "terkunci.pdf"), encrypt="contoh"); c.drawString(60, 700, "Silabus"); c.save()
(D / "lama.doc").write_bytes(bytes.fromhex("D0CF11E0A1B11AE1") + b"\0" * 600)
print("selesai", sorted(p.name for p in D.iterdir()))
