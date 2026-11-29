import type { Metadata } from "next";
import { getCurrentUser } from "@/lib/session";
import { getOrigin } from "@/lib/origin";
import { getLinksWithStats } from "@/lib/stats";
import { PageHeader } from "@/components/dashboard/ui";
import NewLinkButton from "@/components/dashboard/new-link-button";
import LinksManager from "@/components/dashboard/links-manager";

export const metadata: Metadata = { title: "Links" };
export const dynamic = "force-dynamic";

export default async function LinksPage() {
  const user = (await getCurrentUser())!;
  const origin = await getOrigin();
  const links = await getLinksWithStats(user.id, user.uniqueCode, origin);

  return (
    <>
      <PageHeader
        title="Links"
        subtitle={`${links.length} ${links.length === 1 ? "link" : "links"} · all under ${origin.replace(/^https?:\/\//, "")}/${user.uniqueCode}/`}
        actions={links.length > 0 ? <NewLinkButton /> : undefined}
      />
      <LinksManager links={links} />
    </>
  );
}
