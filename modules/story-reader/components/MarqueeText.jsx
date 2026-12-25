import React, { useEffect, useRef, useState } from "react";

export function MarqueeText({ children, className = "" }) {
  const ref = useRef(null);
  const [overflow, setOverflow] = useState(0);
  useEffect(() => {
    const element = ref.current;
    if (!element) return undefined;
    const measure = () => setOverflow(Math.max(0, element.scrollWidth - element.clientWidth));
    measure();
    const observer = typeof ResizeObserver !== "undefined" ? new ResizeObserver(measure) : null;
    observer?.observe(element);
    window.addEventListener("resize", measure);
    return () => { observer?.disconnect(); window.removeEventListener("resize", measure); };
  }, [children]);
  const style = { "--reader-marquee-distance": `-${overflow}px`, "--reader-marquee-duration": `${Math.max(4, overflow / 26 + 1.8)}s` };
  return <span ref={ref} className={`reader-marquee ${overflow > 4 ? "is-overflowing" : ""} ${className}`.trim()} style={style}><span className="reader-marquee-track">{children}</span></span>;
}
