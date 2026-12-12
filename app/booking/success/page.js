import { Nav, Footer } from '../../site';
import Status from './status';

export const metadata = { title: 'Booking confirmed | Bonita Lashes' };

export default async function Success({ searchParams }) {
  const { session_id } = await searchParams;
  return (
    <>
      <Nav />
      <div className="simple"><Status sessionId={session_id || ''} /></div>
      <Footer />
    </>
  );
}
