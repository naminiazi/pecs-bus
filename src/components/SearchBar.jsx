import { LANGUAGES } from '../i18n.js'
import { BackIcon, SearchIcon } from './Icons.jsx'

// The floating search box at the top of the map.
export default function SearchBar({ value, onChange, onFocus, showBack, onBack, t, lang, onLanguageChange }) {
  return (
    <div className="searchbar" role="search">
      {showBack ? (
        <button className="icon-button" onClick={onBack} aria-label={t.back}>
          <BackIcon />
        </button>
      ) : (
        <span className="icon-button" aria-hidden="true"><SearchIcon /></span>
      )}
      <input
        type="search"
        value={value}
        placeholder={t.searchPlaceholder}
        aria-label={t.searchPlaceholder}
        onChange={(e) => onChange(e.target.value)}
        onFocus={onFocus}
      />
      <select
        className="language"
        value={lang}
        onChange={(e) => onLanguageChange(e.target.value)}
        aria-label="Language / Nyelv / Sprache"
      >
        {Object.keys(LANGUAGES).map((code) => (
          <option key={code} value={code}>{code.toUpperCase()}</option>
        ))}
      </select>
    </div>
  )
}
