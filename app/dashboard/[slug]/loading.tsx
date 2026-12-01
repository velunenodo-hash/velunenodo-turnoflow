import { PanelSkeleton } from "../../components/Loading";

// Se ve mientras se abre una pantalla del panel.
export default function DashboardLoading() {
  return (
    <main className="theme-dark min-h-screen px-4 py-6 sm:px-6 sm:py-8">
      <PanelSkeleton label="Cargando panel..." />
    </main>
  );
}
