import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react";
import { createPortal } from "react-dom";
import { Check, ChevronDown, LoaderCircle } from "lucide-react";
import type { PaymentStatus } from "../graphql";

const paymentStatusOptions: {
  value: PaymentStatus;
  label: string;
  badgeClass: string;
  dotClass: string;
}[] = [
  {
    value: "PAID",
    label: "Төлсөн",
    badgeClass: "bg-emerald-50 text-emerald-700",
    dotClass: "bg-emerald-500",
  },
  {
    value: "PENDING",
    label: "Хүлээгдэж буй",
    badgeClass: "bg-amber-50 text-amber-700",
    dotClass: "bg-amber-500",
  },
  {
    value: "UNPAID",
    label: "Төлөөгүй",
    badgeClass: "bg-rose-50 text-rose-700",
    dotClass: "bg-rose-500",
  },
];

const getStatusOption = (status: PaymentStatus | null | undefined) =>
  paymentStatusOptions.find((option) => option.value === status);

const getMenuPosition = (rect: DOMRect) => {
  const width = Math.min(Math.max(rect.width, 176), window.innerWidth - 16);
  const height = Math.min(144, window.innerHeight - 16);
  const opensAbove =
    window.innerHeight - rect.bottom < height + 8 && rect.top > height + 8;

  return {
    left: Math.max(8, Math.min(rect.left, window.innerWidth - width - 8)),
    top: Math.max(
      8,
      opensAbove ? rect.top - height - 6 : rect.bottom + 6,
    ),
    width,
  };
};

interface PaymentStatusDropdownProps {
  id?: string;
  ariaLabel?: string;
  paymentStatus: PaymentStatus | null | undefined;
  placeholder?: string;
  required?: boolean;
  variant?: "pill" | "input";
  disabled: boolean;
  saving: boolean;
  onChange: (paymentStatus: PaymentStatus) => void;
}

