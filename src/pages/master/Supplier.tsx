import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { Plus, Search, Edit, Trash2, Building2, Mail, Phone } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

/* ===============================
   TYPES
================================ */
interface Supplier {
  id: number;
  nama_supplier: string;
  nama_pemilik: string;
  email_supplier: string;
  no_hp_supplier: string;
  alamat_supplier: string;
}

/* ===============================
   COMPONENT
================================ */
export default function Supplier() {
  const { toast } = useToast();
  const token = localStorage.getItem("token");

  /* ===============================
     STATE
  ================================ */
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingSupplier, setEditingSupplier] = useState<Supplier | null>(null);

  const [formData, setFormData] = useState({
    nama_supplier: "",
    nama_pemilik: "",
    email_supplier: "",
    no_hp_supplier: "",
    alamat_supplier: "",
  });

  /* ===============================
     FETCH DATA
  ================================ */
  const fetchSuppliers = async () => {
    try {
      const res = await fetch("http://localhost:8000/api/suppliers", {
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
      });

      if (!res.ok) throw new Error(`HTTP error! status: ${res.status}`);

      const data = await res.json();
      setSuppliers(Array.isArray(data) ? data : []);
    } catch (error) {
      console.error("Fetch suppliers error:", error);
      setSuppliers([]);
    }
  };

  useEffect(() => {
    fetchSuppliers();
  }, [token]);

  /* ===============================
     FORM HANDLER
  ================================ */
  const resetForm = () => {
    setFormData({
      nama_supplier: "",
      nama_pemilik: "",
      email_supplier: "",
      no_hp_supplier: "",
      alamat_supplier: "",
    });
    setEditingSupplier(null);
    setIsDialogOpen(false);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const url = editingSupplier
      ? `http://localhost:8000/api/suppliers/${editingSupplier.id}`
      : "http://localhost:8000/api/suppliers";

    const method = editingSupplier ? "PUT" : "POST";

    try {
      const res = await fetch(url, {
        method,
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify(formData),
      });

      if (!res.ok) throw new Error(`HTTP error! status: ${res.status}`);

      toast({
        title: editingSupplier ? "Supplier Diperbarui" : "Supplier Ditambahkan",
        description: editingSupplier
          ? "Data supplier berhasil diperbarui."
          : "Supplier baru berhasil ditambahkan.",
      });

      await fetchSuppliers();
      resetForm();
    } catch (error) {
      console.error(error);
      toast({
        title: "Error",
        description: "Terjadi kesalahan saat menyimpan data.",
      });
    }
  };

  const handleEdit = (item: Supplier) => {
    setEditingSupplier(item);
    setFormData({
      nama_supplier: item.nama_supplier,
      nama_pemilik: item.nama_pemilik,
      email_supplier: item.email_supplier,
      no_hp_supplier: item.no_hp_supplier,
      alamat_supplier: item.alamat_supplier,
    });
    setIsDialogOpen(true);
  };

  const handleDelete = async (id: number) => {
    try {
      const res = await fetch(`http://localhost:8000/api/suppliers/${id}`, {
        method: "DELETE",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
      });

      if (!res.ok) throw new Error(`HTTP error! status: ${res.status}`);

      setSuppliers((prev) => prev.filter((s) => s.id !== id));

      toast({
        title: "Supplier Dihapus",
        description: "Data supplier berhasil dihapus.",
      });
    } catch (error) {
      console.error(error);
      toast({
        title: "Error",
        description: "Gagal menghapus data.",
      });
    }
  };

  /* ===============================
     FILTER
  ================================ */
  const filteredSuppliers = suppliers.filter((item) =>
    item.nama_supplier.toLowerCase().includes(searchTerm.toLowerCase()) ||
    item.nama_pemilik.toLowerCase().includes(searchTerm.toLowerCase()) ||
    item.email_supplier.toLowerCase().includes(searchTerm.toLowerCase()) ||
    item.no_hp_supplier.includes(searchTerm)
  );

  /* ===============================
     RENDER
  ================================ */
  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-3xl font-bold tracking-tight">Master Data Supplier</h2>
          <p className="text-muted-foreground">Kelola data supplier dan vendor</p>
        </div>

        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogTrigger asChild>
            <Button className="gradient-primary" onClick={resetForm}>
              <Plus className="h-4 w-4 mr-2" />
              Tambah Supplier
            </Button>
          </DialogTrigger>

          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle>
                {editingSupplier ? "Edit Supplier" : "Tambah Supplier Baru"}
              </DialogTitle>
              <DialogDescription>
                Lengkapi form untuk {editingSupplier ? "memperbarui" : "menambahkan"} data supplier
              </DialogDescription>
            </DialogHeader>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-2">
                <Label>Nama Supplier</Label>
                <Input
                  value={formData.nama_supplier}
                  onChange={(e) =>
                    setFormData((prev) => ({ ...prev, nama_supplier: e.target.value }))
                  }
                  required
                />
              </div>

              <div className="space-y-2">
                <Label>Nama Pemilik / Kontak Person</Label>
                <Input
                  value={formData.nama_pemilik}
                  onChange={(e) =>
                    setFormData((prev) => ({ ...prev, nama_pemilik: e.target.value }))
                  }
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Email</Label>
                  <Input
                    type="email"
                    value={formData.email_supplier}
                    onChange={(e) =>
                      setFormData((prev) => ({ ...prev, email_supplier: e.target.value }))
                    }
                    required
                  />
                </div>

                <div className="space-y-2">
                  <Label>Telepon</Label>
                  <Input
                    value={formData.no_hp_supplier}
                    onChange={(e) =>
                      setFormData((prev) => ({ ...prev, no_hp_supplier: e.target.value }))
                    }
                    required
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label>Alamat</Label>
                <Textarea
                  rows={3}
                  value={formData.alamat_supplier}
                  onChange={(e) =>
                    setFormData((prev) => ({ ...prev, alamat_supplier: e.target.value }))
                  }
                  required
                />
              </div>

              <div className="flex justify-end gap-2 pt-4">
                <Button type="button" variant="outline" onClick={resetForm}>
                  Batal
                </Button>
                <Button type="submit" className="gradient-primary">
                  {editingSupplier ? "Perbarui" : "Simpan"}
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {/* Search */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Search className="h-5 w-5" />
            Pencarian
          </CardTitle>
        </CardHeader>
        <CardContent>
          <Input
            placeholder="Cari supplier, pemilik, email, atau telepon..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </CardContent>
      </Card>

      {/* Table */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Building2 className="h-5 w-5" />
            Daftar Supplier
          </CardTitle>
          <CardDescription>Total: {filteredSuppliers.length} supplier</CardDescription>
        </CardHeader>

        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Nama Toko</TableHead>
                <TableHead>Nama Pemilik</TableHead>
                <TableHead>Alamat</TableHead>
                <TableHead>Kontak</TableHead>
                <TableHead>Aksi</TableHead>
              </TableRow>
            </TableHeader>

            <TableBody>
              {filteredSuppliers.map((item) => (
                <TableRow key={item.id}>
                  <TableCell className="font-medium">{item.nama_supplier}</TableCell>
                  <TableCell>{item.nama_pemilik}</TableCell>
                  <TableCell>{item.alamat_supplier}</TableCell>
                  <TableCell className="text-sm space-y-1">
                    <div className="flex items-center gap-1">
                      <Phone className="h-3 w-3" />
                      {item.no_hp_supplier}
                    </div>
                    <div className="flex items-center gap-1">
                      <Mail className="h-3 w-3" />
                      {item.email_supplier}
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="flex gap-2">
                      <Button size="sm" variant="outline" onClick={() => handleEdit(item)}>
                        <Edit className="h-4 w-4" />
                      </Button>
                      <Button size="sm" variant="outline" onClick={() => handleDelete(item.id)}>
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
