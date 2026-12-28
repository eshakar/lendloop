"use client";

import { type FormEvent, useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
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
export function ToolFormDialog({ tool }: { tool?: Tool }) {
  const [isOpen, setIsOpen] = useState(false);
  const create = useToastMutation(api.tools.create, "Tool listed");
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
    if (isSaved) setIsOpen(false);
  }

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      {tool ? (
        <DialogTrigger render={<Button variant="outline" aria-label={`Edit ${tool.name}`} />}>
          Edit
        </DialogTrigger>
      ) : (
        <DialogTrigger render={<Button size="lg" />}>List a tool</DialogTrigger>
      )}
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{tool ? `Edit ${tool.name}` : "List a tool"}</DialogTitle>
          <DialogDescription>
            The name and category also appear on the public page.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className="grid gap-4">
          <div className="grid gap-1.5">
            <Label htmlFor="name">Name</Label>
            <Input id="name" name="name" defaultValue={tool?.name} required maxLength={80} />
          </div>
          <div className="grid grid-cols-2 gap-3">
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
              aria-describedby="description-hint"
            />
            <p id="description-hint" className="text-sm text-muted-foreground">
              What is included, and anything to watch out for. Up to 500 characters.
            </p>
          </div>
          <DialogFooter>
            <Button type="submit" size="lg" disabled={isPending}>
              {isPending ? "Saving..." : tool ? "Save changes" : "List tool"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
