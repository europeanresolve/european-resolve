"use client";

import type { Activity } from "@/lib/work";

export type CarouselLabels = {
  heading: string;
  intro: string;
  allActivities: string;
  previous: string;
  next: string;
  progress: string;
};

export const ActivityCarousel = (_props: {
  initial: Activity[];
  labels: CarouselLabels;
}) => null;
