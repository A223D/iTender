import { Bone, CardsSkeleton, HeaderSkeleton } from "@/components/ui/skeleton";

/** Shown the moment Campaigns is opened, while its data loads. */
export default function Loading() {
  return (
    <>
      <HeaderSkeleton wide />
      <div className="mx-auto w-full max-w-7xl px-4 pb-10 pt-6 lg:px-6">
        <div className="mb-8 grid grid-cols-2 gap-4 lg:grid-cols-4">
          {[0, 1, 2, 3].map((i) => <Bone key={i} className="h-[88px] rounded-2xl" />)}
        </div>
        <CardsSkeleton label="Loading campaigns" className="md:grid-cols-2 xl:grid-cols-3" />
      </div>
    </>
  );
}
