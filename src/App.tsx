import { lazy, Suspense } from 'react';
import { Route, Routes } from 'react-router';
import { Layout } from './app/Layout';
import { PAGE_COLUMN } from './app/pageColumn';
import { Category } from './pages/Category';
import { Explore } from './pages/Explore';
import { Home } from './pages/Home';
import { NotFound } from './pages/NotFound';

const Simulation = lazy(() =>
  import('./pages/Simulation').then((module) => ({ default: module.Simulation })),
);

const Styleguide = lazy(() =>
  import('./pages/styleguide/Styleguide').then((module) => ({ default: module.Styleguide })),
);

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<Home />} />
        <Route path="explore" element={<Explore />} />
        <Route path="category/:slug" element={<Category />} />
        <Route
          path="sim/:slug"
          element={
            <Suspense
              fallback={
                <div className="stage-height grid place-items-center bg-shadow p-6">
                  <p className="glass-overlay px-5 py-4 text-sm text-stage-text-dim" role="status">
                    Loading the simulation...
                  </p>
                </div>
              }
            >
              <Simulation />
            </Suspense>
          }
        />
        <Route
          path="styleguide"
          element={
            <Suspense
              fallback={
                <div className={PAGE_COLUMN}>
                  <p className="text-muted-foreground" role="status">
                    Loading the style guide...
                  </p>
                </div>
              }
            >
              <Styleguide />
            </Suspense>
          }
        />
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  );
}
