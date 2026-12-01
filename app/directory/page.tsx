import FlowHeader from "@/components/FlowHeader";
import ProviderDirectory from "@/components/ProviderDirectory";

export const metadata = { title: "Middle East cancer care directory — Bon Voyage" };

export default function DirectoryPage() {
  return <>
    <FlowHeader exitLabel="Back to home" />
    <main className="container case-main page">
      <h1 className="page-title">Find cancer care in the Middle East</h1>
      <p className="page-lede">Hospitals and oncology specialists, with links to their official sources.</p>
      <ProviderDirectory />
    </main>
  </>;
}
