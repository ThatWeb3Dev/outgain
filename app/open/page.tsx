import { OpenChallenges } from '@/components/challenge-lists';
export const metadata = { title: 'Open challenges · Outgain' };
export default function Page() {
  return <div className="py-10"><OpenChallenges level="page" /></div>;
}
