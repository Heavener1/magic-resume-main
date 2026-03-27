import React from "react";
import { useTranslations } from "@/i18n/compat/client";
import { Braces, FileText, Loader2, Type, Wand2 } from "lucide-react";
import { PdfIcon } from "@/components/shared/icons/PdfIcon";
import { cn } from "@/lib/utils";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";

interface ImportResumeDialogProps {
  open: boolean;
  isImporting: boolean;
  onOpenChange: (open: boolean) => void;
  jsonFileInputRef: React.RefObject<HTMLInputElement>;
  pdfFileInputRef: React.RefObject<HTMLInputElement>;
  wordFileInputRef: React.RefObject<HTMLInputElement>;
  onJsonFileChange: (event: React.ChangeEvent<HTMLInputElement>) => void;
  onPdfFileChange: (event: React.ChangeEvent<HTMLInputElement>) => void;
  onWordFileChange: (event: React.ChangeEvent<HTMLInputElement>) => void;
  textImportOpen: boolean;
  textImportValue: string;
  autoPolishText: boolean;
  onTextImportOpenChange: (open: boolean) => void;
  onTextImportValueChange: (value: string) => void;
  onAutoPolishTextChange: (checked: boolean) => void;
  onOpenTextImport: () => void;
  onSubmitTextImport: () => void;
}

