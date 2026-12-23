import { HeaderSkeleton, Bone } from "@/components/ui/skeleton";

/** Shown the moment this page is opened, while its data loads. */
export default function Loading() {
  return (
    <>
      <HeaderSkeleton />
      <div className="mx-auto w-full max-w-3xl px-4 pb-10 pt-6"><Bone className="h-56 rounded-2xl" />
        <Bone className="mt-8 h-36 rounded-2xl" /></div>
    </>
  );
}
