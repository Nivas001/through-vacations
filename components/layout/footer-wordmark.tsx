"use client";
/** The closing wordmark, edge to edge. A soft light follows the pointer across the letters. */
export function FooterWordmark() {
  return (
    <div
      aria-hidden
      className="ft-wordmark relative select-none"
      onPointerMove={(e) => {
        const r = e.currentTarget.getBoundingClientRect();
        e.currentTarget.style.setProperty("--wx", `${((e.clientX - r.left) / r.width) * 100}%`);
        e.currentTarget.style.setProperty("--wy", `${((e.clientY - r.top) / r.height) * 100}%`);
      }}
      onPointerLeave={(e) => {
        e.currentTarget.style.removeProperty("--wx");
        e.currentTarget.style.removeProperty("--wy");
      }}
    >
      <p className="font-logo text-center pr-[0.06em] text-[24vw] leading-[0.78] min-[1600px]:text-[23rem]">through</p>
    </div>
  );
}
