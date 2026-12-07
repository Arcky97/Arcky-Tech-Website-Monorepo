export const financeKeys = {
  all: ["finance"] as const,

  financeItems: (date?: string) => 
    [...financeKeys.all, "items"] as const,

  financeItem: (itemId: string) => 
    [...financeKeys.all, "item"] as const
};