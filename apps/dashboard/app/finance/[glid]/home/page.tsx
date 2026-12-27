"use client";
import { apiFetch } from "@/lib/apiFetch";
import { financeKeys } from "@/queries/finance";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";
import { ColorButton, LoadingOverlay } from "ui";
import { formatTransactionDate } from "@/lib/formatDate";
import { getPeriodTransactions, getTransactionTotals, groupTransactions, shiftFinanceDate, type FinanceTotals } from "@/lib/financeOverview";
import { CalendarDaysIcon, CalendarIcon, ChevronLeftIcon, ChevronRightIcon } from "@heroicons/react/24/outline";
import FinanceItemModal from "@/components/modals/FinanceItemModal";
import DeleteConfirm from "@/components/modals/DeleteConfirm";
import FinanceSettingsModal from "@/components/modals/FinanceSettingsModal";
import FinanceDetailsModal from "@/components/modals/FinanceDetailsModal";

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
export type EditableField = typeof EDITABLE_FIELDS[number];

type ItemFields = Pick<ItemInput, EditableField>

export type ItemInput = {
  uid: string;
  itemId?: string;
  name: string;
  type: "income" | "expense"
  amountMinor: number | null;
  currency: string;
  method: string;
  transactionDate: string;
}

type FinancePeriod = "day" | "month" | "year";

