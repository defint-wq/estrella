import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react";
import { createPortal } from "react-dom";
import { Check, ChevronDown } from "lucide-react";
import { cn } from "./utils";

export interface SelectOption {
  value: string;
  label: string;
  disabled?: boolean;
}

interface SelectProps {
  options: SelectOption[];
  value?: string;
  defaultValue?: string;
  onChange?: (value: string) => void;
  id?: string;
  name?: string;
  ariaLabel?: string;
  placeholder?: string;
  required?: boolean;
  disabled?: boolean;
  className?: string;
}

const getMenuPosition = (rect: DOMRect, optionCount: number) => {
  const width = Math.min(Math.max(rect.width, 160), window.innerWidth - 16);
  const estimatedHeight = Math.min(240, optionCount * 40 + 12);
  const spaceBelow = window.innerHeight - rect.bottom - 8;
  const spaceAbove = rect.top - 8;
  const opensAbove = spaceBelow < estimatedHeight && spaceAbove > spaceBelow;
  const maxHeight = Math.max(
    40,
    Math.min(240, opensAbove ? spaceAbove : spaceBelow),
  );
  const menuHeight = Math.min(estimatedHeight, maxHeight);

  return {
    left: Math.max(8, Math.min(rect.left, window.innerWidth - width - 8)),
    top: opensAbove ? rect.top - menuHeight - 6 : rect.bottom + 6,
    width,
    maxHeight,
  };
};

