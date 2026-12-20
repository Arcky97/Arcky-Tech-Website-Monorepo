"use client";

import { useEffect, useRef } from "react";
import { formatTransactionDate } from "@/lib/formatDate";
import { getFinanceDetails, getPeriodBalanceMessages, getTransactionTotals, type FinanceTransaction } from "@/lib/financeOverview";

type Props = {
  items: FinanceTransaction[];
  currentDate: string;
  period: "month" | "year";
  onClose: () => void;
};

export default function FinanceDetailsModal({ items, currentDate, period, onClose }: Props) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const details = getFinanceDetails(items, period);
  const balances = getPeriodBalanceMessages(getTransactionTotals(items), period);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (dialog && !dialog.open) dialog.showModal();
  }, []);

  return (
    <dialog
      ref={dialogRef}
      onClose={onClose}
      aria-labelledby="finance-details-title"
      className="m-auto max-h-[85dvh] w-[min(95%,48rem)] overflow-y-auto rounded-2xl border border-gray-700 bg-gray-800 p-5 text-white shadow-2xl backdrop:bg-black/70 sm:p-6"
    >
      <div className="flex items-start justify-between gap-4">
        <div>
          <h2 id="finance-details-title" className="text-xl font-semibold">Transaction details</h2>
          <p className="mt-1 text-sm text-gray-400">{formatTransactionDate(currentDate, period)}</p>
        </div>
        <button
          type="button"
          onClick={() => dialogRef.current?.close()}
          className="rounded-lg border border-gray-600 px-3 py-2 text-sm hover:bg-gray-700 focus-visible:outline-2 focus-visible:outline-sky-400"
        >
          Close
        </button>
      </div>
      <p className="mt-4 text-sm text-gray-400">
        Amounts are summed by exact name and currency. Frequencies include all currencies.
      </p>
      {items.some(item => item.amountMinor === null) && (
        <p className="mt-2 text-sm text-amber-300">Amount statistics exclude transactions without an amount.</p>
      )}
      <section className="mt-5 rounded-lg border border-gray-700 bg-gray-900 p-4">
        <h3 className="font-semibold text-gray-200">Period balance</h3>
        {balances.length > 0 ? (
          <ul className="mt-2 space-y-1 text-sm">
            {balances.map(({ currency, difference, message }) => (
              <li key={currency} className={difference > 0 ? "text-green-300" : difference < 0 ? "text-red-300" : "text-gray-300"}>
                {message}
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-2 text-sm text-gray-400">No amounts available for this period.</p>
        )}
      </section>
      <div className="mt-5 grid gap-4 sm:grid-cols-2">
        {details.map(detail => (
          <section key={detail.type} className="min-w-0 rounded-lg border border-gray-700 bg-gray-900 p-4">
            <h3 className={`text-lg font-semibold capitalize ${detail.type === "income" ? "text-green-300" : "text-red-300"}`}>
              {detail.type}
            </h3>
            {detail.currencies.length === 0 ? (
              <p className="mt-3 text-sm text-gray-400">No amounts available.</p>
            ) : detail.currencies.map(({ currency, highestPeriod, highestNames, lowestNames }) => (
              <div key={currency} className="mt-4 space-y-2 wrap-break-word text-sm">
                <h4 className="font-semibold text-gray-200">{currency}</h4>
                {highestPeriod && (
                  <p>
                    <span className="text-gray-400">Highest {period === "month" ? "day" : "month"}: </span>
                    {highestPeriod.labels.map(date => formatTransactionDate(period === "year" ? `${date}-01` : date, period === "year" ? "month" : "day")).join(", ")}
                    {" · "}{highestPeriod.amount} {currency}
                  </p>
                )}
                {highestNames && (
                  <p><span className="text-gray-400">Highest name total: </span>{highestNames.labels.join(", ")} · {highestNames.amount} {currency}</p>
                )}
                {lowestNames && (
                  <p><span className="text-gray-400">Lowest name total: </span>{lowestNames.labels.join(", ")} · {lowestNames.amount} {currency}</p>
                )}
              </div>
            ))}
            <h4 className="mt-5 text-sm font-semibold text-gray-200">Name frequency</h4>
            {detail.frequencies.length > 0 ? (
              <ul className="mt-2 space-y-1 text-sm">
                {detail.frequencies.map(({ name, count }) => (
                  <li key={name} className="flex justify-between gap-3">
                    <span className="min-w-0 wrap-break-word">{name}</span>
                    <span className="shrink-0 text-gray-400">{count} {count === 1 ? "transaction" : "transactions"}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-2 text-sm text-gray-400">No transactions.</p>
            )}
          </section>
        ))}
      </div>
    </dialog>
  );
}
