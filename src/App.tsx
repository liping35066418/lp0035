import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Sidebar } from '@/components/layout/Sidebar';
import { Workbench } from '@/pages/Workbench';
import { History } from '@/pages/History';
import { Tags } from '@/pages/Tags';
import { Export } from '@/pages/Export';

export default function App() {
  return (
    <BrowserRouter>
      <div className="relative h-screen w-screen overflow-hidden flex text-midnight-100">
        <div className="fixed inset-0 bg-grid-pattern bg-[size:48px_48px] opacity-[0.15] pointer-events-none" />
        <Sidebar />
        <main className="relative flex-1 min-w-0 flex flex-col overflow-hidden z-10">
          <Routes>
            <Route path="/" element={<Workbench />} />
            <Route path="/history" element={<History />} />
            <Route path="/tags" element={<Tags />} />
            <Route path="/export" element={<Export />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </main>
      </div>
    </BrowserRouter>
  );
}
