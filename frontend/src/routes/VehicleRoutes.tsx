import { Routes, Route, Navigate } from "react-router-dom";

import VehicleListPage from "../pages/VehicleListPage";
import AddVehiclePage from "../pages/AddVehiclePage";
import EditVehiclePage from "../pages/EditVehiclePage";
import VehicleDetailsPage from "../pages/VehicleDetailsPage";
import BrowseVehiclesPage from "../pages/BrowseVehiclesPage";
import BrandVehiclesPage from "../pages/BrandVehiclesPage";

export default function VehicleRoutes() {
  return (
    <Routes>

      {/* Browse Vehicle Brands */}
      <Route
        index
        element={<BrowseVehiclesPage />}
      />

      <Route
        path="browse"
        element={<BrowseVehiclesPage />}
      />

      {/* Brand Specific Vehicles */}
      <Route
        path="brand/:brand"
        element={<BrandVehiclesPage />}
      />

      {/* Vehicle Management */}
      <Route
        path="manage"
        element={<VehicleListPage />}
      />

      <Route
        path="list"
        element={<VehicleListPage />}
      />

      {/* Add Vehicle */}
      <Route
        path="add"
        element={<AddVehiclePage />}
      />

      {/* Edit Vehicle */}
      <Route
        path="edit/:id"
        element={<EditVehiclePage />}
      />

      <Route
        path=":id/edit"
        element={<EditVehiclePage />}
      />

      {/* Vehicle Details */}
      <Route
        path=":id"
        element={<VehicleDetailsPage />}
      />

      {/* Invalid Vehicle Route */}
      <Route
        path="*"
        element={
          <Navigate
            to="/vehicles/manage"
            replace
          />
        }
      />

    </Routes>
  );
}