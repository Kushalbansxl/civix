import { NotFoundState } from "@/components/shared/not-found-state";

/**
 * notFound() called by a page in this group (e.g. /issues/[id]). The
 * (public) layout around it already renders the header and footer, so this
 * is only the body; using the root not-found page here showed them twice.
 */
export default function PublicNotFound() {
  return (
    <main className="flex flex-1 flex-col">
      <NotFoundState />
    </main>
  );
}