export const PaymentStatusDropdown = ({
  id,
  ariaLabel,
  paymentStatus,
  placeholder = "Тодорхойгүй",
  required = false,
  variant = "pill",
  disabled,
  saving,
  onChange,
}: PaymentStatusDropdownProps) => {
  const [isOpen, setIsOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const [position, setPosition] = useState<{
    left: number;
    top: number;
    width: number;
  } | null>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const optionRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const menuId = useId();
  const currentOption = getStatusOption(paymentStatus);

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
      if (trigger) setPosition(getMenuPosition(trigger.getBoundingClientRect()));
    };

    document.addEventListener("pointerdown", handleOutsidePointerDown);
    window.addEventListener("resize", updatePosition);
    window.addEventListener("scroll", updatePosition, true);
    return () => {
      document.removeEventListener("pointerdown", handleOutsidePointerDown);
      window.removeEventListener("resize", updatePosition);
      window.removeEventListener("scroll", updatePosition, true);
    };
  }, [isOpen]);

  useEffect(() => {
    if (isOpen) optionRefs.current[activeIndex]?.focus();
  }, [activeIndex, isOpen]);

  const openMenu = () => {
    const trigger = triggerRef.current;
    if (!trigger || disabled) return;

    const selectedIndex = paymentStatusOptions.findIndex(
      (option) => option.value === paymentStatus,
    );
    setActiveIndex(selectedIndex >= 0 ? selectedIndex : 0);
    setPosition(getMenuPosition(trigger.getBoundingClientRect()));
    setIsOpen(true);
  };

  const closeMenu = (restoreFocus = false) => {
    setIsOpen(false);
    if (restoreFocus) triggerRef.current?.focus();
  };

  const handleMenuKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === "Escape") {
      event.preventDefault();
      closeMenu(true);
      return;
    }

    if (event.key === "Tab") {
      closeMenu();
      return;
    }

    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      const direction = event.key === "ArrowDown" ? 1 : -1;
      setActiveIndex(
        (current) =>
          (current + direction + paymentStatusOptions.length) %
          paymentStatusOptions.length,
      );
      return;
    }

    if (event.key === "Home" || event.key === "End") {
      event.preventDefault();
      setActiveIndex(
        event.key === "Home" ? 0 : paymentStatusOptions.length - 1,
      );
    }
  };

  const handleOptionChange = (status: PaymentStatus) => {
    closeMenu(true);
    if (status !== paymentStatus) onChange(status);
  };

  const handleTriggerKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      openMenu();
    }
  };

  return (
    <>
      <button
        ref={triggerRef}
        id={id}
        type="button"
        aria-label={ariaLabel}
        aria-required={required}
        aria-invalid={required && !paymentStatus}
        aria-haspopup="menu"
        aria-expanded={isOpen}
        aria-controls={menuId}
        aria-busy={saving}
        disabled={disabled}
        onClick={() => (isOpen ? closeMenu() : openMenu())}
        onKeyDown={handleTriggerKeyDown}
        className={
          variant === "input"
            ? "flex h-11 w-full items-center justify-between gap-3 rounded-xl border border-stone-200 bg-[#FAF8F5] px-4 text-left text-sm text-stone-700 outline-none transition hover:border-stone-300 focus-visible:border-[#a48663] focus-visible:ring-2 focus-visible:ring-[#a48663]/25 disabled:cursor-wait disabled:opacity-70"
            : `inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-stone-400 focus-visible:ring-offset-1 disabled:cursor-wait disabled:opacity-70 ${
                currentOption?.badgeClass ?? "bg-stone-100 text-stone-600"
              }`
        }
      >
        {variant === "input" ? (
          currentOption ? (
            <span
              className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${currentOption.badgeClass}`}
            >
              {currentOption.label}
            </span>
          ) : (
            <span className="text-stone-400">{placeholder}</span>
          )
        ) : (
          <span>{currentOption?.label ?? placeholder}</span>
        )}
        <span className="flex shrink-0 items-center text-stone-500">
          {saving ? (
            <LoaderCircle aria-hidden="true" className="size-4 animate-spin" />
          ) : (
            <ChevronDown
              aria-hidden="true"
              className={`size-4 transition-transform ${isOpen ? "rotate-180" : ""}`}
            />
          )}
        </span>
      </button>

      {isOpen &&
        position &&
        createPortal(
          <div
            ref={menuRef}
            id={menuId}
            role="menu"
            aria-label={`${ariaLabel ?? placeholder} сонгох`}
            onKeyDown={handleMenuKeyDown}
            className="fixed z-[100] max-h-60 overflow-y-auto rounded-xl border border-stone-200 bg-white p-1.5 shadow-lg shadow-stone-900/10"
            style={position}
          >
            {paymentStatusOptions.map((option, index) => (
              <button
                key={option.value}
                ref={(element) => {
                  optionRefs.current[index] = element;
                }}
                type="button"
                role="menuitemradio"
                aria-checked={paymentStatus === option.value}
                tabIndex={activeIndex === index ? 0 : -1}
                onFocus={() => setActiveIndex(index)}
                onClick={() => handleOptionChange(option.value)}
                className={`flex w-full items-center gap-2.5 rounded-lg px-3 py-2.5 text-left text-sm font-medium text-stone-700 transition hover:bg-stone-50 focus:bg-stone-50 focus:outline-none ${
                  paymentStatus === option.value ? "bg-stone-50" : ""
                }`}
              >
                <span
                  aria-hidden="true"
                  className={`size-2 shrink-0 rounded-full ${option.dotClass}`}
                />
                <span
                  className={`inline-flex rounded-full px-2 py-0.5 text-xs ${option.badgeClass}`}
                >
                  {option.label}
                </span>
                {paymentStatus === option.value && (
                  <Check
                    aria-hidden="true"
                    className="ml-auto size-4 text-stone-500"
                  />
                )}
              </button>
            ))}
          </div>,
          document.body,
        )}
    </>
  );
};
