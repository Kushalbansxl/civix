import type { Metadata } from "next";
import { PageHeader } from "@/components/shared/page-header";
import { FaqItem } from "@/components/about/faq-item";

// Tab title becomes "About · Roadeport" via the title template in src/app/layout.tsx
export const metadata: Metadata = { title: "About" };

export default function AboutPage() {
  return (
    <main className="mx-auto w-full max-w-3xl space-y-8 px-4 py-16 sm:px-6">
      <PageHeader
        title="About"
        description="Report damaged roads, see what’s been reported near you, and follow each repair until it’s fixed."
      />

      <section className="space-y-3">
        <h2 className="text-xl font-semibold">Why Roadeport exists</h2>

        <p>
          Potholes and broken roads are everywhere, but reporting them is hard
          and you rarely find out if anything was done. Roadeport gives everyone
          one place to report a problem with a photo and its exact location, and
          to see it through to repair.
        </p>
      </section>

      <section className="space-y-3">
        <h2 className="text-xl font-semibold">How it works</h2>
        <p className="text-muted-foreground">
          Making roads safer starts with you.
        </p>

        <ol className="list-decimal space-y-2 pl-5">
          <li>
            <span className="font-semibold">Spot an Issue</span> – Find a
            pothole, damaged road, or other road hazard.
          </li>

          <li>
            <span className="font-semibold">Report It</span> – Upload a photo,
            add a description, and mark its location.
          </li>

          <li>
            <span className="font-semibold">Community Support</span> – Let
            others discover and upvote reported issues.
          </li>

          <li>
            <span className="font-semibold">Track Progress</span> – Follow
            updates as authorities review and address the issue.
          </li>

          <li>
            <span className="font-semibold">See the Change</span> – Check repair
            updates and resolution evidence.
          </li>
        </ol>
      </section>

     <section className="space-y-3">
      <h2 className="text-xl font-semibold">Questions</h2>
      <FaqItem question="How can I report a damaged road?" answer="Simply create an account, upload a photo of the damaged road, add a short description, and mark its location on the map. Your report will be submitted for verification." />

      <FaqItem question="Can I support issues reported by other users?" answer="Yes! You can explore reported issues in your area and upvote existing reports to highlight problems that need attention. This helps authorities identify community priorities."/>

       <FaqItem question="How can I track the status of my report?" answer="You can track your reports on My reports page. Each report displays its current status, from Pending Verification to Resolved, along with updates from authorities."/>
     </section>
    </main>
  );
}
