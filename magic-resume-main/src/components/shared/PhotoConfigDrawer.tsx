import React, { useEffect, useMemo, useRef, useState } from "react";
import { motion } from "framer-motion";
import { Loader2, Sparkles, Upload, Wand2, X } from "lucide-react";
import { useTranslations } from "@/i18n/compat/client";
import { toast } from "sonner";
import { compressImage, estimateBase64Size } from "@/utils/imageUtils";
import {
  Drawer,
  DrawerClose,
  DrawerContent,
  DrawerDescription,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle,
} from "@/components/ui/drawer";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  DEFAULT_CONFIG,
  getBorderRadiusValue,
  getRatioMultiplier,
  PhotoConfig,
} from "@/types/resume";
import { Textarea } from "@/components/ui/textarea";
import { useResumeStore } from "@/store/useResumeStore";
import { useAIConfigStore } from "@/store/useAIConfigStore";
import { cn } from "@/lib/utils";
import { Slider } from "@/components/ui/slider";

const DEFAULT_AVATAR = "/avatar.png";

interface Props {
  isOpen: boolean;
  onClose: () => void;
  photo?: string;
  config?: PhotoConfig;
  onPhotoChange: (photo: string | undefined, config?: PhotoConfig) => void;
  onConfigChange: (config: PhotoConfig) => void;
}

