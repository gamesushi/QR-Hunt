import { useState } from "react";
export function TextForm({
  label,
  placeholder,
  submit,
}: {
  label: string;
  placeholder: string;
  submit: (text: string) => Promise<boolean>;
}) {
  const [text, setText] = useState("");
  return (
    <form
      className="cq-line"
      onSubmit={async (e) => {
        e.preventDefault();
        if (await submit(text)) setText("");
      }}
    >
      <input
        required
        maxLength={100}
        placeholder={placeholder}
        aria-label={placeholder}
        value={text}
        onChange={(e) => setText(e.target.value)}
      />
      <button>{label}</button>
    </form>
  );
}
