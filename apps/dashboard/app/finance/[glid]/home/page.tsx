"use client";
import { apiFetch } from "@/lib/apiFetch";
import { financeKeys } from "@/queries/finance";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";
import { ColorButton, LoadingOverlay } from "ui";
import InputText from "ui/src/components/InputText";
import InputSingleSelect from "ui/src/components/InputSingleSelect";
import InputNumber from "ui/src/components/InputNumber";
import { formatTransactionDate } from "@/lib/formatDate";
import { CalendarDays, ChevronLeft, ChevronRight, Plus, Save, Trash2 } from "lucide-react";

type FinanceItem = {
  itemId: string;
  userId: string;
  name: string;
  type: "income" | "expense"
  amountMinor: number;
  currency: string;
  method: string;
  transactionDate: string;
}

const EDITABLE_FIELDS = ["name", "type", "amountMinor", "currency", "method", "transactionDate"] as const;
type EditableField = typeof EDITABLE_FIELDS[number];

type ItemFields = Pick<ItemInput, EditableField>

type ItemInput = {
  uid: string;
  itemId?: string;
  name: string;
  type: "income" | "expense"
  amountMinor: number;
  currency: string;
  method: string;
  transactionDate: string;
}

type FinancePeriod = "day" | "month" | "year";

const createEmptyItem = (): ItemInput => ({
  uid: crypto.randomUUID(),
  name: "",
  type: "income",
  amountMinor: 0,
  currency: "EUR",
  method: "",
  transactionDate: new Date().toISOString().slice(0, 10)
});

const extractFields = (goal: ItemFields): ItemFields => ({
  name: goal.name,
  type: goal.type,
  amountMinor: goal.amountMinor,
  currency: goal.currency,
  method: goal.method,
  transactionDate: goal.transactionDate
});

const fieldsAreEqual = (a: ItemFields, b: ItemFields) =>
  EDITABLE_FIELDS.every(field => a[field] === b[field]);

