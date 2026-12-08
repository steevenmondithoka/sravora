import { lazy, Suspense } from "react";
import { Routes, Route } from "react-router-dom";
import BrandLoader from "../components/ui/BrandLoader.jsx";
import Home from "../pages/Home.jsx";
import NotFound from "../pages/NotFound.jsx";
import ProtectedRoute from "../components/auth/ProtectedRoute.jsx";

const About = lazy(() => import("../pages/About.jsx"));
const Services = lazy(() => import("../pages/Services.jsx"));
const ServiceDetails = lazy(() => import("../pages/ServiceDetails.jsx"));
const Industries = lazy(() => import("../pages/Industries.jsx"));
const Process = lazy(() => import("../pages/Process.jsx"));
const Pricing = lazy(() => import("../pages/Pricing.jsx"));
const Portfolio = lazy(() => import("../pages/Portfolio.jsx"));
const ProjectDetails = lazy(() => import("../pages/ProjectDetails.jsx"));
const Contact = lazy(() => import("../pages/Contact.jsx"));
const Careers = lazy(() => import("../pages/Careers.jsx"));
const InternshipDetails = lazy(() => import("../pages/InternshipDetails.jsx"));
const PrivacyPolicy = lazy(() => import("../pages/PrivacyPolicy.jsx"));
const Terms = lazy(() => import("../pages/Terms.jsx"));
const Login = lazy(() => import("../pages/Login.jsx"));
const ForgotPassword = lazy(() => import("../pages/ForgotPassword.jsx"));
const ResetPassword = lazy(() => import("../pages/ResetPassword.jsx"));
const VerifyCertificate = lazy(() => import("../pages/VerifyCertificate.jsx"));
const StudentDashboard = lazy(() => import("../pages/StudentDashboard.jsx"));
const EmployeeDashboard = lazy(() => import("../pages/EmployeeDashboard.jsx"));
const AdminDashboard = lazy(() => import("../pages/AdminDashboard.jsx"));
const SuperAdminDashboard = lazy(
  () => import("../pages/SuperAdminDashboard.jsx"),
);

export default function AppRoutes() {
  return (
    <Suspense fallback={<BrandLoader fullscreen />}>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/about" element={<About />} />
        <Route path="/services" element={<Services />} />
        <Route path="/services/:slug" element={<ServiceDetails />} />
        <Route path="/industries" element={<Industries />} />
        <Route path="/portfolio" element={<Portfolio />} />
        <Route path="/portfolio/:slug" element={<ProjectDetails />} />
        <Route path="/process" element={<Process />} />
        <Route path="/pricing" element={<Pricing />} />
        <Route path="/contact" element={<Contact />} />
        <Route path="/careers" element={<Careers />} />
        <Route path="/internships/:id" element={<InternshipDetails />} />
        <Route path="/privacy-policy" element={<PrivacyPolicy />} />
        <Route path="/terms-and-conditions" element={<Terms />} />
        <Route path="/login" element={<Login />} />
        <Route path="/forgot-password" element={<ForgotPassword />} />
        <Route path="/reset-password" element={<ResetPassword />} />
        <Route path="/verify-certificate" element={<VerifyCertificate />} />

        <Route
          path="/student/dashboard"
          element={
            <ProtectedRoute allowedRoles={["student"]}>
              <StudentDashboard />
            </ProtectedRoute>
          }
        />
        <Route
          path="/employee/dashboard"
          element={
            <ProtectedRoute allowedRoles={["employee"]}>
              <EmployeeDashboard />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/dashboard"
          element={
            <ProtectedRoute allowedRoles={["super_admin", "admin"]}>
              <AdminDashboard />
            </ProtectedRoute>
          }
        />
        <Route
          path="/super-admin/dashboard"
          element={
            <ProtectedRoute allowedRoles={["super_admin"]}>
              <SuperAdminDashboard />
            </ProtectedRoute>
          }
        />

        <Route path="*" element={<NotFound />} />
      </Routes>
    </Suspense>
  );
}
