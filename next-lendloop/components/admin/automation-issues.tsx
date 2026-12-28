"use client";

import { useQuery } from "convex/react";
import type { FunctionReturnType } from "convex/server";
import { EmptyState, LoadingState } from "@/components/app/states";
import { Badge } from "@/components/ui/badge";
import { api } from "@/convex/_generated/api";
import { formatDateTime } from "@/lib/format-date";

type Issue = FunctionReturnType<typeof api.admin.listAutomationIssues>[number];
type EventType = Extract<Issue, { kind: "notification" }>["eventType"];

const EVENT_NAMES: Record<EventType, string> = {
  "loan.created": "request",
  "loan.approved": "approval",
  "loan.declined": "decline",
  "loan.cancelled": "cancellation",
  "loan.returned": "return",
};

export function AutomationIssues() {
  const issues = useQuery(api.admin.listAutomationIssues, {});

  if (issues === undefined) return <LoadingState />;
  if (issues.length === 0) {
    return (
      <EmptyState
        title="Nothing has failed"
        description="Notifications, reminders and workflows that fail appear here."
      />
    );
  }

  return (
    <ul className="divide-y rounded-lg border bg-card">
      {issues.map((issue) => (
        <IssueRow key={issue._id} issue={issue} />
      ))}
    </ul>
  );
}

function IssueRow({ issue }: { issue: Issue }) {
  const isRetrying = issue.kind === "notification" && issue.isRetrying;
  return (
    <li className="flex items-start justify-between gap-3 p-4">
      <div className="min-w-0 space-y-1">
        <p className="font-semibold break-words">{issueTitle(issue)}</p>
        <p className="text-sm break-words">{issue.detail}</p>
        <p className="font-mono text-sm text-muted-foreground">{formatDateTime(issue.at)}</p>
      </div>
      <Badge variant={isRetrying ? "warning" : "danger"}>{isRetrying ? "Retrying" : "Failed"}</Badge>
    </li>
  );
}

function issueTitle(issue: Issue): string {
  switch (issue.kind) {
    case "notification":
      return `Notification: ${issue.toolName} ${EVENT_NAMES[issue.eventType]}`;
    case "reminder":
      return `Overdue reminder: ${issue.toolName}`;
    case "workflow":
      return `Workflow: ${issue.workflowName}`;
  }
}
