import type { ReactNode } from "react";

export function RetroRoom({
  title,
  subtitle,
  display,
  stationHref,
  controls,
  children,
}: {
  title: string;
  subtitle: string;
  display: string;
  stationHref?: string;
  controls?: ReactNode;
  children: ReactNode;
}) {
  const sign = <b>{title}</b>;
  return (
    <div className="theme-retro">
      <div className="retro-room" aria-hidden="true">
        <div className="retro-wallpaper" />
        <div className="retro-baseboard" />
        <div className="retro-carpet" />
      </div>
      <div className="retro-sign">
        <i className="retro-stripe retro-stripe-orange" />
        <i className="retro-stripe retro-stripe-gold" />
        {stationHref ? (
          <a className="retro-sign-link" href={stationHref}>
            {title}
          </a>
        ) : (
          sign
        )}
        <i className="retro-stripe retro-stripe-avocado" />
        <i className="retro-stripe retro-stripe-teal" />
        {subtitle ? <small>{subtitle}</small> : null}
      </div>
      <div className="retro-stagehand">
        <div className="retro-tv">
          <div className="retro-cabinet">
            <div className="retro-bezel">
              <div className="retro-screen">
                {children}
                <div className="retro-glass" />
              </div>
            </div>
            <div className="retro-console">
              <div className="retro-grille" aria-hidden="true" />
              <div className="retro-plate">Sixteen</div>
              <div className="retro-display">{display}</div>
              <div className="retro-knob" aria-hidden="true" />
              <div className="retro-knob retro-knob-alt" aria-hidden="true" />
            </div>
          </div>
          <div className="retro-legs" aria-hidden="true">
            <i />
            <i />
          </div>
          <div className="retro-contact" aria-hidden="true" />
        </div>
      </div>
      {controls}
    </div>
  );
}
