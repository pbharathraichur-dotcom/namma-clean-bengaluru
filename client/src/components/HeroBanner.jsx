export default function HeroBanner() {
  return (
    <section className="hero-banner" aria-labelledby="page-heading">
      <svg
        className="banner-map-pattern"
        viewBox="0 0 420 140"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
      >
        <path
          d="M20 28 H420 M0 74 H420 M40 116 H420"
          stroke="currentColor"
          strokeWidth="1.5"
        />
        <path
          d="M95 0 V140 M185 0 V140 M278 0 V140 M362 0 V140"
          stroke="currentColor"
          strokeWidth="1.5"
        />
        <path
          d="M55 140 L145 0 M230 140 L315 28 L410 28"
          stroke="currentColor"
          strokeWidth="1.2"
          strokeDasharray="4 4"
        />
        <circle
          cx="278"
          cy="74"
          r="15"
          stroke="currentColor"
          strokeWidth="2"
        />
        <circle cx="185" cy="28" r="4" fill="currentColor" />
        <circle cx="362" cy="116" r="4" fill="currentColor" />
        <rect
          x="198"
          y="42"
          width="32"
          height="20"
          rx="3"
          stroke="currentColor"
          strokeWidth="1.2"
        />
        <rect
          x="298"
          y="86"
          width="44"
          height="20"
          rx="3"
          stroke="currentColor"
          strokeWidth="1.2"
        />
      </svg>

      <div className="container hero-banner-inner">
        <h1 id="page-heading" className="hero-title">
          Report a missed pickup
        </h1>
        <p className="hero-subtitle">Tell us what happened and where.</p>
      </div>
    </section>
  );
}

