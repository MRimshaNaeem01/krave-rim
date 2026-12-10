"use client";

import { useQuery } from "@tanstack/react-query";
import Image from "next/image";
import { useParams, useRouter } from "next/navigation";
import toast from "react-hot-toast";
import { CustomerShell } from "@/components/layout/customer-shell";
import { Button } from "@/components/ui/button";
import { FOOD_FALLBACK } from "@/constants/brand";
import { formatPkr } from "@/lib/utils";
import { getData } from "@/services/api";
import { useCartStore } from "@/store/cart-store";
import type { MenuItem, Restaurant } from "@/types/api";

export default function MenuItemPage() {
  const { slug, id } = useParams<{ slug: string; id: string }>();
  const router = useRouter();
  const itemQ = useQuery({ queryKey: ["menu-item", id], queryFn: () => getData<MenuItem>(`/menu/${id}`) });
  const restQ = useQuery({ queryKey: ["restaurant", slug], queryFn: () => getData<Restaurant>(`/restaurants/${slug}`) });
  const addItem = useCartStore((s) => s.addItem);
  const item = itemQ.data?.data;
  const restaurant = restQ.data?.data;

  return (
    <CustomerShell>
      <main className="container-kr max-w-3xl py-8">
        {item && (
          <>
            <div className="relative aspect-[4/3] overflow-hidden rounded-[24px]">
              <Image src={item.image || FOOD_FALLBACK} alt={item.name} fill className="object-cover" />
            </div>
            <h1 className="mt-5 font-display font-display text-[26px] font-semibold">{item.name}</h1>
            <p className="mt-2 text-ink-2">{item.description}</p>
            <p className="mt-3 font-display text-lg font-semibold tabular text-plum">{formatPkr(item.price)}</p>
            <p className="mt-1 text-sm text-ink-2">Prep {item.preparationTime} min</p>
            <Button
              className="mt-6"
              disabled={!item.isAvailable || !restaurant}
              onClick={() => {
                if (!restaurant) return;
                const r = addItem(
                  { id: restaurant._id, name: restaurant.name, slug: restaurant.slug, minimumOrderAmount: restaurant.minimumOrderAmount },
                  { menuItemId: item._id, name: item.name, price: item.price, image: item.image },
                );
                if (r === "replace-needed") {
                  toast.error("Cart has another restaurant. Open the restaurant page to replace.");
                  return;
                }
                toast.success("Added to cart");
                router.push("/cart");
              }}
            >
              Add to cart
            </Button>
          </>
        )}
      </main>
    </CustomerShell>
  );
}
