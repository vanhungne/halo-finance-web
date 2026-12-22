import { useState, useEffect, useRef, useContext } from "react";
import Calendar from "react-calendar";
import { Calendar as CalendarIcon, X } from "lucide-react";
import { LanguageContext } from "../../contexts/LanguageContext.jsx";
import { resolveWebLocale } from "../../utils/locale.js";

function normalizeValidDate(input) {
    if (!input) return null;
    if (input instanceof Date) {
        return Number.isNaN(input.getTime()) ? null : input;
    }
    if (typeof input === "string") {
        const trimmed = input.trim();
        if (!trimmed) return null;
        const dmyMatch = trimmed.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})/);
        if (dmyMatch) {
            const parsedDmy = new Date(Number(dmyMatch[3]), Number(dmyMatch[2]) - 1, Number(dmyMatch[1]));
            return Number.isNaN(parsedDmy.getTime()) ? null : parsedDmy;
        }
        const ymdOnly = trimmed.match(/^(\d{4})-(\d{2})-(\d{2})$/);
        if (ymdOnly) {
            const parsedYmd = new Date(Number(ymdOnly[1]), Number(ymdOnly[2]) - 1, Number(ymdOnly[3]));
            return Number.isNaN(parsedYmd.getTime()) ? null : parsedYmd;
        }
    }
    const parsed = new Date(input);
    return Number.isNaN(parsed.getTime()) ? null : parsed;
}

export default function DateTimePicker({
    value,
    onChange,
    label,
    placeholder,
    minDate,
    disabled,
    error,
    placement = "top",
    align = "left",
}) {
    const langCtx = useContext(LanguageContext);
    const isEnglish = langCtx ? Boolean(langCtx.isEnglish) : resolveWebLocale() === "en";
    const [internalDate, setInternalDate] = useState(() => normalizeValidDate(value));
    const [showCalendar, setShowCalendar] = useState(false);
    const wrapperRef = useRef(null);
    const safeMinDate = normalizeValidDate(minDate) || undefined;

    useEffect(() => {
        setInternalDate(normalizeValidDate(value));
    }, [value]);

    // Click outside to close calendar
    useEffect(() => {
        function handleClickOutside(event) {
            if (wrapperRef.current && !wrapperRef.current.contains(event.target)) {
                setShowCalendar(false);
            }
        }
        document.addEventListener("mousedown", handleClickOutside);
        return () => document.removeEventListener("mousedown", handleClickOutside);
    }, []);

    const formatDate = (date) => {
        const d = normalizeValidDate(date);
        if (!d) return "";
        const day = String(d.getDate()).padStart(2, "0");
        const month = String(d.getMonth() + 1).padStart(2, "0");
        const year = d.getFullYear();
        return isEnglish ? `${month}/${day}/${year}` : `${day}/${month}/${year}`;
    };

    const handleClear = (e) => {
        e.stopPropagation();
        setInternalDate(null);
        onChange?.(null);
    };

    const handleDateChange = (date) => {
        const valid = normalizeValidDate(date);
        setInternalDate(valid);
        onChange?.(valid);
        setShowCalendar(false);
    };

    const isTop = placement !== "bottom";
    const positionClasses = isTop
        ? "bottom-full mb-2 animate-in fade-in slide-in-from-bottom-2"
        : "top-full mt-2 animate-in fade-in slide-in-from-top-2";
    const alignClasses = align === "right" ? "right-0 sm:right-0" : "left-0";

    return (
        <div className="relative inline-block w-full" ref={wrapperRef}>
            {/* Label */}
            {label && (
                <span className="absolute -top-2.5 left-3 bg-white px-2 text-xs font-sm text-slate-500 z-10">
                    {label}
                </span>
            )}

            {/* Button hiển thị date */}
            <button
                type="button"
                onClick={() => !disabled && setShowCalendar(!showCalendar)}
                disabled={disabled}
                className={`w-full h-10 rounded-lg px-3.5 flex items-center justify-between bg-white border transition-all duration-200 ${error
                    ? "border-red-500 focus:border-red-600 focus:ring-1 focus:ring-red-600"
                    : "border-slate-300 focus:border-slate-500 focus:ring-1 focus:ring-slate-500"
                    } ${disabled ? "opacity-50 cursor-not-allowed" : ""}`}
            >
                {/* Nhóm bên trái (icon + text) */}
                <div className="flex items-center gap-2">
                    <CalendarIcon size={16} className="text-slate-500" />
                    <span className={`text-sm ${internalDate ? "text-slate-700" : "text-slate-400"}`}>
                        {internalDate ? formatDate(internalDate) : (placeholder || (isEnglish ? "Select date" : "Chọn ngày"))}
                    </span>
                </div>

                {/* Dấu X */}
                {internalDate && !disabled && (
                    <div
                        className="ml-2 p-0.5 rounded-md hover:bg-slate-100 transition-colors"
                        onClick={handleClear}
                    >
                        <X size={14} className="text-slate-400 hover:text-slate-600" />
                    </div>
                )}
            </button>

            {/* Error message */}
            {error && (
                <p className="text-xs text-red-500 mt-1 ml-1">{error}</p>
            )}

            {/* Lịch với animation */}
            {showCalendar && !disabled && (
                <div className={`absolute w-[300px] max-w-[calc(100vw-3rem)] ${positionClasses} ${alignClasses} z-[60] bg-white rounded-xl shadow-2xl border border-slate-200 p-2.5 custom-date-picker duration-200`}>
                    <Calendar
                        onChange={handleDateChange}
                        value={internalDate}
                        locale={isEnglish ? "en-US" : "vi-VN"}
                        minDate={safeMinDate}
                    />
                </div>
            )}
        </div>
    );
}
