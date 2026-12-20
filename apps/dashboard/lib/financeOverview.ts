export type FinanceTransaction = {
  transactionDate: string;
  type: "income" | "expense";
  amountMinor: number | null;
  currency: string;
  name: string;
};

export type FinanceTotals = Record<string, { income: number; expense: number }>;

export function getPeriodTransactions<T extends FinanceTransaction>(
  items: T[],
  currentDate: string,
  period: "day" | "month" | "year"
): T[] {
  const length = period === "day" ? 10 : period === "month" ? 7 : 4;
  const prefix = currentDate.slice(0, length);
  return items.filter(item => item.transactionDate.startsWith(prefix));
}

export function getTransactionTotals(items: FinanceTransaction[]): FinanceTotals {
  const totals: FinanceTotals = {};
  items.forEach(item => {
    if (item.amountMinor === null) return;
    const currencyTotals = totals[item.currency] ??= { income: 0, expense: 0 };
    currencyTotals[item.type] += item.amountMinor;
  });
  return totals;
}

export function getPeriodBalanceMessages(totals: FinanceTotals, period: "month" | "year") {
  return Object.entries(totals).map(([currency, values]) => {
    const difference = values.income - values.expense;
    const message = difference > 0
      ? `You saved ${difference} ${currency} this ${period}.`
      : difference < 0
        ? `You spent ${-difference} ${currency} more than your income for this period.`
        : `Your income and expenses are equal for this period (${currency}).`;
    return { currency, difference, message };
  });
}

function addAmount(values: Map<string, number>, key: string, amount: number) {
  values.set(key, (values.get(key) ?? 0) + amount);
}

function extremes(values: Map<string, number>, highest: boolean) {
  const entries = [...values];
  if (entries.length === 0) return null;
  const amount = entries.slice(1).reduce(
    (result, [, value]) => highest ? Math.max(result, value) : Math.min(result, value),
    entries[0][1]
  );
  return {
    amount,
    labels: entries.filter(([, value]) => value === amount).map(([label]) => label).sort()
  };
}

export function getFinanceDetails(items: FinanceTransaction[], period: "month" | "year") {
  return (["income", "expense"] as const).map(type => {
    const frequencies = new Map<string, number>();
    const currencies = new Map<string, { periods: Map<string, number>; names: Map<string, number> }>();

    items.filter(item => item.type === type).forEach(item => {
      addAmount(frequencies, item.name, 1);
      if (item.amountMinor === null) return;
      let currency = currencies.get(item.currency);
      if (!currency) {
        currency = { periods: new Map(), names: new Map() };
        currencies.set(item.currency, currency);
      }
      addAmount(currency.periods, item.transactionDate.slice(0, period === "month" ? 10 : 7), item.amountMinor);
      addAmount(currency.names, item.name, item.amountMinor);
    });

    return {
      type,
      frequencies: [...frequencies]
        .map(([name, count]) => ({ name, count }))
        .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name)),
      currencies: [...currencies]
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([currency, values]) => ({
          currency,
          highestPeriod: extremes(values.periods, true),
          highestNames: extremes(values.names, true),
          lowestNames: extremes(values.names, false)
        }))
    };
  });
}

export function shiftFinanceDate(currentDate: string, period: "day" | "month" | "year", direction: -1 | 1) {
  const date = new Date(`${currentDate}T00:00:00`);
  if (period === "day") {
    date.setDate(date.getDate() + direction);
  } else {
    const day = date.getDate();
    date.setDate(1);
    if (period === "month") {
      date.setMonth(date.getMonth() + direction);
    } else {
      date.setFullYear(date.getFullYear() + direction);
    }
    const lastDay = new Date(date.getFullYear(), date.getMonth() + 1, 0).getDate();
    date.setDate(Math.min(day, lastDay));
  }
  return date.toLocaleDateString("sv-SE");
}

export function groupTransactions<T extends FinanceTransaction>(
  items: T[],
  currentDate: string,
  period: "month" | "year",
  search: string
) {
  const year = currentDate.slice(0, 4);
  const month = currentDate.slice(0, 7);
  const count = period === "month"
    ? new Date(Date.UTC(Number(year), Number(currentDate.slice(5, 7)), 0)).getUTCDate()
    : 12;

  return Array.from({ length: count }, (_, index) => {
    const part = String(index + 1).padStart(2, "0");
    const date = period === "month" ? `${month}-${part}` : `${year}-${part}`;
    const transactions = items
      .filter(item => item.transactionDate.startsWith(date))
      .sort((a, b) => a.transactionDate.localeCompare(b.transactionDate));
    return {
      date,
      totals: getTransactionTotals(transactions),
      transactionCount: transactions.length,
      missingAmount: transactions.some(item => item.amountMinor === null),
      visibleItems: transactions.filter(item => item.name.includes(search))
    };
  });
}
