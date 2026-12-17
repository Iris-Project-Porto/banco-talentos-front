import { SelectHTMLAttributes, forwardRef, useId } from "react";
import { twMerge } from "tailwind-merge";

interface Option { value: string; label: string; disabled?: boolean }

interface Props extends SelectHTMLAttributes<HTMLSelectElement> {
  label?: string;
  options: Option[];
  error?: string;
}

export const Select = forwardRef<HTMLSelectElement, Props>(
  ({ label, options, error, className = "", id, required, ...props }, ref) => {
    const generatedId = useId();
    const fieldId = id ?? generatedId;
    const errorId = `${fieldId}-error`;
    const isRequired = required || label?.trim().endsWith("*");
    return (
      <div className="flex flex-col gap-1.5">
        {label && (
          <label htmlFor={fieldId} className="text-xs font-medium text-slate-600">
            {label}{required && !label.trim().endsWith("*") ? " *" : ""}
          </label>
        )}
        <select
          {...props}
          id={fieldId}
          required={required}
          aria-required={isRequired || props["aria-required"] || undefined}
          aria-invalid={error ? true : props["aria-invalid"]}
          aria-describedby={[props["aria-describedby"], error ? errorId : undefined].filter(Boolean).join(" ") || undefined}
          ref={ref}
          className={twMerge(
            "h-10 w-full rounded-lg border bg-white px-3 text-sm text-slate-900 outline-none transition-all focus:border-pink focus:shadow-focus-pink",
            error ? "border-red-400" : "border-slate-300",
            className,
          )}
        >
          {options.map((o) => (
            <option key={o.value} value={o.value} disabled={o.disabled}>{o.label}</option>
          ))}
        </select>
        {error && <p id={errorId} className="text-xs text-red-500">{error}</p>}
      </div>
    );
  }
);
Select.displayName = "Select";
