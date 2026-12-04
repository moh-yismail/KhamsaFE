import { CustomerDetailClient } from './CustomerDetailClient';

export default async function CustomerPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <CustomerDetailClient membershipId={id} />;
}
