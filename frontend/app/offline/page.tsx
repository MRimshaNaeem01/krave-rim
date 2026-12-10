import Link from "next/link";

export default function OfflinePage() {
  return (
    <main className="grid min-h-screen place-items-center px-6 text-center">
      <div>
        <h1 className="font-display text-[26px] font-semibold text-brand">You’re offline</h1>
        <p className="mt-2 text-sm text-ink-2">KraveRim needs a connection to browse menus and place orders.</p>
        <Link href="/" className="mt-6 inline-block text-sm text-brand">
          Try again
        </Link>
      </div>
    </main>
  );
}
