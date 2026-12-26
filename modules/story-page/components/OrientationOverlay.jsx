import React from "react";
import { createPortal } from "react-dom";
import { ArrowUp } from "lucide-react";

const zoomCharIconUrl = `${import.meta.env.BASE_URL}assets/Common_Icon_ZoomChar.png?v=2`;

export function OrientationOverlay({ t, onEnterLandscape, busy = false, backgroundUrl, error = "" }) {
  if (typeof document === "undefined") return null;
  return createPortal(
    <div className="ba-orientation-screen" style={backgroundUrl ? { backgroundImage: `url("${backgroundUrl}")` } : undefined} role="dialog" aria-modal="true">
      <div className="ba-orientation-content">
        <div className="ba-orientation-icon">
          <img className="ba-orientation-icon-image" src={zoomCharIconUrl} alt="" draggable="false" />
        </div>
        <div className="ba-orientation-title">{t.rotateTitle}</div>
        <div className="ba-orientation-description">{t.rotateDesc}</div>
        {error && <div className="ba-orientation-error" role="alert">{error}</div>}
        <button className="ba-landscape-button" type="button" onClick={onEnterLandscape} disabled={busy} style={busy ? { opacity: 0.65, cursor: "wait" } : undefined}>
          <ArrowUp size={20} /> {t.rotateButton}
        </button>
      </div>
    </div>,
    document.body
  );
}
