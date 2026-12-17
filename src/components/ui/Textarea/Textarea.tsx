import { ChangeEvent, TextareaHTMLAttributes, forwardRef, ReactNode, useCallback, useId, useState } from "react";
import { twMerge } from "tailwind-merge";

interface Props extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string;
  error?: string;
  labelRight?: ReactNode;
  showCounter?: boolean;
}

export const Textarea = forwardRef<HTMLTextAreaElement, Props>(
  ({ label, error, labelRight, showCounter, className = "", maxLength, id, required, value, onChange, ...props }, ref) => {
    const [charCount, setCharCount] = useState(0);
    const generatedId = useId();
    const fieldId = id ?? generatedId;
    const errorId = `${fieldId}-error`;
    const isRequired = required || label?.trim().endsWith("*");
    const hasCharacterLimit = typeof maxLength === "number" && maxLength >= 0;
    const counterVisible = showCounter ?? hasCharacterLimit;
    const hasCounter = counterVisible && hasCharacterLimit;
    const visibleValue = typeof value === "string" && hasCharacterLimit
      ? value.slice(0, maxLength)
      : value;
    const displayedCount = typeof visibleValue === "string" ? visibleValue.length : charCount;
    const setTextareaRef = useCallback((node: HTMLTextAreaElement | null) => {
      if (typeof ref === "function") ref(node);
      else if (ref) ref.current = node;
      if (node) setCharCount(node.value.length);
    }, [ref]);

    const handleChange = (event: ChangeEvent<HTMLTextAreaElement>) => {
      if (hasCharacterLimit && event.target.value.length > maxLength) {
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

        <textarea
          {...props}
          value={visibleValue}
          maxLength={maxLength}
          onChange={handleChange}
          id={fieldId}
          required={required}
          aria-required={isRequired || props["aria-required"] || undefined}
          aria-invalid={error ? true : props["aria-invalid"]}
          aria-describedby={[props["aria-describedby"], error ? errorId : undefined].filter(Boolean).join(" ") || undefined}
          ref={setTextareaRef}
          className={twMerge(
            "w-full rounded-lg border bg-white px-3 py-2 font-sans text-sm text-slate-900 outline-none transition-all placeholder:text-slate-400 focus:border-pink focus:shadow-focus-pink disabled:opacity-50",
            className,
            error ? "border-red-400" : "border-slate-300",
          )}
        />

        {error && <p id={errorId} className="text-xs text-red-500">{error}</p>}
      </div>
    );
  }
);
Textarea.displayName = "Textarea";
