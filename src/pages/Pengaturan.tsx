import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Settings } from "lucide-react";

export default function Pengaturan() {
  return (
    <div className="flex items-center justify-center min-h-[60vh]">
      <Card className="w-full max-w-md text-center">
        <CardHeader>
          <div className="flex justify-center mb-4">
            <Settings className="h-12 w-12 text-muted-foreground" />
          </div>
          <CardTitle>Halaman Belum Selesai</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-muted-foreground">
            Fitur pengaturan sedang dalam tahap pengembangan.
            <br />
            Silakan kembali lagi nanti.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
