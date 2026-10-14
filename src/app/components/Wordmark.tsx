import { Link } from 'react-router-dom'

/** The Applied Assembly mark and name, linking home. The fourth block is the brand's signal orange in both themes. */
export function Wordmark() {
  return (
    <Link to="/" className="app-wordmark">
      <svg aria-hidden viewBox="0 0 20 20" className="app-wordmark-mark">
        <rect x="0" y="0" width="9" height="9" rx="1.5" fill="currentColor" />
        <rect x="11" y="0" width="9" height="9" rx="1.5" fill="currentColor" />
        <rect x="0" y="11" width="9" height="9" rx="1.5" fill="currentColor" />
        <rect x="11" y="11" width="9" height="9" rx="1.5" fill="#FF5B1F" />
      </svg>
      applied assembly
    </Link>
  )
}
