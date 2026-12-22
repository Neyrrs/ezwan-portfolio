"use client";

import { useRef, useState } from "react";
import { certificates, ui, type Lang } from "@/lib/content";
import { Ride } from "./Ride";

export function Certificates({ lang, title }: { lang: Lang; title: string }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(0);
  const c = certificates[open];
  // A small copy of the certificate travels with the mouse over its row.
  const peek = useRef<HTMLImageElement>(null);
  const [over, setOver] = useState<number | null>(null);
  const follow = (e: React.PointerEvent, i: number) => {
    if (e.pointerType !== "mouse") return;
    const x = e.clientX + 280 > window.innerWidth ? e.clientX - 268 : e.clientX + 28;
    peek.current!.style.translate = `${x}px ${e.clientY - 80}px`;
    setOver(i);
  };

  return (
    <section className="certs">
      <h2 data-lean><Ride text={title} /></h2>
      <ul>
        {certificates.map((item, i) => (
          <li key={item.image} onPointerMove={(e) => follow(e, i)} onPointerLeave={() => setOver(null)}>
            <button
              type="button"
              aria-haspopup="dialog"
              onClick={() => {
                setOpen(i);
                setOver(null);
                dialog.current?.showModal();
              }}
            >
              <span className="cert-title">{item.title[lang]}</span>
              <span>{item.issuer}</span>
              <span>{item.date[lang]}</span>
            </button>
          </li>
        ))}
      </ul>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img ref={peek} className={over === null ? "peek" : "peek on"} src={over === null ? undefined : certificates[over].image} alt="" />
      <dialog
        ref={dialog}
        aria-label={c.title[lang]}
        data-lenis-prevent
        onClick={(e) => e.target === e.currentTarget && dialog.current?.close()}
      >
        <figure>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={c.image} alt={`${c.title[lang]}, ${c.issuer}`} width={c.w} height={c.h} loading="lazy" />
          <figcaption>
            <span>{c.title[lang]}</span>
            <button type="button" onClick={() => dialog.current?.close()}>{ui.close[lang]}</button>
          </figcaption>
        </figure>
      </dialog>
    </section>
  );
}
