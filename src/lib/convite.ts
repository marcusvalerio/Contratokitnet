import { createHash, randomBytes } from "node:crypto";

/** Token de 32 bytes aleatórios no link; no banco fica só o sha256 (o link não pode ser recuperado do banco). */
export const gerarToken = () => randomBytes(32).toString("base64url");
export const hashToken = (t: string) => createHash("sha256").update(t).digest("hex");
export const tokenValido = (t: string) => /^[A-Za-z0-9_-]{43}$/.test(t);
export const VERSAO_AVISO = "2026-12-v1";

export { cpfValido } from "./convite-cliente";