const PhotoConfigDrawer: React.FC<Props> = ({
  isOpen,
  onClose,
  photo,
  config: initialConfig,
  onPhotoChange,
  onConfigChange,
}) => {
  const t = useTranslations("photoConfig");
  const { updateBasicInfo } = useResumeStore();
  const { qwenApiKey } = useAIConfigStore();
  const inputRef = useRef<HTMLInputElement>(null);
  const drawerContentRef = useRef<HTMLDivElement>(null);

  const [previewUrl, setPreviewUrl] = useState<string | undefined>(photo);
  const [isDragging, setIsDragging] = useState(false);
  const [imageUrl, setImageUrl] = useState(photo || "");
  const [config, setConfig] = useState<PhotoConfig>(initialConfig || DEFAULT_CONFIG);
  const [isMobile, setIsMobile] = useState(false);
  const [beautyLevel, setBeautyLevel] = useState(35);
  const [customPrompt, setCustomPrompt] = useState("");
  const [isGenerating, setIsGenerating] = useState(false);

  const locale = useMemo(() => {
    if (typeof document === "undefined") return "zh";
    return (
      document.cookie
        .split("; ")
        .find((row) => row.startsWith("NEXT_LOCALE="))
        ?.split("=")[1] || "zh"
    );
  }, []);

  const quickPromptItems = useMemo(
    () => [
      t("ai.quickPrompts.whiteBackground"),
      t("ai.quickPrompts.tidyHair"),
      t("ai.quickPrompts.keepBlackFrameGlasses"),
      t("ai.quickPrompts.naturalSmile"),
    ],
    [t]
  );

  useEffect(() => {
    const handleResize = () => {
      setIsMobile(window.innerWidth <= 768);
    };

    handleResize();
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  useEffect(() => {
    if (isOpen) {
      setConfig(initialConfig || DEFAULT_CONFIG);
      setPreviewUrl(photo === "" ? "" : photo || DEFAULT_AVATAR);
      setImageUrl(photo === DEFAULT_AVATAR ? "" : photo || "");
      setBeautyLevel(35);
      setCustomPrompt("");
    }

    const handleClick = (event: MouseEvent) => {
      if (!drawerContentRef.current?.contains(event.target as Node)) {
        onClose();
      }
    };

    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, [isOpen, initialConfig, onClose, photo]);

  const persistPhoto = (value: string) => {
    setPreviewUrl(value);
    setImageUrl(value);
    updateBasicInfo({ photo: value });
    onPhotoChange(value, config);
  };

  const handleFile = async (file: File) => {
    if (!file.type.startsWith("image/")) {
      toast.error(t("upload.typeLimit"));
      return;
    }

    try {
      let imageData: string;

      if (file.size > 2 * 1024 * 1024) {
        imageData = await compressImage(file, 800, 800, 0.7);

        let compressedSize = estimateBase64Size(imageData);
        if (compressedSize > 2 * 1024 * 1024) {
          imageData = await compressImage(file, 600, 600, 0.5);
          compressedSize = estimateBase64Size(imageData);
        }

        if (compressedSize > 2 * 1024 * 1024) {
          imageData = await compressImage(file, 400, 400, 0.4);
        }
      } else {
        imageData = await compressImage(file, 1200, 1200, 0.8);
      }

      persistPhoto(imageData);
    } catch (error) {
      console.error("Upload image failed:", error);
      toast.error(t("upload.error"));
    }
  };

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      void handleFile(file);
    }
  };

  const handleUrlChange = async (value: string) => {
    const url = value.trim();
    setImageUrl(url);

    if (!url) {
      handleRemovePhoto();
      return;
    }

    try {
      const proxyUrl = `/api/proxy/image?url=${encodeURIComponent(url)}`;
      const img = new Image();
      img.crossOrigin = "anonymous";

      await new Promise<void>((resolve, reject) => {
        const timer = setTimeout(() => reject(new Error(t("upload.timeout"))), 10000);

        img.onload = () => {
          clearTimeout(timer);
          resolve();
        };
        img.onerror = () => {
          clearTimeout(timer);
          reject(new Error(t("upload.loadError")));
        };
        img.src = proxyUrl;
      });

      setPreviewUrl(proxyUrl);
      updateBasicInfo({ photo: url });
      onPhotoChange(url, config);
    } catch (error) {
      console.error("Load remote image failed:", error);
      toast.error(t("upload.invalidUrl"));
      handleRemovePhoto();
    }
  };

  const handleGenerateHeadshot = async () => {
    if (!imageUrl && !previewUrl) {
      toast.error(t("ai.error.noSource"));
      return;
    }

    if (!qwenApiKey) {
      toast.error(t("ai.error.configRequired"));
      return;
    }

    setIsGenerating(true);
    try {
      const response = await fetch("/api/generate-headshot", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          apiKey: qwenApiKey,
          image: imageUrl || previewUrl,
          beautyLevel,
          locale,
          customPrompt: customPrompt.trim() || undefined,
        }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data?.error || "Generate headshot failed");
      }

      persistPhoto(data.image);
      toast.success(t("ai.success"));
    } catch (error) {
      console.error("Generate headshot failed:", error);
      toast.error(
        error instanceof Error ? error.message : t("ai.error.failed")
      );
    } finally {
      setIsGenerating(false);
    }
  };

  const handleAppendPrompt = (promptText: string) => {
    setCustomPrompt((prev) => {
      const next = prev.trim();
      if (!next) return promptText;
      if (next.includes(promptText)) return next;

      const separator = locale === "en" ? ", " : "，";
      return `${next}${separator}${promptText}`;
    });
  };

  const handleDragOver = (event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    event.stopPropagation();
    setIsDragging(true);
  };

  const handleDragLeave = (event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    event.stopPropagation();
    setIsDragging(false);
  };

  const handleDrop = (event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    event.stopPropagation();
    setIsDragging(false);
    const file = event.dataTransfer.files[0];
    if (file) {
      void handleFile(file);
    }
  };

  const handleRemovePhoto = () => {
    setPreviewUrl("");
    setImageUrl("");
    if (inputRef.current) {
      inputRef.current.value = "";
    }

    updateBasicInfo({ photo: "" });
    onPhotoChange("", config);
  };

  const handleConfigChange = (updates: Partial<PhotoConfig>) => {
    const nextConfig = { ...config, ...updates };

    if (nextConfig.aspectRatio !== "custom") {
      if (typeof updates.width === "number") {
        const ratio = getRatioMultiplier(nextConfig.aspectRatio);
        nextConfig.height = Math.min(200, Math.round(updates.width * ratio));
      }

      if (typeof updates.height === "number") {
        const ratio = 1 / getRatioMultiplier(nextConfig.aspectRatio);
        nextConfig.width = Math.min(200, Math.round(updates.height * ratio));
      }
    }

    setConfig(nextConfig);
    onConfigChange(nextConfig);
  };

  const handleInputChange = (
    event: React.ChangeEvent<HTMLInputElement>,
    key: "width" | "height" | "customBorderRadius"
  ) => {
    const value = event.target.value;
    if (value === "") {
      setConfig((prev) => ({ ...prev, [key]: 0 }));
      return;
    }

    const numericValue = Math.min(200, Number(value));
    if (!Number.isNaN(numericValue)) {
      setConfig((prev) => ({ ...prev, [key]: numericValue }));
    }
  };

  const handleInputBlur = (
    event: React.FocusEvent<HTMLInputElement>,
    key: "width" | "height" | "customBorderRadius"
  ) => {
    const numericValue = Number(event.target.value || 0);

    if (key === "customBorderRadius") {
      const maxRadius = Math.min(config.width, config.height) / 2;
      handleConfigChange({
        customBorderRadius: Math.max(0, Math.min(numericValue, maxRadius)),
      });
      return;
    }

    handleConfigChange({
      [key]: Math.max(24, Math.min(numericValue || 24, 200)),
    });
  };

  const handleSave = () => {
    onPhotoChange(previewUrl, config);
    onClose();
  };

  return (
    <Drawer
      direction={isMobile ? "bottom" : "left"}
      modal={false}
      open={isOpen}
      dismissible={false}
      onOpenChange={(open) => !open && onClose()}
    >
      <DrawerContent
        ref={drawerContentRef}
        className={cn(
          "dark:bg-neutral-900 dark:text-white bg-white",
          "md:fixed md:border-none md:flex md:bottom-0 md:left-0 md:right-0 md:h-[93%] md:max-w-[380px] md:mx-[-1px] md:z-10 md:outline-none shadow shadow-blue-500/40"
        )}
      >
        <div className="mx-auto w-full max-w-md overflow-y-auto">
          <DrawerHeader>
            <DrawerTitle className="text-center">{t("title")}</DrawerTitle>
            <DrawerDescription>{t("description")}</DrawerDescription>
          </DrawerHeader>

          <div
            className={cn(
              "relative overflow-hidden border-2 transition-all mx-auto",
              isDragging ? "border-blue-500 border-solid" : "border-dashed",
              "dark:border-neutral-700 dark:hover:border-neutral-600 border-neutral-300 hover:border-neutral-400"
            )}
            style={{
              width: `${config.width}px`,
              height: `${config.height}px`,
              borderRadius: getBorderRadiusValue(config),
              maxWidth: "100%",
            }}
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
          >
            {previewUrl ? (
              <div className="relative h-full group">
                <img
                  src={previewUrl}
                  alt="Profile"
                  className="w-full h-full object-cover"
                />
                <div
                  className={cn(
                    "absolute inset-0 flex items-center justify-center bg-black/50 opacity-0 transition-opacity",
                    "group-hover:opacity-100"
                  )}
                >
                  <Button
                    onClick={handleRemovePhoto}
                    className="p-1.5 rounded-full bg-white/10 hover:bg-white/20"
                  >
                    <X className="w-4 h-4 text-white" />
                  </Button>
                </div>
              </div>
            ) : (
              <Button
                onClick={() => inputRef.current?.click()}
                variant="ghost"
                className="w-full h-full flex flex-col items-center justify-center p-0"
              >
                <Upload className="w-6 h-6 mb-2 text-neutral-500 dark:text-neutral-400" />
              </Button>
            )}
            <motion.input
              ref={inputRef}
              type="file"
              accept="image/*"
              onChange={handleFileChange}
              className="hidden"
            />
          </div>

          <div className="p-6 space-y-2">
            <span className="text-sm">{t("upload.dragHint")}</span>
            <span className="ml-2 text-xs text-neutral-500">({t("upload.sizeLimit")})</span>
            <div className="text-xs text-neutral-500">{t("upload.selfieHint")}</div>
          </div>

          <div className="px-6 pb-6 space-y-6">
            <div className="space-y-3">
              <h3 className="text-sm font-medium">{t("upload.title")}</h3>
              <Textarea
                value={imageUrl}
                onChange={(e) => void handleUrlChange(e.target.value)}
                placeholder={t("upload.urlPlaceholder")}
                className="min-h-[72px] dark:bg-neutral-800 dark:border-neutral-700"
              />
            </div>

            <div className="rounded-2xl border border-primary/20 bg-primary/[0.04] dark:bg-primary/[0.08] p-4 space-y-4">
              <div className="flex items-center gap-2">
                <div className="h-9 w-9 rounded-xl bg-primary/15 flex items-center justify-center text-primary">
                  <Wand2 className="h-4 w-4" />
                </div>
                <div>
                  <div className="text-sm font-semibold">{t("ai.title")}</div>
                  <div className="text-xs text-neutral-600 dark:text-neutral-400">
                    {t("ai.description")}
                  </div>
                </div>
              </div>

              <div className="space-y-3">
                <div className="flex items-center justify-between text-sm">
                  <span>{t("ai.beautyLabel")}</span>
                  <span className="text-neutral-500">{beautyLevel}%</span>
                </div>
                <Slider
                  value={[beautyLevel]}
                  min={0}
                  max={100}
                  step={1}
                  onValueChange={(value) => setBeautyLevel(value[0] ?? 35)}
                />
                <div className="flex justify-between text-xs text-neutral-500">
                  <span>{t("ai.natural")}</span>
                  <span>{t("ai.glamorous")}</span>
                </div>
              </div>

              <div className="space-y-2">
                <div className="text-sm">{t("ai.customPromptLabel")}</div>
                <Textarea
                  value={customPrompt}
                  onChange={(e) => setCustomPrompt(e.target.value)}
                  placeholder={t("ai.customPromptPlaceholder")}
                  className="min-h-[88px] dark:bg-neutral-800 dark:border-neutral-700"
                />
                <div className="flex flex-wrap gap-2">
                  {quickPromptItems.map((item) => (
                    <Button
                      key={item}
                      type="button"
                      size="sm"
                      variant="outline"
                      className="h-8 rounded-full border-primary/30 bg-white/70 px-3 text-xs hover:bg-primary/10 dark:bg-neutral-900/60"
                      onClick={() => handleAppendPrompt(item)}
                    >
                      {item}
                    </Button>
                  ))}
                </div>
              </div>

              <Button
                onClick={() => void handleGenerateHeadshot()}
                disabled={isGenerating}
                className="w-full"
              >
                {isGenerating ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    {t("ai.generating")}
                  </>
                ) : (
                  <>
                    <Sparkles className="h-4 w-4" />
                    {t("ai.generate")}
                  </>
                )}
              </Button>
            </div>

            <div className="space-y-4">
              <div className="space-y-3">
                <h3 className="text-sm font-medium">{t("config.size")}</h3>
                <div className="grid grid-cols-2 gap-4">
                  <div className="relative">
                    <Input
                      value={config.width}
                      onChange={(e) => handleInputChange(e, "width")}
                      onBlur={(e) => handleInputBlur(e, "width")}
                      className="h-9 pr-7 dark:bg-neutral-800 dark:border-neutral-700"
                      min={24}
                      max={200}
                      placeholder={t("config.widthPlaceholder")}
                    />
                    <div className="absolute right-3 top-1/2 -translate-y-1/2 text-sm text-neutral-500 dark:text-neutral-400">
                      W
                    </div>
                  </div>
                  <div className="relative">
                    <Input
                      value={config.height}
                      onChange={(e) => handleInputChange(e, "height")}
                      onBlur={(e) => handleInputBlur(e, "height")}
                      className="h-9 pr-7 dark:bg-neutral-800 dark:border-neutral-700"
                      min={24}
                      max={200}
                      placeholder={t("config.heightPlaceholder")}
                    />
                    <div className="absolute right-3 top-1/2 -translate-y-1/2 text-sm text-neutral-500 dark:text-neutral-400">
                      H
                    </div>
                  </div>
                </div>
              </div>

              <div className="space-y-3">
                <h3 className="text-sm font-medium">{t("config.aspectRatio")}</h3>
                <div className="flex flex-wrap gap-2">
                  {(["1:1", "4:3", "3:4", "16:9", "custom"] as const).map((ratio) => (
                    <Button
                      key={ratio}
                      size="sm"
                      variant={config.aspectRatio === ratio ? "default" : "outline"}
                      onClick={() => {
                        if (ratio === "custom") {
                          handleConfigChange({ aspectRatio: ratio });
                          return;
                        }

                        const height = Math.round(config.width * getRatioMultiplier(ratio));
                        handleConfigChange({ aspectRatio: ratio, height });
                      }}
                    >
                      {ratio === "custom" ? t("config.ratios.custom") : ratio}
                    </Button>
                  ))}
                </div>
              </div>

              <div className="space-y-3">
                <h3 className="text-sm font-medium">{t("config.border-radius")}</h3>
                <div className="flex flex-wrap gap-2">
                  {(["none", "medium", "full", "custom"] as const).map((radius) => (
                    <Button
                      key={radius}
                      size="sm"
                      variant={config.borderRadius === radius ? "default" : "outline"}
                      onClick={() => handleConfigChange({ borderRadius: radius })}
                    >
                      {radius === "none"
                        ? t("config.borderRadius.none")
                        : radius === "medium"
                        ? t("config.borderRadius.medium")
                        : radius === "full"
                        ? t("config.borderRadius.full")
                        : t("config.borderRadius.custom")}
                    </Button>
                  ))}
                </div>

                {config.borderRadius === "custom" && (
                  <Input
                    type="number"
                    value={config.customBorderRadius}
                    onChange={(e) => handleInputChange(e, "customBorderRadius")}
                    onBlur={(e) => handleInputBlur(e, "customBorderRadius")}
                    className="h-9 dark:bg-neutral-800 dark:border-neutral-700"
                    min={0}
                    max={Math.min(config.width, config.height) / 2}
                    placeholder={t("config.borderRadius.customPlaceholder")}
                  />
                )}
              </div>
            </div>
          </div>

          <DrawerFooter>
            <div className="flex gap-2">
              <DrawerClose asChild>
                <Button className="w-full" onClick={handleSave} variant="destructive">
                  {t("actions.close")}
                </Button>
              </DrawerClose>
            </div>
          </DrawerFooter>
        </div>
      </DrawerContent>
    </Drawer>
  );
};

export default PhotoConfigDrawer;
