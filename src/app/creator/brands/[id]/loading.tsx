import { HeaderSkeleton, DetailSkeleton } from "@/components/ui/skeleton";

/** Shown the moment this page is opened, while its data loads. */
export default function Loading() {
  return (
    <>
      <HeaderSkeleton back />
      <div className="mx-auto w-full max-w-3xl px-4 pb-10 pt-6"><DetailSkeleton label="Loading business" /></div>
    </>
  );
}
