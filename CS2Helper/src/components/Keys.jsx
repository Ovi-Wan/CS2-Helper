import leftClick from "../assets/emoji/left-click.png";

const NAMES = { CTRL: "Ctrl", SHIFT: "Shift", Jumpthrow: "Jump throw", Runthrow: "Run throw" };

// How to press the throw, in order: movement keys first, then the click.
export default function Keys({ keys, size = "md" }) {
  if (!keys.length) return null;
  return (
    <span className={`keys keys-${size}`} aria-label={`Left click with ${keys.map((k) => NAMES[k] ?? k).join(" and ")}`}>
      <img src={leftClick} alt="" width="24" height="24" loading="lazy" />
      {keys.map((k) => (
        <kbd key={k}>{NAMES[k] ?? k}</kbd>
      ))}
    </span>
  );
}
