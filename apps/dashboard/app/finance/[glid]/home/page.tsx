"use client";
import { apiFetch } from "@/lib/apiFetch";
import { financeKeys } from "@/queries/finance";
import { useParams } from "next/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";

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

const MIN_SAVE_DISPLAY_MS = 2000;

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
  const { glid } = useParams<{ glid: string }>();

  const [items, setItems] = useState<ItemInput[]>([]);

  const originalItemsRef = useRef<Record<string, ItemFields>>({});

  const lastSavedItemsRef = useRef<Record<string, ItemFields>>({}) ;

  const itemsRef = useRef<ItemInput[]>([]);
  const initializedRef = useRef(false);

  const [isSaving, setIsSaving] = useState(false);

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

  }

  const handleAddItem = () => {

  }

  const handleDeleteItem = (item: ItemInput) => {

  }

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

  }

  return (
    <section className="p-6 text-white">
      <h1 className="text-3xl font-semibold">Finance Home</h1>
      <p className="text-white">Welcome User {glid}</p>
    </section>
  )
}