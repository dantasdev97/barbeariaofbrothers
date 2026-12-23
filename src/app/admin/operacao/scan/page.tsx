import { redirect } from "next/navigation";

/**
 * O scanner passou a viver no ecrã de Operação, ao lado da busca de clientes.
 * A rota fica para não partir favoritos nem atalhos já guardados.
 */
export default function ScanPage() {
  redirect("/admin/operacao");
}
