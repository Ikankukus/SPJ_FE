import { useEffect, useState } from "react";
import { Plus, Search, Edit, Trash2, FileText, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle,} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue,} from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow,} from "@/components/ui/table";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger,} from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";

/* =========================
   Interface
========================= */
interface Kegiatan {
  id: number;
  jenis_proyek: string;
  nama_proyek: string;
  lokasi_proyek: string;
  pelaksana_proyek: string;
  anggaran_proyek: number;
  tgl_mulai_proyek: string;
  tgl_selesai_proyek: string;
}

/* =========================
   Konstanta
========================= */
const STATUS_COLORS: Record<string, string> = {
  persiapan: "bg-yellow-100 text-yellow-800",
  "dalam pengerjaan": "bg-green-100 text-green-800",
  selesai: "bg-blue-100 text-blue-800",
};

const API_URL = "http://localhost:8000/api/proyeks";

/* =========================
   Component
========================= */
export default function Kegiatan() {
  const { toast } = useToast();
  const token = localStorage.getItem("token");

  /* ===== State ===== */
  const [kegiatan, setKegiatan] = useState<Kegiatan[]>([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editing, setEditing] = useState<Kegiatan | null>(null);

  const currentYear = new Date().getFullYear().toString();
  const [selectedYear, setSelectedYear] = useState<string>(currentYear);
  const [selectedProjectId, setSelectedProjectId] = useState<string>("");

  const [formData, setFormData] = useState({
    jenis_proyek: "",
    nama_proyek: "",
    lokasi_proyek: "",
    pelaksana_proyek: "",
    anggaran_proyek: null as number | null,
    tgl_mulai_proyek: "",
    tgl_selesai_proyek: "",
  });

  /* =========================
     Helper Fetch
  ========================= */
  const authFetch = (url: string, options: RequestInit = {}) =>
    fetch(url, {
      ...options,
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
        ...(options.headers || {}),
      },
    });

  /* =========================
     Fetch Data
  ========================= */
  useEffect(() => {
    const fetchProyeks = async () => {
      try {
        const res = await authFetch(API_URL);
        if (!res.ok) throw new Error(`HTTP error ${res.status}`);
        const data = await res.json();
        setKegiatan(Array.isArray(data) ? data : []);
      } catch (error) {
        console.error("Fetch Proyeks error:", error);
        setKegiatan([]);
      }
    };

    fetchProyeks();
  }, [token]);

  /* =========================
     Helper Logic
  ========================= */
  const getStatus = (mulai: string, selesai: string) => {
    const today = new Date();
    if (today < new Date(mulai)) return "persiapan";
    if (today > new Date(selesai)) return "selesai";
    return "dalam pengerjaan";
  };

  const formatCurrency = (amount: number) =>
    new Intl.NumberFormat("id-ID", {
      style: "currency",
      currency: "IDR",
      minimumFractionDigits: 0,
    }).format(amount);

  /* =========================
     Handle Form
  ========================= */
  const resetForm = () => {
    setEditing(null);
    setFormData({
      jenis_proyek: "",
      nama_proyek: "",
      lokasi_proyek: "",
      pelaksana_proyek: "",
      anggaran_proyek: 0,
      tgl_mulai_proyek: "",
      tgl_selesai_proyek: "",
    });
    setIsDialogOpen(false);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) {
      toast({ title: "Error", description: "User tidak login." });
      return;
    }

    const url = editing ? `${API_URL}/${editing.id}` : API_URL;
    const method = editing ? "PUT" : "POST";

    try {
      const res = await authFetch(url, {
        method,
        body: JSON.stringify(formData),
      });
      if (!res.ok) throw new Error("Gagal menyimpan data");

      toast({
        title: editing ? "Berhasil Memperbarui" : "Berhasil Menambah",
      });

      const refresh = await authFetch(API_URL);
      setKegiatan(await refresh.json());
      resetForm();
    } catch (error) {
      console.error(error);
      toast({ title: "Error", description: "Terjadi kesalahan saat menyimpan data." });
    }
  };

  const handleEdit = (item: Kegiatan) => {
    setEditing(item);
    setFormData({ ...item });
    setIsDialogOpen(true);
  };

  const handleDelete = async (id: number) => {
    try {
      await authFetch(`${API_URL}/${id}`, { method: "DELETE" });
      setKegiatan((prev) => prev.filter((item) => item.id !== id));
      toast({ title: "Data berhasil dihapus." });
    } catch (error) {
      console.error(error);
      toast({ title: "Error", description: "Gagal menghapus data." });
    }
  };

  /* =========================
     Filter Data
  ========================= */
  const years = Array.from(
    new Set(
      kegiatan.map((p) =>
        new Date(p.tgl_mulai_proyek).getFullYear().toString()
      )
    )
  ).sort((a, b) => Number(b) - Number(a));

  const filteredProjectsByYear = selectedYear
    ? kegiatan.filter(
        (p) =>
          new Date(p.tgl_mulai_proyek)
            .getFullYear()
            .toString() === selectedYear
      )
    : kegiatan;

  const filteredKegiatan = kegiatan.filter((item) => {
    const searchMatch =
      !searchTerm ||
      item.nama_proyek.toLowerCase().includes(searchTerm.toLowerCase()) ||
      item.jenis_proyek.toLowerCase().includes(searchTerm.toLowerCase()) ||
      item.pelaksana_proyek.toLowerCase().includes(searchTerm.toLowerCase());

    const yearMatch =
      !selectedYear ||
      new Date(item.tgl_mulai_proyek).getFullYear().toString() === selectedYear;

    const projectMatch =
      !selectedProjectId || item.id.toString() === selectedProjectId;

    return searchMatch && yearMatch && projectMatch;
  });

  // ===============================
  //  Render UI
  // ===============================
  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-3xl font-bold tracking-tight">Master Data Kegiatan</h2>
          <p className="text-muted-foreground">Kelola data kegiatan berdasarkan proyek yang terdaftar.</p>
        </div>

        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogTrigger asChild>
            <Button className="gradient-primary" onClick={resetForm}>
              <Plus className="h-4 w-4 mr-2" />
              Tambah Kegiatan
            </Button>
          </DialogTrigger>

          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle>{editing ? "Edit Kegiatan" : "Tambah Kegiatan Baru"}</DialogTitle>
              <DialogDescription>
                Lengkapi form untuk {editing ? "memperbarui" : "menambahkan"} data kegiatan.
              </DialogDescription>
            </DialogHeader>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label>Jenis Proyek</Label>
                  <Input
                    value={formData.jenis_proyek}
                    onChange={(e) => setFormData({ ...formData, jenis_proyek: e.target.value })}
                    required
                  />
                </div>

                <div>
                  <Label>Nama Proyek</Label>
                  <Input
                    value={formData.nama_proyek}
                    onChange={(e) => setFormData({ ...formData, nama_proyek: e.target.value })}
                    required
                  />
                </div>
              </div>

              <div>
                <Label>Lokasi</Label>
                <Input
                  value={formData.lokasi_proyek}
                  onChange={(e) => setFormData({ ...formData, lokasi_proyek: e.target.value })}
                  required
                />
              </div>

              <div>
                <Label>Pelaksana</Label>
                <Input
                  value={formData.pelaksana_proyek}
                  onChange={(e) => setFormData({ ...formData, pelaksana_proyek: e.target.value })}
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label>Tanggal Mulai</Label>
                  <Input
                    type="date"
                    value={formData.tgl_mulai_proyek}
                    onChange={(e) => setFormData({ ...formData, tgl_mulai_proyek: e.target.value })}
                    required
                  />
                </div>

                <div>
                  <Label>Tanggal Selesai</Label>
                  <Input
                    type="date"
                    value={formData.tgl_selesai_proyek}
                    onChange={(e) => setFormData({ ...formData, tgl_selesai_proyek: e.target.value })}
                    required
                  />
                </div>
              </div>

              <div>
                <Label>Anggaran (Rp)</Label>
                <Input
                  type="number"
                  value={formData.anggaran_proyek ?? ""}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      anggaran_proyek: e.target.value === ""
                        ? null
                        : Number(e.target.value),
                    })
                  }
                />
              </div>

              <div className="flex justify-end space-x-2 pt-4">
                <Button type="button" variant="outline" onClick={resetForm}>Batal</Button>
                <Button type="submit" className="gradient-primary">{editing ? "Perbarui" : "Simpan"}</Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {/* Search */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Search className="h-5 w-5" /> Pencarian
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex gap-3 items-center">
            {/* Pilih Tahun */}
            <div className="w-40">
              <Select value={selectedYear} onValueChange={setSelectedYear}>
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
            <div className="flex-1">
              <Select value={selectedProjectId} onValueChange={setSelectedProjectId} disabled={!selectedYear}>
                <SelectTrigger>
                  <SelectValue placeholder={selectedYear ? "Pilih proyek" : "Pilih tahun dulu"} />
                </SelectTrigger>
                <SelectContent>
                  {filteredProjectsByYear.map((p) => (
                    <SelectItem key={p.id} value={String(p.id)}>
                      {p.nama_proyek}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* TABEL */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2"><FileText className="h-5 w-5" /> Daftar Kegiatan</CardTitle>
          <CardDescription>Total: {filteredKegiatan.length} kegiatan</CardDescription>
        </CardHeader>

        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Nama Proyek</TableHead>
                <TableHead>Pelaksana</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Periode</TableHead>
                <TableHead>Anggaran</TableHead>
                <TableHead>Aksi</TableHead>
              </TableRow>
            </TableHeader>

            <TableBody>
              {filteredKegiatan.map((item) => {
                const status = getStatus(item.tgl_mulai_proyek, item.tgl_selesai_proyek);

                return (
                  <TableRow key={item.id}>
                    <TableCell className="font-medium">{item.nama_proyek}</TableCell>

                    <TableCell>
                      <div className="flex items-center gap-2">
                        <Users className="h-4 w-4 text-muted-foreground" />
                        {item.pelaksana_proyek}
                      </div>
                    </TableCell>

                    <TableCell>
                      <Badge className={STATUS_COLORS[status]}>{status.toUpperCase()}</Badge>
                    </TableCell>

                    <TableCell>
                      {new Date(item.tgl_mulai_proyek).toLocaleDateString("id-ID")} -{" "}
                      {new Date(item.tgl_selesai_proyek).toLocaleDateString("id-ID")}
                    </TableCell>

                    <TableCell>{formatCurrency(item.anggaran_proyek)}</TableCell>

                    <TableCell>
                      <div className="flex gap-2">
                        <Button variant="outline" size="sm" onClick={() => handleEdit(item)}>
                          <Edit className="h-4 w-4" />
                        </Button>

                        <Button variant="outline" size="sm" onClick={() => handleDelete(item.id)}>
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
