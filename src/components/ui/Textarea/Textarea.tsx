import { forwardRef, ReactNode, TextareaHTMLAttributes, useId } from "react";
import { twMerge } from "tailwind-merge";
import { useCharacterCounter } from "../hooks/useCharacterCounter";

interface Props extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string;
  error?: string;
  labelRight?: ReactNode;
  showCounter?: boolean;
}

export const Textarea = forwardRef<HTMLTextAreaElement, Props>(
  (
    {
      id,
      required,
      label,
      error,
      labelRight,
      className = "",
      maxLength,
      showCounter,
      value,
      defaultValue,
      onChange,
      rows = 4,
      "aria-invalid": ariaInvalid,
      "aria-describedby": ariaDescribedBy,
      "aria-required": ariaRequired,
      ...props
    },
    ref,
  ) => {
    const generatedId = useId();
    const fieldId = id ?? generatedId;
    const errorId = `${fieldId}-error`;
    const isRequired = required || label?.trim().endsWith("*");

    const { currentLength, handleChange, setRef } = useCharacterCounter<HTMLTextAreaElement>({
      value,
      defaultValue,
      maxLength,
      onChange,
      forwardedRef: ref,
    });

    const shouldShowCounter = (showCounter ?? true) && maxLength !== undefined;
    const isOverLimit = maxLength !== undefined && currentLength > maxLength;

    return (
      <div className="flex flex-col gap-1.5">
        {(label || labelRight) && (
          <div className="flex items-center justify-between">
            {label && (
              <label htmlFor={fieldId} className="text-xs font-medium text-slate-600">
                {label}{required && !label.trim().endsWith("*") ? " *" : ""}
              </label>
            )}
            {labelRight}
          </div>
        )}

        <textarea
          {...props}
          id={fieldId}
          ref={setRef}
          rows={rows}
          required={required}
          aria-required={isRequired || ariaRequired || undefined}
          aria-invalid={error ? true : ariaInvalid}
          aria-describedby={[ariaDescribedBy, error ? errorId : undefined].filter(Boolean).join(" ") || undefined}
          maxLength={maxLength}
          value={value}
          defaultValue={defaultValue}
          onChange={handleChange}
          className={twMerge(
            "w-full rounded-lg border bg-white px-3 py-2 font-sans text-sm text-slate-900 outline-none transition-all placeholder:text-slate-400 focus:border-pink focus:shadow-focus-pink disabled:cursor-not-allowed disabled:bg-slate-50 disabled:text-slate-500 resize-none",
            error ? "border-red-400" : "border-slate-300",
            className,
          )}
        />

        {(error || shouldShowCounter) && (
          <div className="flex items-start justify-between gap-2">
            {error ? <p id={errorId} className="text-xs text-red-500">{error}</p> : <span />}
            {shouldShowCounter && (
              <span
                className={twMerge(
                  "shrink-0 text-xs tabular-nums",
                  isOverLimit ? "text-red-500" : "text-slate-400",
                )}
              >
                {currentLength}/{maxLength}
              </span>
            )}
          </div>
        )}
      </div>
    );
  },
);
Textarea.displayName = "Textarea";
