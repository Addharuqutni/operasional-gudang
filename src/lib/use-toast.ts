import { useToastStore, type ToastTone } from "../store/toast-store";

export function useToast() {
  const push = useToastStore((state) => state.push);

  return {
    toast: (title: string, description?: string, tone: ToastTone = "default") =>
      push({ title, description, tone })
  };
}
