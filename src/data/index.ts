import type { LucideIcon } from "lucide-react";
import type { CategoryData, VendorEntry } from "@/components/presentation/CategorySection";
import { aiopsData } from "./aiops";
import { itomData } from "./itom";
import { rpaData } from "./rpa";
import { agentopsData } from "./agentops";
import { secopsData } from "./secops";

export { aiopsData };
export { itomData };
export { rpaData };
export { agentopsData };
export { secopsData };

/** One market category. A declared shape rather than `typeof aiopsData`, which rejected the
    other categories whenever their vendor types differed (e.g. "emerging" startups). */
export type MarketData = CategoryData & {
  icon: LucideIcon;
  vendors: VendorEntry[];
  startups: VendorEntry[];
};

export const allCategories: MarketData[] = [aiopsData, itomData, rpaData, agentopsData, secopsData];

export type { VendorEntry } from "@/components/presentation/CategorySection";
