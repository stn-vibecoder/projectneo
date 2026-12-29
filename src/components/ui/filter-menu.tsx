"use client";

import { useEffect, useId, useRef, useState } from "react";
import { Check, ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";

export type FilterOption = { value: string; label: string; icon?: React.ReactNode };

/** Åpen/lukket-tilstand som lukkes ved klikk utenfor eller Esc. */
export function usePopover() {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);
  return { open, setOpen, ref };
}

/** Knappen som åpner menyen. Gulltonet når filteret er aktivt, som byknappene i Stillinger. */
function Trigger({
  icon,
  text,
  active,
  open,
  variant,
  menuId,
  onClick,
}: {
  icon?: React.ReactNode;
  text: React.ReactNode;
  active: boolean;
  open: boolean;
  variant: "pill" | "ghost";
  menuId: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      aria-haspopup="listbox"
      aria-expanded={open}
      aria-controls={menuId}
      onClick={onClick}
      className={cn(
        "inline-flex h-8 items-center gap-1.5 whitespace-nowrap rounded-full text-[13px] font-medium transition-colors [&_svg]:size-3.5 [&_svg]:shrink-0",
        variant === "pill" && "border px-3",
        variant === "pill" &&
          (active
            ? "border-gold/50 bg-gold-soft text-foreground [&>svg:first-child]:text-gold"
            : "border-border text-muted hover:border-gold/40 hover:text-foreground"),
        variant === "pill" && open && !active && "border-gold/40 text-foreground",
        variant === "ghost" && "px-2 text-muted hover:text-foreground",
        variant === "ghost" && open && "text-foreground",
      )}
    >
      {icon}
      <span>{text}</span>
      <ChevronDown className={cn("opacity-60 transition-transform", open && "rotate-180")} />
    </button>
  );
}

function Menu({
  id,
  align,
  multiple,
  children,
}: {
  id: string;
  align: "left" | "right";
  multiple?: boolean;
  children: React.ReactNode;
}) {
  return (
    <ul
      id={id}
      role="listbox"
      aria-multiselectable={multiple || undefined}
      className={cn(
        "absolute top-full z-40 mt-2 max-h-80 min-w-56 overflow-y-auto rounded-xl border border-border bg-surface p-1 shadow-lg shadow-black/5 dark:shadow-black/40",
        align === "right" ? "right-0" : "left-0",
      )}
    >
      {children}
    </ul>
  );
}

function Item({
  selected,
  checkbox,
  icon,
  onClick,
  children,
}: {
  selected: boolean;
  checkbox?: boolean;
  icon?: React.ReactNode;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <li role="option" aria-selected={selected}>
      <button
        type="button"
        onClick={onClick}
        className={cn(
          "flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-sm hover:bg-surface-muted [&_svg]:size-4 [&_svg]:shrink-0",
          selected && "font-medium",
        )}
      >
        {checkbox && (
          <span
            aria-hidden="true"
            className={cn(
              "flex size-4 items-center justify-center rounded border transition-colors [&_svg]:size-3",
              selected ? "border-gold bg-gold text-surface" : "border-border",
            )}
          >
            {selected && <Check strokeWidth={3} />}
          </span>
        )}
        {icon && <span className={cn("text-muted", selected && "text-gold")}>{icon}</span>}
        <span className="flex-1">{children}</span>
        {!checkbox && selected && <Check className="text-gold" />}
      </button>
    </li>
  );
}

/**
 * Kompakt filterknapp («pill») som åpner en liten meny med ett valg.
 * Lyser opp når et annet valg enn standard er aktivt.
 */
export function FilterMenu({
  icon,
  label,
  value,
  options,
  onChange,
  active,
  align = "left",
  variant = "pill",
}: {
  icon?: React.ReactNode;
  /** Vises når standardvalget er aktivt, f.eks. «By». */
  label: string;
  value: string;
  options: FilterOption[];
  onChange: (value: string) => void;
  /** Om filteret skal vises som aktivt (fremhevet). */
  active: boolean;
  align?: "left" | "right";
  variant?: "pill" | "ghost";
}) {
  const { open, setOpen, ref } = usePopover();
  const menuId = useId();
  const current = options.find((o) => o.value === value);

  return (
    <div ref={ref} className="relative">
      <Trigger
        icon={icon}
        text={active && current ? current.label : label}
        active={active}
        open={open}
        variant={variant}
        menuId={menuId}
        onClick={() => setOpen((o) => !o)}
      />
      {open && (
        <Menu id={menuId} align={align}>
          {options.map((o) => (
            <Item
              key={o.value}
              selected={o.value === value}
              icon={o.icon}
              onClick={() => {
                onChange(o.value);
                setOpen(false);
              }}
            >
              {o.label}
            </Item>
          ))}
        </Menu>
      )}
    </div>
  );
}

/**
 * Som FilterMenu, men med avkrysning for flere valg. Menyen holdes åpen
 * mens man krysser av. Øverst ligger «Alle», som velger alt.
 */
export function MultiFilterMenu({
  icon,
  label,
  allLabel,
  values,
  options,
  allSelected,
  onToggle,
  onAll,
  active,
  align = "left",
}: {
  icon?: React.ReactNode;
  /** Navnet på filteret, f.eks. «Bransje». */
  label: string;
  allLabel: string;
  values: string[];
  options: FilterOption[];
  /** Om «Alle» er valgt (da vises ingen enkeltvalg som avkrysset). */
  allSelected: boolean;
  onToggle: (value: string) => void;
  onAll: () => void;
  active: boolean;
  align?: "left" | "right";
}) {
  const { open, setOpen, ref } = usePopover();
  const menuId = useId();
  const chosen = options.filter((o) => values.includes(o.value));

  // «Bransje», «Revisjon» eller «Bransje · 3».
  const text = allSelected
    ? label
    : chosen.length === 1
      ? chosen[0].label
      : (
          <>
            {label}
            <span className="num ml-1.5 rounded-full bg-gold/20 px-1.5 text-[11px] text-gold">{chosen.length}</span>
          </>
        );

  return (
    <div ref={ref} className="relative">
      <Trigger
        icon={icon}
        text={text}
        active={active}
        open={open}
        variant="pill"
        menuId={menuId}
        onClick={() => setOpen((o) => !o)}
      />
      {open && (
        <Menu id={menuId} align={align} multiple>
          <Item selected={allSelected} checkbox onClick={onAll}>
            {allLabel}
          </Item>
          <li role="separator" aria-hidden="true" className="mx-2 my-1 border-t border-border" />
          {options.map((o) => (
            <Item
              key={o.value}
              selected={!allSelected && values.includes(o.value)}
              checkbox
              icon={o.icon}
              onClick={() => onToggle(o.value)}
            >
              {o.label}
            </Item>
          ))}
        </Menu>
      )}
    </div>
  );
}
