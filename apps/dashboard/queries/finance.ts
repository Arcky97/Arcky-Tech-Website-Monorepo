export const financeKeys = {
  all: ["finance"] as const,

  financeItems: (date?: string) => 
    [...financeKeys.all, "items", date ?? "all"] as const,

  financeItem: (itemId: string) => 
    [...financeKeys.all, "item", itemId] as const
};