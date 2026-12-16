
import { createEmptyItem, EditableField, ItemInput } from "@/app/finance/[glid]/home/page";
import { useEffect, useState } from "react";
import { ColorButton } from "ui";
import InputNumber from "ui/src/components/InputNumber";
import InputText from "ui/src/components/InputText";

type FinanceItemModalProps = {
  isVisible: boolean;
  item: ItemInput | null;
  onSave: (item: ItemInput) => void;
  onClose: () => void;
}

export default function FinanceItemModal ({ isVisible, item, onSave }: FinanceItemModalProps) {
  const [form, setForm] = useState<ItemInput>(item ?? createEmptyItem(new Date().toLocaleDateString("sv-SE")));

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (item) setForm(item);
  }, [item]);

  const handleItemChange = (
    field: EditableField,
    value: string | number | Date
  ) => {
    const parsedValue = field === "amountMinor" ? Number(value) : value;

    setForm(prev => ({
      ...prev,
      [field]: parsedValue
    }));
  };

  const saveOrCancel = () => {
    
  }

  return (
    <div
      className={`modal-overlay ${
        isVisible ? "show" : "hide"
      }`}
      onClick={saveOrCancel}
    >
      <div
        className={`modal-content ${
          isVisible ? "show" : "hide"
        } max-w-[95%]`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal-header">
          <div>
            <h1 className="modal-title">
              {item ? `Edit Item: ${item.name}` : "Create New Item"}
            </h1>
          </div>
          <ColorButton
            color="green-700"
            text="Save"
            action={() => onSave(form)}
          />
        </div>
        <div className="modal-body px-2 pb-12">
          <label className="label-box">Name:</label>
          <InputText
            value={form.name}
            placeholder="Item Name"
            handleChange={(value) => 
              handleItemChange("name", value)
            }
            width={99}
          />
          <label className="label-box">Type:</label>
          <div className="flex space-x-6 pb-3">
            {["Income", "Expense"].map((option) => (
              <label key={option} className="flex items-center space-x-2 cursor-pointer select-none">
                <input
                  type="radio"
                  name="category"
                  value={option}
                  checked={form.type === option.toLowerCase()}
                  onChange={(e) => handleItemChange("type", e.target.value.toLowerCase())}
                  className="accent-blue-500 cursor-pointer"
                />
                <span className="font-semibold text-lg">{option}</span>
              </label>
            ))}
          </div>
          <label className="label-box">Amount:</label>
          <InputNumber
            extra="€"
            value={form.amountMinor || null}
            range={{ min: 0, max: 99999, clear: true }}
            handleChange={(value) => handleItemChange("amountMinor", value)}
            placeholder="cost"
            width={15}
          />
          <label className="label-box">Method:</label>
          <InputText
            value={form.method}
            placeholder="Payment Method"
            handleChange={(value) => 
              handleItemChange("method", value)
            }
            width={99}
          />
          <label className="label-box">Tranaction Date:</label>
          <input
            type="date"
            value={form.transactionDate}
            onChange={event => handleItemChange("transactionDate", event.target.value)}
            className="h-10 w-full rounded-lg border border-gray-700 bg-gray-900 px-3 text-sm text-gray-100 outline-none transition-colors hover:border-[#64748b] focus:border-[#3b82f6] focus:shadow-[#3b82f6] sm:w-auto"
          />
        </div>
      </div>
    </div>
  )
}