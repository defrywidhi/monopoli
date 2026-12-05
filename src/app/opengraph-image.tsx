import { ImageResponse } from "next/og";
import { ShareCard } from "./share-card";

export const alt = "Monopoli Bank — bankir digital untuk permainan Monopoli";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(<ShareCard />, { ...size });
}
