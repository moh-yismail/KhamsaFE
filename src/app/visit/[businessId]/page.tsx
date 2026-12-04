import { VisitClient } from './VisitClient';

export default async function VisitPage({
  params,
  searchParams,
}: {
  params: Promise<{ businessId: string }>;
  searchParams: Promise<{ qr?: string | string[] }>;
}) {
  const [{ businessId }, { qr }] = await Promise.all([params, searchParams]);
  return <VisitClient businessId={businessId} qrToken={typeof qr === 'string' ? qr : null} />;
}
