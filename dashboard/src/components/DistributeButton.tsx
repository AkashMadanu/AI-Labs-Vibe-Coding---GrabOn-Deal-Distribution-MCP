interface Props {
  onClick: () => void
  distributing: boolean
  disabled: boolean
  dealName: string
}

export function DistributeButton({ onClick, distributing, disabled, dealName }: Props) {
  return (
    <button
      onClick={onClick}
      disabled={distributing || disabled}
      className={`
        px-5 py-2.5 rounded-lg text-sm font-semibold transition-all duration-200
        ${distributing
          ? "bg-yellow-500 text-white cursor-wait animate-pulse"
          : disabled
            ? "bg-gray-200 text-gray-400 cursor-not-allowed"
            : "bg-gradient-to-r from-green-500 to-emerald-600 text-white hover:from-green-600 hover:to-emerald-700 shadow-md hover:shadow-lg"
        }
      `}
    >
      {distributing
        ? "Distributing..."
        : `Distribute ${dealName} to 6 Channels`
      }
    </button>
  )
}
