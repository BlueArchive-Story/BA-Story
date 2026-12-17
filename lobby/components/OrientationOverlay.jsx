import React from "react";
import { createPortal } from "react-dom";
import { ArrowUp } from "lucide-react";

const zoomCharIconUrl = `${import.meta.env.BASE_URL}assets/Common_Icon_ZoomChar.png?v=2`;

export function OrientationOverlay({ t, onEnterLandscape, busy = false, backgroundUrl }) {
  if (typeof document === "undefined") return null;
  return createPortal(
    <div className="orientation-screen" style={backgroundUrl ? { backgroundImage: `url("${backgroundUrl}")` } : undefined} role="dialog" aria-modal="true">
      <div className="orientation-content">
        <div className="orientation-icon">
          <img className="orientation-icon-image" src={zoomCharIconUrl} alt="" draggable="false" />
        </div>
        <div className="orientation-title">{t.rotateTitle}</div>
        <div className="orientation-description">{t.rotateDesc}</div>
        <button className="landscape-button" type="button" onClick={onEnterLandscape} disabled={busy} style={busy ? { opacity: 0.65, cursor: "wait" } : undefined}>
          <ArrowUp size={20} /> {t.rotateButton}
        </button>
      </div>
    </div>,
    document.body
  );
}
