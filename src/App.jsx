import { lazy, Suspense } from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import Home from './pages/Home';
import './App.css'

const DiscussProject = lazy(() => import('./pages/DiscussProject'));
const Crm = lazy(() => import('./pages/Crm'));

function App() {
  return (
    <Router>
      <Suspense fallback={null}>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/discuss-project" element={<DiscussProject />} />
          <Route path="/contact" element={<DiscussProject />} />
          <Route path="/crm" element={<Crm />} />
        </Routes>
      </Suspense>
    </Router>
  );
}

export default App;
