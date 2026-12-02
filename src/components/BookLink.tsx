"use client";

import Link from "next/link";
import type { ComponentPropsWithoutRef } from "react";

import { requestBooking, type BookPreset } from "@/lib/booking-events";

type Props = BookPreset & Omit<ComponentPropsWithoutRef<typeof Link>, "href">;

export function BookLink({ serviceId, barberId, onClick, ...rest }: Props) {
  return (
    <Link
      href="/#afspraak"
      onClick={(event) => {
        onClick?.(event);
        requestBooking({ serviceId, barberId });
      }}
      {...rest}
    />
  );
}
