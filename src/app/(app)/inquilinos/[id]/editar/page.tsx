import { notFound } from "next/navigation";
import { one } from "@/lib/db";
import { exigirAdmin } from "@/lib/auth";
import { FormInquilino } from "@/components/FormInquilino";

export default async function Editar({ params }: { params: Promise<{ id: string }> }) {
  await exigirAdmin();
  const i = await one<Record<string, string>>("select * from inquilinos where id=$1", [Number((await params).id)]);
  if (!i) notFound();
  return <div className="space-y-4"><h1 className="titulo-tela">Editar inquilino</h1><FormInquilino i={i as never} /></div>;
}
