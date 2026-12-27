const icons = {
  globe: "M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0ZM2 12h20M12 2c-6 5-6 15 0 20 6-5 6-15 0-20Z",
  back: "M15 5l-7 7 7 7",
  next: "M9 5l7 7-7 7",
  pin: "M12 22Q4 14 4 10a8 8 0 0 1 16 0q0 4-8 12ZM15 10a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z",
  sort: "M7 20V4M3 8l4-4 4 4M17 4v16m-4-4 4 4 4-4",
  map: "M3 5l6-2 6 2 6-2v16l-6 2-6-2-6 2ZM9 3v16M15 5v16",
  shield: "M12 2l8 3v6q0 7-8 11-8-4-8-11V5ZM8.5 12l2.5 2.5 5-5",
  arrow: "M5 12h14m-6-6 6 6-6 6",
  picture: "M3 4h18v16H3ZM3 17l6-6 5 5 3-3 4 4M17 8a1 1 0 1 1-2 0 1 1 0 1 1 2 0Z",
  project: "M3 6h7l2 2h9v12H3zM3 6V4h7l2 2",
  add: "M12 5v14M5 12h14",
  text: "M5 8V5h14v3M12 5v14M9 19h6",
  choice: "M9 6h11M9 12h11M9 18h11M4 6h1m-1 6h1m-1 6h1",
  qr: "M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h3v3h4m-7 4h3m4 0v-1",
  down: "M6 9l6 6 6-6",
  up: "M6 15l6-6 6 6",
  copy: "M9 9h11v12H9zM15 6V3H4v12h2",
  trash: "M3 6h18M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7m4-7v7",
  preview: "M2 12Q12-4 22 12Q12 28 2 12ZM15 12a3 3 0 1 1-6 0a3 3 0 1 1 6 0",
  send: "M3 4l18 8-18 8 3-8zm3 8h15",
  check: "M4 12l5 5L20 6",
  close: "M5 5l14 14M5 19L19 5",
  restart: "M4 4v6h6M4 10a8 8 0 1 1 2 8",
  file: "M5 3h9l5 5v13H5zM14 3v6h5M8 13h8M8 17h5",
  edit: "M4 16L16 4l4 4L8 20l-5 1zM13 7l4 4",
  export: "M12 3v12M7 10l5 5 5-5M4 15v6h16v-6",
};
export type IconName = keyof typeof icons;
export function Icon({ name }: { name: IconName }) {
  return (
    <svg
      width="17"
      height="17"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={icons[name]} />
    </svg>
  );
}
