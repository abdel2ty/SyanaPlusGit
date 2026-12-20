// Quality of the part used in a repair. The slug is stored in the database (repair_tickets.part_tier, price_table.tier): never rename one.
export const TIERS = [['original', 'أصلي'], ['premium', 'تجاري عالي الجودة'], ['standard', 'تجاري']] as const;
export const tierName = (t?: string | null) => TIERS.find(x => x[0] === t)?.[1] ?? '';
