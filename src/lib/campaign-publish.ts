const TEXT_FIELDS = ["title", "description", "compensation_type", "compensation_details", "deadline", "reference_doc_url", "reference_doc_name"] as const;
const LIST_FIELDS = ["content_types", "photo_urls"] as const;

/** Keeps only the campaign fields a business may set, with the right types. */
export function campaignFields(raw: unknown): Record<string, unknown> | null {
  if (!raw || typeof raw !== "object") return null;
  const input = raw as Record<string, unknown>;
  const fields: Record<string, unknown> = {};
  for (const key of TEXT_FIELDS) if (typeof input[key] === "string") fields[key] = (input[key] as string).trim();
  for (const key of LIST_FIELDS) {
    if (Array.isArray(input[key])) fields[key] = (input[key] as unknown[]).filter((v): v is string => typeof v === "string");
  }
  fields.creators_needed = Math.max(1, Math.floor(Number(input.creators_needed)) || 1);
  if (!fields.title || !fields.description || !fields.compensation_type || !/^\d{4}-\d{2}-\d{2}$/.test(String(fields.deadline ?? ""))) {
    return null;
  }
  return fields;
}

