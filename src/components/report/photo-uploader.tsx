"use client";

import { useEffect, useRef, useState, type DragEvent } from "react";
import { CircleAlert, ImagePlus, RotateCcw, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Spinner } from "@/components/ui/spinner";
import { compressImage } from "@/lib/images/compress";
import {
  ALLOWED_IMAGE_TYPES,
  formatBytes,
  IMAGE_ACCEPT,
  MAX_IMAGES_PER_ISSUE,
  MAX_SOURCE_BYTES,
} from "@/lib/uploads";
import { cn } from "@/lib/utils";

type Photo = {
  id: string;
  file: File;
  previewUrl: string;
  status: "processing" | "uploading" | "done" | "error";
  progress: number;
  token?: string;
  error?: string;
};

export type PhotoUploaderState = {
  /** Signed tokens of successfully uploaded photos, in display order. */
  tokens: string[];
  /** True while any photo is still compressing or uploading. */
  busy: boolean;
};

type PhotoUploaderProps = {
  onChange: (state: PhotoUploaderState) => void;
  invalid?: boolean;
  disabled?: boolean;
};

/** Uploads one compressed photo with progress (fetch can't report upload progress). */
function uploadPhoto(blob: Blob, onProgress: (percent: number) => void) {
  return new Promise<{ token: string }>((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("POST", "/api/uploads");
    xhr.responseType = "json";
    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable) onProgress(Math.round((event.loaded / event.total) * 100));
    };
    xhr.onload = () => {
      if (xhr.status === 201) resolve(xhr.response as { token: string });
      else reject(new Error(xhr.response?.error?.message ?? "Upload failed. Please try again."));
    };
    xhr.onerror = () => reject(new Error("Network error. Check your connection and try again."));

    const body = new FormData();
    body.append("file", blob, "photo.jpg");
    xhr.send(body);
  });
}

