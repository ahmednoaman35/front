import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import Ticker from '../components/Ticker';
import Shop from '../components/Shop';
import Footer from '../components/Footer';

export default function HomePage({ onAddToBag }) {
  const location = useLocation();

  useEffect(() => {
    if (location.hash === '#shop') {
      requestAnimationFrame(() => {
        document.getElementById('shop')?.scrollIntoView({ behavior: 'smooth' });
      });
    }
  }, [location]);

  return (
    <>
      <Ticker />
      <Shop onAddToBag={onAddToBag} />
      <Footer />
    </>
  );
}
