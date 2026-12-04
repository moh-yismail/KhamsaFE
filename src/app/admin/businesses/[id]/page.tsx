import { BusinessDetailClient } from './BusinessDetailClient';

export default async function AdminBusinessPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <BusinessDetailClient businessId={id} />;
}
