import { create } from "zustand";
import { persist } from "zustand/middleware";
import { AI_MODEL_CONFIGS, AIModelType } from "@/config/ai";

interface AIConfigState {
  selectedModel: AIModelType;
  doubaoApiKey: string;
  doubaoModelId: string;
  deepseekApiKey: string;
  deepseekModelId: string;
  openaiApiKey: string;
  openaiModelId: string;
  openaiApiEndpoint: string;
  qwenApiKey: string;
  qwenModelId: string;
  setSelectedModel: (model: AIModelType) => void;
  setDoubaoApiKey: (apiKey: string) => void;
  setDoubaoModelId: (modelId: string) => void;
  setDeepseekApiKey: (apiKey: string) => void;
  setDeepseekModelId: (modelId: string) => void;
  setOpenaiApiKey: (apiKey: string) => void;
  setOpenaiModelId: (modelId: string) => void;
  setOpenaiApiEndpoint: (endpoint: string) => void;
  setQwenApiKey: (apiKey: string) => void;
  setQwenModelId: (modelId: string) => void;
  isConfigured: () => boolean;
}

export const useAIConfigStore = create<AIConfigState>()(
  persist(
    (set, get) => ({
      selectedModel: "qwen",
      doubaoApiKey: "",
      doubaoModelId: "",
      deepseekApiKey: "",
      deepseekModelId: "",
      openaiApiKey: "",
      openaiModelId: "",
      openaiApiEndpoint: "",
      qwenApiKey: import.meta.env.VITE_QWEN_API_KEY || "",
      qwenModelId: import.meta.env.VITE_QWEN_MODEL_ID || "qwen-vl-max-latest",
      setSelectedModel: (model: AIModelType) => set({ selectedModel: model }),
      setDoubaoApiKey: (apiKey: string) => set({ doubaoApiKey: apiKey }),
      setDoubaoModelId: (modelId: string) => set({ doubaoModelId: modelId }),
      setDeepseekApiKey: (apiKey: string) => set({ deepseekApiKey: apiKey }),
      setDeepseekModelId: (modelId: string) => set({ deepseekModelId: modelId }),
      setOpenaiApiKey: (apiKey: string) => set({ openaiApiKey: apiKey }),
      setOpenaiModelId: (modelId: string) => set({ openaiModelId: modelId }),
      setOpenaiApiEndpoint: (endpoint: string) => set({ openaiApiEndpoint: endpoint }),
      setQwenApiKey: (apiKey: string) => set({ qwenApiKey: apiKey }),
      setQwenModelId: (modelId: string) => set({ qwenModelId: modelId }),
      isConfigured: () => {
        const state = get();
        const config = AI_MODEL_CONFIGS[state.selectedModel];
        return config.validate(state);
      }
    }),
    {
      name: "ai-config-storage",
      version: 2,
      migrate: (persistedState: any, version) => {
        if (!persistedState || version >= 2) {
          return persistedState;
        }

        return {
          ...persistedState,
          selectedModel:
            persistedState.selectedModel === "gemini"
              ? "qwen"
              : persistedState.selectedModel,
          qwenApiKey:
            persistedState.qwenApiKey ||
            persistedState.geminiApiKey ||
            import.meta.env.VITE_QWEN_API_KEY ||
            "",
          qwenModelId:
            persistedState.qwenModelId ||
            persistedState.geminiModelId ||
            import.meta.env.VITE_QWEN_MODEL_ID ||
            "qwen-vl-max-latest",
        };
      }
    }
  )
);
