import type { Status } from "@/lib/ration-desk";

/** What the screens show for each status. The code keeps not_eligible. */
export const STATUS_LABEL: Record<Status, string> = {
  eligible: "eligible",
  review: "review",
  not_eligible: "not eligible",
};
