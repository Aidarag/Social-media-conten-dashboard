import type { Account, Idea, StoryReminder } from "./types";

function escapeICS(text: string): string {
  return text
    .replace(/\\/g, "\\\\")
    .replace(/\n/g, "\\n")
    .replace(/,/g, "\\,")
    .replace(/;/g, "\\;");
}

function formatICSDate(dateStr: string, timeStr?: string | null): string {
  const compactDate = dateStr.replace(/-/g, "");
  if (timeStr && /^\d{2}:\d{2}$/.test(timeStr)) {
    const compactTime = timeStr.replace(":", "") + "00";
    return `${compactDate}T${compactTime}`;
  }
  return compactDate;
}

export function generateICSExport(params: {
  ideas: Idea[];
  stories: StoryReminder[];
  accounts: Account[];
  referenceDate: string;
}): string {
  const accountMap = new Map(params.accounts.map((a) => [a.id, a.name]));
  const lines: string[] = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Imflow//Creator Planner//EN",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    "X-WR-CALNAME:imflow. Content & Story Plan",
  ];

  const stamp = new Date().toISOString().replace(/[-:]/g, "").slice(0, 15) + "Z";

  for (const idea of params.ideas) {
    if (!idea.scheduledDate) continue;
    const accountName = idea.accountId ? accountMap.get(idea.accountId) ?? "Account" : "Unassigned";
    const summary = `[${accountName}] ${idea.title}`;
    const descParts = [
      `Status: ${idea.status}`,
      idea.format ? `Format: ${idea.format}` : "",
      idea.description ? `Summary: ${idea.description}` : "",
      idea.hook ? `Hook: ${idea.hook}` : "",
    ].filter(Boolean);

    lines.push("BEGIN:VEVENT");
    lines.push(`UID:imflow-idea-${idea.id}@imflow.local`);
    lines.push(`DTSTAMP:${stamp}`);
    if (idea.scheduledTime) {
      lines.push(`DTSTART:${formatICSDate(idea.scheduledDate, idea.scheduledTime)}`);
    } else {
      lines.push(`DTSTART;VALUE=DATE:${formatICSDate(idea.scheduledDate)}`);
    }
    lines.push(`SUMMARY:${escapeICS(summary)}`);
    lines.push(`DESCRIPTION:${escapeICS(descParts.join("\n"))}`);
    lines.push("END:VEVENT");
  }

  for (const story of params.stories) {
    if (story.dismissed) continue;
    const accountName = story.accountId
      ? accountMap.get(story.accountId) ?? "Story"
      : "Stories";
    const startDate = story.snoozedUntil || params.referenceDate;
    const rrule =
      story.cadence === "daily"
        ? "RRULE:FREQ=DAILY"
        : story.cadence === "weekdays"
        ? "RRULE:FREQ=WEEKLY;BYDAY=MO,TU,WE,TH,FR"
        : "RRULE:FREQ=WEEKLY";

    lines.push("BEGIN:VEVENT");
    lines.push(`UID:imflow-story-${story.id}@imflow.local`);
    lines.push(`DTSTAMP:${stamp}`);
    lines.push(`DTSTART:${formatICSDate(startDate, story.preferredTime || "10:00")}`);
    lines.push(rrule);
    lines.push(`SUMMARY:${escapeICS(`[Story · ${accountName}] ${story.title}`)}`);
    lines.push(`DESCRIPTION:${escapeICS("Lightweight Imflow story reminder")}`);
    lines.push("END:VEVENT");
  }

  lines.push("END:VCALENDAR");
  return lines.join("\r\n");
}
