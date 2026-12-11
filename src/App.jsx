import { BrowserRouter, Routes, Route } from 'react-router-dom';
import Sidebar from './components/Sidebar';
import Header from './components/Header';
import Dashboard from './pages/Dashboard';
import Garage from './pages/Garage';
import Expenses from './pages/Expenses';
import Statistics from './pages/Statistics';
import './App.css';

function App() {
  return (
      <BrowserRouter>
        <div className="app">
          <Sidebar />

          <main className="main-content">
            <Header />

            <div className="page-content">
              <Routes>
                <Route path="/" element={<Dashboard />} />
                <Route path="/garage" element={<Garage />} />
                <Route path="/expenses" element={<Expenses />} />
                <Route path="/statistics" element={<Statistics />} />
              </Routes>
            </div>
          </main>
        </div>
      </BrowserRouter>
  );
}

export default App;