/** Unknown route inside the panel. */
import { Link } from "react-router";
import { EmptyState } from "@/components/states";
import { Page } from "@/components/page";
import { Button } from "@/components/ui/button";

export default function NotFoundScreen() {
  return (
    <Page>
      <EmptyState title="Página não encontrada" body="Esse endereço não existe no painel. Volte para a visão geral do projeto." action={<Button asChild><Link to="/">Ir para a visão geral</Link></Button>} />
    </Page>
  );
}
