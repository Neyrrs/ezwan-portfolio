"use client";

import { useRef, useState } from "react";
import { certificates, ui, type Lang } from "@/lib/content";

export function Certificates({ lang, title }: { lang: Lang; title: string }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(0);
  const c = certificates[open];

  return (
    <section className="certs">
      <h2>{title}</h2>
      <ul>
        {certificates.map((item, i) => (
          <li key={item.image}>
            <button
              type="button"
              aria-haspopup="dialog"
              onClick={() => {
                setOpen(i);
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
