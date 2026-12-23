/** Each dark enough for white text at 4.5:1. */
const FILE_COLOURS: Record<string, string> = {
  html: "#c2410c",
  css: "#1d4ed8",
  js: "#a16207",
  jsx: "#0e7490",
  sql: "#6d28d9",
  json: "#6b7280",
  md: "#4b5563",
};

/** A small square with the kind of file on it, in that kind's colour. */
export function FileIcon({ name }: { name: string }) {
  const extension = name.slice(name.lastIndexOf(".") + 1).toLowerCase();
  const colour = FILE_COLOURS[extension] ?? "#6b7280";
  const label = extension === "jsx" ? "⚛" : extension.slice(0, 2).toUpperCase();
  return (
    <span
      aria-hidden="true"
      className="grid h-4 min-w-4 place-items-center rounded-[3px] px-0.5 font-sans text-[0.5625rem] leading-none font-bold text-white"
      style={{ backgroundColor: colour }}
    >
      {label}
    </span>
  );
}