export const Select = ({
  options,
  value,
  defaultValue = "",
  onChange,
  id,
  name,
  ariaLabel,
  placeholder = "Сонгоно уу",
  required = false,
  disabled = false,
  className,
}: SelectProps) => {
  const [uncontrolledValue, setUncontrolledValue] = useState(defaultValue);
  const selectedValue = value ?? uncontrolledValue;
  const [isOpen, setIsOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const [position, setPosition] = useState<{
    left: number;
    top: number;
    width: number;
    maxHeight: number;
  } | null>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const optionRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const menuId = useId();
  const selectedOption = options.find(
    (option) => option.value === selectedValue,
  );

  useEffect(() => {
    if (!isOpen) return;

    const handleOutsidePointerDown = (event: PointerEvent) => {
      const target = event.target;
      if (
        target instanceof Node &&
        !triggerRef.current?.contains(target) &&
        !menuRef.current?.contains(target)
      ) {
        setIsOpen(false);
      }
    };
    const updatePosition = () => {
      const trigger = triggerRef.current;
      if (trigger) {
        setPosition(
          getMenuPosition(
            trigger.getBoundingClientRect(),
            options.filter((option) => !option.disabled).length,
          ),
        );
      }
    };

    document.addEventListener("pointerdown", handleOutsidePointerDown);
    window.addEventListener("resize", updatePosition);
    window.addEventListener("scroll", updatePosition, true);
    return () => {
      document.removeEventListener("pointerdown", handleOutsidePointerDown);
      window.removeEventListener("resize", updatePosition);
      window.removeEventListener("scroll", updatePosition, true);
    };
  }, [isOpen, options]);

  useEffect(() => {
    if (isOpen) optionRefs.current[activeIndex]?.focus();
  }, [activeIndex, isOpen]);

  const openMenu = () => {
    const trigger = triggerRef.current;
    if (!trigger || disabled) return;

    const selectedIndex = options.findIndex(
      (option) => option.value === selectedValue && !option.disabled,
    );
    const firstEnabledIndex = options.findIndex((option) => !option.disabled);
    const nextActiveIndex = selectedIndex >= 0 ? selectedIndex : firstEnabledIndex;
    setActiveIndex(Math.max(0, nextActiveIndex));
    setPosition(
      getMenuPosition(
        trigger.getBoundingClientRect(),
        options.filter((option) => !option.disabled).length,
      ),
    );
    setIsOpen(true);
  };

  const closeMenu = (restoreFocus = false) => {
    setIsOpen(false);
    if (restoreFocus) triggerRef.current?.focus();
  };

  const moveActiveIndex = (direction: 1 | -1) => {
    const enabledIndices = options.flatMap((option, index) =>
      option.disabled ? [] : [index],
    );
    if (enabledIndices.length === 0) return;

    const currentPosition = enabledIndices.indexOf(activeIndex);
    const nextPosition =
      (currentPosition + direction + enabledIndices.length) %
      enabledIndices.length;
    setActiveIndex(enabledIndices[nextPosition]);
  };

  const handleMenuKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === "Escape") {
      event.preventDefault();
      closeMenu(true);
    } else if (event.key === "Tab") {
      closeMenu();
    } else if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      moveActiveIndex(event.key === "ArrowDown" ? 1 : -1);
    } else if (event.key === "Home" || event.key === "End") {
      event.preventDefault();
      const enabledIndices = options.flatMap((option, index) =>
        option.disabled ? [] : [index],
      );
      const index =
        event.key === "Home"
          ? enabledIndices[0]
          : enabledIndices[enabledIndices.length - 1];
      if (index !== undefined) setActiveIndex(index);
    }
  };

  const selectOption = (nextValue: string) => {
    if (value === undefined) setUncontrolledValue(nextValue);
    onChange?.(nextValue);
    closeMenu(true);
  };

  return (
    <>
      {name && <input type="hidden" name={name} value={selectedValue} />}
      <button
        ref={triggerRef}
        id={id}
        type="button"
        role="combobox"
        aria-label={ariaLabel}
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        aria-controls={menuId}
        aria-required={required}
        aria-invalid={required && !selectedValue}
        disabled={disabled}
        onClick={() => (isOpen ? closeMenu() : openMenu())}
        onKeyDown={(event) => {
          if (event.key === "ArrowDown" || event.key === "ArrowUp") {
            event.preventDefault();
            openMenu();
          }
        }}
        className={cn(
          "flex h-11 w-full items-center justify-between gap-3 rounded-xl border border-stone-200 bg-[#FAF8F5] px-4 text-left text-sm text-stone-700 outline-none transition hover:border-stone-300 focus-visible:border-[#a48663] focus-visible:ring-2 focus-visible:ring-[#a48663]/25 disabled:cursor-not-allowed disabled:opacity-60",
          className,
        )}
      >
        <span
          className={cn(
            "min-w-0 truncate",
            !selectedOption && "text-stone-400",
          )}
        >
          {selectedOption?.label ?? placeholder}
        </span>
        <ChevronDown
          aria-hidden="true"
          className={`size-4 shrink-0 text-stone-500 transition-transform ${
            isOpen ? "rotate-180" : ""
          }`}
        />
      </button>
      {isOpen &&
        position &&
        createPortal(
          <div
            ref={menuRef}
            id={menuId}
            role="listbox"
            aria-label={ariaLabel ?? placeholder}
            onKeyDown={handleMenuKeyDown}
            className="fixed z-[100] overflow-y-auto rounded-xl border border-stone-200 bg-white p-1.5 shadow-lg shadow-stone-900/10"
            style={position}
          >
            {options.length === 0 ? (
              <p className="px-3 py-2.5 text-sm text-stone-500">
                Сонголт алга
              </p>
            ) : (
              options.map((option, index) => (
                <button
                  key={option.value}
                  ref={(element) => {
                    optionRefs.current[index] = element;
                  }}
                  type="button"
                  role="option"
                  aria-selected={selectedValue === option.value}
                  tabIndex={activeIndex === index ? 0 : -1}
                  disabled={option.disabled}
                  onFocus={() => setActiveIndex(index)}
                  onClick={() => selectOption(option.value)}
                  className={`flex w-full items-center gap-2 rounded-lg px-3 py-2.5 text-left text-sm text-stone-700 transition hover:bg-stone-50 focus:bg-stone-50 focus:outline-none disabled:cursor-not-allowed disabled:opacity-50 ${
                    selectedValue === option.value ? "bg-stone-50 font-medium" : ""
                  }`}
                >
                  <span className="min-w-0 flex-1 truncate">{option.label}</span>
                  {selectedValue === option.value && (
                    <Check
                      aria-hidden="true"
                      className="size-4 shrink-0 text-[#927f64]"
                    />
                  )}
                </button>
              ))
            )}
          </div>,
          document.body,
        )}
    </>
  );
};
