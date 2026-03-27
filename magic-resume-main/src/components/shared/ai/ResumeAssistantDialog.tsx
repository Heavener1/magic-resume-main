import { useEffect, useMemo, useRef, useState } from "react";
import { Bot, Check, Loader2, SendHorizonal, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { Streamdown } from "streamdown";
import "streamdown/styles.css";
import { useTranslations } from "@/i18n/compat/client";
import { useResumeStore } from "@/store/useResumeStore";
import { useAIConfigStore } from "@/store/useAIConfigStore";
import {
  getResumeAssistantSections,
  serializeResumeForAI,
} from "@/lib/resume-ai";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";

interface ResumeAssistantDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

interface ChatMessage {
  role: "user" | "assistant";
  content: string;
}

interface OpenResumeAssistantDetail {
  sectionId?: string;
}

export default function ResumeAssistantDialog({
  open,
  onOpenChange,
}: ResumeAssistantDialogProps) {
  const t = useTranslations("resumeAssistant");
  const activeResume = useResumeStore((state) => state.activeResume);
  const { qwenApiKey, qwenModelId } = useAIConfigStore();
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [question, setQuestion] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [selectedSectionIds, setSelectedSectionIds] = useState<string[]>([]);
  const messagesRef = useRef<HTMLDivElement>(null);

  const locale = useMemo(() => {
    if (typeof document === "undefined") return "zh";
    return (
      document.cookie
        .split("; ")
        .find((row) => row.startsWith("NEXT_LOCALE="))
        ?.split("=")[1] || "zh"
    );
  }, []);

  const availableSections = useMemo(() => {
    if (!activeResume) return [];
    return getResumeAssistantSections(activeResume);
  }, [activeResume]);

  const resumeSnapshot = useMemo(() => {
    if (!activeResume) return "";
    return serializeResumeForAI(activeResume, locale, selectedSectionIds);
  }, [activeResume, locale, selectedSectionIds]);

  useEffect(() => {
    if (messagesRef.current) {
      messagesRef.current.scrollTop = messagesRef.current.scrollHeight;
    }
  }, [messages, isLoading]);

  useEffect(() => {
    setSelectedSectionIds((prev) => {
      const fallback = availableSections.map((section) => section.id);
      if (fallback.length === 0) return [];
      const filtered = prev.filter((id) => fallback.includes(id));
      return filtered.length > 0 ? filtered : fallback;
    });
  }, [availableSections]);

  useEffect(() => {
    if (!open) {
      setQuestion("");
      setMessages([]);
      setIsLoading(false);
    }
  }, [open]);

  useEffect(() => {
    const handleOpenAssistant = (event: Event) => {
      const customEvent = event as CustomEvent<OpenResumeAssistantDetail>;
      const sectionId = customEvent.detail?.sectionId;

      if (sectionId) {
        const exists = availableSections.some((section) => section.id === sectionId);
        if (exists) {
          setSelectedSectionIds([sectionId]);
        }
      }

      setQuestion("");
      setMessages([]);
      setIsLoading(false);
      onOpenChange(true);
    };

    document.addEventListener(
      "open-resume-assistant",
      handleOpenAssistant as EventListener
    );

    return () => {
      document.removeEventListener(
        "open-resume-assistant",
        handleOpenAssistant as EventListener
      );
    };
  }, [availableSections, onOpenChange]);

  const toggleSection = (sectionId: string) => {
    setSelectedSectionIds((prev) =>
      prev.includes(sectionId)
        ? prev.filter((id) => id !== sectionId)
        : [...prev, sectionId]
    );
  };

  const selectAllSections = () => {
    setSelectedSectionIds(availableSections.map((section) => section.id));
  };

  const clearAllSections = () => {
    setSelectedSectionIds([]);
  };

  const sendMessage = async (content: string) => {
    const trimmed = content.trim();
    if (!trimmed) return;

    if (!activeResume || !resumeSnapshot) {
      toast.error(
        selectedSectionIds.length === 0
          ? t("error.noModules")
          : t("error.noResume")
      );
      return;
    }

    if (!qwenApiKey || !qwenModelId) {
      toast.error(t("error.configRequired"));
      return;
    }

    const nextMessages = [...messages, { role: "user" as const, content: trimmed }];
    setMessages(nextMessages);
    setQuestion("");
    setIsLoading(true);

    try {
      const response = await fetch("/api/resume-assistant", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          apiKey: qwenApiKey,
          model: qwenModelId,
          locale,
          resume: resumeSnapshot,
          messages: nextMessages,
        }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data?.error || "Resume assistant failed");
      }

      setMessages((prev) => [...prev, { role: "assistant", content: data.content }]);
    } catch (error) {
      console.error("Resume assistant failed:", error);
      toast.error(error instanceof Error ? error.message : t("error.failed"));
      setMessages((prev) => prev.slice(0, -1));
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className={cn(
          "sm:max-w-[960px] w-[calc(100vw-2rem)] max-h-[88vh] p-0 overflow-hidden",
          "bg-white dark:bg-neutral-950 border-neutral-200 dark:border-neutral-800"
        )}
      >
        <DialogHeader className="px-6 pt-6 pb-4 border-b border-neutral-200 dark:border-neutral-800">
          <DialogTitle className="flex items-center gap-2 text-xl">
            <Sparkles className="h-5 w-5 text-primary" />
            {t("title")}
          </DialogTitle>
          <DialogDescription>{t("description")}</DialogDescription>
        </DialogHeader>

        <div className="grid md:grid-cols-[300px_1fr] min-h-[560px] max-h-[calc(88vh-88px)] overflow-hidden">
          <div className="border-r border-neutral-200 dark:border-neutral-800 p-4 space-y-3 bg-neutral-50/70 dark:bg-neutral-900/40 overflow-y-auto min-w-0">
            <div className="rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="text-sm font-medium">{t("moduleTitle")}</div>
                <div className="text-xs text-neutral-500">
                  {t("moduleCount", {
                    selected: selectedSectionIds.length,
                    total: availableSections.length,
                  })}
                </div>
              </div>

              <div className="flex gap-2">
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  className="flex-1"
                  onClick={selectAllSections}
                  disabled={availableSections.length === 0}
                >
                  {t("selectAll")}
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  className="flex-1"
                  onClick={clearAllSections}
                  disabled={selectedSectionIds.length === 0}
                >
                  {t("clearAll")}
                </Button>
              </div>

              <div className="space-y-2">
                {availableSections.map((section) => {
                  const checked = selectedSectionIds.includes(section.id);
                  return (
                    <button
                      key={section.id}
                      type="button"
                      onClick={() => toggleSection(section.id)}
                      className={cn(
                        "w-full flex items-center justify-between rounded-xl border px-3 py-2 text-sm transition-colors",
                        checked
                          ? "border-primary bg-primary/10 text-primary"
                          : "border-neutral-200 dark:border-neutral-800 hover:bg-neutral-100 dark:hover:bg-neutral-800"
                      )}
                    >
                      <span className="text-left">{section.title}</span>
                      <span
                        className={cn(
                          "h-5 w-5 rounded-md border flex items-center justify-center",
                          checked
                            ? "border-primary bg-primary text-primary-foreground"
                            : "border-neutral-300 dark:border-neutral-700"
                        )}
                      >
                        {checked && <Check className="h-3 w-3" />}
                      </span>
                    </button>
                  );
                })}
              </div>

              <div className="text-xs leading-5 text-neutral-500 dark:text-neutral-400">
                {t("moduleHint")}
              </div>
            </div>

            <div className="rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-4 space-y-2">
              <div className="text-sm font-medium">{t("starterTitle")}</div>
              <Button
                variant="outline"
                className="w-full justify-start text-left h-auto whitespace-normal"
                onClick={() => sendMessage(t("starters.overall"))}
                disabled={isLoading || selectedSectionIds.length === 0}
              >
                {t("starters.overall")}
              </Button>
              <Button
                variant="outline"
                className="w-full justify-start text-left h-auto whitespace-normal"
                onClick={() => sendMessage(t("starters.experience"))}
                disabled={isLoading || selectedSectionIds.length === 0}
              >
                {t("starters.experience")}
              </Button>
              <Button
                variant="outline"
                className="w-full justify-start text-left h-auto whitespace-normal"
                onClick={() => sendMessage(t("starters.hr"))}
                disabled={isLoading || selectedSectionIds.length === 0}
              >
                {t("starters.hr")}
              </Button>
            </div>

            <div className="rounded-xl border border-dashed border-neutral-200 dark:border-neutral-800 p-4 text-xs leading-5 text-neutral-600 dark:text-neutral-400">
              {t("resumeContext")}
            </div>
          </div>

          <div className="flex flex-col min-h-0 min-w-0">
            <div
              ref={messagesRef}
              className="flex-1 overflow-y-auto px-6 py-5 space-y-4 bg-[linear-gradient(180deg,rgba(250,250,250,0.9),rgba(255,255,255,1))] dark:bg-[linear-gradient(180deg,rgba(10,10,10,0.95),rgba(12,12,12,1))] min-w-0"
            >
              {messages.length === 0 && (
                <div className="h-full min-h-[360px] flex items-center justify-center">
                  <div className="max-w-md text-center space-y-3">
                    <div className="mx-auto h-12 w-12 rounded-2xl bg-primary/10 text-primary flex items-center justify-center">
                      <Bot className="h-6 w-6" />
                    </div>
                    <div className="text-lg font-semibold">{t("emptyTitle")}</div>
                    <div className="text-sm text-neutral-600 dark:text-neutral-400">
                      {t("emptyDescription")}
                    </div>
                  </div>
                </div>
              )}

              {messages.map((message, index) => (
                <div
                  key={`${message.role}-${index}`}
                  className={cn(
                    "rounded-2xl px-4 py-3 max-w-[85%] min-w-0 shadow-sm overflow-hidden",
                    message.role === "user"
                      ? "ml-auto bg-primary text-primary-foreground"
                      : "bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800"
                  )}
                >
                  {message.role === "user" ? (
                    <div className="whitespace-pre-wrap break-words text-sm leading-6">{message.content}</div>
                  ) : (
                    <div className="min-w-0 overflow-x-auto">
                      <Streamdown className="prose prose-sm dark:prose-invert max-w-none min-w-0 break-words [overflow-wrap:anywhere] [&_pre]:max-w-full [&_pre]:overflow-x-auto [&_code]:break-words [&_p]:break-words [&_li]:break-words">
                      {message.content}
                      </Streamdown>
                    </div>
                  )}
                </div>
              ))}

              {isLoading && (
                <div className="rounded-2xl px-4 py-3 max-w-[85%] bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800">
                  <div className="flex items-center gap-2 text-sm text-neutral-600 dark:text-neutral-400">
                    <Loader2 className="h-4 w-4 animate-spin" />
                    {t("thinking")}
                  </div>
                </div>
              )}
            </div>

            <DialogFooter className="border-t border-neutral-200 dark:border-neutral-800 p-4 sm:justify-stretch sm:space-x-0">
              <div className="flex w-full gap-3 items-end">
                <Textarea
                  value={question}
                  onChange={(e) => setQuestion(e.target.value)}
                  placeholder={
                    selectedSectionIds.length === 0
                      ? t("inputPlaceholderDisabled")
                      : t("inputPlaceholder")
                  }
                  rows={3}
                  disabled={isLoading || selectedSectionIds.length === 0}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && !e.shiftKey) {
                      e.preventDefault();
                      void sendMessage(question);
                    }
                  }}
                  className="resize-none"
                />
                <Button
                  onClick={() => void sendMessage(question)}
                  disabled={isLoading || !question.trim() || selectedSectionIds.length === 0}
                  className="h-11 px-4"
                >
                  {isLoading ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <SendHorizonal className="h-4 w-4" />
                  )}
                  {t("send")}
                </Button>
              </div>
            </DialogFooter>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
