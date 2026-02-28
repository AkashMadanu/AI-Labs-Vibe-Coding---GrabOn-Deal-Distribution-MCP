import type { Language } from "../types"
import { LANGUAGES, LANGUAGE_LABELS } from "../types"

interface Props {
  selected: Language
  onSelect: (l: Language) => void
}

export function LanguageToggle({ selected, onSelect }: Props) {
  return (
    <div className="inline-flex rounded-lg border border-gray-200 p-1 bg-white">
      {LANGUAGES.map((lang) => (
        <button
          key={lang}
          onClick={() => onSelect(lang)}
          className={`
            px-3 py-1.5 rounded-md text-sm font-medium transition-all duration-150
            ${lang === selected
              ? "bg-gray-900 text-white"
              : "text-gray-600 hover:bg-gray-100"
            }
          `}
        >
          {LANGUAGE_LABELS[lang]}
        </button>
      ))}
    </div>
  )
}
