import { ChatSkeleton } from "@/components/ui/skeleton";

/** Shown the moment a chat is opened, while its messages load. */
export default function Loading() {
  return <ChatSkeleton />;
}
