// Con conexión lenta: la silueta de la pantalla en lugar de un fondo vacío.
export default function ExploreLoading() {
  return (
    <main className="theme-dark min-h-screen bg-black text-white">
      <div role="status" data-testid="explore-loading" className="relative mx-auto h-[100dvh] w-full max-w-[480px]">
        <span className="sr-only">Cargando negocios...</span>
        <div aria-hidden="true" className="absolute inset-x-4 bottom-6 flex flex-col gap-3">
          <div className="ui-skeleton h-4 w-40" />
          <div className="ui-skeleton h-9 w-64 max-w-full" />
          <div className="ui-skeleton h-4 w-52" />
          <div className="ui-skeleton mt-4 h-12 rounded-full!" />
        </div>
      </div>
    </main>
  );
}
