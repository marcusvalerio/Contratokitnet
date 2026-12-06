"use client";
import { useEffect, useState } from "react";
import { receberDoLink, lerLegado } from "@/lib/legado";
import { Logo } from "@/components/Logo";

/** Recebe os dados do app antigo (vindos no #, que nunca vai ao servidor), guarda neste celular e segue para o login. */
export default function Importar() {
  const [n, setN] = useState<number | null>(null);
  useEffect(() => { receberDoLink(); setN(lerLegado().pessoas.length); }, []);
  return (
    <main className="mx-auto flex min-h-dvh max-w-[440px] flex-col justify-center gap-5 px-6">
      <Logo tamanho={36} />
      <h1 className="text-[30px] font-medium leading-tight tracking-[-.02em]">{n == null ? "Trazendo seus dados…" : n ? `Trouxemos ${n} inquilino${n > 1 ? "s" : ""} do app antigo.` : "Não achamos inquilinos no app antigo."}</h1>
      <p className="text-[18px] text-tinta2">Eles ficam guardados só neste celular. Entre na sua conta: no primeiro acesso você escolhe quem ainda mora e em qual porta.</p>
      <a href="/login" className="btn-primary !h-14 !text-[19px]">Entrar</a>
    </main>
  );
}