export default function FinanceHome() {
  const queryClient = useQueryClient();

  const [items, setItems] = useState<ItemInput[]>([]);

  const originalItemsRef = useRef<Record<string, ItemFields>>({});

  const lastSavedItemsRef = useRef<Record<string, ItemFields>>({}) ;

  const itemsRef = useRef<ItemInput[]>([]);
  const initializedRef = useRef(false);

  const [isSaving] = useState(false);

  const [currentDate] = useState<string>(new Date().toLocaleDateString("sv-SE").slice(0, 10));

  useEffect(() => {
    itemsRef.current = items;
  }, [items]);

  const itemQuery = useQuery({
    queryKey: financeKeys.financeItems(),
    queryFn: () => apiFetch<FinanceItem[]>("/api/finance")
  });

  useEffect(() => {
    if (!itemQuery.data || initializedRef.current) return;

    const loadedItems: ItemInput[] = itemQuery.data.map(item => ({
      uid: crypto.randomUUID(),
      itemId: item.itemId,
      name: item.name,
      type: item.type,
      amountMinor: item.amountMinor,
      currency: item.currency,
      method: item.method,
      transactionDate: item.transactionDate.slice(0, 10)
    }));

    originalItemsRef.current = {};
    lastSavedItemsRef.current = {};
    loadedItems.forEach(item => {
      const fields = extractFields(item);
      originalItemsRef.current[item.uid] = fields;
      lastSavedItemsRef.current[item.uid] = fields;
    });

    setItems(loadedItems);
    initializedRef.current = true;
  }, [itemQuery.data]);

  const createItemMutation = useMutation({
    mutationFn: (vars: { uid: string; item: ItemFields }) => 
      apiFetch<FinanceItem>("/api/finance",
        "POST", {
          name: vars.item.name,
          type: vars.item.type,
          amountMinor: vars.item.amountMinor,
          currency: vars.item.currency,
          method: vars.item.method,
          transactionDate: vars.item.transactionDate
        }
      ),

    onSuccess: (created, vars) => {
      lastSavedItemsRef.current[vars.uid] = vars.item;
      setItems(prev => 
        prev.map(item => 
          item.uid === vars.uid ? { ...item, itemId: created.itemId } : item
        )
      );
      queryClient.invalidateQueries({
        queryKey: financeKeys.financeItems()
      });
    }
  });

  const updateItemMutation = useMutation({
    mutationFn: (vars: { uid: string; itemId: string, item: ItemFields}) =>
      apiFetch(`/api/finance/${vars.itemId}`, "PATCH", {
        name: vars.item.name,
        type: vars.item.type,
        amountMinor: vars.item.amountMinor,
        currency: vars.item.currency,
        method: vars.item.method,
        transactionDate: vars.item.transactionDate
      }),

    onSuccess: (_data, vars) => {
      lastSavedItemsRef.current[vars.uid] = vars.item;
      queryClient.invalidateQueries({
        queryKey: financeKeys.financeItems()
      });
    }
  });

  const deleteItemMutation = useMutation({
    mutationFn: (vars: { uid: string; itemId: string }) => 
      apiFetch(`/api/finance/${vars.itemId}`, "DELETE"),

    onSuccess: (_data, vars) => {
      delete originalItemsRef.current[vars.uid];
      delete lastSavedItemsRef.current[vars.uid];
      setItems(prev => prev.filter(item => item.uid !== vars.uid));
      queryClient.invalidateQueries({
        queryKey: financeKeys.financeItems()
      });
    }
  });

  const handleItemChange = (
    uid: string,
    field: EditableField,
    value: string | number | Date
  ) => {
    const parsedValue = field === "amountMinor" ? Number(value) : value;

    setItems(prev =>
      prev.map(item =>
        item.uid === uid 
          ? {
            ...item,
            [field]: parsedValue
          }
        : item
      )
    );
  };

  const handleAddItem = () => {
    const item = createEmptyItem();
    originalItemsRef.current[item.uid] = extractFields(item);

    setItems(prev => [...prev, item]);
  }

  const handleDeleteItem = (item: ItemInput) => {
    if (item.itemId === undefined) {
      delete originalItemsRef.current[item.uid];
      delete lastSavedItemsRef.current[item.uid];

      setItems(prev => prev.filter(i => i.uid !== item.uid));

      return;
    }

    deleteItemMutation.mutate({ uid: item.uid, itemId: item.itemId });
  };

  const getPendingSave = (item: ItemInput): ItemFields | null => {
    const baseline =
      lastSavedItemsRef.current[item.uid] ??
      originalItemsRef.current[item.uid] ??
      extractFields(createEmptyItem());

    const current = extractFields(item);

    if (!current.name.trim() || fieldsAreEqual(current, baseline)) return null;

    return current;
  }

  const saveAllItems = async () => {
    await Promise.all(
      itemsRef.current.map(async item => {
        const pending = getPendingSave(item);
        if (!pending) return;

        if (item.itemId !== undefined) {
          await updateItemMutation.mutateAsync({ uid: item.uid, itemId: item.itemId, item: pending });
        } else {
          await createItemMutation.mutateAsync({ uid: item.uid, item: pending });
        }
      })
    );
  };

  const handlePreviousPeriod = () => {
    // Move currentDate backwards by one unit of the currently selected period:
    // one day for day view, one month for month view, or one year for year view.
  }

  const handleNextPeriod = () => {
    // Move currentDate forwards by one unit of the currently selected period:
    // one day for day view, one month for month view, or one year for year view.
  }

  const handlePeriodChange: (period: FinancePeriod) => void = () => {
    // Store the selected period in state, then use it to decide whether the
    // page should show individual days, a month grouped by day, or a year
    // grouped by month. The date heading and active button should update too.
  }

  const handleDateChange: (date: string) => void = () => {
    // Store the selected date in state, then load or filter the transactions
    // that belong to the active day, month, or year.
  }

  const handleToday = () => {
    // Reset currentDate to today's date while preserving the selected period.
    // The displayed transactions should then refresh for that new date.
  }

  const lastItem = items[items.length - 1];
  const isAddDisabled = !!lastItem && !lastItem.name.trim();

  return (
    <section className="h-full overflow-y-auto p-4 text-white sm:p-6 lg:p-8">
      <LoadingOverlay
        text={itemQuery.isLoading ? "Loading items" : "Saving Changes"}
        disabled={itemQuery.isLoading || isSaving}
      />

      <div className="mx-auto flex w-full max-w-375 flex-col gap-6">
        <header className="overflow-hidden rounded-2xl border border-slate-700/70 bg-slate-900/80 shadow-2xl shadow-black/20">
          <div className="flex flex-col gap-6 p-5 sm:p-6 lg:flex-row lg:items-end lg:justify-between lg:p-8">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.24em] text-sky-300">
                Finance overview
              </p>
              <div className="mt-3 flex items-center gap-3 text-slate-400">
                <CalendarDays className="h-5 w-5 text-sky-400" aria-hidden="true" />
                <span className="text-sm font-medium">Transactions for</span>
              </div>
              <h1 className="mt-2 text-3xl font-semibold tracking-tight text-white sm:text-4xl">
                {formatTransactionDate(currentDate)}
              </h1>
              <p className="mt-2 text-sm text-slate-400">
                Review and update the items in this period.
              </p>
            </div>

            <div
              className="grid w-full grid-cols-3 rounded-xl border border-slate-700 bg-slate-950/70 p-1 sm:w-auto"
              aria-label="Finance period"
            >
              {(["day", "month", "year"] as FinancePeriod[]).map((period) => (
                <button
                  key={period}
                  type="button"
                  onClick={() => handlePeriodChange(period)}
                  aria-pressed={period === "day"}
                  className={`rounded-lg px-5 py-2.5 text-sm font-semibold capitalize transition-colors ${
                    period === "day"
                      ? "bg-sky-500 text-white shadow-lg shadow-sky-950/30"
                      : "text-slate-400 hover:bg-slate-800 hover:text-white"
                  }`}
                >
                  {period}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-col gap-4 border-t border-slate-700/70 bg-slate-950/40 px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handlePreviousPeriod}
                className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-slate-700 bg-slate-900 text-slate-300 transition-colors hover:border-slate-500 hover:bg-slate-800 hover:text-white"
                aria-label="Previous period"
              >
                <ChevronLeft className="h-5 w-5" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={handleToday}
                className="h-10 rounded-lg border border-slate-700 bg-slate-900 px-4 text-sm font-semibold text-slate-200 transition-colors hover:border-sky-500/70 hover:bg-slate-800"
              >
                Today
              </button>
              <button
                type="button"
                onClick={handleNextPeriod}
                className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-slate-700 bg-slate-900 text-slate-300 transition-colors hover:border-slate-500 hover:bg-slate-800 hover:text-white"
                aria-label="Next period"
              >
                <ChevronRight className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            <label className="flex items-center gap-3 text-sm font-medium text-slate-400">
              <span className="hidden sm:inline">Jump to</span>
              <input
                type="date"
                value={currentDate}
                onChange={(event) => handleDateChange(event.target.value)}
                className="h-10 w-full rounded-lg border border-slate-700 bg-slate-900 px-3 text-sm text-slate-100 outline-none transition-colors hover:border-slate-500 focus:border-sky-500 sm:w-auto"
                aria-label="Select transaction date"
              />
            </label>
          </div>
        </header>

        <div className="flex flex-col gap-4 rounded-2xl border border-slate-700/70 bg-slate-900/70 shadow-xl shadow-black/10 sm:flex-row sm:items-center sm:justify-between">
          <div className="px-5 py-4 sm:px-6">
            <h2 className="font-semibold text-white">Transactions</h2>
            <p className="mt-1 text-sm text-slate-400">
              Day view shows individual entries. Month and year views are ready to be grouped later.
            </p>
          </div>
          <div className="flex border-t border-slate-700/70 p-3 sm:border-l sm:border-t-0">
            <button
              type="button"
              onClick={handleAddItem}
              disabled={isAddDisabled}
              className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-sky-600 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-sky-500 disabled:cursor-not-allowed disabled:bg-slate-700 disabled:text-slate-400 sm:w-auto"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              Add item
            </button>
          </div>
        </div>

        <div className="overflow-hidden rounded-2xl border border-slate-700/70 bg-slate-900/70 shadow-xl shadow-black/10">
          <div className="overflow-x-auto">
            <table className="w-full min-w-275 table-auto text-center text-white">
              <thead className="bg-slate-950/80 text-xs uppercase tracking-wider text-slate-400">
                <tr>
                  <th className="px-5 py-4 font-semibold">Name</th>
                  <th className="px-5 py-4 font-semibold">Type</th>
                  <th className="px-5 py-4 font-semibold">Amount</th>
                  <th className="px-5 py-4 font-semibold">Currency</th>
                  <th className="px-5 py-4 font-semibold">Method</th>
                  <th className="px-5 py-4 font-semibold">Date</th>
                  <th className="px-5 py-4 text-right font-semibold">Action</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-800">
                {items.length > 0 ? (
                  items.map(item => (
                    <tr key={item.uid} className="transition-colors hover:bg-slate-800/35">
                      <td className="px-5 py-4">
                        <InputText
                          value={item.name}
                          placeholder="Item Name"
                          handleChange={(value) =>
                            handleItemChange(item.uid, "name", value)
                          }
                          width={17}
                          table
                        />
                      </td>
                      <td className="px-5 py-4">
                        <InputSingleSelect
                          width="w-33"
                          initValue={item.type || "income"}
                          initLabel={item.type}
                          handleChange={(value) =>
                            handleItemChange(item.uid, "type", value?.value || "income")
                          }
                          options={["income", "expense"].map(option => ({ value: option, label: option}))}
                          table
                          noMargin
                        />
                      </td>
                      <td className="px-5 py-4">
                        <InputNumber
                          value={item.amountMinor || 0}
                          range={{ min: 1, max: 999999, clear: true }}
                          handleChange={(value) =>
                            handleItemChange(item.uid, "amountMinor", value)
                          }
                          width={15}
                          placeholder="Amount"
                          table
                          extra="€"
                        />
                      </td>
                      <td className="px-5 py-4">
                        <InputText
                          value={item.currency}
                          placeholder="Item Currency"
                          handleChange={(value) =>
                            handleItemChange(item.uid, "currency", value)
                          }
                          width={7}
                          table
                        />
                      </td>
                      <td className="px-5 py-4">
                        <InputText
                          value={item.method}
                          placeholder="Item Method"
                          handleChange={(value) =>
                            handleItemChange(item.uid, "method", value)
                          }
                          width={17}
                          table
                        />
                      </td>
                      <td className="px-5 py-4 text-center">
                        <input
                          type="date"
                          value={item.transactionDate}
                          onChange={(event) =>
                            handleItemChange(item.uid, "transactionDate", event.target.value)
                          }
                          className="rounded-lg border border-slate-600 bg-slate-900 px-3 py-2 text-white outline-none transition-colors hover:border-slate-500 focus:border-sky-500"
                        />
                      </td>
                      <td className="px-5 py-4 text-right">
                        <button
                          type="button"
                          onClick={() => handleDeleteItem(item)}
                          className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-red-900/80 bg-red-950/40 text-red-300 transition-colors hover:border-red-500/70 hover:bg-red-950/80 hover:text-red-200"
                          aria-label={`Remove ${item.name || "transaction"}`}
                        >
                          <Trash2 className="h-4 w-4" aria-hidden="true" />
                        </button>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={7} className="px-6 py-16 text-center">
                      <div className="mx-auto flex max-w-sm flex-col items-center">
                        <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-slate-700 bg-slate-800/80 text-sky-300">
                          <CalendarDays className="h-5 w-5" aria-hidden="true" />
                        </div>
                        <p className="mt-4 font-semibold text-slate-200">No transactions for this period</p>
                        <p className="mt-2 text-sm leading-6 text-slate-400">
                          Add your first income or expense to start building this day&apos;s overview.
                        </p>
                      </div>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          <div className="flex flex-col gap-3 border-t border-slate-700/70 bg-slate-950/35 p-4 sm:flex-row sm:items-center sm:justify-end">
            <span className="mr-auto text-sm text-slate-500">
              {items.length} {items.length === 1 ? "transaction" : "transactions"}
            </span>
            <ColorButton
              color="green-700"
              text={
                <span className="inline-flex items-center gap-2">
                  <Save className="h-4 w-4" aria-hidden="true" />
                  Save changes
                </span>
              }
              action={saveAllItems}
              padding="px-5 py-2.5"
            />
          </div>
        </div>
      </div>
    </section>
  )
}