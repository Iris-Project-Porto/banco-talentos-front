import { ChangeEvent, InputHTMLAttributes, forwardRef, ReactNode, useCallback, useId, useState } from "react";
import { Eye, EyeOff } from "lucide-react";
import { twMerge } from "tailwind-merge";

interface Props extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  labelRight?: ReactNode;
  showCounter?: boolean;
}

export const Input = forwardRef<HTMLInputElement, Props>(
  ({ label, error, labelRight, showCounter, className = "", type, max, maxLength, id, required, value, onChange, ...props }, ref) => {
    const [showPassword, setShowPassword] = useState(false);
    const [charCount, setCharCount] = useState(0);
    const generatedId = useId();
    const fieldId = id ?? generatedId;
    const errorId = `${fieldId}-error`;
    const isRequired = required || label?.trim().endsWith("*");

    const isPasswordType = type === "password";
    const isDateType = type === "date";
    const inputType = isPasswordType && showPassword ? "text" : type;
    const resolvedMax = max ?? (isDateType ? "9999-12-31" : undefined);
    const hasCharacterLimit = typeof maxLength === "number" && maxLength >= 0;
    const counterVisible = showCounter ?? (
      hasCharacterLimit && !["password", "date", "number"].includes(type ?? "")
    );
    const hasCounter = counterVisible && hasCharacterLimit;
    const visibleValue = typeof value === "string" && hasCharacterLimit
      ? value.slice(0, maxLength)
      : value;
    const displayedCount = typeof visibleValue === "string" || typeof visibleValue === "number"
      ? String(visibleValue).length
      : charCount;
    const setInputRef = useCallback((node: HTMLInputElement | null) => {
      if (typeof ref === "function") ref(node);
      else if (ref) ref.current = node;
      if (node) setCharCount(node.value.length);
    }, [ref]);

    const handleChange = (event: ChangeEvent<HTMLInputElement>) => {
      if (hasCharacterLimit && type !== "date" && type !== "number" && event.target.value.length > maxLength) {
        event.target.value = event.target.value.slice(0, maxLength);
      }
      setCharCount(event.target.value.length);
      onChange?.(event);
    };

    return (
      <div className="flex flex-col gap-1.5">
        {(label || labelRight || hasCounter) && (
          <div className="flex items-center justify-between">
            {label && (
              <label htmlFor={fieldId} className="text-xs font-medium text-slate-600">
                {label}{required && !label.trim().endsWith("*") ? " *" : ""}
              </label>
            )}
            <div className="flex items-center gap-2">
              {labelRight}
              {hasCounter && <span className="text-xs text-slate-500">{displayedCount}/{maxLength}</span>}
            </div>
          </div>
        )}

        <div className="relative">
          <input
            {...props}
            value={visibleValue}
            maxLength={maxLength}
            onChange={handleChange}
            id={fieldId}
            required={required}
            aria-required={isRequired || props["aria-required"] || undefined}
            aria-invalid={error ? true : props["aria-invalid"]}
            aria-describedby={[props["aria-describedby"], error ? errorId : undefined].filter(Boolean).join(" ") || undefined}
            ref={setInputRef}
            type={inputType}
            max={resolvedMax}
            className={twMerge(
              "h-10 w-full rounded-lg border bg-white px-3 font-sans text-sm text-slate-900 outline-none transition-all placeholder:text-slate-400 focus:border-pink focus:shadow-focus-pink disabled:opacity-50",
              error ? "border-red-400" : "border-slate-300",
              isPasswordType ? "pr-11" : "",
              className,
            )}
          />

          {isPasswordType && (
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 hover:bg-slate-100 p-1.5 rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pink transition-all"
              title={showPassword ? "Ocultar senha" : "Mostrar senha"}
            >
              {showPassword ? (
                <EyeOff className="w-4 h-4" strokeWidth={2.5} />
              ) : (
                <Eye className="w-4 h-4" strokeWidth={2.5} />
              )}
            </button>
          )}
        </div>

        {error && <p id={errorId} className="text-xs text-red-500">{error}</p>}
      </div>
    );
  }
);
Input.displayName = "Input";
