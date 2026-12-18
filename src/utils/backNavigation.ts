import { useEffect, useRef } from 'react';

type OverlayEntry = {
  id: symbol;
  onClose: () => void;
};

const overlayStack: OverlayEntry[] = [];
const listeners = new Set<() => void>();

function notifyListeners() {
  listeners.forEach((listener) => listener());
}

export function registerBackOverlay(onClose: () => void): () => void {
  const entry: OverlayEntry = {
    id: Symbol('back-overlay'),
    onClose
  };
  overlayStack.push(entry);
  notifyListeners();

  return () => {
    const idx = overlayStack.findIndex((item) => item.id === entry.id);
    if (idx !== -1) {
      overlayStack.splice(idx, 1);
      notifyListeners();
    }
  };
}

export function getBackOverlayCount(): number {
  return overlayStack.length;
}

export function dismissTopBackOverlay(): boolean {
  const top = overlayStack[overlayStack.length - 1];
  if (!top) return false;
  top.onClose();
  return true;
}

export function subscribeBackOverlays(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/**
 * Registers an open modal/drawer/menu so mobile Back presses dismiss it first
 * before navigating back between pages or exiting the application.
 */
export function useBackOverlay(isOpen: boolean, onClose: () => void) {
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    if (!isOpen) return;
    return registerBackOverlay(() => onCloseRef.current());
  }, [isOpen]);
}
