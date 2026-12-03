export default function ShopLoading() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-16 md:px-6">
      <div className="h-3 w-24 animate-pulse bg-line" />
      <div className="mt-4 h-10 w-72 max-w-full animate-pulse bg-line" />
      <div className="mt-3 h-4 w-full max-w-xl animate-pulse bg-line" />
      <div className="mt-10 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {[0, 1, 2].map((i) => (
          <div key={i} className="aspect-[4/3] animate-pulse border border-line bg-paper-2" />
        ))}
      </div>
    </div>
  );
}
