import { create } from "zustand";
import { persist } from "zustand/middleware";
import { product } from "./data";
export type Line = { id: number; size: string; qty: number };
type Store = {
  bag: Line[];
  saved: number[];
  like: (id: number) => void;
  add: (id: number, size: string) => void;
  change: (index: number, qty: number) => void;
  clear: () => void;
};
export const total = (bag: Line[]) =>
  bag.reduce((n, line) => n + line.qty * product(line.id).price, 0);
export const useShop = create<Store>()(
  persist(
    (set) => ({
      bag: [],
      saved: [],
      like: (id) =>
        set(({ saved }) => ({
          saved: saved.includes(id)
            ? saved.filter((i) => i !== id)
            : [...saved, id],
        })),
      add: (id, size) =>
        set(({ bag }) => {
          const found = bag.find(
            (line) => line.id === id && line.size === size,
          );
          return {
            bag: found
              ? bag.map((line) =>
                  line === found ? { ...line, qty: line.qty + 1 } : line,
                )
              : [...bag, { id, size, qty: 1 }],
          };
        }),
      change: (index, qty) =>
        set(({ bag }) => ({
          bag:
            qty < 1
              ? bag.filter((_, i) => index !== i)
              : bag.map((l, i) => (i === index ? { ...l, qty } : l)),
        })),
      clear: () => set({ bag: [] }),
    }),
    {
      name: "vyra-v1",
      skipHydration: true,
      merge: (data, current) => {
        const cached = data as Partial<Store> | undefined;
        return {
          ...current,
          saved: Array.isArray(cached?.saved)
            ? cached.saved.filter((id) => product(id))
            : [],
          bag: Array.isArray(cached?.bag)
            ? cached.bag.filter(
                (l) =>
                  l &&
                  product(l.id) &&
                  Number.isSafeInteger(l.qty) &&
                  l.qty > 0 &&
                  (product(l.id).sizes ?? [""]).includes(l.size),
              )
            : [],
        };
      },
    },
  ),
);
