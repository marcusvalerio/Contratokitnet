"use client";
export function Imprimir() {
  return <button className="btn-ghost print:hidden" onClick={() => window.print()}>🖨️ Imprimir / PDF</button>;
}
