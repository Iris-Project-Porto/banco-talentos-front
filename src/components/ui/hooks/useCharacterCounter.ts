import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type ForwardedRef,
} from "react";

interface UseCharacterCounterOptions<T extends HTMLInputElement | HTMLTextAreaElement> {
  value?: string | number | readonly string[];
  defaultValue?: string | number | readonly string[];
  maxLength?: number;
  onChange?: (event: ChangeEvent<T>) => void;
  forwardedRef?: ForwardedRef<T>;
}

function getValueLength(value: unknown): number {
  if (value === undefined || value === null) return 0;
  return String(value).length;
}


export function useCharacterCounter<T extends HTMLInputElement | HTMLTextAreaElement>({
  value,
  defaultValue,
  maxLength,
  onChange,
  forwardedRef,
}: UseCharacterCounterOptions<T>) {
  const isControlled = value !== undefined;
  const innerRef = useRef<T | null>(null);
  const [uncontrolledLength, setUncontrolledLength] = useState<number>(() =>
    getValueLength(defaultValue),
  );

  const syncFromElement = useCallback(
    (element: T | null) => {
      if (!element || isControlled) return;
      const nextLength = element.value.length;
      setUncontrolledLength((prev) => (prev === nextLength ? prev : nextLength));
    },
    [isControlled],
  );

  const setRef = useCallback(
    (element: T | null) => {
      innerRef.current = element;

      if (typeof forwardedRef === "function") {
        forwardedRef(element);
      } else if (forwardedRef) {
        forwardedRef.current = element;
      }

      syncFromElement(element);
    },
    [forwardedRef, syncFromElement],
  );

  useEffect(() => {
    if (isControlled) return;
    syncFromElement(innerRef.current);
  });

  useEffect(() => {
    if (isControlled) return;
    const form = innerRef.current?.form;
    if (!form) return;

    const handleFormReset = () => {
      queueMicrotask(() => syncFromElement(innerRef.current));
    };

    form.addEventListener("reset", handleFormReset);
    return () => form.removeEventListener("reset", handleFormReset);
  }, [isControlled, syncFromElement]);

  const handleChange = useCallback(
    (event: ChangeEvent<T>) => {
      if (maxLength !== undefined && maxLength >= 0 && event.target.value.length > maxLength) {
        event.target.value = event.target.value.slice(0, maxLength);
      }

      if (!isControlled) {
        setUncontrolledLength(event.target.value.length);
      }

      onChange?.(event);
    },
    [isControlled, maxLength, onChange],
  );

  const currentLength = isControlled ? getValueLength(value) : uncontrolledLength;

  return {
    currentLength,
    handleChange,
    setRef,
  };
}
