import { ImageOff } from "lucide-react";

type IssuePhotosProps = {
  photos: { id: string; imageUrl: string; width: number | null; height: number | null }[];
  title: string;
};

/** The reporter's photos. Each opens full size in a new tab. */
export function IssuePhotos({ photos, title }: IssuePhotosProps) {
  if (photos.length === 0) {
    return (
      <div className="grid h-32 place-items-center rounded-xl border border-dashed bg-muted text-sm text-muted-foreground">
        <span className="inline-flex items-center gap-2">
          <ImageOff className="size-4" aria-hidden /> No photos
        </span>
      </div>
    );
  }

  return (
    <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3">
      {photos.map((photo, index) => (
        // The first photo is the main one: full width.
        <li key={photo.id} className={index === 0 ? "col-span-full" : undefined}>
          <a
            href={photo.imageUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="block overflow-hidden rounded-xl border bg-muted"
          >
            {/* eslint-disable-next-line @next/next/no-img-element -- user-uploaded content from our storage provider */}
            <img
              src={photo.imageUrl}
              alt={`Photo ${index + 1} of ${photos.length}: ${title}`}
              width={photo.width ?? undefined}
              height={photo.height ?? undefined}
              loading={index === 0 ? "eager" : "lazy"}
              className={index === 0 ? "aspect-video w-full object-cover" : "aspect-square w-full object-cover"}
            />
          </a>
        </li>
      ))}
    </ul>
  );
}
