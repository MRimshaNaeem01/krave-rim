import Link from "next/link";

export default function AccountHelp() {
  return (
    <div>
      <h1 className="font-display text-[26px] font-semibold">Help and support</h1>
      <p className="mt-2 text-sm text-ink-2">
        See the public <Link className="text-brand" href="/help">FAQ</Link> or{" "}
        <Link className="text-brand" href="/contact">contact</Link> page.
      </p>
    </div>
  );
}
