import { Route, Routes } from 'react-router';
import './App.css';
import { Layout } from './app/Layout';
import { Category } from './pages/Category';
import { Explore } from './pages/Explore';
import { Home } from './pages/Home';
import { NotFound } from './pages/NotFound';
import { Simulation } from './pages/Simulation';
import { Styleguide } from './pages/Styleguide';

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<Home />} />
        <Route path="explore" element={<Explore />} />
        <Route path="category/:slug" element={<Category />} />
        <Route path="sim/:slug" element={<Simulation />} />
        <Route path="styleguide" element={<Styleguide />} />
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  );
}
