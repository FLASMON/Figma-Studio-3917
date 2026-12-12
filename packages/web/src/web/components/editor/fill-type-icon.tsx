export function FillTypeIcon({ index }: { index: number }) {
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.1"
      aria-hidden="true"
    >
      {index === 6 ? (
        <path d="M8 1C7 4 3 7 3 10a5 5 0 0 0 10 0c0-3-4-6-5-9Z" />
      ) : (
        <>
          <rect x="2" y="2" width="12" height="12" rx="1.5" />
          {index === 0 && <rect x="4" y="4" width="8" height="8" rx=".7" />}
          {index === 1 && (
            <>
              <path d="M2 6h12M2 10h12M6 2v12M10 2v12" />
              <path d="M2 2h4v4H2Zm4 4h4v4H6Zm4 4h4v4h-4Z" fill="currentColor" opacity=".45" />
            </>
          )}
          {index === 2 && <path d="M2 6h12M2 10h12M8 2v4M5 6v4M11 6v4M8 10v4" />}
          {index === 3 && (
            <>
              <circle cx="5.5" cy="5.5" r="1" />
              <path d="m3 12 4-4 2 2 2-3 2 5" />
            </>
          )}
          {index === 4 && <path d="m6 5 5 3-5 3Z" />}
          {index === 5 && <path d="M4 5h2m2-1h2m1 2h1M4 8h1m2 1h2m2-1h1M4 11h3m2 1h3" />}
        </>
      )}
    </svg>
  );
}
