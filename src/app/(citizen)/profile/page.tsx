import type { Metadata } from "next";
import { DeleteAccount } from "@/components/account/delete-account";
import { PageHeader } from "@/components/shared/page-header";
import { Card, CardContent } from "@/components/ui/card";
import { ROLE_LABELS } from "@/lib/constants";

import {requireUser } from "@/server/auth/session";
import { hasPassword, mayDeleteAccount } from "@/server/services/account";

export const metadata: Metadata = { title: "Profile" };


export default async function ProfilePage() {
  
  const user =  await requireUser();

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <PageHeader title="Your profile" description="Your account details." />

      <Card>
        <CardContent>
          <dl className="grid gap-4 sm:grid-cols-[8rem_1fr]">
            <dt className="text-sm text-muted-foreground">Name</dt>
            <dd className="font-medium">{user.name}</dd>

            <dt className="text-sm text-muted-foreground">Email</dt>
            <dd className="font-medium">{user.email}</dd>

            <dt className="text-sm text-muted-foreground">Account type</dt>
            <dd className="font-medium">{ROLE_LABELS[user.role]}</dd>
          </dl>
        </CardContent>
      </Card>

      {mayDeleteAccount(user) && <DeleteAccount hasPassword={await hasPassword(user.id)} />}
    </div>
  );
}