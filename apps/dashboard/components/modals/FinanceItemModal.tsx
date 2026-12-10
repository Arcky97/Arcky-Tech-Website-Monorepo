
import { createEmptyItem, EditableField, ItemInput } from "@/app/finance/[glid]/home/page";
import { useEffect, useState } from "react";
import { ColorButton } from "ui";
import InputText from "ui/src/components/InputText";

type FinanceItemModalProps = {
  isVisible: boolean;
  item: ItemInput | null;
  onSave: (item: ItemInput) => void;
  onClose: () => void;
}

export default function FinanceItemModal ({ isVisible, item, onSave, onClose }: FinanceItemModalProps) {
  const [form, setForm] = useState<ItemInput>(item ?? createEmptyItem(new Date().toLocaleDateString("sv-SE")));

  useEffect(() => {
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
          <InputText
            value={form.name}
            placeholder="Item Name"
            handleChange={(value) => 
              handleItemChange("name", value)
            }
            width={99}
          />
        </div>
      </div>
    </div>
  )
}