import { HeaderSkeleton, CardsSkeleton } from "@/components/ui/skeleton";

/** Shown the moment this page is opened, while its data loads. */
export default function Loading() {
  return (
    <>
      <HeaderSkeleton />
      <div className="mx-auto w-full max-w-3xl px-4 pb-10 pt-6"><CardsSkeleton label="Loading campaigns" className="sm:grid-cols-2" /></div>
    </>
  );
}
