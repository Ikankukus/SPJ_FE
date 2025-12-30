import { useEffect, useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle,} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";

/* =======================
   TYPES
======================= */
interface ProfilDesa {
  id?: number;
  nama_desa: string;
  alamat_desa: string;
  nama_kepala_desa: string;
}

/* =======================
   CONFIG
======================= */
const API_URL = "http://localhost:8000/api";

const getAuthHeaders = () => ({
  Authorization: `Bearer ${localStorage.getItem("token")}`,
  "Content-Type": "application/json",
});

/* =======================
   COMPONENT
======================= */
export default function ProfilDesaPage() {
  const { toast } = useToast();

  const [profil, setProfil] = useState<ProfilDesa | null>(null);
  const [form, setForm] = useState<ProfilDesa>({
    nama_desa: "",
    alamat_desa: "",
    nama_kepala_desa: "",
  });

  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(false);

  /* =======================
     FETCH DATA
  ======================= */
  const fetchProfilDesa = async () => {
    try {
      const response = await fetch(`${API_URL}/profil_desa`, {
        headers: getAuthHeaders(),
      });

      const data: ProfilDesa[] = await response.json();

      if (Array.isArray(data) && data.length > 0) {
        setProfil(data[0]);
        setForm(data[0]);
      } else {
        setProfil(null);
      }
    } catch (error) {
      toast({
        title: "Gagal memuat profil desa",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProfilDesa();
  }, []);

  /* =======================
     SAVE / UPDATE
  ======================= */
  const handleSave = async () => {
    try {
      const url = profil?.id
        ? `${API_URL}/profil_desa/${profil.id}`
        : `${API_URL}/profil_desa`;

      const method = profil?.id ? "PUT" : "POST";

      await fetch(url, {
        method,
        headers: getAuthHeaders(),
        body: JSON.stringify(form),
      });

      toast({
        title: profil?.id
          ? "Profil Desa berhasil diperbarui"
          : "Profil Desa berhasil disimpan",
      });

      setEditing(false);
      fetchProfilDesa();
    } catch (error) {
      toast({
        title: "Gagal menyimpan profil desa",
        variant: "destructive",
      });
    }
  };

  /* =======================
     UI STATE
  ======================= */
  if (loading) {
    return <p>Memuat...</p>;
  }

  /* =======================
     RENDER
  ======================= */
  return (
    <div className="max-w-3xl space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Profil Desa</CardTitle>
          <CardDescription>Informasi identitas desa</CardDescription>
        </CardHeader>

        <CardContent className="space-y-4">
          <FormField
            label="Nama Desa"
            value={form.nama_desa}
            disabled={!editing}
            onChange={(value) =>
              setForm((prev) => ({ ...prev, nama_desa: value }))
            }
          />

          <FormField
            label="Alamat Desa"
            value={form.alamat_desa}
            disabled={!editing}
            onChange={(value) =>
              setForm((prev) => ({ ...prev, alamat_desa: value }))
            }
          />

          <FormField
            label="Nama Kepala Desa"
            value={form.nama_kepala_desa}
            disabled={!editing}
            onChange={(value) =>
              setForm((prev) => ({ ...prev, nama_kepala_desa: value }))
            }
          />

          <div className="flex justify-end gap-2 pt-4">
            {!editing ? (
              <Button onClick={() => setEditing(true)}>Edit</Button>
            ) : (
              <>
                <Button
                  variant="outline"
                  onClick={() => {
                    setEditing(false);
                    if (profil) setForm(profil);
                  }}
                >
                  Batal
                </Button>
                <Button onClick={handleSave}>Simpan</Button>
              </>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

/* =======================
   REUSABLE FIELD
======================= */
interface FormFieldProps {
  label: string;
  value: string;
  disabled?: boolean;
  onChange: (value: string) => void;
}

function FormField({ label, value, disabled, onChange }: FormFieldProps) {
  return (
    <div className="space-y-2">
      <Label>{label}</Label>
      <Input
        disabled={disabled}
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
    </div>
  );
}
