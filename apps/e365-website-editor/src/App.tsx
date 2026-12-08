import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { AppShell } from "./layouts/AppShell";
import { ContentDashboard } from "./pages/ContentDashboard/ContentDashboard";
import { EditPost } from "./pages/EditPost/EditPost";

export default function App() {
  return (
    <BrowserRouter>
      <AppShell>
        <Routes>
          <Route path="/" element={<ContentDashboard />} />
          <Route path="/edit/:postId" element={<EditPost />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </AppShell>
    </BrowserRouter>
  );
}