export const ImportResumeDialog = ({
  open,
  isImporting,
  onOpenChange,
  jsonFileInputRef,
  pdfFileInputRef,
  wordFileInputRef,
  onJsonFileChange,
  onPdfFileChange,
  onWordFileChange,
  textImportOpen,
  textImportValue,
  autoPolishText,
  onTextImportOpenChange,
  onTextImportValueChange,
  onAutoPolishTextChange,
  onOpenTextImport,
  onSubmitTextImport,
}: ImportResumeDialogProps) => {
  const t = useTranslations();

  return (
    <>
      <input
        ref={jsonFileInputRef}
        type="file"
        accept=".json,application/json"
        className="hidden"
        onChange={onJsonFileChange}
      />
      <input
        ref={pdfFileInputRef}
        type="file"
        accept=".pdf,application/pdf"
        className="hidden"
        onChange={onPdfFileChange}
      />
      <input
        ref={wordFileInputRef}
        type="file"
        accept=".doc,.docx,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
        className="hidden"
        onChange={onWordFileChange}
      />

      <Dialog
        open={open}
        onOpenChange={(nextOpen) => {
          if (isImporting) return;
          onOpenChange(nextOpen);
        }}
      >
        <DialogContent className="sm:max-w-[480px]">
          <DialogHeader>
            <DialogTitle>{t("dashboard.resumes.importDialog.title")}</DialogTitle>
            <DialogDescription>
            </DialogDescription>
          </DialogHeader>

          <div className="grid gap-4 py-4">
            <button
              type="button"
              disabled={isImporting}
              className={cn(
                "group relative flex w-full items-start gap-4 rounded-xl border border-border/50 bg-card p-4 text-left transition-all duration-200",
                "hover:border-primary/50 hover:bg-accent/50 hover:shadow-md",
                "active:scale-[0.98]",
                "disabled:opacity-60 disabled:cursor-not-allowed disabled:active:scale-100"
              )}
              onClick={() => jsonFileInputRef.current?.click()}
            >
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg bg-blue-500/10 text-blue-600 transition-colors group-hover:bg-blue-500/20 dark:bg-blue-500/20 dark:text-blue-400">
                <Braces className="h-6 w-6" />
              </div>
              <div className="flex flex-col gap-1">
                <p className="font-semibold text-foreground leading-none">
                  {t("dashboard.resumes.importDialog.jsonTitle")}
                </p>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  {t("dashboard.resumes.importDialog.jsonDescription")}
                </p>
              </div>
            </button>

            <button
              type="button"
              disabled={isImporting}
              className={cn(
                "group relative flex w-full items-start gap-4 rounded-xl border border-border/50 bg-card p-4 text-left transition-all duration-200",
                "hover:border-primary/50 hover:bg-accent/50 hover:shadow-md",
                "active:scale-[0.98]",
                "disabled:opacity-60 disabled:cursor-not-allowed disabled:active:scale-100"
              )}
              onClick={() => pdfFileInputRef.current?.click()}
            >
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg bg-red-500/10 text-red-600 transition-colors group-hover:bg-red-500/20 dark:bg-red-500/20 dark:text-red-400">
                <PdfIcon className="h-6 w-6" />
              </div>
              <div className="flex flex-col gap-1">
                <p className="font-semibold text-foreground leading-none">
                  {t("dashboard.resumes.importDialog.pdfTitle")}
                </p>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  {t("dashboard.resumes.importDialog.pdfDescription")}
                </p>
              </div>
            </button>

            <button
              type="button"
              disabled={isImporting}
              className={cn(
                "group relative flex w-full items-start gap-4 rounded-xl border border-border/50 bg-card p-4 text-left transition-all duration-200",
                "hover:border-primary/50 hover:bg-accent/50 hover:shadow-md",
                "active:scale-[0.98]",
                "disabled:opacity-60 disabled:cursor-not-allowed disabled:active:scale-100"
              )}
              onClick={() => wordFileInputRef.current?.click()}
            >
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg bg-sky-500/10 text-sky-600 transition-colors group-hover:bg-sky-500/20 dark:bg-sky-500/20 dark:text-sky-400">
                <FileText className="h-6 w-6" />
              </div>
              <div className="flex flex-col gap-1">
                <p className="font-semibold text-foreground leading-none">
                  {t("dashboard.resumes.importDialog.wordTitle")}
                </p>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  {t("dashboard.resumes.importDialog.wordDescription")}
                </p>
              </div>
            </button>

            <button
              type="button"
              disabled={isImporting}
              className={cn(
                "group relative flex w-full items-start gap-4 rounded-xl border border-border/50 bg-card p-4 text-left transition-all duration-200",
                "hover:border-primary/50 hover:bg-accent/50 hover:shadow-md",
                "active:scale-[0.98]",
                "disabled:opacity-60 disabled:cursor-not-allowed disabled:active:scale-100"
              )}
              onClick={onOpenTextImport}
            >
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg bg-emerald-500/10 text-emerald-600 transition-colors group-hover:bg-emerald-500/20 dark:bg-emerald-500/20 dark:text-emerald-400">
                <Type className="h-6 w-6" />
              </div>
              <div className="flex flex-col gap-1">
                <p className="font-semibold text-foreground leading-none">
                  {t("dashboard.resumes.importDialog.textTitle")}
                </p>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  {t("dashboard.resumes.importDialog.textDescription")}
                </p>
              </div>
            </button>
          </div>

          {isImporting && (
            <DialogFooter className="sm:justify-start">
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <Loader2 className="h-4 w-4 animate-spin text-primary" />
                {t("dashboard.resumes.importDialog.importing")}
              </div>
            </DialogFooter>
          )}
        </DialogContent>
      </Dialog>

      <Dialog
        open={textImportOpen}
        onOpenChange={(nextOpen) => {
          if (isImporting) return;
          onTextImportOpenChange(nextOpen);
        }}
      >
        <DialogContent className="sm:max-w-[560px]">
          <DialogHeader>
            <DialogTitle>{t("dashboard.resumes.importDialog.textDialogTitle")}</DialogTitle>
            <DialogDescription>
              {t("dashboard.resumes.importDialog.textDialogDescription")}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-2">
            <Textarea
              value={textImportValue}
              onChange={(event) => onTextImportValueChange(event.target.value)}
              placeholder={t("dashboard.resumes.importDialog.textPlaceholder")}
              className="min-h-[240px] resize-y"
            />

            <div className="rounded-xl border border-border/50 bg-muted/30 p-4">
              <div className="flex items-start justify-between gap-4">
                <div className="space-y-1">
                  <Label
                    htmlFor="resume-text-auto-polish"
                    className="flex items-center gap-2 text-sm font-medium"
                  >
                    <Wand2 className="h-4 w-4 text-primary" />
                    {t("dashboard.resumes.importDialog.autoPolishLabel")}
                  </Label>
                  <p className="text-sm text-muted-foreground">
                    {t("dashboard.resumes.importDialog.autoPolishDescription")}
                  </p>
                </div>
                <Switch
                  id="resume-text-auto-polish"
                  checked={autoPolishText}
                  onCheckedChange={onAutoPolishTextChange}
                  disabled={isImporting}
                />
              </div>
            </div>
          </div>

          <DialogFooter className="gap-2 sm:justify-end">
            <button
              type="button"
              className="inline-flex h-10 items-center justify-center rounded-md border border-input bg-background px-4 py-2 text-sm font-medium transition-colors hover:bg-accent hover:text-accent-foreground disabled:pointer-events-none disabled:opacity-50"
              onClick={() => onTextImportOpenChange(false)}
              disabled={isImporting}
            >
              {t("common.cancel")}
            </button>
            <button
              type="button"
              className="inline-flex h-10 items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90 disabled:pointer-events-none disabled:opacity-50"
              onClick={onSubmitTextImport}
              disabled={isImporting || !textImportValue.trim()}
            >
              {isImporting ? (
                <span className="flex items-center gap-2">
                  <Loader2 className="h-4 w-4 animate-spin" />
                  {t("dashboard.resumes.importDialog.importing")}
                </span>
              ) : (
                t("dashboard.resumes.importDialog.textSubmit")
              )}
            </button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
};
