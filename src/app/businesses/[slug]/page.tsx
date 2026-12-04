import { BusinessDetailClient } from './BusinessDetailClient';

export default async function BusinessPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  return <BusinessDetailClient slug={slug} />;
}
