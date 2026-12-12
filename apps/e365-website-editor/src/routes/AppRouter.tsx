import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { AppShell } from "../layouts/AppShell";
import { ContentDashboard } from "../pages/ContentDashboard/ContentDashboard";
import { EditPost } from "../pages/EditPost/EditPost";
import { SourcesAdmin } from "../pages/SourcesAdmin/SourcesAdmin";

export default function App() {
  return (
    <BrowserRouter>
      <AppShell>
        <Routes>
          <Route path="/" element={<ContentDashboard />} />
          <Route path="/edit/:postId" element={<Navigate to="/" replace />} />
          <Route path="/edit/:source/:postId" element={<EditPost />} />
          <Route path="/admin/sources" element={<SourcesAdmin />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </AppShell>
    </BrowserRouter>
  );
}
