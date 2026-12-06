import { LiveChallenges } from '@/components/challenge-lists';
export const metadata = { title: 'Live races · Outgain' };
export default function Page() {
  return <div className="py-10"><LiveChallenges level="page" /></div>;
}
