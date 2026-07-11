import { redirect } from 'next/navigation';

export default async function LegacySegnalazionePage({ params }: { params: Promise<{ id: string }> }): Promise<never> {
  const { id } = await params;
  redirect(`/studio/ticket/${id}`);
}
