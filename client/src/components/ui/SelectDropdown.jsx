import React, { useState, useRef, useEffect, useCallback, useMemo } from 'react';
import { createPortal } from 'react-dom';
import { ChevronDown, Check } from 'lucide-react';

/**
 * Reusable custom dropdown matching CodeFolio's solid opaque Profile dropdown design.
 * - Zero glassmorphism: #FFFFFF (light) / #202520 (dark) with subtle border & shadow.
 * - Portal-rendered with viewport-aware flip & horizontal clamping (no clipping/overflow).
 * - Full keyboard navigation (ArrowUp/Down, Home/End, Enter/Space, Escape) & outside click.
 */
const SelectDropdown = ({
  id,
  value,
  onChange,
  options = [],
  placeholder = 'Select…',
  ariaLabel,
  title,
  disabled = false,
  className = '',
  menuClassName = '',
  size = 'sm', // 'xs' | 'sm' | 'md'
  align = 'left', // 'left' | 'right'
  prefix,
  icon: LeadingIcon,
  variant = 'default', // 'default' | 'subtle' | 'status'
  fullWidth = false,
}) => {
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const [coords, setCoords] = useState({ top: 0, left: 0, minWidth: 160, maxHeight: 280, placement: 'bottom' });

  const triggerRef = useRef(null);
  const menuRef = useRef(null);

  const selectedOption = useMemo(
    () => options.find((opt) => opt.value === value) || null,
    [options, value]
  );

  const computePosition = useCallback(() => {
    const el = triggerRef.current;
    if (!el) return;

    const rect = el.getBoundingClientRect();
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const safePad = 8;
    const gap = 6;
    const estMenuWidth = Math.max(rect.width, 168);
    const estHeight = Math.min(options.length * 36 + 16, 280);

    const spaceBelow = vh - rect.bottom - safePad;
    const spaceAbove = rect.top - safePad;
    const openUp = spaceBelow < Math.min(estHeight, 180) && spaceAbove > spaceBelow;

    const maxHeight = Math.max(120, Math.min(280, (openUp ? spaceAbove : spaceBelow) - gap));
    const top = openUp ? rect.top - gap : rect.bottom + gap;

    let left = align === 'right' ? rect.right - estMenuWidth : rect.left;
    if (left + estMenuWidth > vw - safePad) {
      left = vw - safePad - estMenuWidth;
    }
    if (left < safePad) {
      left = safePad;
    }

    setCoords({
      top,
      left,
      minWidth: Math.min(estMenuWidth, vw - safePad * 2),
      maxHeight,
      placement: openUp ? 'top' : 'bottom',
    });
  }, [align, options.length]);

  const openMenu = useCallback(() => {
    if (disabled) return;
    computePosition();
    const idx = options.findIndex((o) => o.value === value && !o.disabled);
    setActiveIndex(idx >= 0 ? idx : options.findIndex((o) => !o.disabled));
    setOpen(true);
  }, [disabled, computePosition, options, value]);

  const closeMenu = useCallback((restoreFocus = false) => {
    setOpen(false);
    setActiveIndex(-1);
    if (restoreFocus) {
      triggerRef.current?.focus();
    }
  }, []);

  // Recompute on resize & close/reposition on scroll
  useEffect(() => {
    if (!open) return;

    const handleResize = () => computePosition();
    const handleScroll = (e) => {
      if (menuRef.current && menuRef.current.contains(e.target)) return;
      computePosition();
    };
    const handleOutside = (e) => {
      if (triggerRef.current?.contains(e.target)) return;
      if (menuRef.current?.contains(e.target)) return;
      closeMenu(false);
    };
    const handleKey = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        closeMenu(true);
      }
    };

    window.addEventListener('resize', handleResize);
    window.addEventListener('scroll', handleScroll, true);
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleKey);

    return () => {
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('scroll', handleScroll, true);
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleKey);
    };
  }, [open, computePosition, closeMenu]);

  // Keep active option visible during keyboard nav
  useEffect(() => {
    if (!open || activeIndex < 0 || !menuRef.current) return;
    const item = menuRef.current.querySelector(`[data-option-index="${activeIndex}"]`);
    item?.scrollIntoView({ block: 'nearest' });
  }, [open, activeIndex]);

  const handleSelect = (opt) => {
    if (!opt || opt.disabled) return;
    onChange?.(opt.value);
    closeMenu(true);
  };

  const handleTriggerKeyDown = (e) => {
    if (disabled) return;

    if (!open) {
      if (['ArrowDown', 'ArrowUp', 'Enter', ' '].includes(e.key)) {
        e.preventDefault();
        openMenu();
      }
      return;
    }

    const enabledIndices = options
      .map((o, i) => (o.disabled ? -1 : i))
      .filter((i) => i >= 0);

    if (enabledIndices.length === 0) return;

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      const curPos = enabledIndices.indexOf(activeIndex);
      setActiveIndex(enabledIndices[(curPos + 1) % enabledIndices.length]);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      const curPos = enabledIndices.indexOf(activeIndex);
      setActiveIndex(enabledIndices[(curPos - 1 + enabledIndices.length) % enabledIndices.length]);
    } else if (e.key === 'Home') {
      e.preventDefault();
      setActiveIndex(enabledIndices[0]);
    } else if (e.key === 'End') {
      e.preventDefault();
      setActiveIndex(enabledIndices[enabledIndices.length - 1]);
    } else if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      if (activeIndex >= 0 && options[activeIndex]) {
        handleSelect(options[activeIndex]);
      }
    } else if (e.key === 'Tab') {
      closeMenu(false);
    }
  };

  const sizeCls =
    size === 'xs'
      ? 'h-7 px-2.5 text-xs gap-1.5 rounded-lg'
      : size === 'md'
      ? 'h-10 px-3 text-sm gap-2 rounded-lg'
      : 'h-9 px-3 text-[13px] gap-2 rounded-lg';

  const variantCls =
    variant === 'status'
      ? 'bg-background border border-line hover:border-card-edge-hover'
      : variant === 'subtle'
      ? 'bg-surface-2 hover:bg-surface-3 border border-transparent'
      : 'bg-surface-2 hover:bg-surface-3/70 border border-line';

  return (
    <>
      <button
        ref={triggerRef}
        id={id}
        type="button"
        disabled={disabled}
        title={title}
        aria-label={ariaLabel}
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => (open ? closeMenu(false) : openMenu())}
        onKeyDown={handleTriggerKeyDown}
        className={`
          inline-flex items-center justify-between whitespace-nowrap select-none
          font-medium transition-colors duration-150 cursor-pointer
          focus:outline-none focus-visible:ring-2 focus-visible:ring-accent/40
          disabled:opacity-50 disabled:cursor-not-allowed
          ${sizeCls}
          ${variantCls}
          ${open ? 'border-accent' : ''}
          ${fullWidth ? 'w-full' : ''}
          ${className}
        `}
      >
        <span className="inline-flex items-center gap-1.5 min-w-0 truncate">
          {LeadingIcon && <LeadingIcon className="w-3.5 h-3.5 text-muted shrink-0" />}
          {selectedOption?.dotClass && (
            <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${selectedOption.dotClass}`} />
          )}
          {prefix && <span className="text-muted font-normal shrink-0">{prefix}</span>}
          <span className={`truncate ${selectedOption?.colorClass || 'text-text'}`}>
            {selectedOption ? selectedOption.label : placeholder}
          </span>
        </span>
        <ChevronDown
          className={`w-3.5 h-3.5 text-muted shrink-0 transition-transform duration-150 ${
            open ? 'rotate-180 text-accent' : ''
          }`}
        />
      </button>

      {open &&
        createPortal(
          <div
            ref={menuRef}
            role="listbox"
            aria-label={ariaLabel || placeholder}
            style={{
              position: 'fixed',
              top: coords.top,
              left: coords.left,
              minWidth: coords.minWidth,
              maxHeight: coords.maxHeight,
              transform: coords.placement === 'top' ? 'translateY(-100%)' : 'translateY(0)',
            }}
            className={`
              z-[140] overflow-y-auto custom-scrollbar
              rounded-xl p-1.5
              bg-[#FFFFFF] dark:bg-[#202520]
              border border-[#EEEEEE] dark:border-[#303630]
              shadow-[0_12px_32px_rgba(0,0,0,0.12)] dark:shadow-[0_12px_36px_rgba(0,0,0,0.6)]
              transition-opacity duration-150 ease-out
              ${menuClassName}
            `}
          >
            {options.map((opt, idx) => {
              const isSelected = opt.value === value;
              const isActive = idx === activeIndex;

              return (
                <button
                  key={`${String(opt.value)}-${idx}`}
                  type="button"
                  role="option"
                  data-option-index={idx}
                  aria-selected={isSelected}
                  disabled={opt.disabled}
                  onMouseEnter={() => !opt.disabled && setActiveIndex(idx)}
                  onClick={() => handleSelect(opt)}
                  className={`
                    w-full flex items-center justify-between gap-3 px-2.5 py-2 rounded-lg text-left text-[13px]
                    transition-colors duration-100 cursor-pointer
                    disabled:opacity-40 disabled:cursor-not-allowed
                    ${isSelected
                      ? 'bg-[#00B386]/10 text-[#00B386] font-medium'
                      : isActive
                      ? 'bg-[#F8FAF9] dark:bg-[#282E29] text-[#171717] dark:text-[#F5F7F5]'
                      : 'text-[#171717] dark:text-[#F5F7F5] hover:bg-[#F8FAF9] dark:hover:bg-[#282E29]'
                    }
                  `}
                >
                  <span className="inline-flex items-center gap-2 min-w-0">
                    {opt.dotClass && (
                      <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${opt.dotClass}`} />
                    )}
                    <span className="truncate">{opt.label}</span>
                  </span>
                  {isSelected && <Check className="w-3.5 h-3.5 text-[#00B386] shrink-0" />}
                </button>
              );
            })}
          </div>,
          document.body
        )}
    </>
  );
};

export default SelectDropdown;
