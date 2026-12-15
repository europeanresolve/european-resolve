// RED stub: replaced in the GREEN commit.
import type { Ref } from "react";
import type { StateLabels } from "@/lib/work-labels";

export function ActivitySkeleton(_p: { label: string }) {
  return null;
}
export function ActivityNotFound(_p: {
  labels: StateLabels;
  headingRef?: Ref<HTMLHeadingElement>;
}) {
  return null;
}
export function ActivityUnavailable(_p: {
  labels: StateLabels;
  onReload: () => void;
  headingRef?: Ref<HTMLHeadingElement>;
}) {
  return null;
}
