import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { collection, getDocs, orderBy, query, limit } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { ProtectedRoute } from "@/components/ProtectedRoute";
import { DashboardShell } from "@/components/Sidebar";
import { GoogleMap, useJsApiLoader, MarkerF, CircleF } from "@react-google-maps/api";
import { Loader2, MapPin } from "lucide-react";

export const Route = createFileRoute("/admin/map")({
  head: () => ({ meta: [{ title: "Live Map | IGU" }] }),
  component: () => (
    <ProtectedRoute requiredRole="admin">
      <MapPage />
    </ProtectedRoute>
  ),
});

const GOOGLE_MAPS_KEY =
  (import.meta as any).env?.VITE_LOVABLE_CONNECTOR_GOOGLE_MAPS_BROWSER_KEY ??
  (import.meta as any).env?.VITE_GOOGLE_MAPS_API_KEY ??
  "";

function MapPage() {
  const [classes, setClasses] = useState<any[]>([]);
  const [attendance, setAttendance] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const { isLoaded } = useJsApiLoader({
    googleMapsApiKey: GOOGLE_MAPS_KEY,
    id: "igu-maps",
  });

  useEffect(() => {
    (async () => {
      try {
        const [c, a] = await Promise.all([
          getDocs(collection(db(), "classes")),
          getDocs(
            query(collection(db(), "attendance"), orderBy("timestamp", "desc"), limit(100)),
          ),
        ]);
        setClasses(c.docs.map((d) => ({ id: d.id, ...d.data() })));
        setAttendance(a.docs.map((d) => ({ id: d.id, ...d.data() })));
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const center =
    classes[0]
      ? { lat: classes[0].latitude, lng: classes[0].longitude }
      : attendance[0]
        ? { lat: attendance[0].latitude, lng: attendance[0].longitude }
        : { lat: 28.8857, lng: 76.6065 }; // Rohtak (IGU Meerpur is in Rewari) — fallback approximation

  return (
    <DashboardShell
      variant="admin"
      title="Live Attendance Map"
      subtitle="Classrooms (blue) and student verification pings (green)."
    >
      {!GOOGLE_MAPS_KEY ? (
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-6 text-sm text-amber-900">
          <div className="mb-2 flex items-center gap-2 font-semibold">
            <MapPin className="h-4 w-4" /> Google Maps API key required
          </div>
          <p>
            Add <code className="rounded bg-white px-1.5 py-0.5">VITE_GOOGLE_MAPS_API_KEY</code>{" "}
            to your environment to enable the live map. Get a key from the{" "}
            <a
              href="https://console.cloud.google.com/google/maps-apis"
              target="_blank"
              rel="noreferrer"
              className="underline"
            >
              Google Cloud Console
            </a>
            .
          </p>
        </div>
      ) : loading || !isLoaded ? (
        <div className="flex justify-center py-20">
          <Loader2 className="h-8 w-8 animate-spin text-blue-900" />
        </div>
      ) : (
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
          <GoogleMap
            mapContainerStyle={{ width: "100%", height: "600px" }}
            center={center}
            zoom={15}
          >
            {classes.map((c) => (
              <MarkerF
                key={c.id}
                position={{ lat: c.latitude, lng: c.longitude }}
                title={c.className}
              />
            ))}
            {classes.map((c) => (
              <CircleF
                key={`r-${c.id}`}
                center={{ lat: c.latitude, lng: c.longitude }}
                radius={c.radius ?? 100}
                options={{
                  fillColor: "#1e3a8a",
                  fillOpacity: 0.12,
                  strokeColor: "#1e3a8a",
                  strokeWeight: 1.5,
                }}
              />
            ))}
            {attendance.map((a) => (
              <MarkerF
                key={a.id}
                position={{ lat: a.latitude, lng: a.longitude }}
                title={`${a.studentName} · ${a.className}`}
                icon={{
                  path: 0, // google.maps.SymbolPath.CIRCLE
                  scale: 6,
                  fillColor: "#10b981",
                  fillOpacity: 1,
                  strokeColor: "#ffffff",
                  strokeWeight: 2,
                }}
              />
            ))}
          </GoogleMap>
        </div>
      )}
    </DashboardShell>
  );
}