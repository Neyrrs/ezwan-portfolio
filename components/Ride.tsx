import { Fragment } from "react";

/**
 * A heading cut into letters so each can ride the scroll. The whole text is
 * kept alongside for screen readers and search engines, and is what touch
 * screens show instead.
 */
export function Ride({ text }: { text: string }) {
  const last = Math.max(1, text.replaceAll(" ", "").length - 1);
  let n = 0;
  return (
    <>
      <span className="sr-only ride-t">{text}</span>
      <span className="ride-l" aria-hidden="true">
        {text.split(" ").map((word, i) => (
          <Fragment key={i}>
            {i > 0 && " "}
            <span className="ride-w">
              {[...word].map((c, j) => (
                <span className="ride-c" data-c={c} key={j} style={{ "--p": (n++ / last).toFixed(3) } as React.CSSProperties} />
              ))}
            </span>
          </Fragment>
        ))}
      </span>
    </>
  );
}
