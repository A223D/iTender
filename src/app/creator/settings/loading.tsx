import { HeaderSkeleton, Bone } from "@/components/ui/skeleton";

/** Shown the moment this page is opened, while its data loads. */
export default function Loading() {
  return (
    <>
      <HeaderSkeleton back />
      <div className="mx-auto w-full max-w-3xl px-4 pb-10 pt-6"><Bone className="h-36 rounded-card" />
        <Bone className="mt-6 h-40 rounded-card" /></div>
    </>
  );
}
