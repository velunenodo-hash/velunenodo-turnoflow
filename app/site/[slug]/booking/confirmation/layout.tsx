import type { ReactNode } from "react";
import { pageTitle } from "../../../../../lib/pageTitle";

export const generateMetadata = pageTitle("Confirmar reserva");

export default function Layout({ children }: { children: ReactNode }) {
  return children;
}
