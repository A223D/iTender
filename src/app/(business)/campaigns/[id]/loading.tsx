import { HeaderSkeleton, DetailSkeleton } from "@/components/ui/skeleton";

/** Shown the moment this page is opened, while its data loads. */
export default function Loading() {
  return (
    <>
      <HeaderSkeleton wide back />
      <div className="mx-auto w-full max-w-7xl px-4 pb-10 pt-6 lg:px-6"><DetailSkeleton label="Loading campaign" /></div>
    </>
  );
}
