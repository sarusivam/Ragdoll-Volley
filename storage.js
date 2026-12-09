// Development previews get a fresh store per document, including their follow-on actions.
export const previewId = import.meta.env?.DEV
  ? new URLSearchParams(location.search).get("qa")
  : null;

export function memoryStorage() {
  const values = new Map();
  return {
    getItem: key => values.get(key) ?? null,
    setItem: (key, value) => { values.set(key, String(value)); },
    removeItem: key => { values.delete(key); },
  };
}

const previewStorage = previewId === null ? null : memoryStorage();
export const gameStorage = () => previewStorage ?? localStorage;
