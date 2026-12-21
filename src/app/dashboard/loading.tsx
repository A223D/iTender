/** Shown inside the app shell, so only the page itself is sketched. */
export default function DashboardLoading() {
  return (
    <>
      <div className="h-14 border-b border-line bg-canvas-subtle" />
      <div className="mx-auto w-full max-w-7xl px-4 py-6 lg:px-6">
        {/* Header row */}
        <div className="mb-6 flex animate-pulse items-center justify-between">
          <div className="h-7 w-36 rounded-xl bg-tile" />
          <div className="h-9 w-32 rounded-full bg-tile" />
        </div>

        {/* Stat cards */}
        <div className="mb-6 grid animate-pulse grid-cols-3 gap-4">
          {[0, 1, 2].map((i) => (
            <div key={i} className="h-20 rounded-2xl bg-tile" />
          ))}
        </div>

        {/* Filter tabs */}
        <div className="mb-4 flex animate-pulse gap-2">
          {[0, 1, 2].map((i) => (
            <div key={i} className="h-8 w-20 rounded-full bg-tile" />
          ))}
        </div>

        {/* Campaign cards */}
        <div className="animate-pulse space-y-3">
          {[0, 1, 2].map((i) => (
            <div key={i} className="h-28 rounded-2xl bg-tile" />
          ))}
        </div>
      </div>
    </>
  );
}
