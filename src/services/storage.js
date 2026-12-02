const mem = {};

export const store = {
  get(k) {
    try {
      return localStorage.getItem(k);
    } catch {
      return k in mem ? mem[k] : null;
    }
  },
  set(k, v) {
    mem[k] = v;
    try {
      localStorage.setItem(k, v);
    } catch {
      // Fallback to in-memory storage when localStorage is unavailable
    }
  },
  del(k) {
    delete mem[k];
    try {
      localStorage.removeItem(k);
    } catch {
      // Fallback to in-memory storage when localStorage is unavailable
    }
  },
};

export const jget = (k, fallback) => {
  try {
    const v = store.get(k);
    return v ? JSON.parse(v) : fallback;
  } catch {
    return fallback;
  }
};
