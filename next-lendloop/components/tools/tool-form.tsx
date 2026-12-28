"use client";

import { useRouter } from "next/navigation";
import type { FormEvent } from "react";
import { LinkButton } from "@/components/app/link-button";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { Textarea } from "@/components/ui/textarea";
import { api } from "@/convex/_generated/api";
import { useToastMutation } from "@/lib/use-toast-mutation";
import type { Tool } from "./tool-card";
import {
  capitalize,
  CATEGORIES,
  type Category,
  type Condition,
  CONDITIONS,
} from "./tool-options";

/** Adds a tool, or edits the one passed in. */
export function ToolForm({ tool }: { tool?: Tool }) {
  const router = useRouter();
  const create = useToastMutation(api.tools.create, "Tool added");
  const update = useToastMutation(api.tools.update, "Changes saved");
  const isPending = create.isPending || update.isPending;

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const fields = {
      name: String(form.get("name")),
      category: form.get("category") as Category,
      condition: form.get("condition") as Condition,
      description: String(form.get("description")),
    };
    const isSaved = tool
      ? await update.run({ toolId: tool._id, ...fields })
      : await create.run(fields);
    if (isSaved) router.push("/listings");
  }

  return (
    <form
      onSubmit={submit}
      className="mx-auto grid max-w-2xl gap-5 rounded-lg border bg-card p-5 sm:p-6"
    >
      <div className="grid gap-1.5">
        <Label htmlFor="name">Tool name</Label>
        <Input
          id="name"
          name="name"
          defaultValue={tool?.name}
          required
          maxLength={80}
          aria-describedby="name-hint"
        />
        <p id="name-hint" className="text-sm text-muted-foreground">
          The name and category also appear on the public page.
        </p>
      </div>
      <div className="grid gap-5 sm:grid-cols-2 sm:gap-4">
        <div className="grid gap-1.5">
          <Label htmlFor="category">Category</Label>
          <NativeSelect
            id="category"
            name="category"
            defaultValue={tool?.category ?? CATEGORIES[0]}
            className="w-full"
          >
            {CATEGORIES.map((option) => (
              <NativeSelectOption key={option} value={option}>
                {capitalize(option)}
              </NativeSelectOption>
            ))}
          </NativeSelect>
        </div>
        <div className="grid gap-1.5">
          <Label htmlFor="condition">Condition</Label>
          <NativeSelect
            id="condition"
            name="condition"
            defaultValue={tool?.condition ?? "good"}
            className="w-full"
          >
            {CONDITIONS.map((option) => (
              <NativeSelectOption key={option} value={option}>
                {capitalize(option)}
              </NativeSelectOption>
            ))}
          </NativeSelect>
        </div>
      </div>
      <div className="grid gap-1.5">
        <Label htmlFor="description">Description (optional)</Label>
        <Textarea
          id="description"
          name="description"
          defaultValue={tool?.description}
          maxLength={500}
          rows={3}
        />
      </div>
      <div className="flex justify-end gap-2 border-t pt-5">
        <LinkButton href="/listings" variant="outline" size="lg">
          Cancel
        </LinkButton>
        <Button type="submit" size="lg" disabled={isPending}>
          {isPending ? "Saving..." : "Save tool"}
        </Button>
      </div>
    </form>
  );
}
