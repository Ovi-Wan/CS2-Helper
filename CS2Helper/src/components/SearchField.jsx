import Icon from "./Icon";

export default function SearchField({ value, onChange, placeholder, label }) {
  return (
    <div className="field-search">
      <Icon name="search" />
      <input type="text" value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} aria-label={label ?? placeholder} autoComplete="off" spellCheck="false"
        onKeyDown={(e) => e.key === "Escape" && value && (e.stopPropagation(), onChange(""))} />
      {value && (
        <button type="button" onClick={() => onChange("")} aria-label="Clear search"><Icon name="close" size={16} /></button>
      )}
    </div>
  );
}