export function PhotoUploader({ onChange, invalid, disabled }: PhotoUploaderProps) {
  const [photos, setPhotos] = useState<Photo[]>([]);
  const [dragging, setDragging] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const photosRef = useRef(photos);

  // Report the uploaded tokens / busy state to the parent form.
  useEffect(() => {
    photosRef.current = photos;
    onChange({
      tokens: photos.flatMap((photo) => (photo.status === "done" && photo.token ? [photo.token] : [])),
      busy: photos.some((photo) => photo.status === "processing" || photo.status === "uploading"),
    });
  }, [photos, onChange]);

  // Free preview memory when the component goes away.
  useEffect(() => () => photosRef.current.forEach((photo) => URL.revokeObjectURL(photo.previewUrl)), []);

  const update = (id: string, patch: Partial<Photo>) =>
    setPhotos((current) => current.map((photo) => (photo.id === id ? { ...photo, ...patch } : photo)));

  async function process(photo: Photo) {
    update(photo.id, { status: "processing", progress: 0, error: undefined });
    try {
      const blob = await compressImage(photo.file);
      update(photo.id, { status: "uploading" });
      const { token } = await uploadPhoto(blob, (progress) => update(photo.id, { progress }));
      update(photo.id, { status: "done", progress: 100, token });
    } catch (error) {
      update(photo.id, {
        status: "error",
        error: error instanceof Error ? error.message : "Upload failed.",
      });
    }
  }

  function addFiles(fileList: FileList | null) {
    if (!fileList) return;
    setNotice(null);
    const room = MAX_IMAGES_PER_ISSUE - photos.length;
    const accepted: Photo[] = [];
    const problems: string[] = [];

    for (const file of Array.from(fileList)) {
      if (accepted.length >= room) {
        problems.push(`You can add up to ${MAX_IMAGES_PER_ISSUE} photos.`);
        break;
      }
      if (!(ALLOWED_IMAGE_TYPES as readonly string[]).includes(file.type)) {
        problems.push(`${file.name}: only JPG, PNG and WEBP photos are allowed.`);
        continue;
      }
      if (file.size > MAX_SOURCE_BYTES) {
        problems.push(`${file.name}: photos must be under ${formatBytes(MAX_SOURCE_BYTES)}.`);
        continue;
      }
      accepted.push({
        id: crypto.randomUUID(),
        file,
        previewUrl: URL.createObjectURL(file),
        status: "processing",
        progress: 0,
      });
    }

    if (problems.length) setNotice(problems.join(" "));
    if (accepted.length === 0) return;
    setPhotos((current) => [...current, ...accepted]);
    accepted.forEach((photo) => void process(photo));
  }

  function remove(photo: Photo) {
    setPhotos((current) => current.filter((item) => item.id !== photo.id));
    URL.revokeObjectURL(photo.previewUrl);
    // Tidy up the stored file; harmless if it fails (cleanup job can catch orphans).
    if (photo.token) {
      void fetch("/api/uploads", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token: photo.token }),
      }).catch(() => undefined);
    }
  }

  function onDrop(event: DragEvent) {
    event.preventDefault();
    setDragging(false);
    if (!disabled) addFiles(event.dataTransfer.files);
  }

  const canAdd = photos.length < MAX_IMAGES_PER_ISSUE && !disabled;

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {photos.map((photo, index) => (
          <figure key={photo.id} className="group relative aspect-[4/3] overflow-hidden rounded-xl border bg-muted">
            {/* eslint-disable-next-line @next/next/no-img-element -- local blob preview */}
            <img src={photo.previewUrl} alt={`Photo ${index + 1}`} className="size-full object-cover" />

            {(photo.status === "processing" || photo.status === "uploading") && (
              <div className="absolute inset-0 grid place-items-center bg-black/40 p-4">
                <div className="w-full space-y-2 text-center text-xs font-medium text-white">
                  <Spinner className="mx-auto" />
                  <p>{photo.status === "processing" ? "Preparing…" : `Uploading ${photo.progress}%`}</p>
                  {photo.status === "uploading" && <Progress value={photo.progress} className="h-1 bg-white/30" />}
                </div>
              </div>
            )}

            {photo.status === "error" && (
              <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-black/60 p-3 text-center text-xs text-white">
                <CircleAlert className="size-5" aria-hidden />
                <p className="line-clamp-3">{photo.error}</p>
                <Button type="button" size="xs" variant="secondary" onClick={() => void process(photo)}>
                  <RotateCcw aria-hidden /> Retry
                </Button>
              </div>
            )}

            {index === 0 && photo.status === "done" && (
              <span className="absolute bottom-2 left-2 rounded-md bg-black/55 px-1.5 py-0.5 text-[11px] font-medium text-white">
                Cover photo
              </span>
            )}

            <Button
              type="button"
              size="icon-xs"
              variant="secondary"
              onClick={() => remove(photo)}
              disabled={disabled}
              className="absolute top-2 right-2 rounded-full shadow"
              aria-label={`Remove photo ${index + 1}`}
            >
              <X aria-hidden />
            </Button>
          </figure>
        ))}

        {canAdd && (
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            onDragOver={(event) => {
              event.preventDefault();
              setDragging(true);
            }}
            onDragLeave={() => setDragging(false)}
            onDrop={onDrop}
            className={cn(
              "flex aspect-[4/3] flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed p-4 text-center text-sm text-muted-foreground transition-colors hover:border-primary/40 hover:bg-primary/5 focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none",
              photos.length === 0 && "col-span-2 aspect-auto py-10 sm:col-span-3",
              dragging && "border-primary bg-primary/5",
              invalid && "border-destructive",
            )}
          >
            <span className="grid size-10 place-items-center rounded-full bg-primary/10 text-primary">
              <ImagePlus className="size-5" aria-hidden />
            </span>
            <span className="font-medium text-foreground">
              {photos.length === 0 ? "Add photos of the problem" : "Add another"}
            </span>
            {photos.length === 0 && (
              <span className="text-xs">
                Tap to take or choose photos, or drag them here · JPG, PNG or WEBP · up to {MAX_IMAGES_PER_ISSUE}
              </span>
            )}
          </button>
        )}
      </div>

      <input
        ref={inputRef}
        type="file"
        accept={IMAGE_ACCEPT}
        multiple
        hidden
        onChange={(event) => {
          addFiles(event.target.files);
          event.target.value = ""; // allow picking the same file again
        }}
      />

      {notice && (
        <p className="text-sm text-amber-700 dark:text-amber-400" role="status">
          {notice}
        </p>
      )}
      <p className="text-xs text-muted-foreground">
        Photos are resized and their hidden metadata (such as GPS and device details) is removed before upload.
      </p>
    </div>
  );
}
