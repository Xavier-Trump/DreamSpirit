"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";

type TimelineFilterFormProps = {
  emotions: string[];
  initialValues: {
    q?: string;
    from?: string;
    to?: string;
    emotion?: string;
    clarity?: string;
  };
};

type DateFieldProps = {
  label: string;
  name: string;
  value: string;
  onChange: (value: string) => void;
};

type SelectFieldProps = {
  label: string;
  name: string;
  value: string;
  options: Array<{ label: string; value: string }>;
  onChange: (value: string) => void;
};

function formatDateValue(date: Date) {
  const year = date.getFullYear();
  const month = `${date.getMonth() + 1}`.padStart(2, "0");
  const day = `${date.getDate()}`.padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function parseDateValue(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return null;
  }

  const [year, month, day] = value.split("-").map(Number);
  const date = new Date(0);
  date.setHours(0, 0, 0, 0);
  date.setFullYear(year, month - 1, day);

  if (
    date.getFullYear() !== year ||
    date.getMonth() !== month - 1 ||
    date.getDate() !== day
  ) {
    return null;
  }

  return date;
}

function formatDateLabel(value: string) {
  const date = parseDateValue(value);
  if (!date) {
    return "选择日期";
  }

  return `${date.getFullYear()}/${`${date.getMonth() + 1}`.padStart(2, "0")}/${`${date.getDate()}`.padStart(2, "0")}`;
}

function getDateRangeNotice(from: string, to: string) {
  const fromDate = parseDateValue(from);
  const toDate = parseDateValue(to);

  if (from && !fromDate && to && !toDate) {
    return "开始和结束日期无效，请重新选择日期。";
  }
  if (from && !fromDate) {
    return "开始日期无效，请重新选择日期。";
  }
  if (to && !toDate) {
    return "结束日期无效，请重新选择日期。";
  }
  if (fromDate && toDate && fromDate > toDate) {
    return "开始日期晚于结束日期，请调整筛选范围。";
  }

  return "";
}

function useCloseOnOutside(open: boolean, onClose: () => void) {
  const ref = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open) {
      return;
    }

    function onPointerDown(event: PointerEvent) {
      if (!ref.current?.contains(event.target as Node)) {
        onClose();
      }
    }

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        onClose();
      }
    }

    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);

    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open, onClose]);

  return ref;
}

