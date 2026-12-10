import Link from "next/link";
import { Logo } from "@/components/brand/logo";
import { CITY } from "@/constants/brand";

export function SiteFooter() {
  return (
    <footer className="mt-8 bg-night pb-20 text-white md:mt-16 md:pb-0">
      <div className="container-kr grid gap-10 py-14 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <Logo light />
          <p className="mt-4 max-w-xs text-sm leading-relaxed text-white/70">
            Plates from {CITY} kitchens, on a rim to your door. Demo restaurants in development are labelled and not claimed as real partners.
          </p>
        </div>
        <div>
          <p className="text-sm font-semibold text-coral">Crave</p>
          <div className="mt-3 grid gap-2 text-sm text-white/75">
            <Link href="/restaurants">Restaurants</Link>
            <Link href="/search">Search</Link>
            <Link href="/about">Our story</Link>
          </div>
        </div>
        <div>
          <p className="text-sm font-semibold text-coral">The house</p>
          <div className="mt-3 grid gap-2 text-sm text-white/75">
            <Link href="/help">Help</Link>
            <Link href="/privacy">Privacy</Link>
            <Link href="/terms">Terms</Link>
            <Link href="/contact">Contact</Link>
          </div>
        </div>
        <div>
          <p className="text-sm font-semibold text-coral">Install</p>
          <p className="mt-3 text-sm text-white/70">Add KraveRim from your browser menu. Ordering still needs a live connection.</p>
        </div>
      </div>
      <div className="border-t border-white/10 py-4 text-center text-xs text-white/45">
        © {new Date().getFullYear()} KraveRim · {CITY}
      </div>
    </footer>
  );
}
