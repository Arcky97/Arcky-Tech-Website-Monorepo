import validateNumber from "../utils/validateNumber";

type InputNumberProps = {
  value: number | null,
  range: { min: number, max: number, step?: number, clear?: boolean },
  placeholder: string,
  handleChange: (e: string) => void;
  handleFocus?: () => void;
  handleBlur?: () => void;
  width: number,
  extra?: string,
  noValidation?: boolean,
  table?: boolean,
  disabled?: boolean,
  addKey?: string,
  readOnly?: boolean
}

export default function InputNumber({ value, range, placeholder, handleChange, handleFocus, handleBlur, width, extra, noValidation = false, table = false, disabled = false, addKey = undefined, readOnly = false }: InputNumberProps) {
  return (
    <div className={`flex ${table ? "items-center justify-center" : ""}`}>
      <div className={`${table ? "" : "relative"}`}>
        <input
          readOnly={readOnly}
          type="number"
          key={addKey || "no key"}
          min={range?.min ?? 1}
          max={range?.max ?? 99}
          step={range?.step ?? 1}
          value={value || ""}
          placeholder={placeholder}
          onChange={(e) => handleChange(!noValidation 
            ? validateNumber(Number(e.target.value), Number(range?.min ?? 1), Number(range?.max ?? 99), range?.clear) 
            : e.target.value)}
          onFocus={handleFocus}
          onBlur={handleBlur}
          disabled={disabled}
          className={`content-box-w${width} ${!table && "mb-4"}`}
        />
        {extra && (
          <span className={`${table ? "relative right-10": "absolute top-2 right-7"} text-gray-400 pointer-events-none`}>
            {extra}
          </span>
        )}
      </div>
    </div>
  )
}