function DateField({ label, name, value, onChange }: DateFieldProps) {
  const [open, setOpen] = useState(false);
  const pickerId = useId();
  const selectedDate = parseDateValue(value);
  const [visibleMonth, setVisibleMonth] = useState(() => selectedDate || new Date());
  const containerRef = useCloseOnOutside(open, () => setOpen(false));
  const monthStart = useMemo(() => new Date(visibleMonth.getFullYear(), visibleMonth.getMonth(), 1), [visibleMonth]);
  const days = useMemo(() => {
    const start = new Date(monthStart);
    start.setDate(start.getDate() - ((start.getDay() + 6) % 7));

    return Array.from({ length: 42 }, (_, index) => {
      const date = new Date(start);
      date.setDate(start.getDate() + index);
      return date;
    });
  }, [monthStart]);

  function moveMonth(offset: number) {
    setVisibleMonth((current) => new Date(current.getFullYear(), current.getMonth() + offset, 1));
  }

  return (
    <div className="field-group timeline-filter-field">
      <span className="field-label">{label}</span>
      <input name={name} type="hidden" value={value} />
      <div className="timeline-picker" ref={containerRef}>
        <button
          aria-label={`${label}：${formatDateLabel(value)}`}
          aria-haspopup="dialog"
          aria-expanded={open}
          aria-controls={pickerId}
          className="field-input timeline-picker-trigger"
          type="button"
          onClick={() => setOpen((current) => !current)}
        >
          <span>{formatDateLabel(value)}</span>
          <span aria-hidden="true">▾</span>
        </button>
        {open ? (
          <div
            aria-label={`${label}选择器`}
            className="timeline-picker-popover timeline-calendar-popover"
            id={pickerId}
            role="dialog"
          >
            <div className="timeline-calendar-header">
              <button type="button" onClick={() => moveMonth(-1)} aria-label="上个月">
                ‹
              </button>
              <strong>
                {monthStart.getFullYear()}年{monthStart.getMonth() + 1}月
              </strong>
              <button type="button" onClick={() => moveMonth(1)} aria-label="下个月">
                ›
              </button>
            </div>
            <div className="timeline-calendar-week">
              {["一", "二", "三", "四", "五", "六", "日"].map((day) => (
                <span key={day}>{day}</span>
              ))}
            </div>
            <div className="timeline-calendar-grid">
              {days.map((date) => {
                const dateValue = formatDateValue(date);
                const outsideMonth = date.getMonth() !== monthStart.getMonth();
                return (
                  <button
                    aria-label={`${date.getFullYear()}年${date.getMonth() + 1}月${date.getDate()}日`}
                    aria-pressed={dateValue === value}
                    className={dateValue === value ? "selected" : outsideMonth ? "muted" : undefined}
                    key={dateValue}
                    type="button"
                    onClick={() => {
                      onChange(dateValue);
                      setOpen(false);
                    }}
                  >
                    {date.getDate()}
                  </button>
                );
              })}
            </div>
            <div className="timeline-calendar-actions">
              <button type="button" onClick={() => onChange("")}>
                清除
              </button>
              <button
                type="button"
                onClick={() => {
                  const today = new Date();
                  onChange(formatDateValue(today));
                  setVisibleMonth(today);
                  setOpen(false);
                }}
              >
                今天
              </button>
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}

function SelectField({ label, name, value, options, onChange }: SelectFieldProps) {
  const [open, setOpen] = useState(false);
  const pickerId = useId();
  const containerRef = useCloseOnOutside(open, () => setOpen(false));
  const selected = options.find((option) => option.value === value) ?? options[0];

  return (
    <div className="field-group timeline-filter-field">
      <span className="field-label">{label}</span>
      <input name={name} type="hidden" value={value} />
      <div className="timeline-picker" ref={containerRef}>
        <button
          aria-label={`${label}：${selected.label}`}
          aria-haspopup="dialog"
          aria-expanded={open}
          aria-controls={pickerId}
          className="field-input timeline-picker-trigger"
          type="button"
          onClick={() => setOpen((current) => !current)}
        >
          <span>{selected.label}</span>
          <span aria-hidden="true">▾</span>
        </button>
        {open ? (
          <div
            aria-label={`${label}选项`}
            className="timeline-picker-popover timeline-select-popover"
            id={pickerId}
            role="dialog"
          >
            {options.map((option) => (
              <button
                aria-pressed={option.value === value}
                className={option.value === value ? "selected" : undefined}
                key={`${name}-${option.value || "all"}`}
                type="button"
                onClick={() => {
                  onChange(option.value);
                  setOpen(false);
                }}
              >
                {option.label}
              </button>
            ))}
          </div>
        ) : null}
      </div>
    </div>
  );
}

export function TimelineFilterForm({ emotions, initialValues }: TimelineFilterFormProps) {
  const [query, setQuery] = useState(initialValues.q ?? "");
  const [from, setFrom] = useState(initialValues.from ?? "");
  const [to, setTo] = useState(initialValues.to ?? "");
  const [emotion, setEmotion] = useState(initialValues.emotion ?? "");
  const [clarity, setClarity] = useState(initialValues.clarity ?? "");
  const advancedFilterCount = [from, to, emotion, clarity].filter(Boolean).length;
  const [moreOpen, setMoreOpen] = useState(advancedFilterCount > 0);
  const dateNotice = getDateRangeNotice(from, to);

  return (
    <form className="timeline-filter stack-md" action="/timeline">
      <div className="timeline-query">
        <input
          aria-label="搜索梦境"
          className="field-input timeline-search"
          name="q"
          placeholder="搜索标题、正文或现实关联"
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />
        <button className="button button-primary" type="submit">
          搜索
        </button>
        <a className="button button-secondary" href="/timeline">
          清空
        </a>
      </div>
      {dateNotice ? (
        <p className="timeline-filter-notice" role="status">
          {dateNotice}
        </p>
      ) : null}
      <details
        className="timeline-more"
        open={moreOpen}
        onToggle={(event) => setMoreOpen(event.currentTarget.open)}
      >
        <summary className="timeline-more-summary">
          <span>更多筛选</span>
          {advancedFilterCount > 0 ? (
            <span className="timeline-more-count">{advancedFilterCount}</span>
          ) : null}
        </summary>
        <div className="filter-grid timeline-more-grid">
          <DateField label="开始日期" name="from" value={from} onChange={setFrom} />
          <DateField label="结束日期" name="to" value={to} onChange={setTo} />
          <SelectField
            label="情绪"
            name="emotion"
            value={emotion}
            onChange={setEmotion}
            options={[{ label: "全部情绪", value: "" }, ...emotions.map((item) => ({ label: item, value: item }))]}
          />
          <SelectField
            label="清晰度"
            name="clarity"
            value={clarity}
            onChange={setClarity}
            options={[
              { label: "全部清晰度", value: "" },
              ...[1, 2, 3, 4, 5].map((item) => ({ label: `${item} 星`, value: `${item}` }))
            ]}
          />
        </div>
      </details>
    </form>
  );
}
