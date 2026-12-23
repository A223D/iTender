import { ChatSkeleton } from "@/components/ui/skeleton";

/** Shown the moment a chat is opened, while its messages load. */
export default function Loading() {
  // Fills the chat pane of the Chats layout.
  return <ChatSkeleton className="h-full" />;
}
