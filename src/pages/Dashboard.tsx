import { useEffect, useMemo, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle,} from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue,} from "@/components/ui/select";
import { Building2, Truck, FileText, Wallet,} from "lucide-react";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid,} from "recharts";

/* ===============================
   TYPES
================================ */
interface Proyek {
  id: number;
  nama_proyek: string;
  anggaran_proyek: number;
  tgl_mulai_proyek: string;
}

interface Supplier {
  id: number;
}

interface Pesanan {
  id: number;
  proyek_id: number;
  total_harga: number;
}

/* ===============================
   COMPONENT
================================ */
export default function Dashboard() {
  const token = localStorage.getItem("token");

  /* ===============================
     STATE
  ================================ */
  const [proyeks, setProyeks] = useState<Proyek[]>([]);
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [pesanans, setPesanans] = useState<Pesanan[]>([]);
  const [year, setYear] = useState<string>("");

  /* ===============================
     FETCH WITH AUTH
  ================================ */
  const authFetch = async (url: string) => {
    const res = await fetch(url, {
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: "application/json",
      },
    });

    if (!res.ok) {
      throw new Error(`Fetch gagal: ${url}`);
    }

    return res.json();
  };

  /* ===============================
     INITIAL LOAD
  ================================ */
  useEffect(() => {
    if (!token) return;

    Promise.all([
      authFetch("http://localhost:8000/api/proyeks"),
      authFetch("http://localhost:8000/api/suppliers"),
      authFetch("http://localhost:8000/api/pesanans"),
    ])
      .then(([proyekData, supplierData, pesananData]) => {
        setProyeks(proyekData);
        setSuppliers(supplierData);
        setPesanans(pesananData);

        // default tahun = tahun proyek terbaru
        const tahunList = Array.from(
          new Set(
            proyekData.map((p: Proyek) =>
              new Date(p.tgl_mulai_proyek).getFullYear()
            )
          )
        ).sort((a, b) => Number(b) - Number(a));

        if (tahunList.length > 0) {
          setYear(String(tahunList[0]));
        }
      })
      .catch((err) => console.error("Dashboard error:", err));
  }, [token]);

  /* ===============================
     FILTER PROYEK PER TAHUN
  ================================ */
  const proyeksYear = useMemo(() => {
    if (!year) return [];

    return proyeks.filter(
      (p) =>
        new Date(p.tgl_mulai_proyek)
          .getFullYear()
          .toString() === year
    );
  }, [proyeks, year]);

  /* ===============================
     PESANAN PER TAHUN
  ================================ */
  const pesanansYear = useMemo(() => {
    const proyekIds = proyeksYear.map((p) => p.id);
    return pesanans.filter((r) =>
      proyekIds.includes(r.proyek_id)
    );
  }, [pesanans, proyeksYear]);

  /* ===============================
     SUMMARY
  ================================ */
  const totalAnggaran = useMemo(
    () =>
      proyeksYear.reduce(
        (total, p) => total + p.anggaran_proyek,
        0
      ),
    [proyeksYear]
  );

  const totalRAB = useMemo(
    () =>
      pesanansYear.reduce(
        (total, r) => total + r.total_harga,
        0
      ),
    [pesanansYear]
  );

  /* ===============================
     CHART DATA
  ================================ */
  const chartData = useMemo(
    () =>
      proyeksYear.map((p) => ({
        nama: p.nama_proyek,
        rab: pesanansYear
          .filter((r) => r.proyek_id === p.id)
          .reduce((s, r) => s + r.total_harga, 0),
      })),
    [proyeksYear, pesanansYear]
  );

  /* ===============================
     LIST TAHUN
  ================================ */
  const years = useMemo(
    () =>
      Array.from(
        new Set(
          proyeks.map((p) =>
            new Date(p.tgl_mulai_proyek).getFullYear()
          )
        )
      ).sort((a, b) => b - a),
    [proyeks]
  );

  /* ===============================
     FORMAT RUPIAH
  ================================ */
  const rupiah = (value: number) =>
    new Intl.NumberFormat("id-ID", {
      style: "currency",
      currency: "IDR",
      minimumFractionDigits: 0,
    }).format(value);

  /* ===============================
     RENDER
  ================================ */
  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <h2 className="text-3xl font-bold">Dashboard</h2>

        <Select value={year} onValueChange={setYear}>
          <SelectTrigger className="w-32">
            <SelectValue placeholder="Tahun" />
          </SelectTrigger>
          <SelectContent>
            {years.map((y) => (
              <SelectItem key={y} value={String(y)}>
                {y}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* Summary */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="flex flex-row justify-between">
            <CardTitle>Proyek</CardTitle>
            <Building2 />
          </CardHeader>
          <CardContent className="text-2xl font-bold">
            {proyeksYear.length}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row justify-between">
            <CardTitle>Supplier</CardTitle>
            <Truck />
          </CardHeader>
          <CardContent className="text-2xl font-bold">
            {suppliers.length}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row justify-between">
            <CardTitle>Total Anggaran</CardTitle>
            <Wallet />
          </CardHeader>
          <CardContent className="text-lg font-bold">
            {rupiah(totalAnggaran)}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row justify-between">
            <CardTitle>Total RAB</CardTitle>
            <FileText />
          </CardHeader>
          <CardContent className="text-lg font-bold">
            {rupiah(totalRAB)}
          </CardContent>
        </Card>
      </div>

      {/* Chart */}
      <Card>
        <CardHeader>
          <CardTitle>RAB per Proyek ({year})</CardTitle>
        </CardHeader>
        <CardContent>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="nama" />
              <YAxis />
              <Tooltip formatter={(v: number) => rupiah(v)} />
              <Bar dataKey="rab" fill="#22c55e" />
            </BarChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>
    </div>
  );
}
