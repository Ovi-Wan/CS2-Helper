import { useEffect, useRef, useState } from "react";
import Icon from "./Icon";
import { copyText } from "../lib/clipboard";

export default function CopyButton({ text, children, className = "btn", done = "Copied" }) {
  const [state, setState] = useState("idle");
  const timer = useRef();
  useEffect(() => () => clearTimeout(timer.current), []);

  const copy = async () => {
    const ok = await copyText(text);
    setState(ok ? "ok" : "failed");
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setState("idle"), 1800);
  };

  return (
    <button type="button" className={`${className} ${state === "ok" ? "is-done" : ""}`} onClick={copy}>
      <Icon name={state === "ok" ? "check" : "copy"} size={18} />
      <span aria-live="polite">{state === "ok" ? done : state === "failed" ? "Select and copy it by hand" : children}</span>
    </button>
  );
}
