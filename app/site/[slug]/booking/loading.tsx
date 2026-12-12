import { FormSkeleton } from "../../../components/Loading";

// Se ve mientras se abre la reserva.
export default function BookingLoading() {
  return (
    <main className="min-h-screen px-5 py-8">
      <section className="mx-auto max-w-xl min-[900px]:max-w-2xl">
        <FormSkeleton label="Cargando la reserva..." />
      </section>
    </main>
  );
}
