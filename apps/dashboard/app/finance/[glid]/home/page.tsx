"use client";
import { apiFetch } from "@/lib/apiFetch";
import { financeKeys } from "@/queries/finance";
import { useParams } from "next/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";
import { ColorButton, LoadingOverlay } from "ui";
import InputText from "ui/src/components/InputText";
import InputSingleSelect from "ui/src/components/InputSingleSelect";
import InputNumber from "ui/src/components/InputNumber";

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

  const lastItem = items[items.length - 1];
  const isAddDisabled = !!lastItem && !lastItem.name.trim();

  return (
    <section className="p-6 text-white">
      <LoadingOverlay
        text={itemQuery.isLoading ? "Loading items" : "Saving Changes"}
        disabled={itemQuery.isLoading || isSaving}
      />
      <div>
        <table className="w-full table-auto bg-gray-800 text-white mb-4">
          <thead className="sticky top-0 bg-gray-700 z-16">
            <tr>
              <th className="px-4 py-2">
                Name
              </th>
              <th className="px-4 py-2">
                Type
              </th>
              <th className="px-4 py-2">
                Amount
              </th>
              <th className="px-4 py-2">
                Currency
              </th>
              <th className="px-4 py-2">
                Method
              </th>
              <th className="px-4 py-2">
                Date
              </th>
              <th className="px-4 py-2">
                Action
              </th>
            </tr>
          </thead>

          <tbody>
            {items.length > 0 ? (
              items.map(item => (
                <tr
                  key={item.uid}
                  className="border-t border-gray-700"
                >
                  <td className="px-4 py-2">
                    <InputText
                      value={item.name}
                      placeholder="Item Name"
                      handleChange={(value) => 
                        handleItemChange(
                          item.uid,
                          "name",
                          value
                        )
                      }
                      width={17}
                      table
                    />
                  </td>
                  <td className="px-4 py-2 flex">
                    <InputSingleSelect
                      width="w-33"
                      initValue={item.type || "income"}
                      initLabel={item.type}
                      handleChange={(value) => 
                        handleItemChange(
                          item.uid,
                          "type",
                          value?.value || "income"
                        )
                      }
                      options={["income", "expense"].map(option => ({ value: option, label: option}))}
                    />
                  </td>
                  <td className="px-4 py-2">
                    <InputNumber
                      value={item.amountMinor}
                      range={{ min: 1, max: 999999 }}
                      handleChange={(value) => 
                        handleItemChange(item.uid, "amountMinor", value)
                      }
                      width={15}
                      placeholder="Amount"
                    />
                  </td>
                  <td className="px-4 py-2">
                    <InputText
                      value={item.currency}
                      placeholder="Item Currency"
                      handleChange={(value) =>
                        handleItemChange(
                          item.uid,
                          "currency",
                          value
                        )
                      }
                      width={17}
                      table
                    />
                  </td>
                  <td className="px-4 py-2">
                    <InputText
                      value={item.method}
                      placeholder="Item Method"
                      handleChange={(value) => 
                        handleItemChange(
                          item.uid,
                          "method",
                          value
                        )
                      }
                      width={17}
                      table
                    />
                  </td>
                  <td className="px-4 py-2">
                    <InputText
                      value={item.transactionDate}
                      placeholder="Item Date"
                      handleChange={(value) =>
                        handleItemChange(
                          item.uid,
                          "transactionDate",
                          value
                        )
                      }
                      width={17}
                      table
                    />
                  </td>
                  <td className="px-4 py-2">
                    <ColorButton
                      color="red-800"
                      text="Remove"
                      action={() => handleDeleteItem(item)}
                    />
                  </td>
                </tr>
              ))
            ) : (
              <tr className="border-t border-gray-700 hover:bg-gray-800 transition-colors duration-300 ease-in-out">
                <td
                  colSpan={7}
                  className="px-4 py-3 text-center"
                >
                  No Items Added.
                </td>
              </tr>
            )}
          </tbody>
        </table>
        <div className="flex">
          <ColorButton
            color="blue-800"
            text="Add new Item"
            disabled={isAddDisabled}
            action={handleAddItem}
            extraClass="w-1/2 mx-auto mb-4"
          />
          <ColorButton
            color="green-800"
            text="Save All"
            action={saveAllItems}
            extraClass="w-1/2 mx-auto mb-4"
          />
        </div>
      </div>
    </section>
  )
}