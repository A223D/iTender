import { cn } from "@/lib/utils";

/**
 * Loading placeholders shown the instant a page is tapped (Next.js loading.tsx),
 * while the server fetches its data. Solid shapes with a CSS pulse only, so
 * they cost nothing on slow phones.
 */
export function Bone({ className }: { className?: string }) {
  return <div aria-hidden className={cn("animate-pulse rounded-lg bg-tile", className)} />;
}

/** Same frame as PageHeader, so nothing jumps when the page arrives. */
export function HeaderSkeleton({ wide = false, back = false }: { wide?: boolean; back?: boolean }) {
  return (
    <div className="sticky top-0 z-30 border-b border-line bg-canvas-subtle pt-[env(safe-area-inset-top)]">
      <div className={cn("mx-auto flex h-14 w-full items-center gap-3 px-4", wide ? "max-w-7xl lg:px-6" : "max-w-3xl")}>
        {back ? <Bone className="h-8 w-8 rounded-xl" /> : null}
        <Bone className="h-5 w-32" />
      </div>
    </div>
  );
}

function Status({ label }: { label: string }) {
  return <span role="status" className="sr-only">{label}</span>;
}

/** List of rows with an avatar (chats, applicants). */
export function ListSkeleton({ rows = 5, label = "Loading" }: { rows?: number; label?: string }) {
  return (
    <>
      <Status label={label} />
      <div className="surface divide-y divide-line overflow-hidden rounded-card">
        {Array.from({ length: rows }, (_, i) => (
          <div key={i} className="flex min-h-[76px] items-center gap-3 px-4 py-3">
            <Bone className="h-12 w-12 shrink-0 rounded-xl" />
            <div className="min-w-0 flex-1 space-y-2">
              <Bone className="h-4 w-2/5" />
              <Bone className="h-3 w-4/5" />
            </div>
          </div>
        ))}
      </div>
    </>
  );
}

/** Grid of cards (feed, campaigns). */
export function CardsSkeleton({ cards = 3, label = "Loading", className }: { cards?: number; label?: string; className?: string }) {
  return (
    <>
      <Status label={label} />
      <div className={cn("grid gap-4", className)}>
        {Array.from({ length: cards }, (_, i) => (
          <div key={i} className="surface overflow-hidden rounded-card">
            <Bone className="h-40 rounded-none" />
            <div className="space-y-2.5 p-4">
              <Bone className="h-3.5 w-1/3" />
              <Bone className="h-5 w-3/4" />
              <Bone className="h-3.5 w-1/2" />
            </div>
          </div>
        ))}
      </div>
    </>
  );
}

/** Detail page: title block, facts, text. */
export function DetailSkeleton({ label = "Loading" }: { label?: string }) {
  return (
    <>
      <Status label={label} />
      <div className="flex items-center gap-4">
        <Bone className="h-16 w-16 shrink-0 rounded-2xl" />
        <div className="flex-1 space-y-2">
          <Bone className="h-6 w-1/2" />
          <Bone className="h-4 w-1/3" />
        </div>
      </div>
      <div className="mt-6 grid grid-cols-2 gap-3">
        {[0, 1, 2, 3].map((i) => <Bone key={i} className="h-16 rounded-2xl" />)}
      </div>
      <div className="mt-6 space-y-2.5">
        <Bone className="h-4 w-full" />
        <Bone className="h-4 w-11/12" />
        <Bone className="h-4 w-4/5" />
      </div>
    </>
  );
}

/** Chat: header, a few bubbles, composer. Fills the screen like the chat does. */
export function ChatSkeleton({ className = "h-[100dvh] lg:h-screen" }: { className?: string }) {
  return (
    <div className={cn("flex flex-col", className)}>
      <Status label="Loading chat" />
      <div className="flex items-center gap-3 border-b border-line bg-canvas-subtle px-4 pb-3 pt-[calc(0.75rem+env(safe-area-inset-top))]">
        <Bone className="h-9 w-9 rounded-full" />
        <Bone className="h-4 w-32" />
      </div>
      <div className="flex-1 space-y-3 px-4 py-5">
        <Bone className="h-10 w-3/5 rounded-2xl" />
        <Bone className="ml-auto h-10 w-1/2 rounded-2xl" />
        <Bone className="h-14 w-2/3 rounded-2xl" />
      </div>
      <div className="border-t border-line px-4 py-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))]">
        <Bone className="h-11 rounded-2xl" />
      </div>
    </div>
  );
}
