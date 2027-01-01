import { useOnline } from "@/lib/offline";

/** Says that the internet is gone, and what still works. Gone again with the first connection. */
export function OfflineBar() {
  const online = useOnline();
  return (
    <div role="status" className="contents">
      {!online && (
        <p className="fixed inset-x-3 bottom-3 z-[90] mx-auto w-fit max-w-[36rem] rounded-xl bg-ink px-4 py-2.5 text-center text-[0.875rem] text-pretty text-canvas shadow-lg">
          No internet. What you opened or saved still works, and lessons you finish are sent later.
        </p>
      )}
    </div>
  );
}
