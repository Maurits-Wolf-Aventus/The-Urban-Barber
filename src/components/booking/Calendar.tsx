"use client";

import { useEffect, useRef, useState, type KeyboardEvent } from "react";

import { ChevronIcon } from "@/components/icons";
import { addDays, formatLongDate, formatMonthTitle, weekdayOf, type ISODate } from "@/lib/schedule";

import styles from "./Booking.module.css";

const WEEKDAYS = [
  { short: "ma", long: "maandag" },
  { short: "di", long: "dinsdag" },
  { short: "wo", long: "woensdag" },
  { short: "do", long: "donderdag" },
  { short: "vr", long: "vrijdag" },
  { short: "za", long: "zaterdag" },
  { short: "zo", long: "zondag" },
];

type Props = {
  value: ISODate;
  onChange: (date: ISODate) => void;
  today: ISODate;
  maxDate: ISODate;
  isDisabled: (date: ISODate) => boolean;
  labelledBy: string;
  describedBy?: string;
};

const monthOf = (iso: ISODate) => `${iso.slice(0, 7)}-01`;

function addMonths(monthStart: ISODate, months: number): ISODate {
  const [y, m] = monthStart.split("-").map(Number);
  const total = y * 12 + (m - 1) + months;
  return `${Math.floor(total / 12)}-${String((total % 12) + 1).padStart(2, "0")}-01`;
}

function daysInMonth(monthStart: ISODate): number {
  return Number(addDays(addMonths(monthStart, 1), -1).slice(8, 10));
}

export function Calendar({ value, onChange, today, maxDate, isDisabled, labelledBy, describedBy }: Props) {
  const firstEnabled = () => {
    for (let d = today; d <= maxDate; d = addDays(d, 1)) if (!isDisabled(d)) return d;
    return today;
  };
  const [focusDate, setFocusDate] = useState<ISODate>(() => value || firstEnabled());
  const [viewMonth, setViewMonth] = useState<ISODate>(() => monthOf(value || firstEnabled()));
  const moveFocus = useRef(false);
  const gridRef = useRef<HTMLTableElement>(null);

  useEffect(() => {
    if (!moveFocus.current) return;
    moveFocus.current = false;
    gridRef.current?.querySelector<HTMLButtonElement>(`[data-date="${focusDate}"]`)?.focus();
  }, [focusDate, viewMonth]);

  const minMonth = monthOf(today);
  const maxMonth = monthOf(maxDate);

  const showMonth = (month: ISODate) => {
    setViewMonth(month);
    let candidate = month < minMonth ? today : month;
    if (candidate < today) candidate = today;
    for (let d = candidate; d <= maxDate && monthOf(d) === month; d = addDays(d, 1)) {
      if (!isDisabled(d)) {
        candidate = d;
        break;
      }
    }
    setFocusDate(candidate);
  };

  const focusOn = (date: ISODate) => {
    const clamped = date < today ? today : date > maxDate ? maxDate : date;
    moveFocus.current = true;
    setFocusDate(clamped);
    if (monthOf(clamped) !== viewMonth) setViewMonth(monthOf(clamped));
  };

  const onKeyDown = (event: KeyboardEvent<HTMLTableElement>) => {
    const offset = (weekdayOf(focusDate) + 6) % 7;
    const moves: Record<string, () => ISODate> = {
      ArrowLeft: () => addDays(focusDate, -1),
      ArrowRight: () => addDays(focusDate, 1),
      ArrowUp: () => addDays(focusDate, -7),
      ArrowDown: () => addDays(focusDate, 7),
      Home: () => addDays(focusDate, -offset),
      End: () => addDays(focusDate, 6 - offset),
      PageUp: () => {
        const target = addMonths(monthOf(focusDate), -1);
        return addDays(target, Math.min(Number(focusDate.slice(8, 10)), daysInMonth(target)) - 1);
      },
      PageDown: () => {
        const target = addMonths(monthOf(focusDate), 1);
        return addDays(target, Math.min(Number(focusDate.slice(8, 10)), daysInMonth(target)) - 1);
      },
    };
    const move = moves[event.key];
    if (!move) return;
    event.preventDefault();
    focusOn(move());
  };

  const lead = (weekdayOf(viewMonth) + 6) % 7;
  const count = daysInMonth(viewMonth);
  const weeks: (ISODate | null)[][] = [];
  for (let i = 0; i < Math.ceil((lead + count) / 7) * 7; i++) {
    const day = i - lead;
    if (i % 7 === 0) weeks.push([]);
    weeks.at(-1)!.push(day >= 0 && day < count ? addDays(viewMonth, day) : null);
  }
  const focusInView = monthOf(focusDate) === viewMonth ? focusDate : null;
  const titleId = `${labelledBy}-maand`;

  return (
    <div className={styles.calendar}>
      <div className={styles.calendarHead}>
        <button
          type="button"
          className={styles.monthButton}
          onClick={() => showMonth(addMonths(viewMonth, -1))}
          disabled={viewMonth <= minMonth}
          aria-label="Vorige maand"
        >
          <ChevronIcon direction="left" className={styles.chevron} />
        </button>
        <p id={titleId} className={styles.monthTitle} aria-live="polite">
          {formatMonthTitle(viewMonth)}
        </p>
        <button
          type="button"
          className={styles.monthButton}
          onClick={() => showMonth(addMonths(viewMonth, 1))}
          disabled={viewMonth >= maxMonth}
          aria-label="Volgende maand"
        >
          <ChevronIcon className={styles.chevron} />
        </button>
      </div>

      <table
        ref={gridRef}
        role="grid"
        className={styles.grid}
        aria-labelledby={`${labelledBy} ${titleId}`}
        aria-describedby={describedBy}
        onKeyDown={onKeyDown}
      >
        <thead>
          <tr>
            {WEEKDAYS.map((day) => (
              <th key={day.short} scope="col" abbr={day.long}>
                {day.short}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {weeks.map((week, w) => (
            <tr key={w}>
              {week.map((date, d) => {
                if (!date) return <td key={d} />;
                const disabled = isDisabled(date);
                const selected = date === value;
                const tabbable = focusInView ? date === focusInView : d === lead % 7 && w === 0;
                return (
                  <td key={date}>
                    <button
                      type="button"
                      data-date={date}
                      className={styles.day}
                      data-selected={selected || undefined}
                      data-today={date === today || undefined}
                      aria-disabled={disabled || undefined}
                      aria-label={`${formatLongDate(date)}${disabled ? ", kan niet" : ""}`}
                      aria-pressed={selected}
                      tabIndex={tabbable ? 0 : -1}
                      onFocus={() => setFocusDate(date)}
                      onClick={() => {
                        if (!disabled) onChange(date);
                      }}
                    >
                      {Number(date.slice(8, 10))}
                    </button>
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
