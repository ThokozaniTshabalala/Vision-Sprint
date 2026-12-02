import { lazy, Suspense } from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import Home from './pages/Home';
import DiscussProject from './pages/DiscussProject';
import './App.css'

// Admin side loads separately so public visitors never download it
const Crm = lazy(() => import('./pages/Crm'));

function App() {
  return (
    <Router>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/discuss-project" element={<DiscussProject />} />
        <Route path="/contact" element={<DiscussProject />} />
        <Route path="/crm" element={<Suspense fallback={<div style={{ minHeight: '100vh', background: '#000' }} />}><Crm /></Suspense>} />
      </Routes>
    </Router>
  );
}

export default App;
