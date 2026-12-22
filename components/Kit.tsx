"use client";

import { useEffect, useRef, useState } from "react";
import { jobs, kit, type Lang } from "@/lib/content";
import { Ride } from "./Ride";

type Choice = { job: number } | { tool: string } | null;

/**
 * The tools, four strings' worth. Choosing a job frets its chord; choosing a
 * tool says what it does and which of those jobs used it.
 */
export function Kit({ lang }: { lang: Lang }) {
  const root = useRef<HTMLElement>(null);
  const pluck = useRef<(row: number, x: number) => void>(() => {});
  const [pinned, setPinned] = useState<Choice>(null);
  const [peek, setPeek] = useState<Choice>(null);
  const shown = peek ?? pinned;

  const job = shown && "job" in shown ? jobs[shown.job] : null;
  const tool = shown && "tool" in shown ? shown.tool : null;
  const note = tool ? kit.notes[tool][lang] : null;
  const usedOn = tool ? jobs.filter((j) => j.tools.includes(tool)).map((j) => j.name) : [];
  const lit = (name: string) => (job ? job.tools.includes(name) : tool === name);

  // The strings bend where they're crossed, then ring out.
  useEffect(() => {
    const section = root.current!;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const rows = [...section.querySelectorAll<HTMLElement>(".row")];
    const paths = rows.map((r) => r.querySelector("path")!);
    const ring = rows.map(() => ({ at: -1e9, x: 500, depth: 0 }));
    let raf = 0;
    let lastY: number | null = null;

    const draw = (now: number) => {
      let live = false;
      ring.forEach((s, i) => {
        const age = (now - s.at) / 1000;
        if (age > 1.1) return paths[i].setAttribute("d", "M0 20H1000");
        live = true;
        const bend = s.depth * Math.exp(-age * 4.5) * Math.cos(age * (34 + i * 9));
        paths[i].setAttribute("d", `M0 20Q${s.x.toFixed(0)} ${(20 + bend * 2).toFixed(2)} 1000 20`);
      });
      raf = live ? requestAnimationFrame(draw) : 0;
    };
    pluck.current = (i, clientX) => {
      const box = rows[i].getBoundingClientRect();
      const x = Math.min(0.95, Math.max(0.05, (clientX - box.left) / box.width));
      ring[i] = { at: performance.now(), x: x * 1000, depth: 13 - i * 1.5 };
      dispatchEvent(new Event("strum"));
      if (!raf) raf = requestAnimationFrame(draw);
    };
    const move = (e: PointerEvent) => {
      rows.forEach((row, i) => {
        const y = row.getBoundingClientRect().top;
        if (lastY !== null && (lastY - y) * (e.clientY - y) < 0) pluck.current(i, e.clientX);
      });
      lastY = e.clientY;
    };
    const leave = () => (lastY = null);
    section.addEventListener("pointermove", move);
    section.addEventListener("pointerleave", leave);
    return () => {
      cancelAnimationFrame(raf);
      section.removeEventListener("pointermove", move);
      section.removeEventListener("pointerleave", leave);
    };
  }, []);

  const strike = (el: Element) => {
    const row = el.closest(".row");
    if (!row) return;
    const box = el.getBoundingClientRect();
    pluck.current(Number((row as HTMLElement).dataset.row), box.left + box.width / 2);
  };
  // A mouse previews on the way past; a press holds the choice.
  const choose = (choice: NonNullable<Choice>, held: boolean) => ({
    "aria-pressed": held,
    onPointerEnter: (e: React.PointerEvent) => e.pointerType === "mouse" && setPeek(choice),
    onPointerLeave: () => setPeek(null),
    onFocus: (e: React.FocusEvent) => e.currentTarget.matches(":focus-visible") && setPeek(choice),
    onBlur: () => setPeek(null),
    onClick: () => {
      setPinned(held ? null : choice);
      setPeek(null);
    },
  });
  // Strum every string that the chosen job frets.
  useEffect(() => {
    root.current!.querySelectorAll(".row li button.lit").forEach(strike);
  }, [shown && ("job" in shown ? shown.job : shown.tool)]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <section ref={root} className={shown ? "kit picking" : "kit"}>
      <h2 data-lean><Ride text={kit.title[lang]} /></h2>
      <div className="jobs" role="group" aria-label={kit.jobsLabel[lang]}>
        {jobs.map((j, i) => {
          const held = !!pinned && "job" in pinned && pinned.job === i;
          const on = job ? job === j : !!tool && j.tools.includes(tool);
          return (
            <button key={j.name} type="button" className={on ? "lit" : undefined} {...choose({ job: i }, held)}>
              {j.name}
            </button>
          );
        })}
      </div>
      {kit.rows.map((row, i) => (
        <div className="row" key={i} data-row={i} style={{ "--row": i } as React.CSSProperties}>
          <svg className="gauge" viewBox="0 0 1000 40" preserveAspectRatio="none" aria-hidden="true">
            <path d="M0 20H1000" />
          </svg>
          <h3>{kit.groups[i][lang]}</h3>
          <ul>
            {row.map((name, k) => (
              <li key={name} style={{ "--i": k } as React.CSSProperties}>
                <button
                  type="button"
                  className={lit(name) ? "lit" : undefined}
                  {...choose({ tool: name }, !!pinned && "tool" in pinned && pinned.tool === name)}
                >
                  {name}
                </button>
              </li>
            ))}
          </ul>
        </div>
      ))}
      <div className="chord" aria-live="polite">
        {job ? (
          <>
            <strong>{job.name}</strong>
            <span>{job.what[lang]}</span>
            <span>{job.tools.join(", ")}</span>
          </>
        ) : tool ? (
          <>
            <strong>{tool}</strong>
            <span>{note}</span>
            {usedOn.length > 0 && <span>{`${kit.usedOn[lang]} ${usedOn.join(", ")}`}</span>}
          </>
        ) : (
          <span>{kit.hint[lang]}</span>
        )}
      </div>
    </section>
  );
}
