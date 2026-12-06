export function Marca({ grande }: { grande?: boolean }) {
  return (
    <div className="flex items-center gap-2">
      <div className={`grid place-items-center rounded-xl bg-verde-600 text-white ${grande ? "h-12 w-12 text-2xl" : "h-9 w-9 text-lg"}`}>🏠</div>
      <div>
        <div className={`font-bold leading-tight text-verde-900 ${grande ? "text-xl" : ""}`}>Kitnets Beth</div>
        <div className="text-xs text-black/50">Gestão de aluguéis</div>
      </div>
    </div>
  );
}
