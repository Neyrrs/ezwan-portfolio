import { existsSync } from "node:fs";
import { join } from "node:path";
import { Certificates } from "./Certificates";
import { Kit } from "./Kit";
import { Music } from "./Music";
import { Ride } from "./Ride";
import { Stage } from "./Stage";
import {
  bassline, certificatesTitle, contact, hero, journeyTitle, lanes, notes, person, projects, tools, track, TRACK_END, ui,
  type Lang,
} from "@/lib/content";

/**
 * Letters in their own boxes, so the stage can stretch them one by one. CSS draws
 * them, so the page holds the text once, as whole words, for readers and search.
 */
function Elastic({ text }: { text: string }) {
  const last = Math.max(1, text.replaceAll(" ", "").length - 1);
  let n = 0;
  // Each letter's place, and a fixed scatter for letters that fly in.
  const own = () => {
    const i = n++;
    return { "--i": i, "--p": (i / last).toFixed(3), "--a": (((i * 37) % 19) / 9 - 1).toFixed(3), "--b": (((i * 53) % 17) / 8 - 1).toFixed(3) } as React.CSSProperties;
  };
  return (
    <>
      <span className="sr-only">{text}</span>
      <span className="elastic" data-elastic aria-hidden="true">
        {text.split(" ").map((word, i) => (
          <span className="word" key={i}>
            {[...word].map((c, j) => <span className="l" data-c={c} key={j} style={own()} />)}
          </span>
        ))}
      </span>
    </>
  );
}

/** Looked up at build time. Without a song there is no music button. */
const song = ["music.mp3", "music.m4a"].find((f) => existsSync(join(process.cwd(), "public", f)));

export function Page({ lang }: { lang: Lang }) {
  const other = lang === "en" ? "/id" : "/";
  return (
    <>
      <a className="skip" href="#work">{ui.skip[lang]}</a>
      <Stage />

      <header className="bar">
        <a href="#top" className="bar-name">Ezwan</a>
        <nav aria-label={lang === "en" ? "Sections" : "Bagian"}>
          <a href="#work">{ui.work[lang]}</a>
          <a href="#journey" className="wide">{ui.journey[lang]}</a>
          <a href="#contact">{ui.contact[lang]}</a>
        </nav>
        {song && <Music lang={lang} src={`/${song}`} />}
        <a href={other} hrefLang={lang === "en" ? "id" : "en"} aria-label={ui.otherLang[lang]}>{lang === "en" ? "ID" : "EN"}</a>
      </header>

      <main>
        <section id="top" className="scene hero" data-scene="bass" data-out="-0.08">
          <div className="pin">
            <div className="spot" data-spot />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img className="poster" src="/field/poster.webp" alt="" width={720} height={855} />
            <p className="hero-lead fade"><span>{hero.lead[lang]}</span></p>
            <h1 className="hero-name"><Elastic text={person.name} /></h1>
          </div>
        </section>

        <section className="scene bassline" data-scene="strings" data-lines>
          <div className="pin">
            {[0, 1, 2, 3].map((i) => <i key={i} className="string" data-string aria-hidden="true" />)}
            <p className="verse">
              {bassline.map((l, i) => (
                <span className="line" data-at={l.at} key={i}>{l.text[lang]} </span>
              ))}
            </p>
          </div>
        </section>

        {tools.map((t, i) => (
          <section className={`scene tool ${i % 2 ? "flip" : ""}`} data-scene={t.scene} key={t.scene}>
            <div className="pin">
              <div className="spot" data-spot />
              <div className="tool-copy fade">
                <h2 data-lean><Ride text={t.title[lang]} /></h2>
                <p>{t.body[lang]}</p>
              </div>
            </div>
          </section>
        ))}

        <div id="work">
          <h2 className="sr-only">{ui.work[lang]}</h2>
          {projects.map((p, i) => (
            <article className="scene project" data-scene="image" data-tex={i} data-src={p.shot} key={p.id}>
              <div className="pin">
                <h3 className="project-name fade" data-lean><Ride text={p.name} /></h3>
                <div className="project-copy fade">
                  <p className="project-what">{p.what[lang]}</p>
                  <p>{p.body[lang]}</p>
                  <p className="quiet">{p.role[lang]}<br />{p.stack}</p>
                  {p.url && <a className="go" href={p.url} target="_blank" rel="noreferrer">{ui.visit[lang]} {p.url.replace("https://", "")}</a>}
                </div>
                <div className="shot" data-shot>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={p.shot} alt={p.alt[lang]} width={1360} height={765} loading="lazy" />
                </div>
              </div>
            </article>
          ))}
        </div>

        <section id="journey" className="scene tab" data-scene="strings" data-tab data-end={TRACK_END} aria-labelledby="journey-title">
          <div className="pin">
            <h2 id="journey-title" className="tab-title fade" data-lean><Ride text={journeyTitle[lang]} /></h2>
            <div className="neck" aria-hidden="true">
              {lanes.map((l, i) => (
                <div className="lane" data-string key={i}><span className="fade">{l[lang]}</span></div>
              ))}
              <i className="playhead" data-playhead />
              <div className="track" data-track>
                {[2020, 2021, 2022, 2023, 2024, 2025, 2026].map((y, i) => (
                  <span className="fret" key={y} style={{ "--at": track(i * 12) } as React.CSSProperties}>{y}</span>
                ))}
                {notes.map((n) => (
                  <span
                    key={n.id}
                    className={`note${n.softStart ? " soft" : ""}${n.open ? " open" : ""}${n.raised ? " raised" : ""}`}
                    data-note={n.id} data-lane={n.lane} data-from={track(n.from)} data-to={track(n.to)} data-fret={n.fret}
                    style={{ "--at": track(n.from), "--len": track(n.to) - track(n.from), "--lane": n.lane } as React.CSSProperties}
                  >
                    <b>{n.id === "osis" && lang === "id" ? "Ketua Umum OSIS" : n.label}</b>
                  </span>
                ))}
              </div>
            </div>
            <ol className="readout">
              {notes.map((n) => (
                <li key={n.id} data-read={n.id}>
                  <h3>{n.title[lang]}</h3>
                  <p className="dates">{n.dates[lang]}</p>
                  <p>{n.body[lang]}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <div className="sheet" data-scene="dust" data-sheet>
          <Kit lang={lang} />
          <Certificates lang={lang} title={certificatesTitle[lang]} />
        </div>

        <section id="contact" className="scene contact" data-scene="dust">
          <div className="pin">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img className="photo" src={person.photo} alt={ui.photoAlt[lang]} width={1100} height={1100} loading="lazy" />
            <h2 className="sr-only">{ui.contact[lang]}</h2>
            <p className="contact-lead"><span>{contact.lead[lang]}</span></p>
            <a className="mail" href={`mailto:${person.email}`}><Elastic text={person.email} /></a>
            <ul className="links">
              <li><a href={person.linkedin} target="_blank" rel="noreferrer">LinkedIn</a></li>
              <li><a href={person.github} target="_blank" rel="noreferrer">GitHub</a></li>
              <li><a href={person.instagram} target="_blank" rel="noreferrer">Instagram</a></li>
              <li><a href={person.cv} download>{contact.cv[lang]}</a></li>
            </ul>
          </div>
        </section>
      </main>
    </>
  );
}
