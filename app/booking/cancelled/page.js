import { Nav, Footer } from '../../site';
import Release from './release';

export const metadata = { title: 'Booking not completed | Bonita Lashes' };

export default async function Cancelled({ searchParams }) {
  const { b } = await searchParams;
  return (
    <>
      <Nav />
      <div className="simple">
        <div className="card">
          <Release id={b || ''} />
          <h3>Your booking was not completed</h3>
          <p className="muted">No payment was taken and the time has been released. You can pick a time again whenever you are ready.</p>
          <a className="btn" href="/#book">Back to booking</a>
        </div>
      </div>
      <Footer />
    </>
  );
}
