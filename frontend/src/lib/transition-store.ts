import { create } from "zustand";

interface TransitionStore {
  productId: string | null;
}

export const useTransitionStore = create<TransitionStore>()(() => ({
  productId: null,
}));
