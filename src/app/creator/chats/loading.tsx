import { HeaderSkeleton, ListSkeleton, Bone } from "@/components/ui/skeleton";

/** Shown the moment this page is opened, while its data loads. */
export default function Loading() {
  return (
    <>
      <HeaderSkeleton />
      <div className="mx-auto w-full max-w-3xl px-4 pb-10 pt-6"><Bone className="mb-4 h-12 rounded-full" />
        <ListSkeleton label="Loading chats" /></div>
    </>
  );
}
