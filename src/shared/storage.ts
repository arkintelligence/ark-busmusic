// A blocked or full storage area should never interrupt a listening session.
export const storage = {
  read(key: string): unknown {
    try {
      return JSON.parse(localStorage.getItem("ark-bus:" + key) ?? "null");
    } catch {
      return null;
    }
  },
  write(key: string, value: unknown) {
    try {
      localStorage.setItem("ark-bus:" + key, JSON.stringify(value));
    } catch {
      /* Browsing without persistent storage. */
    }
  },
};
