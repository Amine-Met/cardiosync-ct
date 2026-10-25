import { Navigate, Route, Routes } from "react-router";
import { Layout } from "./components/Layout";
import { EcgPage } from "./pages/EcgPage";
import { InjectionPage } from "./pages/InjectionPage";

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<Navigate to="/ecg" replace />} />
        <Route path="ecg" element={<EcgPage />} />
        <Route path="injection" element={<InjectionPage />} />
        <Route path="*" element={<Navigate to="/ecg" replace />} />
      </Route>
    </Routes>
  );
}