import { connection } from "next/server";

import { isDeliveryConfigured } from "@/lib/server/delivery";
import { isLiveSchedulingEnabled } from "@/lib/server/scheduling";

export type StatusResponse = {
  booking: { mode: "live" | "request"; accepting: boolean };
  contact: { accepting: boolean };
};

export async function GET() {
  await connection();
  const live = isLiveSchedulingEnabled();
  const delivery = isDeliveryConfigured();
  const status: StatusResponse = {
    booking: { mode: live ? "live" : "request", accepting: live || delivery },
    contact: { accepting: delivery },
  };
  return Response.json(status, { headers: { "Cache-Control": "no-store" } });
}
