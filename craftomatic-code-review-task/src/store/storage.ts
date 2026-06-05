import { del, get, set } from "idb-keyval";
import type { StateStorage } from "zustand/middleware";

// TODO: take this from env
export const HOURS_BETWEEN_CLEANUPS = 24;

export const storage: StateStorage = {
  getItem: async (name: string): Promise<string | null> =>
    // console.debug(name, "has been retrieved");
    (await get(name)) || null,
  setItem: async (name: string, value: string): Promise<void> => {
    // console.debug(name, "with value", value, "has been saved");
    await set(name, value);
  },
  removeItem: async (name: string): Promise<void> => {
    // console.debug(name, "has been deleted");
    await del(name);
  },
};