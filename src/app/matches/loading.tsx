export default function MatchesLoading() {
  return (
    <div className="flex h-full flex-col items-center justify-center p-8">
      <div className="animate-pulse space-y-3 text-center">
        <div className="mx-auto h-12 w-12 rounded-full bg-tile" />
        <div className="mx-auto h-4 w-32 rounded-lg bg-tile" />
        <div className="mx-auto h-3 w-48 rounded-lg bg-tile" />
      </div>
    </div>
  );
}
