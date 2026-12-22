"use client";

import { useEffect, useRef } from "react";
import { startStage } from "@/lib/stage";

/** The ground, the dots, and everything that moves with the scroll. */
export function Stage() {
  const host = useRef<HTMLDivElement>(null);
  useEffect(() => startStage(host.current!), []);
  return (
    <div className="stage" aria-hidden="true" ref={host}>
      <div className="ground">{[0, 1, 2, 3].map((i) => <i key={i} data-band />)}</div>
    </div>
  );
}
