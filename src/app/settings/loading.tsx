
function SidebarSkeleton() {
  return (
    <div className="surface relative hidden w-[240px] shrink-0 rounded-none border-t-0 border-b-0 border-l-0 border-r border-r-line lg:block">
      <div className="animate-pulse p-5">
        <div className="mb-8 h-7 w-20 rounded-xl bg-tile" />
        <div className="space-y-2">
          {[0, 1, 2].map((i) => (
            <div key={i} className="h-10 rounded-xl bg-tile" />
          ))}
        </div>
      </div>
    </div>
  );
}

export default function SettingsLoading() {
  return (
    <div className="flex h-screen">
      <SidebarSkeleton />

      <div className="flex min-h-0 flex-1 flex-col">
        {/* Mobile header */}
        <div className="flex h-14 animate-pulse items-center border-b border-line surface px-4 rounded-none border-t-0 border-l-0 border-r-0">
          <div className="h-6 w-24 rounded-xl bg-tile" />
        </div>

        <main className="flex-1 overflow-y-auto">
          {/* Sticky header */}
          <div className="animate-pulse border-b border-line surface px-6 py-4 rounded-none border-t-0 border-l-0 border-r-0">
            <div className="h-6 w-20 rounded-lg bg-tile" />
          </div>

          <div className="mx-auto max-w-2xl animate-pulse px-6 pt-8">
            {/* Brand profile section */}
            <div className="mb-4 h-5 w-28 rounded-lg bg-tile" />
            <div className="surface mb-10 overflow-hidden rounded-2xl">
              {/* Logo row */}
              <div className="flex items-center gap-4 border-b border-line px-5 py-5">
                <div className="h-14 w-14 rounded-2xl bg-tile" />
                <div className="space-y-2">
                  <div className="h-4 w-32 rounded-lg bg-tile" />
                  <div className="h-3 w-20 rounded-lg bg-tile" />
                </div>
              </div>
              {/* Detail rows */}
              {[0, 1, 2, 3].map((i) => (
                <div key={i} className="flex items-center justify-between border-b border-line px-5 py-3.5">
                  <div className="h-3 w-14 rounded-lg bg-tile" />
                  <div className="h-3 w-32 rounded-lg bg-tile" />
                </div>
              ))}
            </div>

            {/* Danger zone */}
            <div className="mb-4 h-5 w-24 rounded-lg bg-tile" />
            <div className="surface h-28 rounded-2xl" />
          </div>
        </main>
      </div>
    </div>
  );
}
