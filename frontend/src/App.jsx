
import './App.css';
import { Routes, Route } from 'react-router-dom';

import Navbar from './components/Navbar';
import Hero from './components/Hero';
import About from './components/About';
import SafetyMap from './components/SafetyMap';
import IncidentReport from './components/IncidentReport';
import SupportResources from './components/SupportResources';
import EmergencySOS from './components/EmergencySOS';

import Donation from './pages/Donations';
import Login from './components/Login';
import Registration from './components/Registration';
import Dashboard from './pages/Dashboard';

function Home() {
  return (
    <>
      <Hero />
      <About />
      <SafetyMap />
      <IncidentReport />
      <SupportResources />
      <EmergencySOS />
    </>
  );
}

function App() {
  return (
    <>
      <Navbar />

      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Registration />} />
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/donations" element={<Donation />} />
      </Routes>
    </>
  );
}

export default App;
