import Link from "next/link";

import { publicCampaignPath } from "@/components/public/public-links";
import { getCampaignSummaryLine, getCompensationLabel } from "@/lib/jobs";
import { Campaign } from "@/types/jobs";

type JobDetailProps = {
  job: Campaign | null;
  onBack?: () => void;
  totalMatches: number;
};

export function JobDetail({ job, onBack, totalMatches }: JobDetailProps) {
  if (!job) {
    return (
      <div className="surface rounded-[2rem] p-10 text-center opacity-60 lg:flex lg:h-full lg:min-h-0 lg:flex-col">
        <p className="font-display text-2xl font-semibold text-fg">No campaigns matched those filters.</p>
        <p className="mt-3 text-sm leading-7 text-fg-muted">
          Try broadening the description search or resetting a few filter selections.
        </p>
      </div>
    );
  }

  const deadlineFormatted = new Date(job.deadline).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });

  return (
    <article className="surface rounded-[2rem] p-6 lg:flex lg:h-full lg:min-h-0 lg:flex-col lg:overflow-hidden lg:p-8">
      {onBack ? (
        <div className="mb-5 flex items-center justify-between border-b border-line pb-4 lg:hidden">
          <button
            type="button"
            onClick={onBack}
            className="rounded-full border border-line px-4 py-2 text-sm font-semibold text-fg transition hover:border-line-strong hover:bg-tile"
          >
            Back to campaigns
          </button>
          <span className="text-xs font-semibold uppercase tracking-[0.2em] text-fg-subtle">{totalMatches} matched</span>
        </div>
      ) : null}

      <div className="flex flex-wrap items-start justify-between gap-5">
        <div className="max-w-3xl">
          <p className="text-sm font-semibold uppercase tracking-[0.24em] text-brand-fg">
            {job.brand_categories[0] ?? "Brand"}
          </p>
          <h2 className="mt-3 font-display text-3xl font-semibold tracking-tight text-fg sm:text-4xl">
            {job.brand_name}
          </h2>
          <p className="mt-1 text-lg font-medium text-fg-muted">{job.title}</p>
          <p className="mt-2 text-base text-fg-muted">{getCampaignSummaryLine(job)}</p>
          <Link href={publicCampaignPath(job.id)} className="mt-3 inline-flex min-h-11 items-center text-sm font-semibold text-brand-fg hover:underline">
            Open campaign page and apply →
          </Link>
        </div>

        <div className="rounded-[1.5rem] bg-tile px-5 py-4">
          <p className="text-xs font-semibold uppercase tracking-[0.22em] text-fg-muted">Compensation</p>
          <p className="mt-2 text-xl font-bold text-fg">{getCompensationLabel(job.compensation_type)}</p>
          {job.compensation_details ? (
            <p className="mt-1 text-sm text-fg-muted">{job.compensation_details}</p>
          ) : null}
        </div>
      </div>

      <div className="mt-8 grid gap-3 sm:grid-cols-3">
        <div className="rounded-2xl bg-transparent px-4 py-4">
          <p className="text-xs font-semibold uppercase tracking-[0.22em] text-fg-muted">Interested</p>
          <p className="mt-2 text-lg font-semibold text-fg">{job.interested_count} creators</p>
        </div>
        <div className="rounded-2xl bg-transparent px-4 py-4">
          <p className="text-xs font-semibold uppercase tracking-[0.22em] text-fg-muted">Deadline</p>
          <p className="mt-2 text-lg font-semibold text-fg">{deadlineFormatted}</p>
        </div>
        <div className="rounded-2xl bg-transparent px-4 py-4">
          <p className="text-xs font-semibold uppercase tracking-[0.22em] text-fg-muted">Creators needed</p>
          <p className="mt-2 text-lg font-semibold text-fg">{job.creators_needed}</p>
        </div>
      </div>

      <div className="mt-8 flex flex-wrap gap-2">
        {job.content_types.map((type) => (
          <span
            key={type}
            className="surface rounded-full px-3 py-1 text-xs font-semibold text-fg-muted"
          >
            {type}
          </span>
        ))}
      </div>

      <div className="mt-8 border-t border-line pt-8 lg:min-h-0 lg:flex-1 lg:overflow-y-auto lg:pr-2">
        <p className="text-sm font-semibold uppercase tracking-[0.24em] text-fg-subtle">Campaign brief</p>
        <div className="mt-4 space-y-5 text-sm leading-7 text-fg-muted">
          {job.description.split("\n\n").map((paragraph, index) => (
            <p key={`${job.id}-p-${index}`}>{paragraph}</p>
          ))}
        </div>
      </div>
    </article>
  );
}

