import { useEffect, useId, useRef, useState } from 'react';

const ITEM_SELECTOR = '[role="menuitem"], [role="menuitemradio"]';

export function useDropdownMenu(routeKey, initialOpen = false) {
  const [open, setOpen] = useState(initialOpen);
  const wrapperRef = useRef(null);
  const buttonRef = useRef(null);
  const menuRef = useRef(null);
  const menuId = useId();

  useEffect(() => {
    setOpen(false);
  }, [routeKey]);

  useEffect(() => {
    if (!open) return undefined;
    const onPointerDown = (e) => {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target)) setOpen(false);
    };
    const onKey = (e) => {
      if (e.key !== 'Escape') return;
      setOpen(false);
      buttonRef.current?.focus();
    };
    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const focusItem = (index) => {
    requestAnimationFrame(() => {
      const list = [...(menuRef.current?.querySelectorAll(ITEM_SELECTOR) || [])];
      if (list.length) list[(index + list.length) % list.length].focus();
    });
  };

  const onButtonKeyDown = (e) => {
    if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
    e.preventDefault();
    setOpen(true);
    focusItem(e.key === 'ArrowDown' ? 0 : -1);
  };

  const onMenuKeyDown = (e) => {
    const list = [...(menuRef.current?.querySelectorAll(ITEM_SELECTOR) || [])];
    const index = list.indexOf(document.activeElement);
    const moves = { ArrowDown: index + 1, ArrowUp: index - 1, Home: 0, End: -1 };
    if (e.key in moves) {
      e.preventDefault();
      focusItem(moves[e.key]);
    } else if (e.key === 'Tab') {
      setOpen(false);
    }
  };

  const buttonProps = {
    ref: buttonRef,
    'aria-haspopup': 'menu',
    'aria-expanded': open,
    'aria-controls': open ? menuId : undefined,
    onClick: () => setOpen((value) => !value),
    onKeyDown: onButtonKeyDown,
  };
  const menuProps = { ref: menuRef, id: menuId, role: 'menu', onKeyDown: onMenuKeyDown };

  return { open, close: () => setOpen(false), wrapperRef, buttonProps, menuProps };
}
