"use client";

import { useQuery } from "convex/react";
import { useState } from "react";
import { EmptyState, LoadingState } from "@/components/app/states";
import { Label } from "@/components/ui/label";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { api } from "@/convex/_generated/api";
import { RequestDialog } from "./request-dialog";
import { ToolCard } from "./tool-card";
import { capitalize, CATEGORIES, type Category } from "./tool-options";

export function BrowseTools() {
  const [category, setCategory] = useState<Category | "">("");
  const tools = useQuery(api.tools.list, category ? { category } : {});

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-2">
        <Label htmlFor="category-filter">Category</Label>
        <NativeSelect
          id="category-filter"
          value={category}
          onChange={(event) => setCategory(event.target.value as Category | "")}
        >
          <NativeSelectOption value="">All categories</NativeSelectOption>
          {CATEGORIES.map((option) => (
            <NativeSelectOption key={option} value={option}>
              {capitalize(option)}
            </NativeSelectOption>
          ))}
        </NativeSelect>
      </div>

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
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {tools.map((tool) => (
            <ToolCard key={tool._id} tool={tool}>
              {tool.isMine ? (
                <p className="text-muted-foreground">This is your listing</p>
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
