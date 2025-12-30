import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import {  Card, CardContent, CardDescription, CardHeader, CardTitle,} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow,} from "@/components/ui/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger,} from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue,} from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Plus, Eye, Trash2, Calculator,Filter, FileText } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

/* ================= 
    TYPES 
================= */

interface Proyek {
  id: number;
  nama_proyek: string;
  anggaran_proyek: number;
  tgl_mulai_proyek: string;
  tgl_selesai_proyek: string;
}

interface Supplier {
  id: number;
  nama_supplier: string;
}

interface Material {
  id: number;
  nama_material: string;
  satuan_material: string;
  harga_material: number;
  total_material: number;
}

interface Pesanan {
  id: number;
  total_harga: number;
  proyek: Proyek;
  supplier: Supplier;
  materials: Material[];
}

/* ================= 
    CONFIG 
================= */

const API_URL = "http://localhost:8000/api";
const getToken = () => localStorage.getItem("token");

/* ================= 
    COMPONENT 
================= */

export default function RAB() {
  const { toast } = useToast();

  const [rabList, setRabList] = useState<Pesanan[]>([]);
  const [proyeks, setProyeks] = useState<Proyek[]>([]);
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [selectedRAB, setSelectedRAB] = useState<Pesanan | null>(null);
  
  const currentYear = new Date().getFullYear().toString();
  const [selectedYear, setSelectedYear] = useState<string>(currentYear);
  const [selectedProjectId, setSelectedProjectId] = useState<string>("");
  const [createYear, setCreateYear] = useState<string>(currentYear);

  const [openCreate, setOpenCreate] = useState(false);
  const [openDetail, setOpenDetail] = useState(false);
  const [openAddMaterial, setOpenAddMaterial] = useState(false);
  const [openEditMaterial, setOpenEditMaterial] = useState(false);

  const [materialEdit, setMaterialEdit] = useState<Material | null>(null);

  const [form, setForm] = useState({ proyek_id: "", supplier_id: "" });

  const [materialForm, setMaterialForm] = useState({
    nama_material: "",
    satuan_material: "",
    harga_material: "",
    total_material: "",
  });

  const headers = {
    Authorization: `Bearer ${getToken()}`,
    "Content-Type": "application/json",
  };

  /* ================= 
      FETCH 
  ================= */

  const fetchAll = async () => {
    const [rabRes, proyekRes, supplierRes] = await Promise.all([
      fetch(`${API_URL}/pesanans`, { headers }),
      fetch(`${API_URL}/proyeks`, { headers }),
      fetch(`${API_URL}/suppliers`, { headers }),
    ]);

    setRabList(await rabRes.json());
    setProyeks(await proyekRes.json());
    setSuppliers(await supplierRes.json());
  };

  const refreshDetailRAB = async (id: number) => {
    const res = await fetch(`${API_URL}/pesanans/${id}`, { headers });
    setSelectedRAB(await res.json());
    fetchAll();
  };

  useEffect(() => {
    fetchAll();
  }, []);

  /* ================= 
      HELPER 
  ================= */

  const hitungTotalPesanan = (materials: Material[]) =>
  materials.reduce(
    (sum, m) => sum + m.harga_material * m.total_material,
    0
  );

    const updateTotalPesanan = async (pesananId: number, total: number) => {
    await fetch(`${API_URL}/pesanans/${pesananId}`, {
      method: "PUT",
      headers,
      body: JSON.stringify({
        total_harga: total,
      }),
    });
  };

  const formatRupiah = (n: number) =>
    new Intl.NumberFormat("id-ID", {
      style: "currency",
      currency: "IDR",
    }).format(n);

  /* ================= 
      RAB 
  ================= */

  const handleCreate = async () => {
    await fetch(`${API_URL}/pesanans`, {
      method: "POST",
      headers,
      body: JSON.stringify(form),
    });

    toast({ title: "RAB dibuat" });
    setOpenCreate(false);
    setForm({ proyek_id: "", supplier_id: "" });
    fetchAll();
  };

  const handleDelete = async (id: number) => {
    await fetch(`${API_URL}/pesanans/${id}`, {
      method: "DELETE",
      headers,
    });

    toast({ title: "RAB dihapus" });
    fetchAll();
  };

  /* ================= 
      MATERIAL 
  ================= */

  const handleAddMaterial = async () => {
    if (!selectedRAB) return;

    await fetch(`${API_URL}/materials`, {
      method: "POST",
      headers,
      body: JSON.stringify({
        pesanan_id: selectedRAB.id,
        nama_material: materialForm.nama_material,
        satuan_material: materialForm.satuan_material,
        harga_material: Number(materialForm.harga_material),
        total_material: Number(materialForm.total_material),
      }),
    });

    const newMaterials = [
      ...selectedRAB.materials,
      {
        harga_material: Number(materialForm.harga_material),
        total_material: Number(materialForm.total_material),
      } as Material,
    ];

    const totalBaru = hitungTotalPesanan(newMaterials);

    await updateTotalPesanan(selectedRAB.id, totalBaru);

    toast({ title: "Material ditambahkan" });

    setOpenAddMaterial(false);
    setMaterialForm({
      nama_material: "",
      satuan_material: "",
      harga_material: "",
      total_material: "",
    });

    refreshDetailRAB(selectedRAB.id);
  };


  const handleEditMaterial = async () => {
    if (!materialEdit || !selectedRAB) return;

    await fetch(`${API_URL}/materials/${materialEdit.id}`, {
      method: "PUT",
      headers,
      body: JSON.stringify({
        nama_material: materialForm.nama_material,
        satuan_material: materialForm.satuan_material,
        harga_material: Number(materialForm.harga_material),
        total_material: Number(materialForm.total_material),
      }),
    });

   const totalBaru = hitungTotalPesanan(
      selectedRAB.materials.map((m) =>
        m.id === materialEdit.id
          ? {
              ...m,
              harga_material: Number(materialForm.harga_material),
              total_material: Number(materialForm.total_material),
            }
          : m
      )
    );
    
    await updateTotalPesanan(selectedRAB.id, totalBaru);

    toast({ title: "Material diperbarui" });

    setOpenEditMaterial(false);
    setMaterialEdit(null);

    refreshDetailRAB(selectedRAB.id);
  };


  const handleDeleteMaterial = async (id: number) => {
    if (!selectedRAB) return;

    await fetch(`${API_URL}/materials/${id}`, {
      method: "DELETE",
      headers,
    });

    const totalBaru = hitungTotalPesanan(
      selectedRAB.materials.filter((m) => m.id !== id)
    );

    await updateTotalPesanan(selectedRAB.id, totalBaru);

    toast({ title: "Material dihapus" });
    refreshDetailRAB(selectedRAB.id);
  };

  /* ================= 
      FILTER 
  ================= */

  const filteredRabList = rabList.filter((r) => {
  const yearMatch =
    !selectedYear ||
    new Date(r.proyek.tgl_mulai_proyek)
      .getFullYear()
      .toString() === selectedYear;

  const projectMatch =
    !selectedProjectId ||
    r.proyek.id === Number(selectedProjectId);

  return yearMatch && projectMatch;
  });

  const years = Array.from(
    new Set(
      proyeks.map((p) =>
        new Date(p.tgl_mulai_proyek).getFullYear().toString()
      )
    )
  ).sort((a, b) => Number(b) - Number(a));

  const filteredProyeksByYear = createYear
  ? proyeks.filter(
      (p) =>
        new Date(p.tgl_mulai_proyek).getFullYear().toString() === createYear
    )
  : proyeks;

  const totalRABCount = filteredRabList.length;

  const totalRABValue = filteredRabList.reduce(
    (sum, r) => sum + (r.total_harga || 0),
    0
  );

  const totalProjectBudget = filteredRabList.reduce(
    (sum, r) => sum + (r.proyek.anggaran_proyek || 0),
    0
  );

  /* ================= 
      CETAK SURAT 
  ================= */

  const tanggalCetak = new Date().toLocaleDateString("id-ID", {
  day: "2-digit",
  month: "long",
  year: "numeric",
  });

  const handlePrintSurat = (rab: Pesanan) => {
    const total = rab.materials.reduce(
      (sum, m) => sum + m.harga_material * m.total_material,
      0
    );

  const html = `
  <html>
  <head>
    <title>Surat Pesanan</title>
    <style>
      body { font-family: Arial; padding: 40px; }
      h2 { text-align: center; }
      table { width: 100%; border-collapse: collapse; margin-top: 20px; }
      th, td { border: 1px solid #000; padding: 8px; text-align: left; }
      th { background: #f0f0f0; }
      .right { text-align: right; }
      .ttd { margin-top: 60px; display: flex; justify-content: space-between; }
    </style>
  </head>
  <body>
    <h2>SURAT PESANAN</h2>

    <p><b>Proyek:</b> ${rab.proyek.nama_proyek}</p>
    <p><b>Supplier:</b> ${rab.supplier.nama_supplier}</p>
    <p>
      <b>Tanggal Proyek:</b>
      ${rab.proyek.tgl_mulai_proyek} s/d ${rab.proyek.tgl_selesai_proyek}
    </p>
    <p><b>Tanggal Cetak:</b> ${tanggalCetak}</p>

    <table>
      <thead>
        <tr>
          <th>No</th>
          <th>Nama Material</th>
          <th>Satuan</th>
          <th>Harga</th>
          <th>Qty</th>
          <th>Total</th>
        </tr>
      </thead>
      <tbody>
        ${rab.materials
          .map(
            (m, i) => `
          <tr>
            <td>${i + 1}</td>
            <td>${m.nama_material}</td>
            <td>${m.satuan_material}</td>
            <td class="right">${formatRupiah(m.harga_material)}</td>
            <td>${m.total_material}</td>
            <td class="right">${formatRupiah(
              m.harga_material * m.total_material
            )}</td>
          </tr>`
          )
          .join("")}
      </tbody>
      <tfoot>
        <tr>
          <th colspan="5" class="right">TOTAL</th>
          <th class="right">${formatRupiah(total)}</th>
        </tr>
      </tfoot>
    </table>

    <div class="ttd">
      <div>
        <p>Disetujui,</p>
        <br><br>
        <p>______________________</p>
      </div>
      <div>
        <p>Supplier,</p>
        <br><br>
        <p>${rab.supplier.nama_supplier}</p>
      </div>
    </div>

    <script>
      window.print();
    </script>
  </body>
  </html>
  `;

  const win = window.open("", "_blank");
  if (win) {
    win.document.write(html);
    win.document.close();
  }
};



  /* ================= UI ================= */

  return (
    <div className="space-y-6">
      {/* ===== HEADER ===== */}
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-3xl font-bold">RAB</h2>
          <p className="text-muted-foreground">Rencana Anggaran Biaya</p>
        </div>

        <Dialog
          open={openCreate}
          onOpenChange={(open) => {
            setOpenCreate(open);
            if (open) {
              setCreateYear(currentYear);
              setForm({ proyek_id: "", supplier_id: "" });
            }
          }}
        >  
          <DialogTrigger asChild>
            <Button>
              <Plus className="mr-2 h-4 w-4" /> Tambah RAB
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Buat RAB</DialogTitle>
            </DialogHeader>

            <div className="space-y-4">
            {/* Tahun + Proyek */}
            <div className="grid grid-cols-[120px_1fr] gap-4">
              {/* Pilih Tahun (sempit) */}
              <div>
                <Label>Tahun</Label>
                <Select
                  value={createYear}
                  onValueChange={(v) => {
                    setCreateYear(v);
                    setForm({ ...form, proyek_id: "" }); // reset proyek
                  }}
                >
                  <SelectTrigger className="w-[120px]">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {years.map((y) => (
                      <SelectItem key={y} value={y}>
                        {y}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* Pilih Proyek */}
              <div>
                <Label>Proyek</Label>
                <Select
                  value={form.proyek_id}
                  onValueChange={(v) => setForm({ ...form, proyek_id: v })}
                  disabled={!createYear}
                >
                  <SelectTrigger>
                    <SelectValue
                      placeholder={createYear ? "Pilih proyek" : "Pilih tahun dulu"}
                    />
                  </SelectTrigger>
                  <SelectContent>
                    {filteredProyeksByYear.map((p) => (
                      <SelectItem key={p.id} value={String(p.id)}>
                        {p.nama_proyek}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            {/* Supplier */}
            <div>
              <Label>Supplier</Label>
              <Select
                onValueChange={(v) => setForm({ ...form, supplier_id: v })}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Pilih supplier" />
                </SelectTrigger>
                <SelectContent>
                  {suppliers.map((s) => (
                    <SelectItem key={s.id} value={String(s.id)}>
                      {s.nama_supplier}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Tombol Simpan */}
            <div className="flex justify-end">
              <Button onClick={handleCreate} className="px-8">
                Simpan
              </Button>
            </div>
          </div>

          </DialogContent>
        </Dialog>
      </div>

      {/* || STATUS RAB || */}
      
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
      {/* Total RAB */}
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center space-x-4">
              <div className="p-2 rounded-lg bg-primary/10">
                <Calculator className="h-6 w-6 text-primary" />
              </div>
              <div>
                <p className="text-2xl font-bold">{totalRABCount}</p>
                <p className="text-sm font-medium">Total RAB</p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Total Anggaran Proyek */}
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center space-x-4">
              <div className="p-2 rounded-lg bg-yellow-100">
                <FileText className="h-6 w-6 text-yellow-600" />
              </div>
              <div>
                <p className="text-lg font-bold">
                  {formatRupiah(totalProjectBudget)}
                </p>
                <p className="text-sm font-medium">Total Anggaran Proyek</p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Total Harga RAB */}
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center space-x-4">
              <div className="p-2 rounded-lg bg-green-100">
                <Calculator className="h-6 w-6 text-green-600" />
              </div>
              <div>
                <p className="text-lg font-bold">
                  {formatRupiah(totalRABValue)}
                </p>
                <p className="text-sm font-medium">Total Penggunaan</p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Sisa Anggaran */}
        <Card>
          <CardContent className="p-6">
            <div>
              <p className="text-lg font-bold">
                {formatRupiah(totalProjectBudget - totalRABValue)}
              </p>
              <p className="text-sm font-medium">Sisa Anggaran</p>
            </div>
          </CardContent>
        </Card>
      </div>


      {/* ===== PENCARIAN RAB ===== */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Filter className="h-5 w-5" />
            Filter RAB
          </CardTitle>
          <CardDescription>
            Cari proyek berdasarkan tahun dan nama proyek
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex gap-3 items-center">

            {/* Pilih Tahun */}
            <div className="w-40">
              <Select
                value={selectedYear}
                onValueChange={(v) => {
                  setSelectedYear(v);
                  setSelectedProjectId(""); // reset proyek saat ganti tahun
                }}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Pilih Tahun" />
                </SelectTrigger>
                <SelectContent>
                  {years.map((y) => (
                    <SelectItem key={y} value={y}>
                      {y}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Pilih Proyek */}
            <Select
              value={selectedProjectId}
              onValueChange={setSelectedProjectId}
              disabled={!selectedYear}
            >
              <SelectTrigger className="flex-1">
                <SelectValue
                  placeholder={
                    selectedYear
                      ? "Pilih proyek"
                      : "Pilih tahun terlebih dahulu"
                  }
                />
              </SelectTrigger>
              <SelectContent>
                {proyeks
                  .filter(
                    (p) =>
                      new Date(p.tgl_mulai_proyek)
                        .getFullYear()
                        .toString() === selectedYear
                  )
                  .map((p) => (
                    <SelectItem key={p.id} value={String(p.id)}>
                      {p.nama_proyek}
                    </SelectItem>
                  ))}
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>


      {/* ===== LIST RAB ===== */}
      <Card>
        <CardHeader>
          <CardTitle>Daftar RAB</CardTitle>
          <CardDescription>Daftar Rencana Anggaran Biaya</CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Proyek</TableHead>
                <TableHead>Supplier</TableHead>
                <TableHead>Total Penggunaan Sementara</TableHead>
                <TableHead>Aksi</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredRabList.map((r) => (
                <TableRow key={r.id}>
                  <TableCell>{r.proyek.nama_proyek}</TableCell>
                  <TableCell>{r.supplier.nama_supplier}</TableCell>
                  <TableCell>
                    <Badge>{formatRupiah(r.total_harga)}</Badge>
                  </TableCell>
                  <TableCell className="flex gap-2">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        setSelectedRAB(r);
                        setOpenDetail(true);
                      }}
                    >
                      <Eye className="h-4 w-4" />
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => handleDelete(r.id)}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* ===== DETAIL RAB ===== */}
      <Dialog open={openDetail} onOpenChange={setOpenDetail}>
        <DialogContent className="max-w-4xl">
          <DialogHeader>
            <DialogTitle>Detail RAB</DialogTitle>
          </DialogHeader>

          {selectedRAB && (
            <>
              <div className="flex justify-between items-center">
              <div>
                <p><b>Proyek:</b> {selectedRAB.proyek.nama_proyek}</p>
                <p><b>Supplier:</b> {selectedRAB.supplier.nama_supplier}</p>
                <p><b>Total:</b> {formatRupiah(selectedRAB.total_harga)}</p>
              </div>

              <div className="flex gap-2">
                <Button onClick={() => setOpenAddMaterial(true)}>
                  <Plus className="mr-2 h-4 w-4" /> Tambah Material
                </Button>

                <Button
                  variant="outline"
                  onClick={() => handlePrintSurat(selectedRAB)}
                >
                  <FileText className="mr-2 h-4 w-4" /> Cetak Surat
                </Button>
              </div>
            </div>


              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Material</TableHead>
                    <TableHead>Satuan</TableHead>
                    <TableHead>Harga</TableHead>
                    <TableHead>Qty</TableHead>
                    <TableHead>Total</TableHead>
                    <TableHead>Aksi</TableHead>
                  </TableRow>
                </TableHeader>

                <TableBody>
                  {selectedRAB.materials.map((m) => (
                    <TableRow key={m.id}>
                      <TableCell>{m.nama_material}</TableCell>
                      <TableCell>{m.satuan_material}</TableCell>
                      <TableCell>{formatRupiah(m.harga_material)}</TableCell>
                      <TableCell>{m.total_material}</TableCell>
                      <TableCell>
                        {formatRupiah(
                          m.harga_material * m.total_material
                        )}
                      </TableCell>
                      <TableCell className="flex gap-2">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => {
                            setMaterialEdit(m);
                            setMaterialForm({
                              nama_material: m.nama_material,
                              satuan_material: m.satuan_material,
                              harga_material: String(m.harga_material),
                              total_material: String(m.total_material),
                            });
                            setOpenEditMaterial(true);
                          }}
                        >
                          ✏️
                        </Button>
                        <Button
                          size="sm"
                          variant="destructive"
                          onClick={() => handleDeleteMaterial(m.id)}
                        >
                          🗑
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </>
          )}
        </DialogContent>
      </Dialog>

      {/* ===== ADD MATERIAL ===== */}
      <Dialog open={openAddMaterial} onOpenChange={setOpenAddMaterial}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Tambah Material</DialogTitle>
          </DialogHeader>

          <div className="space-y-3">
            <Input
              placeholder="Nama Material"
              value={materialForm.nama_material}
              onChange={(e) =>
                setMaterialForm({
                  ...materialForm,
                  nama_material: e.target.value,
                })
              }
            />
            <Input
              placeholder="Satuan"
              value={materialForm.satuan_material}
              onChange={(e) =>
                setMaterialForm({
                  ...materialForm,
                  satuan_material: e.target.value,
                })
              }
            />
            <Input
              type="number"
              placeholder="Harga"
              value={materialForm.harga_material}
              onChange={(e) =>
                setMaterialForm({
                  ...materialForm,
                  harga_material: e.target.value,
                })
              }
            />
            <Input
              type="number"
              placeholder="Qty"
              value={materialForm.total_material}
              onChange={(e) =>
                setMaterialForm({
                  ...materialForm,
                  total_material: e.target.value,
                })
              }
            />
            <Button onClick={handleAddMaterial} className="w-full">
              Simpan
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* ===== EDIT MATERIAL ===== */}
      <Dialog open={openEditMaterial} onOpenChange={setOpenEditMaterial}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit Material</DialogTitle>
          </DialogHeader>

          <div className="space-y-3">
            <Input
              value={materialForm.nama_material}
              onChange={(e) =>
                setMaterialForm({
                  ...materialForm,
                  nama_material: e.target.value,
                })
              }
            />
            <Input
              value={materialForm.satuan_material}
              onChange={(e) =>
                setMaterialForm({
                  ...materialForm,
                  satuan_material: e.target.value,
                })
              }
            />
            <Input
              type="number"
              value={materialForm.harga_material}
              onChange={(e) =>
                setMaterialForm({
                  ...materialForm,
                  harga_material: e.target.value,
                })
              }
            />
            <Input
              type="number"
              value={materialForm.total_material}
              onChange={(e) =>
                setMaterialForm({
                  ...materialForm,
                  total_material: e.target.value,
                })
              }
            />
            <Button onClick={handleEditMaterial} className="w-full">
              Update
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
