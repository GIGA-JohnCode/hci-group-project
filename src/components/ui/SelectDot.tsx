export function SelectDot({ selected }: { selected: boolean }) {
  return (
    <div
      className={`w-5 h-5 rounded-full flex items-center justify-center shrink-0 transition-all ${
        selected
          ? "bg-primary"
          : "bg-secondary ring-1 ring-inset ring-black/10"
      }`}
    >
      {selected && (
        <div className="w-2 h-2 rounded-full bg-white" />
      )}
    </div>
  );
}
