import { HeaderSkeleton, ListSkeleton } from "@/components/ui/skeleton";

/**
 * The Chats layout loads every conversation before it can render, so its
 * skeleton lives one level up (this folder only groups the Chats section).
 */
export default function Loading() {
  return (
    <>
      <HeaderSkeleton />
      <div className="mx-auto w-full max-w-3xl px-4 pb-10 pt-6">
        <ListSkeleton label="Loading chats" />
      </div>
    </>
  );
}
