import { ListSkeleton } from "../components/Loading";

export default function SavedLoading() {
  return (
    <main className="theme-dark min-h-screen">
      <ListSkeleton label="Cargando tus guardados..." className="ui-container py-8" />
    </main>
  );
}
