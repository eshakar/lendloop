"use client";

import { useMutation } from "convex/react";
import type { FunctionArgs, FunctionReference } from "convex/server";
import { ConvexError } from "convex/values";
import { useState } from "react";
import { toast } from "sonner";

// Errors explain what to do next, so they stay up longer than the 4-second default.
const ERROR_TOAST_MS = 8000;

/** ConvexError messages are written for people. Anything else stays generic. */
function errorMessage(error: unknown): string {
  if (error instanceof ConvexError && typeof error.data === "string") return error.data;
  return "Something went wrong. Please try again.";
}

/**
 * Wraps a mutation with a pending state and a toast for success or failure.
 * `run` resolves to true if the change was saved.
 */
export function useToastMutation<Mutation extends FunctionReference<"mutation">>(
  mutation: Mutation,
  successMessage: string,
) {
  const mutate = useMutation(mutation) as (args: FunctionArgs<Mutation>) => Promise<unknown>;
  const [isPending, setIsPending] = useState(false);

  async function run(args: FunctionArgs<Mutation>): Promise<boolean> {
    setIsPending(true);
    try {
      await mutate(args);
      toast.success(successMessage);
      return true;
    } catch (error) {
      toast.error(errorMessage(error), { duration: ERROR_TOAST_MS });
      return false;
    } finally {
      setIsPending(false);
    }
  }

  return { run, isPending };
}
