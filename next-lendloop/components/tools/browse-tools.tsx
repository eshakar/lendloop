"use client";

import { useQuery } from "convex/react";
import { useState } from "react";
import { EmptyState, LoadingState } from "@/components/app/states";
import { api } from "@/convex/_generated/api";
import { CategoryFilter } from "./category-filter";
import { RequestDialog } from "./request-dialog";
import { ToolCard } from "./tool-card";
import type { Category } from "./tool-options";

export function BrowseTools() {
  const [category, setCategory] = useState<Category>();
  const tools = useQuery(api.tools.list, category ? { category } : {});

  return (
    <div className="space-y-6">
      <CategoryFilter selected={category} onSelect={setCategory} />

      {tools === undefined ? (
        <LoadingState />
      ) : tools.length === 0 ? (
        <EmptyState
          title={category ? `No ${category} listed` : "No tools listed yet"}
          description={
            category
              ? "Try another category."
              : "Add something you own under My listings, and your neighbors can borrow it."
          }
        />
      ) : (
        <ul className="grid gap-4 lg:grid-cols-2">
          {tools.map((tool) => (
            <ToolCard key={tool._id} tool={tool}>
              {tool.isMine ? (
                <p className="text-sm text-muted-foreground">Your listing</p>
              ) : (
                <RequestDialog tool={tool} />
              )}
            </ToolCard>
          ))}
        </ul>
      )}
    </div>
  );
}
