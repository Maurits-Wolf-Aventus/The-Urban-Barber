export const BOOK_EVENT = "urbanbarber:book";

export type BookPreset = { serviceId?: string; barberId?: string };

const PENDING_KEY = "urbanbarber:pending-booking";

// onthouden tot het formulier er is, ook als je vanaf /kapsels komt
export function requestBooking(preset: BookPreset) {
  try {
    sessionStorage.setItem(PENDING_KEY, JSON.stringify(preset));
  } catch {
    // storage kan dicht zitten, op dezelfde pagina is het event genoeg
  }
  window.dispatchEvent(new CustomEvent<BookPreset>(BOOK_EVENT, { detail: preset }));
}

export function clearPendingBooking() {
  try {
    sessionStorage.removeItem(PENDING_KEY);
  } catch {}
}

export function takePendingBooking(): BookPreset | null {
  try {
    const raw = sessionStorage.getItem(PENDING_KEY);
    sessionStorage.removeItem(PENDING_KEY);
    return raw ? (JSON.parse(raw) as BookPreset) : null;
  } catch {
    return null;
  }
}
