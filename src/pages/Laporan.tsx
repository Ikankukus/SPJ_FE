import { useEffect, useState } from "react";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle,} from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue,} from "@/components/ui/select";

/* ================== TYPES ================== */

interface ProfilDesa {
  nama_desa: string;
  alamat_desa: string;
  nama_kepala_desa: string;
}

interface Proyek {
  id: number;
  jenis_proyek: string;
  nama_proyek: string;
  lokasi_proyek: string;
  pelaksana_proyek: string;
  anggaran_proyek: number;
  tgl_mulai_proyek: string;
  tgl_selesai_proyek: string;
}

interface Supplier {
  id: number;
  nama_supplier: string;
  nama_pemilik: string;
  email_supplier: string;
  no_hp_supplier: string;
  alamat_supplier: string;
}

interface Material {
  nama_material: string;
  satuan_material: string;
  harga_material: number;
  total_material: number;
  subtotal: number;
}

interface Pesanan {
  supplier: Supplier;
  materials: Material[];
}

/* ================== 
    CONFIG 
================== */

const API_URL = "http://localhost:8000/api";
const getToken = () => localStorage.getItem("token");

/* ================== 
    COMPONENT 
================== */

export default function Laporan() {
  const [proyeks, setProyeks] = useState<Proyek[]>([]);
  const [selectedProyek, setSelectedProyek] = useState<Proyek | null>(null);
  const [pesanans, setPesanans] = useState<Pesanan[]>([]);
  const [profilDesa, setProfilDesa] = useState<ProfilDesa | null>(null);
  const [selectedYear, setSelectedYear] = useState<string | null>(null);

  const headers = {
    Authorization: `Bearer ${getToken()}`,
    "Content-Type": "application/json",
  };

  /* ===================== 
      DATA HELPER 
  ===================== */

  const years = Array.from(
    new Set(
      proyeks.map(p =>
        new Date(p.tgl_mulai_proyek).getFullYear()
      )
    )
  ).sort((a, b) => b - a);

  const filteredProyeks = selectedYear
    ? proyeks.filter(
        p =>
          new Date(p.tgl_mulai_proyek).getFullYear() ===
          Number(selectedYear)
      )
    : [];

  /* ================== 
      FETCH 
  ================== */

  useEffect(() => {
    fetch(`${API_URL}/proyeks`, { headers })
      .then(res => res.ok ? res.json() : [])
      .then(data => setProyeks(Array.isArray(data) ? data : []));
  }, []);

  const loadData = async (proyekId: number) => {
    const [pesananRes, desaRes] = await Promise.all([
      fetch(`${API_URL}/pesanans`, { headers }),
      fetch(`${API_URL}/profil_desa`, { headers }),
    ]);

    const allPesanan = await pesananRes.json();
    const desa = await desaRes.json();

    setPesanans(
      allPesanan.filter((p: any) => p.proyek.id === proyekId)
    );
    setProfilDesa(desa[0] ?? null);
  };

  /* ================== 
      CETAK PDF 
  ================== */

  const cetakPDF = () => {
    if (!selectedProyek || !profilDesa || pesanans.length === 0) return;

    const doc = new jsPDF("p", "mm", "a4");
    let y = 15;

    const centerText = (text: string, size = 11, bold = false) => {
      doc.setFont("times", bold ? "bold" : "normal");
      doc.setFontSize(size);
      doc.text(text, 105, y, { align: "center" });
      y += 7;
    };

    const leftText = (text: string, x = 15) => {
      doc.text(text, x, y);
    };

    /* ================= KOP SURAT ================= */
    centerText(`PEMERINTAH DESA ${profilDesa.nama_desa.toUpperCase()}`, 14, true);
    centerText(profilDesa.alamat_desa, 10);

    y += 2;
    doc.line(15, y, 195, y);
    y += 10;

    /* ================= JUDUL ================= */
    centerText("LAPORAN REALISASI RENCANA ANGGARAN BIAYA (RAB)", 13, true);
    y += 10;

    /* ================= IDENTITAS PROYEK ================= */
    doc.setFont("times", "normal");
    doc.setFontSize(11);

    const labelX = 15;
    const valueX = 60;

    leftText("Nama Kegiatan"); doc.text(":", 55, y); doc.text(selectedProyek.nama_proyek, valueX, y); y += 6;
    leftText("Lokasi");        doc.text(":", 55, y); doc.text(selectedProyek.lokasi_proyek, valueX, y); y += 6;
    leftText("Pelaksana");     doc.text(":", 55, y); doc.text(selectedProyek.pelaksana_proyek, valueX, y); y += 6;
    leftText("Tanggal Cetak"); doc.text(":", 55, y); doc.text(new Date().toLocaleDateString("id-ID"), valueX, y);y +=6;
    leftText("Anggaran Proyek");
      doc.text(":", 55, y);
      doc.text(
        `Rp ${selectedProyek.anggaran_proyek.toLocaleString("id-ID")}`,
        valueX,
        y
      );
      y += 10;

    /* ================= NARASI ================= */
    const narasi = doc.splitTextToSize(
      "Laporan ini disusun sebagai bentuk pertanggungjawaban pelaksanaan kegiatan pembangunan desa yang dibiayai melalui Rencana Anggaran Biaya (RAB). Data yang disajikan merupakan realisasi pengadaan material dari seluruh supplier yang terlibat dalam kegiatan tersebut.",
      180
    );
    doc.text(narasi, 15, y);
    y += narasi.length * 6 + 5;

    /* ================= DAFTAR SUPPLIER ================= */
    doc.setFont("times", "bold");
    doc.text("DAFTAR SUPPLIER", 15, y);
    y += 5;

    let totalKeseluruhan = 0;

    const totalRealisasi = pesanans.reduce((total, p) => {
      return (
        total +
        p.materials.reduce((sum, m) => sum + m.subtotal, 0)
      );
    }, 0);

    autoTable(doc, {
      startY: y,
      head: [[
        "No",
        "Nama Supplier",
        "Pemilik",
        "Alamat",
        "Sub Total (Rp)"
      ]],
      body: [
        ...pesanans.map((p, i) => {
          const subtotal = p.materials.reduce((sum, m) => sum + m.subtotal, 0);
          return [
            i + 1,
            p.supplier?.nama_supplier,
            p.supplier?.nama_pemilik,
            p.supplier?.alamat_supplier,
            subtotal.toLocaleString("id-ID"),
          ];
        }),
        [
          {
            content: "TOTAL REALISASI",
            colSpan: 4,
            styles: { halign: "right", fontStyle: "bold" },
          },
          {
            content: totalRealisasi.toLocaleString("id-ID"),
            styles: { fontStyle: "bold" },
          },
        ],
      ],
      styles: { fontSize: 10 },
      headStyles: { fillColor: [220, 220, 220] },
    });


    /* ================= HALAMAN BARU: DETAIL MATERIAL ================= */
    doc.addPage();
    y = 15;

    centerText("RINCIAN MATERIAL PER SUPPLIER", 13, true);
    y += 5;

    pesanans.forEach((p, index) => {
      doc.setFont("times", "bold");
      doc.text(`Supplier ${index + 1}: ${p.supplier?.nama_supplier}`, 15, y);
      y += 4;

      const totalSupplier = p.materials.reduce(
      (sum, m) => sum + m.subtotal,
      0
      );

      autoTable(doc, {
        startY: y,
        head: [[
          "No",
          "Nama Material",
          "Volume",
          "Satuan",
          "Harga Satuan (Rp)",
          "Subtotal (Rp)"
        ]],
        body: [
          ...p.materials.map((m, i) => [
            i + 1,
            m.nama_material,
            m.total_material,
            m.satuan_material,
            m.harga_material.toLocaleString("id-ID"),
            m.subtotal.toLocaleString("id-ID"),
          ]),
          [
            {
              content: "TOTAL",
              colSpan: 5,
              styles: {
                halign: "right",
                fontStyle: "bold",
              },
            },
            {
              content: totalSupplier.toLocaleString("id-ID"),
              styles: {
                fontStyle: "bold",
              },
            },
          ],
        ],
        styles: { fontSize: 10 },
        headStyles: { fillColor: [230, 230, 230] },
      });


      y = (doc as any).lastAutoTable.finalY + 10;

      if (y > 260) {
        doc.addPage();
        y = 15;
      }
    });

    /* ================= REKAPITULASI ANGGARAN ================= */

    y += 10;
    doc.setFont("times", "bold");
    doc.text("REKAPITULASI ANGGARAN", 15, y);
    y += 8;

    doc.setFont("times", "normal");

    const labely = 15;
    const colonX = 70;
    const valuey = 75;

    doc.text("Anggaran Proyek", labely, y);
    doc.text(":", colonX, y);
    doc.text(
      `Rp ${selectedProyek.anggaran_proyek.toLocaleString("id-ID")}`,
      valuey,
      y
    );
    y += 6;

    doc.text("Realisasi Anggaran", labely, y);
    doc.text(":", colonX, y);
    doc.text(
      `Rp ${totalRealisasi.toLocaleString("id-ID")}`,
      valuey,
      y
    );
    y += 6;

    doc.text("Sisa Anggaran", labelX, y);
    doc.text(":", colonX, y);
    doc.text(
      `Rp ${(selectedProyek.anggaran_proyek - totalRealisasi).toLocaleString("id-ID")}`,
      valuey,
      y
    );
    y +=6


    /* ================= PENUTUP ================= */

    // === SIAPKAN TEKS PENUTUP ===
    const penutupText = doc.splitTextToSize(
      "Demikian laporan realisasi Rencana Anggaran Biaya (RAB) ini disusun sebagai bentuk pertanggungjawaban pelaksanaan kegiatan pembangunan desa. Laporan ini dibuat dengan sebenar-benarnya dan dapat dipergunakan sebagaimana mestinya.",
      180
    );

    // === HITUNG KEBUTUHAN RUANG PENUTUP + TTd ===
    const pageHeightDoc = doc.internal.pageSize.getHeight();
    const marginBottom = 40;

    const kebutuhanRuang =
      10 + // jarak dari rekap
      6 +  // judul penutup
      penutupText.length * 6 +
      40;  // tanda tangan

    // === JIKA TIDAK MUAT → HALAMAN BARU ===
    if (y + kebutuhanRuang > pageHeightDoc - marginBottom) {
      doc.addPage();
      y = 15;
    } else {
      y += 10;
    }

    // === JUDUL PENUTUP ===
    doc.setFont("times", "bold");
    doc.text("PENUTUP", 15, y);
    y += 6;

    // === ISI PENUTUP ===
    doc.setFont("times", "normal");
    doc.text(penutupText, 15, y);
    y += penutupText.length * 6;



    // ================= TANDA TANGAN =================
    const totalPages = doc.getNumberOfPages();
    doc.setPage(totalPages);

    const pageHeight = doc.internal.pageSize.getHeight();
    const ttDY = pageHeight - 50;

    doc.setFont("times", "normal");
    doc.setFontSize(11);

    // KIRI
    doc.text("Pelaksana Kegiatan", 30, ttDY);
    doc.text(selectedProyek.pelaksana_proyek, 30, ttDY + 25);

    // KANAN
    doc.text("Kepala Desa", 140, ttDY);
    doc.text(profilDesa.nama_kepala_desa, 140, ttDY + 25);


    doc.save(`Laporan_RAB_${selectedProyek.nama_proyek}.pdf`);
  };

  /* ================== 
      UI 
  ================== */

  return (
    <Card>
      <CardHeader>
        <CardTitle>Laporan Kegiatan</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid grid-cols-12 gap-3 items-end">
          <div className="col-span-3">
            <label className="text-sm font-medium">Tahun</label>
            <Select
              onValueChange={(v) => {
                setSelectedYear(v);
                setSelectedProyek(null);
                setPesanans([]);
              }}
            >
              <SelectTrigger className="h-9">
                <SelectValue placeholder="Tahun" />
              </SelectTrigger>
              <SelectContent>
                {years.map(year => (
                  <SelectItem key={year} value={String(year)}>
                    {year}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="col-span-6">
            <label className="text-sm font-medium">Proyek</label>
            <Select
              disabled={!selectedYear}
              onValueChange={(v) => {
                const p = filteredProyeks.find(x => x.id === Number(v));
                if (p) {
                  setSelectedProyek(p);
                  loadData(p.id);
                }
              }}
            >
              <SelectTrigger className="h-9">
                <SelectValue placeholder="Pilih Proyek" />
              </SelectTrigger>
              <SelectContent>
                {filteredProyeks.map(p => (
                  <SelectItem key={p.id} value={String(p.id)}>
                    {p.nama_proyek}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="col-span-3">
            <Button
              className="w-full h-9"
              onClick={cetakPDF}
              disabled={!selectedProyek || pesanans.length === 0}
            >
              Cetak PDF
            </Button>
          </div>

        </div>
      </CardContent>
    </Card>
  );
}
