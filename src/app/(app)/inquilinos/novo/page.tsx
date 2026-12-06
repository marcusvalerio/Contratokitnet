import { exigirAdmin } from "@/lib/auth";
import { FormInquilino } from "@/components/FormInquilino";

export default async function Novo() {
  await exigirAdmin();
  return <div className="space-y-4"><h1 className="titulo-tela">Novo inquilino</h1><FormInquilino /></div>;
}
