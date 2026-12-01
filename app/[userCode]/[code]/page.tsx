import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { connectDB } from "@/lib/mongodb";
import { CODE_REGEX, isValidUserCode } from "@/lib/codes";
import ShortLink from "@/models/ShortLink";
import User from "@/models/User";
import VisitGate from "./VisitGate";

export const dynamic = "force-dynamic";

// Share previews and search engines shouldn't index or cache these.
export const metadata: Metadata = {
  title: "Continue to get link",
  robots: { index: false, follow: false },
};

interface Props {
  params: Promise<{ userCode: string; code: string }>;
}

export default async function ShortLinkPage({ params }: Props) {
  const { userCode, code } = await params;

  if (!isValidUserCode(userCode) || code.length > 80 || !CODE_REGEX.test(code)) {
    notFound();
  }

  await connectDB();

  const owner = await User.findOne({ uniqueCode: userCode.toLowerCase() });
  if (!owner) notFound();

  const link = await ShortLink.findOne({
    userId: owner._id,
    code: code.toLowerCase(),
    isActive: true,
  })
    .select("url")
    .lean();

  if (!link) notFound();

  let destination: string | null = null;

  try {
    const parsed = new URL(link.url);
    if (["http:", "https:"].includes(parsed.protocol)) {
      destination = parsed.toString();
    }
  } catch {
    /* invalid stored URL — handled below */
  }

  if (!destination) return notFound();

  return (
    <VisitGate
      userCode={userCode.toLowerCase()}
      code={code.toLowerCase()}
      destination={destination}
    />
  );
}
