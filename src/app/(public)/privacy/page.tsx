import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { PageHeader } from "@/components/shared/page-header";
import { env } from "@/server/env";

export const metadata: Metadata = {
  title: "Privacy",
  description: "What Civix stores about you, why, who sees it, and how to delete it.",
};

/** Change this whenever what the page says changes. */
const LAST_UPDATED = "2 January 2027";

/**
 * Every sentence here describes what the code really does. If you store
 * something new, or send data to another company, update this page too.
 */
export default function PrivacyPage() {
  return (
    <main className="mx-auto w-full max-w-3xl space-y-8 px-4 py-16 sm:px-6">
      <PageHeader
        title="Privacy"
        description={`What we store about you, why, and who sees it. Last updated ${LAST_UPDATED}.`}
      />

      {env.DEMO_MODE && (
        <p className="rounded-xl border bg-surface p-4 text-sm">
          <strong>This is the demo site.</strong> Anyone can sign in here as an official or admin and see what you write,
          and everything is erased every night. Please don&apos;t enter anything private.
        </p>
      )}

      <Section title="In short">
        <List>
          <li>We store only what Civix needs to work. We show no ads and never sell your data.</li>
          <li>Your name never appears on public pages.</li>
          <li>Citizens can delete their account themselves, at any time.</li>
        </List>
      </Section>

      <Section title="What we store, and why">
        <List>
          <li>
            <strong>Your name and email</strong>, so you can sign in and officials know who sent a report.
          </li>
          <li>
            <strong>Your password</strong>, scrambled so that nobody can read it, not even us. If you sign in with
            Google, we store your Google account number instead. We never get your Google password.
          </li>
          <li>
            <strong>Your reports</strong>: the text, photos and exact location. Your browser removes hidden details, such
            as GPS data, from a photo before sending it.
          </li>
          <li>
            <strong>Your comments, upvotes, flags, and the reports you follow.</strong>
          </li>
          <li>
            <strong>Your IP address and browser type</strong> when you sign in. We also count requests by IP address or
            email to stop abuse.
          </li>
        </List>
      </Section>

      <Section title="Who sees it">
        <List>
          <li>
            <strong>Everyone</strong> can see a report once an official has verified it, with its photos, location and
            comments. Comments by citizens are signed &quot;Citizen&quot;.
          </li>
          <li>
            <strong>Officials of the responsible authority, and our admins,</strong> also see the name and email of the
            person who sent the report.
          </li>
        </List>
        <p>
          So please don&apos;t put personal details in a report, and avoid faces, number plates and your own home in
          photos.
        </p>
      </Section>

      <Section title="Companies that help us">
        <List>
          <li>
            <strong>Vercel</strong> runs the website, and <strong>Neon</strong> stores the database.
          </li>
          <li>
            <strong>Cloudinary</strong> stores the photos.
          </li>
          <li>
            <strong>OpenStreetMap</strong> provides the map. Your browser loads it directly from them, so they see your
            IP address. We also send them the places you search for or mark.
          </li>
          <li>
            <strong>Google</strong> delivers our emails, and signs you in if you choose &quot;Continue with Google&quot;.
          </li>
        </List>
        <p>They may store data outside your country.</p>
      </Section>

      <Section title="Cookies">
        <p>
          We use one cookie to keep you signed in. Others only remember small things, such as an open or closed menu. None
          of them follow you to other websites.
        </p>
      </Section>

      <Section title="Deleting your account">
        <p>
          Citizens can do it on their{" "}
          <Link href="/profile" className="font-medium text-primary underline-offset-4 hover:underline">
            profile page
          </Link>
          . It immediately erases your name, email, password, Google connection, sign-ins, upvotes, notifications and the
          reports you follow.
        </p>
        <p>
          Your reports and comments stay, without your name, because others rely on them: the road is still broken. If one
          contains something personal, delete the comment first, or write to us about the report. Copies in our
          database&apos;s backups disappear a little later.
        </p>
        <p>An official account belongs to a position, so an admin closes it.</p>
      </Section>

      <Section title="Questions">
        {env.GMAIL_USER ? (
          <p>
            Write to{" "}
            <a
              href={`mailto:${env.GMAIL_USER}`}
              className="font-medium break-words text-primary underline-offset-4 hover:underline"
            >
              {env.GMAIL_USER}
            </a>{" "}
            to ask what we store about you, or to have it corrected or deleted.
          </p>
        ) : (
          <p>This site has no contact address, because it is only a demo.</p>
        )}
      </Section>
    </main>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="space-y-3">
      <h2 className="text-xl font-semibold">{title}</h2>
      {children}
    </section>
  );
}

function List({ children }: { children: ReactNode }) {
  return <ul className="list-disc space-y-2 pl-5">{children}</ul>;
}
