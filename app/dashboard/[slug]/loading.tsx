import { PanelSkeleton } from "../../components/Loading";

// Se ve mientras se abre una pantalla del panel.
export default function DashboardLoading() {
  return (
    <main className="min-h-screen bg-slate-950 px-4 py-6 text-white sm:px-6 sm:py-8">
      <PanelSkeleton label="Cargando panel..." />
    </main>
  );
}
