import type { Metadata } from "next";
import { PageHeader } from "@/components/shared/page-header";

export const metadata: Metadata = { title: "Account deleted", robots: { index: false } };

export default function AccountDeletedPage() {
  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-16 sm:px-6">
      <PageHeader
        title="Your account is deleted"
        description="You're signed out everywhere. Your reports stay, without your name. Thank you for helping to make roads safer."
      />
    </main>
  );
}
