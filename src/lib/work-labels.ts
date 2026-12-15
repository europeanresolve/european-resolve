// RED stub: replaced in the GREEN commit.
export type StateLabels = Record<string, string>;
export type ActivityLabels = Record<string, never>;
export function activityLabels(): ActivityLabels {
  return {};
}
