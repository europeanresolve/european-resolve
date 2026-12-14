export type ShareLabels = {
  label: string;
  whatsapp: string;
  linkedin: string;
  facebook: string;
  bluesky: string;
  email: string;
  copy: string;
  copied: string;
  copyFailed: string;
};

export type ShareTarget = { key: string; href: string; external: boolean };

export const shareTargets = (_title: string, _url: string): ShareTarget[] => [];

export const ShareLinks = (_props: {
  title: string;
  url: string;
  labels: ShareLabels;
}) => null;