export const createEmptyItem = (transactionDate: string): ItemInput => ({
  uid: crypto.randomUUID(),
  name: "",
  type: "income",
  amountMinor: 0,
  currency: "EUR",
  method: "none",
  transactionDate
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

function TransactionTotals({ totals }: { totals: FinanceTotals }) {
  const currencies = Object.entries(totals);
  return (
    <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm">
      {currencies.length > 0 ? currencies.map(([currency, values]) => (
        <span key={currency} className="flex flex-wrap gap-x-4">
          <span className="text-green-300">Income: {values.income} {currency}</span>
          <span className="text-red-300">Expense: {values.expense} {currency}</span>
        </span>
      )) : (
        <>
          <span className="text-green-300">Income: 0</span>
          <span className="text-red-300">Expense: 0</span>
        </>
      )}
    </div>
  );
}

export default function FinanceHome() {
  const queryClient = useQueryClient();

  const [items, setItems] = useState<ItemInput[]>([]);

  const originalItemsRef = useRef<Record<string, ItemFields>>({});

  const lastSavedItemsRef = useRef<Record<string, ItemFields>>({}) ;

  const itemsRef = useRef<ItemInput[]>([]);

  const [currentDate, setCurrentDate] = useState<string>(new Date().toLocaleDateString("sv-SE").slice(0, 10));

  const [activeModal, setActiveModal] = useState<"item" | "delete" | "settings" | "details" | null>(null);
  const [isVisible, setIsVisible] = useState(false);

  const [editingItem, setEditingItem] = useState<ItemInput | null>(null);
  const [visibleItems, setVisibleItems] = useState<ItemInput[]>([]);

  const [period, setPeriod] = useState<FinancePeriod>("day");
  const fetchRange = currentDate.slice(0, period === "year" ? 4 : 7);

  const [search, setSearch] = useState("");

  const openModal = (modal: "item" | "delete" | "settings" | "details") => {
    setActiveModal(modal);

    requestAnimationFrame(() => {
      setIsVisible(true);
    });
  };

  const closeModal = () => {
    setIsVisible(false);

    setTimeout(() => {
      setActiveModal(null);
    }, 300);
  };

  useEffect(() => {
    const filteredItems = getPeriodTransactions(items, currentDate, period);
    const searchedItems = filteredItems.filter(
      item => item.name.includes(search)
    )
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setVisibleItems(searchedItems);
  }, [items, currentDate, period, search]);

  const itemQuery = useQuery({
    queryKey: financeKeys.financeItems(fetchRange),
    queryFn: () => apiFetch<FinanceItem[]>(`/api/finance?date=${fetchRange}`)
  });

  useEffect(() => {
    if (!itemQuery.data) return;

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
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setItems(loadedItems);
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

  const handleCreateItem = () => {
    const item = createEmptyItem(currentDate);

    originalItemsRef.current[item.uid] = extractFields(item);
    
    setEditingItem(item);
    openModal("item");
  };

  const handleEditItem = (item: ItemInput) => {
    setEditingItem(item);
    openModal("item");
  };

  const addOrUpdateItem = (editedItem: ItemInput) => {
    setItems(prev => {
      const existingIndex = prev.findIndex(
        item => item.uid === editedItem.uid
      );

      if (existingIndex >= 0) {
        return prev.map(item =>
          item.uid === editedItem.uid 
            ? editedItem 
            : item
        );
      }

      return [...prev, editedItem];
    });

    closeModal();
  };

  const handleDeleteItem = (item: ItemInput | null) => {
    if (!item) return;
    if (item.itemId === undefined) {
      delete originalItemsRef.current[item.uid];
      delete lastSavedItemsRef.current[item.uid];

      setItems(prev => prev.filter(i => i.uid !== item.uid));
      closeModal();
      return;
    }

    deleteItemMutation.mutate({ uid: item.uid, itemId: item.itemId });
    closeModal();
  };

  const getPendingSave = (item: ItemInput): ItemFields | null => {
    const baseline =
      lastSavedItemsRef.current[item.uid] ??
      originalItemsRef.current[item.uid] ??
      extractFields(createEmptyItem(currentDate));

    const current = extractFields(item);

    if (!current.name.trim() || fieldsAreEqual(current, baseline)) return null;

    return current;
  }

  useEffect(() => {
    itemsRef.current = items;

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
    
    saveAllItems();
  }, [items]);

  const convertDateToString = (date: Date):string => {
    return date.toLocaleDateString("sv-SE").slice(0, 10);
  }

  const handlePreviousPeriod = () => {
    setCurrentDate(shiftFinanceDate(currentDate, period, -1));
  }

  const handleNextPeriod = () => {
    setCurrentDate(shiftFinanceDate(currentDate, period, 1));
  }

  const handlePeriodChange = (value: FinancePeriod) => {
    setPeriod(value);
  }

  const handleDateChange = (date: string) => {
    if (date) setCurrentDate(date);
  }

  const handleToday = () => {
    const newDate = new Date();
    setCurrentDate(convertDateToString(newDate));
  }


  const lastItem = visibleItems[visibleItems.length - 1];
  const isAddDisabled = !!lastItem && !lastItem.name.trim();
  const periodItems = getPeriodTransactions(items, currentDate, period);
  const periodTotals = getTransactionTotals(periodItems);
  const groups = period === "day" ? [] : groupTransactions(periodItems, currentDate, period, search);

  const renderCards = (transactions: ItemInput[]) => (
    <ul className="grid grid-cols-1 gap-3 @[640px]:grid-cols-2 @[1000px]:grid-cols-3" aria-label="Transactions">
      {transactions.map(item => (
        <li key={item.uid} className="rounded-lg border border-gray-700 bg-gray-900 p-4">
          <div className="flex items-start justify-between gap-3">
            <h2 className="min-w-0 wrap-break-word font-semibold text-white">{item.name}</h2>
            <span className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-medium capitalize ${
              item.type === "income"
                ? "bg-green-500/15 text-green-300"
                : "bg-red-500/15 text-red-300"
            }`}>
              {item.type}
            </span>
          </div>
          <p className="mt-2 text-lg font-semibold">{item.amountMinor} {item.currency}</p>
          <p className="mt-1 wrap-break-word text-sm text-gray-400">
            {item.transactionDate} · {item.method}
          </p>
          <div className="mt-4 flex flex-wrap justify-end gap-2">
            <ColorButton
              text="Edit"
              action={() => handleEditItem(item)}
              color="blue-800"
              extraClass="min-w-22"
              padding="py-2 px-3"
            />
            <ColorButton
              text="Remove"
              action={() => {
                setEditingItem(item);
                openModal("delete");
              }}
              color="red-800"
              extraClass="min-w-22"
              padding="py-2 px-3"
            />
          </div>
        </li>
      ))}
    </ul>
  );

  return (
    <section className="p-2 text-white sm:p-3 lg:p-4">
      <LoadingOverlay
        text={itemQuery.isLoading ? "Loading items" : "Saving Changes"}
        disabled={itemQuery.isLoading}
      />
      <div className="h-full rounded-2xl border border-gray-700 bg-gray-800 shadow-2xl shadow-black/20">
        <header className="">
          <div className="flex flex-col gap-6 p-5 sm:p-6 lg:flex-row lg:items-end lg:justify-between lg:p-8">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.24em] text-sky-300">
                Finance Overview
              </p>
              <div className="mt-3 flex items-center gap-3 text-gray-300">
                <CalendarDaysIcon className="h-5 w-5 text-sky-400" aria-hidden="true"/>
                <span className="text-sm font-medium">Transaction for</span>
              </div>
              <h1 className="mt-2 text-3xl font-semibold tracking-tight text-white sm:text-4xl">
                {formatTransactionDate(currentDate, period)}
              </h1>
            </div>
            <div
              className="grid w-full grid-cols-3 rounded-xl border border-gray-700 bg-gray-950/70 p-1 sm:w-auto" aria-label="Finance period"
            >
              {(["day", "month", "year"] as FinancePeriod[]).map(p => (
                <button
                  key={p}
                  type="button"
                  onClick={() => handlePeriodChange(p)}
                  aria-pressed={p === period}
                  className={`rounded-lg px-5 py-2.5 text-sm font-semibold capitalize transition-colors ${
                    p === period
                      ? "bg-sky-500 text-white shadow-lg shadow-sky-950/30"
                      : "text-gray-400 hover:bg-gray-800 hover:text-white"
                  }`}
                >
                  {p}
                </button>
              ))}
            </div>
          </div>
          <hr className="horRule mx-3"/>
          <div className="flex flex-col gap-4 px-5 py-4 sm:flex-row sm:items-cener sm:justify-between sm:px-6 lg:px-8">
            <div className="flex items-center gap-2 justify-center">
              <button
                type="button"
                onClick={handlePreviousPeriod}
                className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-gray-700 bg-gray-900 text-gray-300 transition-colors hover:border-[#64748b] hover:text-white focus:border-[#3b82f6]"
                aria-label="Previous period"  
              >
                <ChevronLeftIcon className="h-5 w-5"
                aria-hidden="true"/>
              </button>
              <button
                type="button"
                onClick={handleToday}
                className="h-10 rounded-lg border border-gray-700 bg-gray-900 px-4 text-sm text-gray-300 transition-colors hover:border-[#64748b] hover:text-white focus:border-[#3b82f6]"
              >
                Today
              </button>
              <button
                type="button"
                onClick={handleNextPeriod}
                className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-gray-700 bg-gray-900 text-gray-300 transition-colors hover:border-[#64748b] hover:text-white focus:border-[#3b82f6]"
              >
                <ChevronRightIcon className="h-5 w-5"
                aria-hidden="true"/>
              </button>
            </div>

            <label className="flex items-center gap-3 text-sm font-medium text-gray-400">
              <span className="hidden sm:inline">Jump to</span>
              <input
                type="date"
                value={currentDate}
                onChange={event => handleDateChange(event.target.value)}
                className="h-10 w-full rounded-lg border border-gray-700 bg-gray-900 px-3 text-sm text-gray-100 outline-none transition-colors hover:border-[#64748b] focus:border-[#3b82f6] focus:shadow-[#3b82f6] sm:w-auto"
              />
            </label>
          </div>
        </header>
        <hr className="horRule mx-3"/>
        <div className="@container">
          <div className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
            <span className="text-sm text-slate-500">
              {visibleItems.length} {visibleItems.length === 1 ? "transaction" : "transactions"}
            </span>
            <div className="flex min-w-0 gap-3">
              <input
                type="text"
                className="content-box-w32 min-w-0 flex-1"
                placeholder="Search Item by name"
                aria-label="Search items by name"
                value={search}
                onChange={event => setSearch(event.target.value)}
              />
              <ColorButton
                color="blue-700"
                text="Add Item"
                extraClass="shrink-0 whitespace-nowrap"
                action={handleCreateItem}
                disabled={isAddDisabled}
              />
            </div>
          </div>
          <div className="w-full p-4">
            {itemQuery.isError ? (
              <p role="alert" className="rounded-lg border border-red-800 p-4 text-red-300">
                Unable to load transactions. Please try again.
              </p>
            ) : (
              <>
                <section className="mb-5 rounded-lg border border-gray-700 bg-gray-900 p-4" aria-label="Period totals">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="space-y-2">
                      <h2 className="font-semibold text-gray-100">Period totals</h2>
                      <TransactionTotals totals={periodTotals} />
                    </div>
                    {period !== "day" && (
                      <ColorButton
                        color="blue-800"
                        text="View details"
                        action={() => openModal("details")}
                      />
                    )}
                  </div>
                  {search && <p className="mt-2 text-sm text-gray-400">Totals{period !== "day" && " and details"} include all transactions, not just search results.</p>}
                  {periodItems.some(item => item.amountMinor === null) && (
                    <p className="mt-2 text-sm text-amber-300">Totals exclude transactions without an amount.</p>
                  )}
                </section>
                {period !== "day" ? (
                  <div className="space-y-5">
                    {groups.map(group => (
                      <section key={group.date} className="space-y-3">
                        <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-2 border-b border-gray-700 pb-2">
                          <h2 className="font-semibold text-gray-100">
                            {formatTransactionDate(period === "year" ? `${group.date}-01` : group.date, period === "year" ? "month" : "day")}
                            {group.transactionCount === 0 && <span className="font-normal text-gray-400"> · No transactions</span>}
                          </h2>
                          <TransactionTotals totals={group.totals} />
                        </div>
                        {group.missingAmount && <p className="text-sm text-amber-300">Totals exclude transactions without an amount.</p>}
                        {group.visibleItems.length > 0
                          ? renderCards(group.visibleItems)
                          : group.transactionCount > 0 && <p className="text-sm text-gray-400">No matching transactions</p>}
                      </section>
                    ))}
                  </div>
                ) : visibleItems.length > 0 ? (
                  renderCards(visibleItems)
                ) : (
                  <div className="rounded-lg border border-gray-700 px-6 py-10.75 text-center">
                    <div className="mx-auto flex max-w-sm flex-col items-center">
                      <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-gray-700 bg-gray-800/8 text-gray-300">
                        <CalendarIcon className="h-5 w-5" aria-hidden="true"/>
                      </div>
                      <p className="mt-4 font-semibold text-gray-200">No transactions for this period</p>
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </div>
      {activeModal === "item" && (
        <FinanceItemModal
          isVisible={isVisible}
          item={editingItem || null}
          onSave={addOrUpdateItem}
          onClose={closeModal}
        />
      )}
      {activeModal === "delete" && (
        <DeleteConfirm
          isVisible={isVisible}
          onConfirm={() => handleDeleteItem(editingItem)}
          onCloseOrCancel={closeModal}
        />
      )}
      {activeModal === "settings" && (
        <FinanceSettingsModal
        />
      )}
      {activeModal === "details" && period !== "day" && (
        <FinanceDetailsModal
          isVisible={isVisible}
          items={periodItems}
          currentDate={currentDate}
          period={period}
          onClose={closeModal}
        />
      )}
    </section>
  )
}