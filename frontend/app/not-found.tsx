import Link from "next/link";

export default function NotFound() {
  return (
    <main className="container-kr max-w-lg py-24 text-center">
      <h1 className="font-display text-[28px] font-semibold">Page not found</h1>
      <p className="mt-2 text-sm text-ink-2">That route is not part of KraveRim.</p>
      <Link href="/" className="mt-6 inline-block text-brand">
        Back home
      </Link>
    </main>
  );
}
